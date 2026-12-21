import { ROLES } from '../utils/constants';

/**
 * Mirrors PostgreSQL RLS policies (002_rls_policies.sql) so access rules
 * are enforced identically in both backend RLS and local sandbox mode.
 */

export function isActiveUser(user) {
  return Boolean(user && user.is_active === true && Array.isArray(user.roles) && user.roles.length > 0);
}

export function hasRole(user, roleCode) {
  if (!isActiveUser(user)) return false;
  return user.roles.includes(roleCode);
}

export function hasAnyRole(user, roleCodes = []) {
  if (!isActiveUser(user)) return false;
  return roleCodes.some((code) => user.roles.includes(code));
}

export const PERMISSIONS = {
  // Navigation / Module visibility
  VIEW_PATIENTS: [
    ROLES.RECEPTIONIST, ROLES.NURSE, ROLES.DOCTOR, ROLES.LAB_TECH,
    ROLES.ULTRASOUND_STAFF, ROLES.PHARMACIST, ROLES.COUNSELOR, ROLES.HIV_COUNSELOR,
  ],
  REGISTER_PATIENT: [ROLES.RECEPTIONIST, ROLES.NURSE, ROLES.DOCTOR],
  UPDATE_PATIENT_DEMOGRAPHICS: [ROLES.RECEPTIONIST, ROLES.NURSE],

  VIEW_VISITS: [
    ROLES.RECEPTIONIST, ROLES.NURSE, ROLES.DOCTOR, ROLES.LAB_TECH,
    ROLES.ULTRASOUND_STAFF, ROLES.PHARMACIST, ROLES.COUNSELOR, ROLES.HIV_COUNSELOR,
  ],
  CREATE_VISIT: [ROLES.RECEPTIONIST, ROLES.NURSE, ROLES.DOCTOR],
  UPDATE_VISIT: [ROLES.RECEPTIONIST, ROLES.NURSE, ROLES.DOCTOR],

  VIEW_TRIAGE: [ROLES.NURSE, ROLES.DOCTOR, ROLES.COUNSELOR, ROLES.HIV_COUNSELOR],
  RECORD_TRIAGE: [ROLES.NURSE, ROLES.DOCTOR],

  VIEW_CONSULTATIONS: [ROLES.DOCTOR, ROLES.NURSE, ROLES.PHARMACIST],
  WRITE_CONSULTATION: [ROLES.DOCTOR],

  VIEW_LAB: [ROLES.DOCTOR, ROLES.NURSE, ROLES.LAB_TECH],
  CREATE_LAB_ORDER: [ROLES.DOCTOR],
  ENTER_LAB_RESULT: [ROLES.LAB_TECH],
  REVIEW_LAB_RESULT: [ROLES.DOCTOR],

  VIEW_ULTRASOUND: [ROLES.DOCTOR, ROLES.NURSE, ROLES.ULTRASOUND_STAFF],
  CREATE_ULTRASOUND_ORDER: [ROLES.DOCTOR],
  ENTER_ULTRASOUND_REPORT: [ROLES.ULTRASOUND_STAFF],
  REVIEW_ULTRASOUND_REPORT: [ROLES.DOCTOR],

  VIEW_PHARMACY: [ROLES.PHARMACIST, ROLES.DOCTOR, ROLES.NURSE],
  CREATE_PRESCRIPTION: [ROLES.DOCTOR],
  DISPENSE_MEDICINE: [ROLES.PHARMACIST],
  MANAGE_MEDICINES: [ROLES.PHARMACIST],

  VIEW_INPATIENT: [ROLES.DOCTOR, ROLES.NURSE],
  MANAGE_INPATIENT: [ROLES.DOCTOR, ROLES.NURSE],

  VIEW_GENERAL_COUNSELING: [ROLES.COUNSELOR, ROLES.HIV_COUNSELOR, ROLES.DOCTOR],
  WRITE_GENERAL_COUNSELING: [ROLES.COUNSELOR, ROLES.HIV_COUNSELOR],
  VIEW_HIV_COUNSELING: [ROLES.HIV_COUNSELOR],
  WRITE_HIV_COUNSELING: [ROLES.HIV_COUNSELOR],

  VIEW_REPORTS: [ROLES.MANAGER, ROLES.ADMINISTRATOR, ROLES.DOCTOR],
  MANAGE_USERS: [ROLES.ADMINISTRATOR],
  VIEW_AUDIT_LOGS: [ROLES.ADMINISTRATOR, ROLES.MANAGER],
};

export function canAccess(user, permissionKey) {
  const allowedRoles = PERMISSIONS[permissionKey];
  if (!allowedRoles) return false;
  return hasAnyRole(user, allowedRoles);
}

export function canReadCounselingRecord(user, record) {
  if (!isActiveUser(user) || !record) return false;
  if (record.service_type === 'HIV_COUNSELING' || record.is_hiv_restricted) {
    return hasRole(user, ROLES.HIV_COUNSELOR);
  }
  return hasAnyRole(user, [ROLES.COUNSELOR, ROLES.HIV_COUNSELOR, ROLES.DOCTOR]);
}

export function canWriteCounselingType(user, serviceType) {
  if (!isActiveUser(user)) return false;
  if (serviceType === 'HIV_COUNSELING') {
    return hasRole(user, ROLES.HIV_COUNSELOR);
  }
  return hasAnyRole(user, [ROLES.COUNSELOR, ROLES.HIV_COUNSELOR]);
}

export function assertPermission(user, permissionKey, customMessage) {
  if (!isActiveUser(user)) {
    const err = new Error('RLS_ACCESS_DENIED: Account is inactive or unauthenticated.');
    err.code = 'RLS_ACCESS_DENIED';
    throw err;
  }
  if (!canAccess(user, permissionKey)) {
    const err = new Error(
      customMessage || `RLS_ACCESS_DENIED: Role [${user.roles.join(', ')}] lacks permission [${permissionKey}].`
    );
    err.code = 'RLS_ACCESS_DENIED';
    throw err;
  }
}
