/**
 * Client-side validation mirroring PostgreSQL constraints and HSIMS Business Rules (Section 8.3).
 */

export function validatePatientRegistration(input) {
  const errors = {};
  if (!input.full_name || !input.full_name.trim()) {
    errors.full_name = 'Full name is required.';
  }
  if (!['STUDENT', 'COMMUNITY'].includes(input.patient_type)) {
    errors.patient_type = 'Patient category must be STUDENT or COMMUNITY.';
  }
  if (!input.is_emergency_provisional) {
    if (input.patient_type === 'STUDENT' && (!input.identifier_value || !input.identifier_value.trim())) {
      errors.identifier_value = 'University Student ID is required for non-emergency student registration.';
    }
    if (input.patient_type === 'COMMUNITY' && (!input.identifier_value || !input.identifier_value.trim())) {
      errors.identifier_value = 'Community Card identifier is required for non-emergency community registration.';
    }
  }
  if (input.sex && !['MALE', 'FEMALE', 'OTHER', 'UNKNOWN'].includes(input.sex)) {
    errors.sex = 'Invalid sex value.';
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function findPossibleDuplicates(patients, identifiers, queryInput) {
  const nameQuery = (queryInput.full_name || '').trim().toLowerCase();
  const idQuery = (queryInput.identifier_value || '').trim().toLowerCase();
  const phoneQuery = (queryInput.phone_number || '').trim();

  const matches = new Map();

  if (idQuery) {
    for (const ident of identifiers) {
      if (ident.identifier_value.trim().toLowerCase() === idQuery) {
        const patient = patients.find((p) => p.patient_id === ident.patient_id);
        if (patient) {
          matches.set(patient.patient_id, { patient, reason: `Exact identifier match (${ident.identifier_type}: ${ident.identifier_value})` });
        }
      }
    }
  }

  for (const patient of patients) {
    if (phoneQuery && patient.phone_number && patient.phone_number.replace(/\s+/g, '') === phoneQuery.replace(/\s+/g, '')) {
      if (!matches.has(patient.patient_id)) {
        matches.set(patient.patient_id, { patient, reason: `Matching phone number (${patient.phone_number})` });
      }
    }
    if (nameQuery && nameQuery.length >= 4 && patient.full_name.toLowerCase() === nameQuery) {
      if (!matches.has(patient.patient_id)) {
        matches.set(patient.patient_id, { patient, reason: 'Exact full name match' });
      }
    }
  }

  return Array.from(matches.values());
}

export function validateTriageInput(input) {
  const errors = {};
  if (!input.visit_id) errors.visit_id = 'Visit is required.';
  if (!input.chief_complaint || !input.chief_complaint.trim()) {
    errors.chief_complaint = 'Chief complaint is required.';
  }
  if (!input.urgency) errors.urgency = 'Urgency level is required.';
  if (!input.destination) errors.destination = 'Routing destination is required.';
  if (input.temperature_c !== '' && input.temperature_c !== undefined && input.temperature_c !== null) {
    const t = Number(input.temperature_c);
    if (Number.isNaN(t) || t < 30 || t > 45) errors.temperature_c = 'Temperature must be between 30°C and 45°C.';
  }
  if (input.spo2 !== '' && input.spo2 !== undefined && input.spo2 !== null) {
    const s = Number(input.spo2);
    if (Number.isNaN(s) || s < 40 || s > 100) errors.spo2 = 'SpO2 must be between 40% and 100%.';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateConsultationInput(input) {
  const errors = {};
  if (!input.visit_id) errors.visit_id = 'Visit is required.';
  if (!input.diagnosis || !input.diagnosis.trim()) {
    errors.diagnosis = 'Clinician diagnosis is required.';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateCounselingInput(input) {
  const errors = {};
  if (!input.visit_id) errors.visit_id = 'Visit is required.';
  if (!input.service_type) errors.service_type = 'Counseling service type is required.';
  if (!input.restricted_notes || !input.restricted_notes.trim()) {
    errors.restricted_notes = 'Counseling notes are required.';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}
