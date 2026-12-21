import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HsimsStore } from '../services/hsimsStore';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import { LanguageProvider } from '../hooks/useLanguage';
import { AppRoutes } from '../App';
import { formatPatientNumber, getNextPatientNumber } from '../utils/patientNumber';

describe('HSIMS Proposal Acceptance & Business Rule Suite (AT-01 to AT-10)', () => {
  let store;
  let admin;
  let receptionist;
  let nurse;
  let doctor;
  let labTech;
  let usStaff;
  let pharmacist;
  let counselor;
  let hivCounselor;
  let manager;

  beforeEach(() => {
    store = new HsimsStore({ persist: false });
    const dir = store.listDemoStaffDirectory();
    const byEmail = (email) => dir.find((s) => s.email === email);
    admin = byEmail('admin@haramaya-health.demo');
    receptionist = byEmail('reception@haramaya-health.demo');
    nurse = byEmail('triage@haramaya-health.demo');
    doctor = byEmail('doctor@haramaya-health.demo');
    labTech = byEmail('lab@haramaya-health.demo');
    usStaff = byEmail('ultrasound@haramaya-health.demo');
    pharmacist = byEmail('pharmacy@haramaya-health.demo');
    counselor = byEmail('counselor@haramaya-health.demo');
    hivCounselor = byEmail('hiv.counselor@haramaya-health.demo');
    manager = byEmail('manager@haramaya-health.demo');
  });

  it('Unit: generates collision-safe HU-YYYY-00001 patient numbers', () => {
    expect(formatPatientNumber(2026, 1)).toBe('HU-2026-00001');
    expect(getNextPatientNumber(['HU-2026-00001', 'HU-2026-00003'], 2026)).toBe('HU-2026-00004');
  });

  it('AT-01 & AT-02: registers Student (RED card) and Community (BLUE card) patients and prevents duplicate identifiers', () => {
    const student = store.registerPatient(receptionist, {
      patient_type: 'STUDENT',
      full_name: 'Test Student One',
      identifier_value: 'UGPR/9901/17',
      sex: 'MALE',
    });
    expect(student.patient_type).toBe('STUDENT');
    expect(student.card_color).toBe('RED');
    expect(student.patient_number).toMatch(/^HU-\d{4}-\d{5}$/);
    expect(student.identifiers[0].identifier_type).toBe('STUDENT_ID');

    const community = store.registerPatient(receptionist, {
      patient_type: 'COMMUNITY',
      full_name: 'Test Community One',
      identifier_value: 'COMM-2026-500',
      sex: 'FEMALE',
    });
    expect(community.patient_type).toBe('COMMUNITY');
    expect(community.card_color).toBe('BLUE');
    expect(community.identifiers[0].identifier_type).toBe('COMMUNITY_CARD');

    // Duplicate Student ID rejection
    expect(() =>
      store.registerPatient(receptionist, {
        patient_type: 'STUDENT',
        full_name: 'Duplicate Student',
        identifier_value: 'UGPR/9901/17',
      })
    ).toThrow(/DUPLICATE_IDENTIFIER/);
  });

  it('AT-03 & AT-04: searches using patient number and links multiple visits to same patient', () => {
    const found = store.searchPatients(receptionist, 'HU-2026-00001');
    expect(found).toHaveLength(1);
    expect(found[0].patient_id).toBe('pat-001');

    const secondVisit = store.createVisit(receptionist, {
      patient_id: 'pat-001',
      visit_type: 'FOLLOW_UP',
      priority: 'ROUTINE',
    });
    expect(secondVisit.patient_id).toBe('pat-001');

    const profile = store.getPatientProfile(doctor, 'pat-001');
    expect(profile.visits.length).toBeGreaterThanOrEqual(2);
  });

  it('AT-05, AT-06, AT-07: end-to-end clinical workflow (visit -> triage -> OPD consult -> lab -> ultrasound -> prescription -> dispensing)', () => {
    const patient = store.registerPatient(receptionist, {
      patient_type: 'STUDENT',
      full_name: 'Workflow Student',
      identifier_value: 'UGPR/8801/17',
    });
    const visit = store.createVisit(receptionist, {
      patient_id: patient.patient_id,
      visit_type: 'OPD',
      priority: 'URGENT',
    });

    const triage = store.recordTriage(nurse, {
      visit_id: visit.visit_id,
      chief_complaint: 'High fever and cough',
      temperature_c: 38.9,
      blood_pressure: '115/75',
      pulse_bpm: 98,
      spo2: 96,
      urgency: 'URGENT',
      destination: 'OPD',
    });
    expect(triage.destination).toBe('OPD');

    const consult = store.createConsultation(doctor, {
      visit_id: visit.visit_id,
      department: 'OPD',
      diagnosis: 'Community-acquired pneumonia suspect',
      treatment_plan: 'CBC, Chest ultrasound, Amoxicillin',
      is_finalized: true,
    });

    const labOrder = store.createLabOrder(doctor, {
      consultation_id: consult.consult_id,
      requested_test: 'Complete Blood Count',
    });
    store.updateLabOrderStatus(labTech, labOrder.lab_order_id, 'PROCESSING');
    const labResult = store.enterLabResult(labTech, labOrder.lab_order_id, {
      result: 'WBC 14.2 x10^9/L',
      reference_range: '4.0-11.0',
    });
    expect(labResult.review_status).toBe('PENDING_REVIEW');
    store.reviewLabResult(doctor, labOrder.lab_order_id);

    const usOrder = store.createUltrasoundOrder(doctor, {
      consultation_id: consult.consult_id,
      scan_type: 'Thoracic Ultrasound',
    });
    const usReport = store.enterUltrasoundReport(usStaff, usOrder.ultrasound_order_id, {
      findings: 'Small right basal consolidation',
      impression: 'Consistent with pneumonia',
    });
    expect(usReport.findings).toContain('consolidation');

    const meds = store.listMedicines(doctor);
    const amox = meds.find((m) => m.name === 'Amoxicillin');
    const initialStock = amox.stock_quantity;

    const rx = store.createPrescription(doctor, {
      consultation_id: consult.consult_id,
      items: [
        {
          medicine_id: amox.medicine_id,
          dose: '500 mg',
          frequency: 'TID',
          duration: '7 days',
          quantity: 21,
        },
      ],
    });
    expect(rx.status).toBe('PENDING');

    store.dispensePrescriptionItem(pharmacist, {
      prescription_item_id: rx.items[0].prescription_item_id,
      quantity_dispensed: 21,
      instructions_given: 'Take every 8 hours for 7 days.',
    });

    const updatedRx = store.listPrescriptions(pharmacist).find((p) => p.prescription_id === rx.prescription_id);
    expect(updatedRx.status).toBe('DISPENSED');
    const updatedAmox = store.listMedicines(pharmacist).find((m) => m.medicine_id === amox.medicine_id);
    expect(updatedAmox.stock_quantity).toBe(initialStock - 21);
  });

  it('AT-08: enforces strict RLS isolation on restricted counseling and HIV counseling records', () => {
    // Unauthorized roles must be rejected
    expect(() => store.listCounselingRecords(receptionist)).toThrow(/RLS_ACCESS_DENIED/);
    expect(() => store.listCounselingRecords(labTech)).toThrow(/RLS_ACCESS_DENIED/);
    expect(() => store.listCounselingRecords(pharmacist)).toThrow(/RLS_ACCESS_DENIED/);
    expect(() => store.listCounselingRecords(admin)).toThrow(/RLS_ACCESS_DENIED/);
    expect(() => store.listCounselingRecords(manager)).toThrow(/RLS_ACCESS_DENIED/);

    // General Counselor can read general counseling but NOT HIV_COUNSELING
    const counselorVisible = store.listCounselingRecords(counselor);
    expect(counselorVisible.some((r) => r.service_type === 'GUIDANCE')).toBe(true);
    expect(counselorVisible.some((r) => r.service_type === 'HIV_COUNSELING')).toBe(false);
    expect(() =>
      store.createCounselingRecord(counselor, {
        visit_id: 'vis-003',
        service_type: 'HIV_COUNSELING',
        restricted_notes: 'Attempt unauthorized HIV note',
      })
    ).toThrow(/RLS_ACCESS_DENIED/);

    // HIV Counselor can read and write HIV_COUNSELING
    const hivVisible = store.listCounselingRecords(hivCounselor);
    expect(hivVisible.some((r) => r.service_type === 'HIV_COUNSELING')).toBe(true);

    // Receptionist viewing patient profile cannot see counseling records
    const recProfile = store.getPatientProfile(receptionist, 'pat-003');
    expect(recProfile.counseling).toHaveLength(0);
  });

  it('AT-09: deactivating a staff account immediately blocks protected module access', () => {
    store.setStaffActiveStatus(admin, receptionist.user_id, false);
    const updatedRec = store.getStaffById(receptionist.user_id);
    expect(updatedRec.is_active).toBe(false);
    expect(() => store.searchPatients(updatedRec, '')).toThrow(/RLS_ACCESS_DENIED/);
    expect(() => store.authenticateByEmail(receptionist.email)).toThrow(/ACCOUNT_DEACTIVATED/);
  });

  it('AT-10: management report returns strictly aggregate operational metrics without clinical or HIV leakage', () => {
    const report = store.getOperationalReport(manager);
    expect(report.totalPatients).toBe(3);
    expect(report.studentPatients).toBe(2);
    expect(report.communityPatients).toBe(1);
    expect(typeof report.totalCounselingSessions).toBe('number');
    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain('Confidential pre-test');
    expect(serialized).not.toContain('Synthetic Student A');
  });

  it('Business Rules: Emergency Bypass, Inpatient Admission/Discharge, and Audited Amendments', () => {
    const bypass = store.createEmergencyBypassEncounter(nurse, {
      temporaryName: 'Unconscious Road Trauma Case',
      patientType: 'COMMUNITY',
      chiefComplaint: 'Severe trauma — immediate stabilization',
    });
    expect(bypass.patient.is_emergency_provisional).toBe(true);
    expect(bypass.visit.is_emergency_bypass).toBe(true);

    const consult = store.createConsultation(doctor, {
      visit_id: bypass.visit.visit_id,
      department: 'EMERGENCY',
      diagnosis: 'Acute head trauma',
      is_finalized: true,
    });

    // Finalized consultation cannot be silently overwritten without a reason
    expect(() =>
      store.amendConsultation(doctor, consult.consult_id, { diagnosis: 'Mild concussion' }, '')
    ).toThrow(/AUDIT_RULE/);

    const amended = store.amendConsultation(
      doctor,
      consult.consult_id,
      { diagnosis: 'Moderate concussion with laceration' },
      'Updated after imaging evaluation'
    );
    expect(amended.diagnosis).toBe('Moderate concussion with laceration');

    // Inpatient admission & discharge
    const adm = store.admitPatient(doctor, {
      patient_id: bypass.patient.patient_id,
      visit_id: bypass.visit.visit_id,
      ward_or_bed: 'Emergency Ward - Bed 01',
      reason: '24-hour neuro observation',
    });
    expect(adm.status).toBe('ADMITTED');

    const discharged = store.dischargePatient(doctor, adm.admission_id, {
      discharge_summary: 'Neurologically stable after 24h observation.',
    });
    expect(discharged.status).toBe('DISCHARGED');
  });

  it('UI Integration: renders LoginPage and signs into Dashboard with role-filtered navigation', async () => {
    window.localStorage.clear();
    render(
      <ThemeProvider initialTheme="light">
        <LanguageProvider initialLanguage="en">
          <MemoryRouter initialEntries={['/login']}>
            <AuthProvider store={store}>
              <AppRoutes />
            </AuthProvider>
          </MemoryRouter>
        </LanguageProvider>
      </ThemeProvider>
    );

    expect(screen.getByText(/Staff Sign In/i)).toBeInTheDocument();
    expect(screen.getByText('doctor@haramaya-health.demo')).toBeInTheDocument();

    fireEvent.click(screen.getByText('doctor@haramaya-health.demo'));
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(/Welcome, Dr\. Samuel Girma/i)).toBeInTheDocument();
    expect(screen.getByText(/OPD & Consultations/i)).toBeInTheDocument();
    expect(screen.queryByText(/Admin & Audit/i)).not.toBeInTheDocument();
  });

  it('Preferences: toggles Light/Dark mode and switches between English, Amharic, and Afan Oromo', () => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');

    render(
      <ThemeProvider initialTheme="light">
        <LanguageProvider initialLanguage="en">
          <MemoryRouter initialEntries={['/login']}>
            <AuthProvider store={store}>
              <AppRoutes />
            </AuthProvider>
          </MemoryRouter>
        </LanguageProvider>
      </ThemeProvider>
    );

    // Light -> Dark toggle
    const darkToggle = screen.getByRole('button', { name: /Switch to dark mode/i });
    fireEvent.click(darkToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('hsims_theme_v1')).toBe('dark');

    // Dark -> Light toggle
    const lightToggle = screen.getByRole('button', { name: /Switch to light mode/i });
    fireEvent.click(lightToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('hsims_theme_v1')).toBe('light');

    // Language switch: English -> Amharic -> Afan Oromo
    const langSelect = screen.getByRole('combobox');
    fireEvent.change(langSelect, { target: { value: 'am' } });
    expect(screen.getByText('የሰራተኛ መግቢያ')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('am');
    expect(window.localStorage.getItem('hsims_lang_v1')).toBe('am');

    fireEvent.change(langSelect, { target: { value: 'om' } });
    expect(screen.getByText('Seensa Hojjetaa')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('om');
    expect(window.localStorage.getItem('hsims_lang_v1')).toBe('om');
  });
});
