import { ROLES } from '../utils/constants';

/**
 * Strictly synthetic, de-identified test fixtures for development & demonstration
 * per Section 11.4 (Privacy by Design). No real patient records are included.
 */
export function createInitialSeedData() {
  const staff = [
    {
      user_id: 'staff-admin-01',
      full_name: 'Dawit Tadesse (System Admin)',
      email: 'admin@haramaya-health.demo',
      department: 'IT & Administration',
      is_active: true,
      roles: [ROLES.ADMINISTRATOR],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-rec-01',
      full_name: 'Hanna Bekele (Card Clerk)',
      email: 'reception@haramaya-health.demo',
      department: 'Card Room & Reception',
      is_active: true,
      roles: [ROLES.RECEPTIONIST],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-nurse-01',
      full_name: 'Sr. Meron Alemu (Triage Nurse)',
      email: 'triage@haramaya-health.demo',
      department: 'Triage & Emergency',
      is_active: true,
      roles: [ROLES.NURSE],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-doc-01',
      full_name: 'Dr. Samuel Girma (Clinician)',
      email: 'doctor@haramaya-health.demo',
      department: 'OPD & Emergency',
      is_active: true,
      roles: [ROLES.DOCTOR],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-lab-01',
      full_name: 'Yohannes Kebede (Lab Tech)',
      email: 'lab@haramaya-health.demo',
      department: 'Clinical Laboratory',
      is_active: true,
      roles: [ROLES.LAB_TECH],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-us-01',
      full_name: 'Tigist Hailu (Ultrasound)',
      email: 'ultrasound@haramaya-health.demo',
      department: 'Diagnostic Imaging',
      is_active: true,
      roles: [ROLES.ULTRASOUND_STAFF],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-pharm-01',
      full_name: 'Biniyam Tesfaye (Pharmacist)',
      email: 'pharmacy@haramaya-health.demo',
      department: 'Dispensary & Pharmacy',
      is_active: true,
      roles: [ROLES.PHARMACIST],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-cns-01',
      full_name: 'Selamawit Desta (Counselor)',
      email: 'counselor@haramaya-health.demo',
      department: 'Guidance & Counseling',
      is_active: true,
      roles: [ROLES.COUNSELOR],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-hiv-01',
      full_name: 'Chaltu Gemechu (HIV Counselor)',
      email: 'hiv.counselor@haramaya-health.demo',
      department: 'Confidential VCT / HIV Unit',
      is_active: true,
      roles: [ROLES.HIV_COUNSELOR],
      created_at: '2026-09-01T08:00:00.000Z',
    },
    {
      user_id: 'staff-mgr-01',
      full_name: 'Ato Bekele Worku (Center Manager)',
      email: 'manager@haramaya-health.demo',
      department: 'Health Center Management',
      is_active: true,
      roles: [ROLES.MANAGER],
      created_at: '2026-09-01T08:00:00.000Z',
    },
  ];

  const patients = [
    {
      patient_id: 'pat-001',
      patient_number: 'HU-2026-00001',
      patient_type: 'STUDENT',
      card_color: 'RED',
      full_name: 'Synthetic Student A',
      date_of_birth: '2003-04-12',
      sex: 'MALE',
      phone_number: '+251911000101',
      address: 'Main Campus Dormitory Block 4',
      is_emergency_provisional: false,
      created_by: 'staff-rec-01',
      created_at: '2026-12-09T08:15:00.000Z',
      updated_at: '2026-12-09T08:15:00.000Z',
    },
    {
      patient_id: 'pat-002',
      patient_number: 'HU-2026-00002',
      patient_type: 'COMMUNITY',
      card_color: 'BLUE',
      full_name: 'Synthetic Community Patient B',
      date_of_birth: '1988-11-23',
      sex: 'FEMALE',
      phone_number: '+251911000202',
      address: 'Bate Kebele, Haramaya',
      is_emergency_provisional: false,
      created_by: 'staff-rec-01',
      created_at: '2026-12-09T09:10:00.000Z',
      updated_at: '2026-12-09T09:10:00.000Z',
    },
    {
      patient_id: 'pat-003',
      patient_number: 'HU-2026-00003',
      patient_type: 'STUDENT',
      card_color: 'RED',
      full_name: 'Synthetic Student C',
      date_of_birth: '2004-02-19',
      sex: 'FEMALE',
      phone_number: '+251911000303',
      address: 'Female Dormitory Block 2',
      is_emergency_provisional: false,
      created_by: 'staff-rec-01',
      created_at: '2026-12-10T10:00:00.000Z',
      updated_at: '2026-12-10T10:00:00.000Z',
    },
  ];

  const patient_identifiers = [
    {
      identifier_id: 'ident-001',
      patient_id: 'pat-001',
      identifier_type: 'STUDENT_ID',
      identifier_value: 'UGPR/1001/17',
      created_at: '2026-12-09T08:15:00.000Z',
    },
    {
      identifier_id: 'ident-002',
      patient_id: 'pat-002',
      identifier_type: 'COMMUNITY_CARD',
      identifier_value: 'COMM-2026-089',
      created_at: '2026-12-09T09:10:00.000Z',
    },
    {
      identifier_id: 'ident-003',
      patient_id: 'pat-003',
      identifier_type: 'STUDENT_ID',
      identifier_value: 'UGPR/1045/17',
      created_at: '2026-12-10T10:00:00.000Z',
    },
  ];

  const visits = [
    {
      visit_id: 'vis-001',
      patient_id: 'pat-001',
      visit_date: '2026-12-11T08:30:00.000Z',
      visit_type: 'OPD',
      priority: 'URGENT',
      status: 'IN_PROGRESS',
      is_emergency_bypass: false,
      outcome: null,
      created_by: 'staff-rec-01',
      closed_at: null,
    },
    {
      visit_id: 'vis-002',
      patient_id: 'pat-002',
      visit_date: '2026-12-11T09:00:00.000Z',
      visit_type: 'OPD',
      priority: 'ROUTINE',
      status: 'IN_PROGRESS',
      is_emergency_bypass: false,
      outcome: null,
      created_by: 'staff-rec-01',
      closed_at: null,
    },
    {
      visit_id: 'vis-003',
      patient_id: 'pat-003',
      visit_date: '2026-12-11T09:45:00.000Z',
      visit_type: 'COUNSELING',
      priority: 'ROUTINE',
      status: 'OPEN',
      is_emergency_bypass: false,
      outcome: null,
      created_by: 'staff-rec-01',
      closed_at: null,
    },
  ];

  const triage_records = [
    {
      triage_id: 'tri-001',
      visit_id: 'vis-001',
      chief_complaint: 'High-grade fever, chills, and headache for 2 days',
      temperature_c: 39.1,
      blood_pressure: '112/74',
      pulse_bpm: 102,
      respiratory_rate: 20,
      spo2: 97,
      weight_kg: 64.5,
      urgency: 'URGENT',
      assessment: 'Febrile illness — priority OPD evaluation and malaria/CBC screen.',
      destination: 'OPD',
      recorded_by: 'staff-nurse-01',
      recorded_at: '2026-12-11T08:40:00.000Z',
    },
    {
      triage_id: 'tri-002',
      visit_id: 'vis-002',
      chief_complaint: 'Right upper quadrant abdominal discomfort',
      temperature_c: 36.8,
      blood_pressure: '124/80',
      pulse_bpm: 78,
      respiratory_rate: 17,
      spo2: 99,
      weight_kg: 61.0,
      urgency: 'LESS_URGENT',
      assessment: 'Stable vitals; routed to OPD for evaluation and possible abdominal ultrasound.',
      destination: 'OPD',
      recorded_by: 'staff-nurse-01',
      recorded_at: '2026-12-11T09:15:00.000Z',
    },
  ];

  const consultations = [
    {
      consult_id: 'con-001',
      visit_id: 'vis-001',
      clinician_id: 'staff-doc-01',
      department: 'OPD',
      history: '2-day history of intermittent fever, rigors, and myalgia.',
      symptoms: 'Fever, headache, mild nausea.',
      examination: 'Febrile (39.1°C), no neck stiffness, abdomen soft non-tender.',
      diagnosis: 'Acute febrile illness — rule out malaria',
      treatment_plan: 'Order blood film / RDT and CBC; start symptomatic antipyretic pending result.',
      interventions: 'Oral hydration advised.',
      disposition: 'Awaiting lab results',
      follow_up: 'Review same day with lab report.',
      is_finalized: false,
      finalized_at: null,
      created_at: '2026-12-11T08:55:00.000Z',
      updated_at: '2026-12-11T08:55:00.000Z',
    },
    {
      consult_id: 'con-002',
      visit_id: 'vis-002',
      clinician_id: 'staff-doc-01',
      department: 'OPD',
      history: 'Intermittent epigastric and RUQ pain after meals for 1 week.',
      symptoms: 'Post-prandial bloating and mild RUQ tenderness.',
      examination: 'Mild RUQ tenderness, Murphy sign negative.',
      diagnosis: 'Suspected biliary colic / gastritis',
      treatment_plan: 'Abdominal ultrasound ordered; prescribe PPI.',
      interventions: 'Dietary guidance provided.',
      disposition: 'Imaging & outpatient pharmacy',
      follow_up: 'Return after ultrasound report.',
      is_finalized: true,
      finalized_at: '2026-12-11T09:35:00.000Z',
      created_at: '2026-12-11T09:25:00.000Z',
      updated_at: '2026-12-11T09:35:00.000Z',
    },
  ];

  const clinical_amendments = [];

  const lab_orders = [
    {
      lab_order_id: 'labo-001',
      consultation_id: 'con-001',
      requested_test: 'Blood Film for Malaria (BF) & CBC',
      clinical_notes: 'Febrile student; urgent rule-out.',
      request_date: '2026-12-11T08:58:00.000Z',
      status: 'REQUESTED',
      requester_id: 'staff-doc-01',
    },
  ];

  const lab_results = [];

  const ultrasound_orders = [
    {
      ultrasound_order_id: 'uso-001',
      consultation_id: 'con-002',
      scan_type: 'Abdominal Ultrasound (Hepatobiliary)',
      request_details: 'Evaluate gallbladder wall, stones, and biliary tree.',
      appointment_date: '2026-12-11T11:00:00.000Z',
      status: 'SCHEDULED',
      requester_id: 'staff-doc-01',
      created_at: '2026-12-11T09:30:00.000Z',
    },
  ];

  const ultrasound_reports = [];

  const medicines = [
    { medicine_id: 'med-001', name: 'Amoxicillin', strength: '500 mg', form: 'Capsule', stock_quantity: 420, reorder_level: 100 },
    { medicine_id: 'med-002', name: 'Paracetamol', strength: '500 mg', form: 'Tablet', stock_quantity: 850, reorder_level: 200 },
    { medicine_id: 'med-003', name: 'Artemether / Lumefantrine', strength: '20 mg / 120 mg', form: 'Tablet', stock_quantity: 180, reorder_level: 60 },
    { medicine_id: 'med-004', name: 'Omeprazole', strength: '20 mg', form: 'Capsule', stock_quantity: 210, reorder_level: 50 },
    { medicine_id: 'med-005', name: 'Oral Rehydration Salts (ORS)', strength: '20.5 g', form: 'Sachet', stock_quantity: 300, reorder_level: 80 },
    { medicine_id: 'med-006', name: 'Ciprofloxacin', strength: '500 mg', form: 'Tablet', stock_quantity: 140, reorder_level: 50 },
    { medicine_id: 'med-007', name: 'Ceftriaxone', strength: '1 g', form: 'Injection', stock_quantity: 24, reorder_level: 30 },
  ];

  const prescriptions = [
    {
      prescription_id: 'rx-001',
      consultation_id: 'con-002',
      prescriber_id: 'staff-doc-01',
      prescribed_date: '2026-12-11T09:35:00.000Z',
      status: 'PENDING',
      notes: 'Take before breakfast.',
    },
  ];

  const prescription_items = [
    {
      prescription_item_id: 'rxi-001',
      prescription_id: 'rx-001',
      medicine_id: 'med-004',
      dose: '20 mg',
      frequency: 'Once daily',
      duration: '14 days',
      quantity: 14,
      instructions: 'Take 30 minutes before morning meal.',
    },
  ];

  const dispensing_records = [];

  const admissions = [
    {
      admission_id: 'adm-001',
      patient_id: 'pat-001',
      visit_id: 'vis-001',
      admission_date: '2026-12-09T14:00:00.000Z',
      reason: 'Short observation for dehydration (prior historical episode)',
      ward_or_bed: 'Observation Ward - Bed 03',
      care_notes: 'IV fluids completed; stabilized.',
      discharge_date: '2026-12-09T20:00:00.000Z',
      discharge_summary: 'Discharged in stable condition with oral hydration advice.',
      status: 'DISCHARGED',
      admitted_by: 'staff-doc-01',
      discharged_by: 'staff-doc-01',
    },
  ];

  const counseling_records = [
    {
      counsel_id: 'cns-001',
      visit_id: 'vis-003',
      service_type: 'GUIDANCE',
      is_hiv_restricted: false,
      counselor_id: 'staff-cns-01',
      attendance_status: 'ATTENDED',
      restricted_notes: 'Academic stress and sleep hygiene guidance session conducted. Follow-up in 2 weeks.',
      follow_up_plan: 'Schedule check-in in 14 days.',
      created_at: '2026-12-11T10:00:00.000Z',
      updated_at: '2026-12-11T10:00:00.000Z',
    },
    {
      counsel_id: 'cns-002',
      visit_id: 'vis-003',
      service_type: 'HIV_COUNSELING',
      is_hiv_restricted: true,
      counselor_id: 'staff-hiv-01',
      attendance_status: 'ATTENDED',
      restricted_notes: 'Confidential pre-test & risk-reduction counseling completed under strict VCT protocol.',
      follow_up_plan: 'Confidential follow-up with HIV Counselor only.',
      created_at: '2026-12-11T10:15:00.000Z',
      updated_at: '2026-12-11T10:15:00.000Z',
    },
  ];

  const audit_logs = [
    {
      audit_id: 'aud-001',
      actor_id: 'staff-rec-01',
      action: 'REGISTER_PATIENT',
      table_name: 'patients',
      record_id: 'pat-001',
      timestamp: '2026-12-09T08:15:00.000Z',
      safe_metadata: { patient_number: 'HU-2026-00001', patient_type: 'STUDENT', card_color: 'RED' },
    },
    {
      audit_id: 'aud-002',
      actor_id: 'staff-doc-01',
      action: 'FINALIZE_CONSULTATION',
      table_name: 'consultations',
      record_id: 'con-002',
      timestamp: '2026-12-11T09:35:00.000Z',
      safe_metadata: { visit_id: 'vis-002', department: 'OPD' },
    },
  ];

  return {
    staff,
    patients,
    patient_identifiers,
    visits,
    triage_records,
    consultations,
    clinical_amendments,
    lab_orders,
    lab_results,
    ultrasound_orders,
    ultrasound_reports,
    medicines,
    prescriptions,
    prescription_items,
    dispensing_records,
    admissions,
    counseling_records,
    audit_logs,
  };
}
