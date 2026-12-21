import { createInitialSeedData } from './seedData';
import {
  assertPermission,
  canAccess,
  canReadCounselingRecord,
  canWriteCounselingType,
  isActiveUser,
} from './rbac';
import { getNextPatientNumber } from '../utils/patientNumber';
import {
  findPossibleDuplicates,
  validateConsultationInput,
  validateCounselingInput,
  validatePatientRegistration,
  validateTriageInput,
} from '../utils/validation';
import { PATIENT_TYPES, ROLES } from '../utils/constants';

const STORAGE_KEY = 'hsims_sandbox_db_v1';

function makeId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export class HsimsStore {
  constructor({ persist = true } = {}) {
    this.persist = persist;
    this.listeners = new Set();
    this.db = this._load();
  }

  _load() {
    if (this.persist && typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.staff)) {
            return parsed;
          }
        }
      } catch {
        // Fallback to clean seed data if storage is corrupted
      }
    }
    return createInitialSeedData();
  }

  _save() {
    if (this.persist && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db));
      } catch {
        // Ignore quota errors in sandbox
      }
    }
    for (const cb of this.listeners) cb(this.db);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  resetDemoData() {
    this.db = createInitialSeedData();
    this._save();
  }

  _logAudit(actor, action, tableName, recordId, safeMetadata = {}) {
    this.db.audit_logs.unshift({
      audit_id: makeId('aud'),
      actor_id: actor?.user_id || null,
      action,
      table_name: tableName,
      record_id: recordId || null,
      timestamp: new Date().toISOString(),
      safe_metadata: safeMetadata,
    });
  }

  // ---------------------------------------------------------------------------
  // Staff & Auth Helpers
  // ---------------------------------------------------------------------------
  listDemoStaffDirectory() {
    return this.db.staff.map((s) => ({
      user_id: s.user_id,
      full_name: s.full_name,
      email: s.email,
      department: s.department,
      is_active: s.is_active,
      roles: [...s.roles],
    }));
  }

  getStaffById(userId) {
    return this.db.staff.find((s) => s.user_id === userId) || null;
  }

  authenticateByEmail(email) {
    const staff = this.db.staff.find(
      (s) => s.email.toLowerCase() === (email || '').trim().toLowerCase()
    );
    if (!staff) {
      throw new Error('Invalid staff credentials.');
    }
    if (!staff.is_active) {
      throw new Error('ACCOUNT_DEACTIVATED: This staff account has been deactivated by an administrator.');
    }
    this._logAudit(staff, 'STAFF_LOGIN', 'profiles', staff.user_id, { roles: staff.roles });
    this._save();
    return staff;
  }

  // ---------------------------------------------------------------------------
  // Patients (Search, Duplicate Check, Registration, Emergency Provisional)
  // ---------------------------------------------------------------------------
  searchPatients(actor, searchTerm = '') {
    assertPermission(actor, 'VIEW_PATIENTS');
    const q = searchTerm.trim().toLowerCase();

    const enriched = this.db.patients.map((p) => {
      const identifiers = this.db.patient_identifiers.filter((i) => i.patient_id === p.patient_id);
      return { ...p, identifiers };
    });

    if (!q) return enriched;

    return enriched.filter((p) => {
      if (p.patient_number.toLowerCase().includes(q)) return true;
      if (p.full_name.toLowerCase().includes(q)) return true;
      if ((p.phone_number || '').toLowerCase().includes(q)) return true;
      return p.identifiers.some((ident) => ident.identifier_value.toLowerCase().includes(q));
    });
  }

  checkDuplicates(actor, queryInput) {
    assertPermission(actor, 'VIEW_PATIENTS');
    return findPossibleDuplicates(this.db.patients, this.db.patient_identifiers, queryInput);
  }

  registerPatient(actor, input) {
    assertPermission(actor, 'REGISTER_PATIENT');

    const { isValid, errors } = validatePatientRegistration(input);
    if (!isValid) {
      const firstErr = Object.values(errors)[0];
      throw new Error(`VALIDATION_ERROR: ${firstErr}`);
    }

    const typeMeta = PATIENT_TYPES[input.patient_type];
    const trimmedIdent = (input.identifier_value || '').trim();

    if (trimmedIdent) {
      const duplicateIdent = this.db.patient_identifiers.find(
        (i) =>
          i.identifier_type === typeMeta.identifierType &&
          i.identifier_value.trim().toLowerCase() === trimmedIdent.toLowerCase()
      );
      if (duplicateIdent) {
        throw new Error(
          `DUPLICATE_IDENTIFIER: ${typeMeta.identifierLabel} "${trimmedIdent}" is already registered.`
        );
      }
    }

    const patientNumber = getNextPatientNumber(this.db.patients.map((p) => p.patient_number));
    const now = new Date().toISOString();
    const patient = {
      patient_id: makeId('pat'),
      patient_number: patientNumber,
      patient_type: typeMeta.code,
      card_color: typeMeta.cardColor,
      full_name: input.full_name.trim(),
      date_of_birth: input.date_of_birth || null,
      sex: input.sex || 'UNKNOWN',
      phone_number: (input.phone_number || '').trim() || null,
      address: (input.address || '').trim() || null,
      is_emergency_provisional: Boolean(input.is_emergency_provisional),
      created_by: actor.user_id,
      created_at: now,
      updated_at: now,
    };

    this.db.patients.unshift(patient);

    const createdIdentifiers = [];
    if (trimmedIdent) {
      const identRecord = {
        identifier_id: makeId('ident'),
        patient_id: patient.patient_id,
        identifier_type: typeMeta.identifierType,
        identifier_value: trimmedIdent,
        created_at: now,
      };
      this.db.patient_identifiers.push(identRecord);
      createdIdentifiers.push(identRecord);
    }

    this._logAudit(actor, 'REGISTER_PATIENT', 'patients', patient.patient_id, {
      patient_number: patient.patient_number,
      patient_type: patient.patient_type,
      card_color: patient.card_color,
      is_emergency_provisional: patient.is_emergency_provisional,
    });
    this._save();

    return { ...patient, identifiers: createdIdentifiers };
  }

  updatePatientDemographics(actor, patientId, updates) {
    assertPermission(actor, 'UPDATE_PATIENT_DEMOGRAPHICS');
    const patient = this.db.patients.find((p) => p.patient_id === patientId);
    if (!patient) throw new Error('Patient record not found.');

    if (updates.identifier_value && updates.identifier_value.trim()) {
      const identType = PATIENT_TYPES[patient.patient_type].identifierType;
      const val = updates.identifier_value.trim();
      const conflict = this.db.patient_identifiers.find(
        (i) =>
          i.identifier_type === identType &&
          i.identifier_value.toLowerCase() === val.toLowerCase() &&
          i.patient_id !== patientId
      );
      if (conflict) {
        throw new Error(`DUPLICATE_IDENTIFIER: ${identType} "${val}" belongs to another patient.`);
      }
      const existingIdent = this.db.patient_identifiers.find(
        (i) => i.patient_id === patientId && i.identifier_type === identType
      );
      if (existingIdent) {
        existingIdent.identifier_value = val;
      } else {
        this.db.patient_identifiers.push({
          identifier_id: makeId('ident'),
          patient_id: patientId,
          identifier_type: identType,
          identifier_value: val,
          created_at: new Date().toISOString(),
        });
      }
    }

    if (updates.full_name?.trim()) patient.full_name = updates.full_name.trim();
    if (updates.date_of_birth !== undefined) patient.date_of_birth = updates.date_of_birth || null;
    if (updates.sex) patient.sex = updates.sex;
    if (updates.phone_number !== undefined) patient.phone_number = updates.phone_number?.trim() || null;
    if (updates.address !== undefined) patient.address = updates.address?.trim() || null;
    if (updates.is_emergency_provisional !== undefined) {
      patient.is_emergency_provisional = Boolean(updates.is_emergency_provisional);
    }
    patient.updated_at = new Date().toISOString();

    this._logAudit(actor, 'UPDATE_PATIENT_DEMOGRAPHICS', 'patients', patientId, {
      patient_number: patient.patient_number,
      completed_provisional: updates.is_emergency_provisional === false,
    });
    this._save();
    return this.getPatientProfile(actor, patientId);
  }

  getPatientProfile(actor, patientId) {
    assertPermission(actor, 'VIEW_PATIENTS');
    const patient = this.db.patients.find((p) => p.patient_id === patientId);
    if (!patient) return null;

    const identifiers = this.db.patient_identifiers.filter((i) => i.patient_id === patientId);
    const visits = this.db.visits
      .filter((v) => v.patient_id === patientId)
      .sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date));
    const visitIds = new Set(visits.map((v) => v.visit_id));

    const triage = canAccess(actor, 'VIEW_TRIAGE')
      ? this.db.triage_records.filter((t) => visitIds.has(t.visit_id))
      : [];

    const consultations = canAccess(actor, 'VIEW_CONSULTATIONS')
      ? this.db.consultations.filter((c) => visitIds.has(c.visit_id))
      : [];
    const consultIds = new Set(this.db.consultations.filter((c) => visitIds.has(c.visit_id)).map((c) => c.consult_id));

    const labOrders = canAccess(actor, 'VIEW_LAB')
      ? this.db.lab_orders
          .filter((o) => consultIds.has(o.consultation_id))
          .map((o) => ({
            ...o,
            result: this.db.lab_results.find((r) => r.lab_order_id === o.lab_order_id) || null,
          }))
      : [];

    const ultrasoundOrders = canAccess(actor, 'VIEW_ULTRASOUND')
      ? this.db.ultrasound_orders
          .filter((o) => consultIds.has(o.consultation_id))
          .map((o) => ({
            ...o,
            report: this.db.ultrasound_reports.find((r) => r.ultrasound_order_id === o.ultrasound_order_id) || null,
          }))
      : [];

    const prescriptions = canAccess(actor, 'VIEW_PHARMACY')
      ? this.db.prescriptions
          .filter((rx) => consultIds.has(rx.consultation_id))
          .map((rx) => ({
            ...rx,
            items: this.db.prescription_items
              .filter((it) => it.prescription_id === rx.prescription_id)
              .map((it) => ({
                ...it,
                medicine: this.db.medicines.find((m) => m.medicine_id === it.medicine_id) || null,
                dispensings: this.db.dispensing_records.filter((d) => d.prescription_item_id === it.prescription_item_id),
              })),
          }))
      : [];

    const admissions = canAccess(actor, 'VIEW_INPATIENT')
      ? this.db.admissions.filter((a) => a.patient_id === patientId)
      : [];

    // Restricted counseling records strictly filtered by RLS policy
    const counseling = this.db.counseling_records.filter(
      (c) => visitIds.has(c.visit_id) && canReadCounselingRecord(actor, c)
    );

    return {
      patient: { ...patient, identifiers },
      visits,
      triage,
      consultations,
      labOrders,
      ultrasoundOrders,
      prescriptions,
      admissions,
      counseling,
    };
  }

  // ---------------------------------------------------------------------------
  // Visits & Emergency Bypass
  // ---------------------------------------------------------------------------
  listVisits(actor) {
    assertPermission(actor, 'VIEW_VISITS');
    return this.db.visits
      .map((v) => ({
        ...v,
        patient: this.db.patients.find((p) => p.patient_id === v.patient_id) || null,
        triage: canAccess(actor, 'VIEW_TRIAGE')
          ? this.db.triage_records.find((t) => t.visit_id === v.visit_id) || null
          : null,
      }))
      .sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date));
  }

  createVisit(actor, input) {
    assertPermission(actor, 'CREATE_VISIT');
    const patient = this.db.patients.find((p) => p.patient_id === input.patient_id);
    if (!patient) throw new Error('VALIDATION_ERROR: Valid patient is required to open a visit.');

    const visit = {
      visit_id: makeId('vis'),
      patient_id: patient.patient_id,
      visit_date: new Date().toISOString(),
      visit_type: input.visit_type || 'OPD',
      priority: input.priority || 'ROUTINE',
      status: 'OPEN',
      is_emergency_bypass: Boolean(input.is_emergency_bypass),
      outcome: null,
      created_by: actor.user_id,
      closed_at: null,
    };

    this.db.visits.unshift(visit);
    this._logAudit(actor, 'CREATE_VISIT', 'visits', visit.visit_id, {
      patient_id: patient.patient_id,
      visit_type: visit.visit_type,
      is_emergency_bypass: visit.is_emergency_bypass,
    });
    this._save();
    return visit;
  }

  createEmergencyBypassEncounter(actor, { temporaryName, patientType = 'STUDENT', chiefComplaint }) {
    assertPermission(actor, 'CREATE_VISIT');
    const provisionalPatient = this.registerPatient(actor, {
      full_name: temporaryName?.trim() || 'Unidentified Emergency Patient',
      patient_type: patientType,
      is_emergency_provisional: true,
      sex: 'UNKNOWN',
    });

    const visit = this.createVisit(actor, {
      patient_id: provisionalPatient.patient_id,
      visit_type: 'EMERGENCY',
      priority: 'EMERGENCY',
      is_emergency_bypass: true,
    });

    if (canAccess(actor, 'RECORD_TRIAGE') && chiefComplaint?.trim()) {
      this.recordTriage(actor, {
        visit_id: visit.visit_id,
        chief_complaint: chiefComplaint.trim(),
        urgency: 'EMERGENCY',
        destination: 'EMERGENCY',
        assessment: 'Emergency bypass intake: immediate clinical stabilization prioritized over card registration.',
      });
    }

    this._logAudit(actor, 'EMERGENCY_BYPASS_INTAKE', 'visits', visit.visit_id, {
      patient_number: provisionalPatient.patient_number,
    });
    this._save();
    return { patient: provisionalPatient, visit };
  }

  updateVisitStatus(actor, visitId, status, outcome = null) {
    assertPermission(actor, 'UPDATE_VISIT');
    const visit = this.db.visits.find((v) => v.visit_id === visitId);
    if (!visit) throw new Error('Visit not found.');

    visit.status = status;
    if (outcome !== null) visit.outcome = outcome;
    if (status === 'COMPLETED' || status === 'CANCELLED') {
      visit.closed_at = new Date().toISOString();
    }

    this._logAudit(actor, 'UPDATE_VISIT_STATUS', 'visits', visitId, { status });
    this._save();
    return visit;
  }

  // ---------------------------------------------------------------------------
  // Triage & Vital Signs
  // ---------------------------------------------------------------------------
  listTriageRecords(actor) {
    assertPermission(actor, 'VIEW_TRIAGE');
    return this.db.triage_records
      .map((t) => {
        const visit = this.db.visits.find((v) => v.visit_id === t.visit_id);
        const patient = visit ? this.db.patients.find((p) => p.patient_id === visit.patient_id) : null;
        return { ...t, visit, patient };
      })
      .sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  }

  recordTriage(actor, input) {
    assertPermission(actor, 'RECORD_TRIAGE');
    const { isValid, errors } = validateTriageInput(input);
    if (!isValid) throw new Error(`VALIDATION_ERROR: ${Object.values(errors)[0]}`);

    const visit = this.db.visits.find((v) => v.visit_id === input.visit_id);
    if (!visit) throw new Error('Visit not found.');

    const record = {
      triage_id: makeId('tri'),
      visit_id: visit.visit_id,
      chief_complaint: input.chief_complaint.trim(),
      temperature_c: input.temperature_c !== '' && input.temperature_c != null ? Number(input.temperature_c) : null,
      blood_pressure: input.blood_pressure?.trim() || null,
      pulse_bpm: input.pulse_bpm !== '' && input.pulse_bpm != null ? Number(input.pulse_bpm) : null,
      respiratory_rate: input.respiratory_rate !== '' && input.respiratory_rate != null ? Number(input.respiratory_rate) : null,
      spo2: input.spo2 !== '' && input.spo2 != null ? Number(input.spo2) : null,
      weight_kg: input.weight_kg !== '' && input.weight_kg != null ? Number(input.weight_kg) : null,
      urgency: input.urgency,
      assessment: input.assessment?.trim() || null,
      destination: input.destination,
      recorded_by: actor.user_id,
      recorded_at: new Date().toISOString(),
    };

    this.db.triage_records.unshift(record);
    visit.status = 'IN_PROGRESS';
    if (input.destination === 'EMERGENCY') {
      visit.visit_type = 'EMERGENCY';
      visit.priority = 'EMERGENCY';
    } else if (input.destination === 'COUNSELING') {
      visit.visit_type = 'COUNSELING';
    }

    this._logAudit(actor, 'RECORD_TRIAGE', 'triage_records', record.triage_id, {
      visit_id: visit.visit_id,
      urgency: record.urgency,
      destination: record.destination,
    });
    this._save();
    return record;
  }

  // ---------------------------------------------------------------------------
  // Consultations (OPD & Emergency) + Immutable Amendment Trail
  // ---------------------------------------------------------------------------
  listConsultations(actor) {
    assertPermission(actor, 'VIEW_CONSULTATIONS');
    return this.db.consultations
      .map((c) => {
        const visit = this.db.visits.find((v) => v.visit_id === c.visit_id);
        const patient = visit ? this.db.patients.find((p) => p.patient_id === visit.patient_id) : null;
        const amendments = this.db.clinical_amendments.filter((a) => a.record_id === c.consult_id);
        return { ...c, visit, patient, amendments };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  createConsultation(actor, input) {
    assertPermission(actor, 'WRITE_CONSULTATION');
    const { isValid, errors } = validateConsultationInput(input);
    if (!isValid) throw new Error(`VALIDATION_ERROR: ${Object.values(errors)[0]}`);

    const visit = this.db.visits.find((v) => v.visit_id === input.visit_id);
    if (!visit) throw new Error('Visit not found.');

    const now = new Date().toISOString();
    const consult = {
      consult_id: makeId('con'),
      visit_id: visit.visit_id,
      clinician_id: actor.user_id,
      department: input.department || (visit.visit_type === 'EMERGENCY' ? 'EMERGENCY' : 'OPD'),
      history: input.history?.trim() || '',
      symptoms: input.symptoms?.trim() || '',
      examination: input.examination?.trim() || '',
      diagnosis: input.diagnosis.trim(),
      treatment_plan: input.treatment_plan?.trim() || '',
      interventions: input.interventions?.trim() || '',
      disposition: input.disposition?.trim() || '',
      follow_up: input.follow_up?.trim() || '',
      is_finalized: Boolean(input.is_finalized),
      finalized_at: input.is_finalized ? now : null,
      created_at: now,
      updated_at: now,
    };

    this.db.consultations.unshift(consult);
    visit.status = 'IN_PROGRESS';

    this._logAudit(actor, 'CREATE_CONSULTATION', 'consultations', consult.consult_id, {
      visit_id: visit.visit_id,
      department: consult.department,
      is_finalized: consult.is_finalized,
    });
    this._save();
    return consult;
  }

  amendConsultation(actor, consultId, updates, reason) {
    assertPermission(actor, 'WRITE_CONSULTATION');
    const consult = this.db.consultations.find((c) => c.consult_id === consultId);
    if (!consult) throw new Error('Consultation not found.');

    if (consult.is_finalized && (!reason || !reason.trim())) {
      throw new Error('AUDIT_RULE: Corrections to a finalized consultation require a documented amendment reason.');
    }

    const prevSnapshot = {
      diagnosis: consult.diagnosis,
      treatment_plan: consult.treatment_plan,
      examination: consult.examination,
      follow_up: consult.follow_up,
    };

    if (updates.diagnosis?.trim()) consult.diagnosis = updates.diagnosis.trim();
    if (updates.treatment_plan !== undefined) consult.treatment_plan = updates.treatment_plan.trim();
    if (updates.examination !== undefined) consult.examination = updates.examination.trim();
    if (updates.follow_up !== undefined) consult.follow_up = updates.follow_up.trim();
    if (updates.is_finalized && !consult.is_finalized) {
      consult.is_finalized = true;
      consult.finalized_at = new Date().toISOString();
    }
    consult.updated_at = new Date().toISOString();

    if (reason && reason.trim()) {
      this.db.clinical_amendments.push({
        amendment_id: makeId('amd'),
        table_name: 'consultations',
        record_id: consultId,
        reason: reason.trim(),
        previous_snapshot: prevSnapshot,
        new_snapshot: {
          diagnosis: consult.diagnosis,
          treatment_plan: consult.treatment_plan,
          examination: consult.examination,
          follow_up: consult.follow_up,
        },
        amended_by: actor.user_id,
        amended_at: new Date().toISOString(),
      });
    }

    this._logAudit(actor, 'AMEND_CONSULTATION', 'consultations', consultId, {
      was_finalized: consult.is_finalized,
    });
    this._save();
    return consult;
  }

  // ---------------------------------------------------------------------------
  // Laboratory Requests & Results
  // ---------------------------------------------------------------------------
  listLabOrders(actor) {
    assertPermission(actor, 'VIEW_LAB');
    return this.db.lab_orders
      .map((o) => {
        const consult = this.db.consultations.find((c) => c.consult_id === o.consultation_id);
        const visit = consult ? this.db.visits.find((v) => v.visit_id === consult.visit_id) : null;
        const patient = visit ? this.db.patients.find((p) => p.patient_id === visit.patient_id) : null;
        const result = this.db.lab_results.find((r) => r.lab_order_id === o.lab_order_id) || null;
        return { ...o, consult, visit, patient, result };
      })
      .sort((a, b) => new Date(b.request_date) - new Date(a.request_date));
  }

  createLabOrder(actor, input) {
    assertPermission(actor, 'CREATE_LAB_ORDER');
    if (!input.consultation_id || !input.requested_test?.trim()) {
      throw new Error('VALIDATION_ERROR: Consultation and requested test name are required.');
    }
    const order = {
      lab_order_id: makeId('labo'),
      consultation_id: input.consultation_id,
      requested_test: input.requested_test.trim(),
      clinical_notes: input.clinical_notes?.trim() || '',
      request_date: new Date().toISOString(),
      status: 'REQUESTED',
      requester_id: actor.user_id,
    };
    this.db.lab_orders.unshift(order);
    this._logAudit(actor, 'CREATE_LAB_ORDER', 'lab_orders', order.lab_order_id, {
      consultation_id: order.consultation_id,
    });
    this._save();
    return order;
  }

  updateLabOrderStatus(actor, labOrderId, status) {
    assertPermission(actor, 'ENTER_LAB_RESULT');
    const order = this.db.lab_orders.find((o) => o.lab_order_id === labOrderId);
    if (!order) throw new Error('Lab order not found.');
    order.status = status;
    this._logAudit(actor, 'UPDATE_LAB_STATUS', 'lab_orders', labOrderId, { status });
    this._save();
    return order;
  }

  enterLabResult(actor, labOrderId, { result, reference_range, interpretation }) {
    assertPermission(actor, 'ENTER_LAB_RESULT');
    if (!result || !result.trim()) {
      throw new Error('VALIDATION_ERROR: Laboratory result value is required.');
    }
    const order = this.db.lab_orders.find((o) => o.lab_order_id === labOrderId);
    if (!order) throw new Error('Lab order not found.');

    const existing = this.db.lab_results.find((r) => r.lab_order_id === labOrderId);
    if (existing) {
      existing.result = result.trim();
      existing.reference_range = reference_range?.trim() || '';
      existing.interpretation = interpretation?.trim() || '';
      existing.result_date = new Date().toISOString();
      existing.entered_by = actor.user_id;
    } else {
      this.db.lab_results.push({
        lab_result_id: makeId('labr'),
        lab_order_id: labOrderId,
        result: result.trim(),
        reference_range: reference_range?.trim() || '',
        interpretation: interpretation?.trim() || '',
        result_date: new Date().toISOString(),
        entered_by: actor.user_id,
        review_status: 'PENDING_REVIEW',
        reviewed_by: null,
        reviewed_at: null,
      });
    }
    order.status = 'COMPLETED';

    this._logAudit(actor, 'ENTER_LAB_RESULT', 'lab_results', labOrderId, { status: 'COMPLETED' });
    this._save();
    return this.db.lab_results.find((r) => r.lab_order_id === labOrderId);
  }

  reviewLabResult(actor, labOrderId) {
    assertPermission(actor, 'REVIEW_LAB_RESULT');
    const res = this.db.lab_results.find((r) => r.lab_order_id === labOrderId);
    if (!res) throw new Error('Lab result not found.');
    res.review_status = 'REVIEWED';
    res.reviewed_by = actor.user_id;
    res.reviewed_at = new Date().toISOString();

    this._logAudit(actor, 'REVIEW_LAB_RESULT', 'lab_results', res.lab_result_id, {
      lab_order_id: labOrderId,
    });
    this._save();
    return res;
  }

  // ---------------------------------------------------------------------------
  // Ultrasound Requests & Reports
  // ---------------------------------------------------------------------------
  listUltrasoundOrders(actor) {
    assertPermission(actor, 'VIEW_ULTRASOUND');
    return this.db.ultrasound_orders
      .map((o) => {
        const consult = this.db.consultations.find((c) => c.consult_id === o.consultation_id);
        const visit = consult ? this.db.visits.find((v) => v.visit_id === consult.visit_id) : null;
        const patient = visit ? this.db.patients.find((p) => p.patient_id === visit.patient_id) : null;
        const report = this.db.ultrasound_reports.find((r) => r.ultrasound_order_id === o.ultrasound_order_id) || null;
        return { ...o, consult, visit, patient, report };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  createUltrasoundOrder(actor, input) {
    assertPermission(actor, 'CREATE_ULTRASOUND_ORDER');
    if (!input.consultation_id || !input.scan_type?.trim()) {
      throw new Error('VALIDATION_ERROR: Consultation and scan type are required.');
    }
    const order = {
      ultrasound_order_id: makeId('uso'),
      consultation_id: input.consultation_id,
      scan_type: input.scan_type.trim(),
      request_details: input.request_details?.trim() || '',
      appointment_date: input.appointment_date || null,
      status: input.appointment_date ? 'SCHEDULED' : 'REQUESTED',
      requester_id: actor.user_id,
      created_at: new Date().toISOString(),
    };
    this.db.ultrasound_orders.unshift(order);
    this._logAudit(actor, 'CREATE_ULTRASOUND_ORDER', 'ultrasound_orders', order.ultrasound_order_id, {
      consultation_id: order.consultation_id,
    });
    this._save();
    return order;
  }

  enterUltrasoundReport(actor, orderId, { findings, impression }) {
    assertPermission(actor, 'ENTER_ULTRASOUND_REPORT');
    if (!findings || !findings.trim()) {
      throw new Error('VALIDATION_ERROR: Ultrasound findings are required.');
    }
    const order = this.db.ultrasound_orders.find((o) => o.ultrasound_order_id === orderId);
    if (!order) throw new Error('Ultrasound order not found.');

    const existing = this.db.ultrasound_reports.find((r) => r.ultrasound_order_id === orderId);
    if (existing) {
      existing.findings = findings.trim();
      existing.impression = impression?.trim() || '';
      existing.report_date = new Date().toISOString();
      existing.entered_by = actor.user_id;
    } else {
      this.db.ultrasound_reports.push({
        ultrasound_report_id: makeId('usr'),
        ultrasound_order_id: orderId,
        findings: findings.trim(),
        impression: impression?.trim() || '',
        report_date: new Date().toISOString(),
        entered_by: actor.user_id,
        review_status: 'PENDING_REVIEW',
        reviewed_by: null,
        reviewed_at: null,
      });
    }
    order.status = 'COMPLETED';

    this._logAudit(actor, 'ENTER_ULTRASOUND_REPORT', 'ultrasound_reports', orderId, { status: 'COMPLETED' });
    this._save();
    return this.db.ultrasound_reports.find((r) => r.ultrasound_order_id === orderId);
  }

  reviewUltrasoundReport(actor, orderId) {
    assertPermission(actor, 'REVIEW_ULTRASOUND_REPORT');
    const report = this.db.ultrasound_reports.find((r) => r.ultrasound_order_id === orderId);
    if (!report) throw new Error('Ultrasound report not found.');
    report.review_status = 'REVIEWED';
    report.reviewed_by = actor.user_id;
    report.reviewed_at = new Date().toISOString();
    this._logAudit(actor, 'REVIEW_ULTRASOUND_REPORT', 'ultrasound_reports', report.ultrasound_report_id);
    this._save();
    return report;
  }

  // ---------------------------------------------------------------------------
  // Pharmacy, Medicines, Prescriptions & Dispensing
  // ---------------------------------------------------------------------------
  listMedicines(actor) {
    assertPermission(actor, 'VIEW_PHARMACY');
    return [...this.db.medicines].sort((a, b) => a.name.localeCompare(b.name));
  }

  addOrRestockMedicine(actor, input) {
    assertPermission(actor, 'MANAGE_MEDICINES');
    if (input.medicine_id) {
      const med = this.db.medicines.find((m) => m.medicine_id === input.medicine_id);
      if (!med) throw new Error('Medicine not found.');
      const delta = Number(input.stock_delta || 0);
      if (med.stock_quantity + delta < 0) throw new Error('Stock cannot become negative.');
      med.stock_quantity += delta;
      if (input.reorder_level !== undefined) med.reorder_level = Number(input.reorder_level);
      this._logAudit(actor, 'RESTOCK_MEDICINE', 'medicines', med.medicine_id, { delta });
      this._save();
      return med;
    }

    if (!input.name?.trim() || !input.strength?.trim() || !input.form?.trim()) {
      throw new Error('VALIDATION_ERROR: Medicine name, strength, and form are required.');
    }
    const med = {
      medicine_id: makeId('med'),
      name: input.name.trim(),
      strength: input.strength.trim(),
      form: input.form.trim(),
      stock_quantity: Math.max(0, Number(input.stock_quantity || 0)),
      reorder_level: Math.max(0, Number(input.reorder_level || 10)),
    };
    this.db.medicines.push(med);
    this._logAudit(actor, 'ADD_MEDICINE', 'medicines', med.medicine_id, { name: med.name });
    this._save();
    return med;
  }

  listPrescriptions(actor) {
    assertPermission(actor, 'VIEW_PHARMACY');
    return this.db.prescriptions
      .map((rx) => {
        const consult = this.db.consultations.find((c) => c.consult_id === rx.consultation_id);
        const visit = consult ? this.db.visits.find((v) => v.visit_id === consult.visit_id) : null;
        const patient = visit ? this.db.patients.find((p) => p.patient_id === visit.patient_id) : null;
        const items = this.db.prescription_items
          .filter((it) => it.prescription_id === rx.prescription_id)
          .map((it) => {
            const medicine = this.db.medicines.find((m) => m.medicine_id === it.medicine_id) || null;
            const dispensings = this.db.dispensing_records.filter(
              (d) => d.prescription_item_id === it.prescription_item_id
            );
            const dispensedQty = dispensings.reduce((sum, d) => sum + d.quantity_dispensed, 0);
            return { ...it, medicine, dispensings, dispensedQty };
          });
        return { ...rx, consult, visit, patient, items };
      })
      .sort((a, b) => new Date(b.prescribed_date) - new Date(a.prescribed_date));
  }

  createPrescription(actor, { consultation_id, notes, items }) {
    assertPermission(actor, 'CREATE_PRESCRIPTION');
    if (!consultation_id || !Array.isArray(items) || items.length === 0) {
      throw new Error('VALIDATION_ERROR: Consultation and at least one medicine item are required.');
    }

    const rx = {
      prescription_id: makeId('rx'),
      consultation_id,
      prescriber_id: actor.user_id,
      prescribed_date: new Date().toISOString(),
      status: 'PENDING',
      notes: notes?.trim() || '',
    };
    this.db.prescriptions.unshift(rx);

    const createdItems = [];
    for (const item of items) {
      if (!item.medicine_id || !item.dose?.trim() || Number(item.quantity) <= 0) {
        throw new Error('VALIDATION_ERROR: Each prescription item requires medicine, dose, and positive quantity.');
      }
      const rxItem = {
        prescription_item_id: makeId('rxi'),
        prescription_id: rx.prescription_id,
        medicine_id: item.medicine_id,
        dose: item.dose.trim(),
        frequency: item.frequency?.trim() || 'As directed',
        duration: item.duration?.trim() || '5 days',
        quantity: Number(item.quantity),
        instructions: item.instructions?.trim() || '',
      };
      this.db.prescription_items.push(rxItem);
      createdItems.push(rxItem);
    }

    this._logAudit(actor, 'CREATE_PRESCRIPTION', 'prescriptions', rx.prescription_id, {
      consultation_id,
      item_count: createdItems.length,
    });
    this._save();
    return { ...rx, items: createdItems };
  }

  dispensePrescriptionItem(actor, { prescription_item_id, quantity_dispensed, instructions_given, notes }) {
    assertPermission(actor, 'DISPENSE_MEDICINE');
    const qty = Number(quantity_dispensed);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error('VALIDATION_ERROR: Quantity dispensed must be greater than zero.');
    }

    const rxItem = this.db.prescription_items.find((i) => i.prescription_item_id === prescription_item_id);
    if (!rxItem) throw new Error('Prescription item not found.');

    const med = this.db.medicines.find((m) => m.medicine_id === rxItem.medicine_id);
    if (!med) throw new Error('Medicine not found.');
    if (med.stock_quantity < qty) {
      throw new Error(`STOCK_ERROR: Insufficient stock for ${med.name} (available: ${med.stock_quantity}).`);
    }

    med.stock_quantity -= qty;
    const dispensing = {
      dispensing_id: makeId('disp'),
      prescription_item_id,
      pharmacist_id: actor.user_id,
      quantity_dispensed: qty,
      dispensing_date: new Date().toISOString(),
      instructions_given: instructions_given?.trim() || rxItem.instructions || '',
      notes: notes?.trim() || '',
    };
    this.db.dispensing_records.push(dispensing);

    const rx = this.db.prescriptions.find((p) => p.prescription_id === rxItem.prescription_id);
    if (rx) {
      const allItems = this.db.prescription_items.filter((i) => i.prescription_id === rx.prescription_id);
      const totalPrescribed = allItems.reduce((s, i) => s + i.quantity, 0);
      const itemIds = new Set(allItems.map((i) => i.prescription_item_id));
      const totalDispensed = this.db.dispensing_records
        .filter((d) => itemIds.has(d.prescription_item_id))
        .reduce((s, d) => s + d.quantity_dispensed, 0);

      rx.status =
        totalDispensed >= totalPrescribed
          ? 'DISPENSED'
          : totalDispensed > 0
            ? 'PARTIALLY_DISPENSED'
            : 'PENDING';
    }

    this._logAudit(actor, 'DISPENSE_MEDICINE', 'dispensing_records', dispensing.dispensing_id, {
      prescription_id: rx?.prescription_id,
      quantity_dispensed: qty,
    });
    this._save();
    return dispensing;
  }

  // ---------------------------------------------------------------------------
  // Inpatient Admissions & Discharge
  // ---------------------------------------------------------------------------
  listAdmissions(actor) {
    assertPermission(actor, 'VIEW_INPATIENT');
    return this.db.admissions
      .map((a) => ({
        ...a,
        patient: this.db.patients.find((p) => p.patient_id === a.patient_id) || null,
        visit: this.db.visits.find((v) => v.visit_id === a.visit_id) || null,
      }))
      .sort((a, b) => new Date(b.admission_date) - new Date(a.admission_date));
  }

  admitPatient(actor, input) {
    assertPermission(actor, 'MANAGE_INPATIENT');
    if (!input.patient_id || !input.visit_id || !input.reason?.trim() || !input.ward_or_bed?.trim()) {
      throw new Error('VALIDATION_ERROR: Patient, visit, reason, and ward/bed are required.');
    }

    const admission = {
      admission_id: makeId('adm'),
      patient_id: input.patient_id,
      visit_id: input.visit_id,
      admission_date: new Date().toISOString(),
      reason: input.reason.trim(),
      ward_or_bed: input.ward_or_bed.trim(),
      care_notes: input.care_notes?.trim() || '',
      discharge_date: null,
      discharge_summary: null,
      status: 'ADMITTED',
      admitted_by: actor.user_id,
      discharged_by: null,
    };
    this.db.admissions.unshift(admission);

    const visit = this.db.visits.find((v) => v.visit_id === input.visit_id);
    if (visit) visit.visit_type = 'INPATIENT';

    this._logAudit(actor, 'ADMIT_PATIENT', 'admissions', admission.admission_id, {
      ward_or_bed: admission.ward_or_bed,
    });
    this._save();
    return admission;
  }

  dischargePatient(actor, admissionId, { discharge_summary, care_notes }) {
    assertPermission(actor, 'MANAGE_INPATIENT');
    const adm = this.db.admissions.find((a) => a.admission_id === admissionId);
    if (!adm) throw new Error('Admission record not found.');
    if (!discharge_summary?.trim()) {
      throw new Error('VALIDATION_ERROR: Discharge summary is required.');
    }
    adm.status = 'DISCHARGED';
    adm.discharge_date = new Date().toISOString();
    adm.discharge_summary = discharge_summary.trim();
    if (care_notes?.trim()) adm.care_notes = care_notes.trim();
    adm.discharged_by = actor.user_id;

    this._logAudit(actor, 'DISCHARGE_PATIENT', 'admissions', admissionId, { status: 'DISCHARGED' });
    this._save();
    return adm;
  }

  // ---------------------------------------------------------------------------
  // Counseling & Restricted HIV Counseling (Isolated RLS Enforcement)
  // ---------------------------------------------------------------------------
  listCounselingRecords(actor) {
    if (!isActiveUser(actor)) {
      const err = new Error('RLS_ACCESS_DENIED: Account is inactive or unauthenticated.');
      err.code = 'RLS_ACCESS_DENIED';
      throw err;
    }

    const canSeeAnyCounseling =
      canAccess(actor, 'VIEW_GENERAL_COUNSELING') || canAccess(actor, 'VIEW_HIV_COUNSELING');
    if (!canSeeAnyCounseling) {
      const err = new Error(
        `RLS_ACCESS_DENIED: Role [${actor.roles.join(', ')}] is prohibited from viewing counseling or HIV counseling records.`
      );
      err.code = 'RLS_ACCESS_DENIED';
      throw err;
    }

    return this.db.counseling_records
      .filter((r) => canReadCounselingRecord(actor, r))
      .map((r) => {
        const visit = this.db.visits.find((v) => v.visit_id === r.visit_id);
        const patient = visit ? this.db.patients.find((p) => p.patient_id === visit.patient_id) : null;
        return { ...r, visit, patient };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  createCounselingRecord(actor, input) {
    if (!isActiveUser(actor)) {
      const err = new Error('RLS_ACCESS_DENIED: Account is inactive or unauthenticated.');
      err.code = 'RLS_ACCESS_DENIED';
      throw err;
    }
    const { isValid, errors } = validateCounselingInput(input);
    if (!isValid) throw new Error(`VALIDATION_ERROR: ${Object.values(errors)[0]}`);

    if (!canWriteCounselingType(actor, input.service_type)) {
      const err = new Error(
        `RLS_ACCESS_DENIED: Role [${actor.roles.join(', ')}] is not authorized to record ${input.service_type}.`
      );
      err.code = 'RLS_ACCESS_DENIED';
      throw err;
    }

    const now = new Date().toISOString();
    const record = {
      counsel_id: makeId('cns'),
      visit_id: input.visit_id,
      service_type: input.service_type,
      is_hiv_restricted: input.service_type === 'HIV_COUNSELING',
      counselor_id: actor.user_id,
      attendance_status: input.attendance_status || 'ATTENDED',
      restricted_notes: input.restricted_notes.trim(),
      follow_up_plan: input.follow_up_plan?.trim() || '',
      created_at: now,
      updated_at: now,
    };
    this.db.counseling_records.unshift(record);

    // Audit metadata strictly omits sensitive counseling or HIV notes!
    this._logAudit(actor, 'CREATE_COUNSELING_RECORD', 'counseling_records', record.counsel_id, {
      service_type: record.service_type,
      restricted: record.is_hiv_restricted,
    });
    this._save();
    return record;
  }

  // ---------------------------------------------------------------------------
  // Reports (Strictly Aggregate — Never Leaks HIV/Counseling Details)
  // ---------------------------------------------------------------------------
  getOperationalReport(actor) {
    assertPermission(actor, 'VIEW_REPORTS');

    const totalPatients = this.db.patients.length;
    const studentPatients = this.db.patients.filter((p) => p.patient_type === 'STUDENT').length;
    const communityPatients = this.db.patients.filter((p) => p.patient_type === 'COMMUNITY').length;

    const visitStatusCounts = {
      OPEN: this.db.visits.filter((v) => v.status === 'OPEN').length,
      IN_PROGRESS: this.db.visits.filter((v) => v.status === 'IN_PROGRESS').length,
      COMPLETED: this.db.visits.filter((v) => v.status === 'COMPLETED').length,
      CANCELLED: this.db.visits.filter((v) => v.status === 'CANCELLED').length,
    };

    const visitTypeCounts = {
      OPD: this.db.visits.filter((v) => v.visit_type === 'OPD').length,
      EMERGENCY: this.db.visits.filter((v) => v.visit_type === 'EMERGENCY').length,
      FOLLOW_UP: this.db.visits.filter((v) => v.visit_type === 'FOLLOW_UP').length,
      COUNSELING: this.db.visits.filter((v) => v.visit_type === 'COUNSELING').length,
      INPATIENT: this.db.visits.filter((v) => v.visit_type === 'INPATIENT').length,
    };

    const pendingLabOrders = this.db.lab_orders.filter((o) =>
      ['REQUESTED', 'COLLECTED', 'PROCESSING'].includes(o.status)
    ).length;
    const completedLabOrders = this.db.lab_orders.filter((o) => o.status === 'COMPLETED').length;

    const pendingUltrasoundOrders = this.db.ultrasound_orders.filter((o) =>
      ['REQUESTED', 'SCHEDULED'].includes(o.status)
    ).length;
    const completedUltrasoundOrders = this.db.ultrasound_orders.filter((o) => o.status === 'COMPLETED').length;

    const pendingPrescriptions = this.db.prescriptions.filter((rx) =>
      ['PENDING', 'PARTIALLY_DISPENSED'].includes(rx.status)
    ).length;
    const dispensedPrescriptions = this.db.prescriptions.filter((rx) => rx.status === 'DISPENSED').length;

    const currentInpatients = this.db.admissions.filter((a) => a.status === 'ADMITTED').length;
    const lowStockMedicines = this.db.medicines.filter((m) => m.stock_quantity <= m.reorder_level);

    // Privacy safeguard: counseling & HIV counts are strictly non-identifiable aggregate totals only
    const totalCounselingSessions = this.db.counseling_records.length;

    return {
      generated_at: new Date().toISOString(),
      totalPatients,
      studentPatients,
      communityPatients,
      visitStatusCounts,
      visitTypeCounts,
      pendingLabOrders,
      completedLabOrders,
      pendingUltrasoundOrders,
      completedUltrasoundOrders,
      pendingPrescriptions,
      dispensedPrescriptions,
      currentInpatients,
      lowStockCount: lowStockMedicines.length,
      lowStockMedicines: lowStockMedicines.map((m) => ({
        medicine_id: m.medicine_id,
        name: m.name,
        strength: m.strength,
        stock_quantity: m.stock_quantity,
        reorder_level: m.reorder_level,
      })),
      totalCounselingSessions,
    };
  }

  // ---------------------------------------------------------------------------
  // Administration: User Accounts, Roles & Audit Logs
  // ---------------------------------------------------------------------------
  listStaffAccounts(actor) {
    assertPermission(actor, 'MANAGE_USERS');
    return this.db.staff.map((s) => ({ ...s, roles: [...s.roles] }));
  }

  createStaffAccount(actor, { full_name, email, department, roles }) {
    assertPermission(actor, 'MANAGE_USERS');
    if (!full_name?.trim() || !email?.trim() || !Array.isArray(roles) || roles.length === 0) {
      throw new Error('VALIDATION_ERROR: Name, email, and at least one approved role are required.');
    }
    const existing = this.db.staff.find((s) => s.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) throw new Error('Staff email already exists.');

    const newStaff = {
      user_id: makeId('staff'),
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      department: department?.trim() || 'General',
      is_active: true,
      roles: [...roles],
      created_at: new Date().toISOString(),
    };
    this.db.staff.push(newStaff);
    this._logAudit(actor, 'CREATE_STAFF_ACCOUNT', 'profiles', newStaff.user_id, {
      roles: newStaff.roles,
    });
    this._save();
    return newStaff;
  }

  updateStaffRoles(actor, targetUserId, roles) {
    assertPermission(actor, 'MANAGE_USERS');
    if (!Array.isArray(roles) || roles.length === 0) {
      throw new Error('VALIDATION_ERROR: At least one role must be assigned.');
    }
    const target = this.db.staff.find((s) => s.user_id === targetUserId);
    if (!target) throw new Error('Staff profile not found.');

    const previousRoles = [...target.roles];
    target.roles = [...roles];
    this._logAudit(actor, 'UPDATE_STAFF_ROLES', 'user_roles', targetUserId, {
      previous_roles: previousRoles,
      new_roles: target.roles,
    });
    this._save();
    return target;
  }

  setStaffActiveStatus(actor, targetUserId, isActive) {
    assertPermission(actor, 'MANAGE_USERS');
    const target = this.db.staff.find((s) => s.user_id === targetUserId);
    if (!target) throw new Error('Staff profile not found.');
    if (target.user_id === actor.user_id && !isActive) {
      throw new Error('Cannot deactivate your own active administrator session.');
    }

    target.is_active = Boolean(isActive);
    this._logAudit(actor, isActive ? 'ACTIVATE_STAFF' : 'DEACTIVATE_STAFF', 'profiles', targetUserId, {
      is_active: target.is_active,
    });
    this._save();
    return target;
  }

  listAuditLogs(actor) {
    assertPermission(actor, 'VIEW_AUDIT_LOGS');
    return this.db.audit_logs.map((log) => ({
      ...log,
      actor: this.db.staff.find((s) => s.user_id === log.actor_id) || null,
    }));
  }
}

export const hsimsStore = new HsimsStore({ persist: true });
