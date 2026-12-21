export const ROLES = {
  ADMINISTRATOR: 'ADMINISTRATOR',
  RECEPTIONIST: 'RECEPTIONIST',
  NURSE: 'NURSE',
  DOCTOR: 'DOCTOR',
  LAB_TECH: 'LAB_TECH',
  ULTRASOUND_STAFF: 'ULTRASOUND_STAFF',
  PHARMACIST: 'PHARMACIST',
  COUNSELOR: 'COUNSELOR',
  HIV_COUNSELOR: 'HIV_COUNSELOR',
  MANAGER: 'MANAGER',
};

export const ROLE_META = {
  ADMINISTRATOR: {
    code: 'ADMINISTRATOR',
    label: 'Administrator',
    description: 'System configuration, staff accounts, roles, and audit records (no automatic restricted clinical access).',
    badgeClass: 'bg-slate-800 text-white',
  },
  RECEPTIONIST: {
    code: 'RECEPTIONIST',
    label: 'Receptionist / Card Clerk',
    description: 'Patient registration, card lookup, identifier verification, and visit creation.',
    badgeClass: 'bg-sky-100 text-sky-800 border border-sky-200',
  },
  NURSE: {
    code: 'NURSE',
    label: 'Nurse / Triage Staff',
    description: 'Triage vital signs, urgency assessment, emergency intake, and ward care support.',
    badgeClass: 'bg-teal-100 text-teal-800 border border-teal-200',
  },
  DOCTOR: {
    code: 'DOCTOR',
    label: 'Doctor / Clinician',
    description: 'OPD & Emergency consultations, diagnosis, investigation orders, prescriptions, and admissions.',
    badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
  },
  LAB_TECH: {
    code: 'LAB_TECH',
    label: 'Laboratory Technician',
    description: 'Manage laboratory test queue and enter verified results for clinician review.',
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
  },
  ULTRASOUND_STAFF: {
    code: 'ULTRASOUND_STAFF',
    label: 'Ultrasound Staff',
    description: 'Schedule ultrasound scans and record imaging findings and impressions.',
    badgeClass: 'bg-cyan-100 text-cyan-800 border border-cyan-200',
  },
  PHARMACIST: {
    code: 'PHARMACIST',
    label: 'Pharmacist',
    description: 'Verify prescriptions, record medicine dispensing, and manage stock inventory.',
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  },
  COUNSELOR: {
    code: 'COUNSELOR',
    label: 'Counselor',
    description: 'Manage general counseling, guidance, and psychiatry-related service records.',
    badgeClass: 'bg-purple-100 text-purple-800 border border-purple-200',
  },
  HIV_COUNSELOR: {
    code: 'HIV_COUNSELOR',
    label: 'HIV Counselor',
    description: 'Restricted access to confidential HIV counseling records with minimal necessary access.',
    badgeClass: 'bg-rose-100 text-rose-800 border border-rose-200',
  },
  MANAGER: {
    code: 'MANAGER',
    label: 'Health Center Manager',
    description: 'View approved aggregate operational reports and service statistics.',
    badgeClass: 'bg-blue-100 text-blue-800 border border-blue-200',
  },
};

export const PATIENT_TYPES = {
  STUDENT: {
    code: 'STUDENT',
    label: 'Student Patient',
    cardColor: 'RED',
    cardLabel: 'Red Student Card',
    identifierType: 'STUDENT_ID',
    identifierLabel: 'University Student ID',
  },
  COMMUNITY: {
    code: 'COMMUNITY',
    label: 'Community Patient',
    cardColor: 'BLUE',
    cardLabel: 'Blue Community Card',
    identifierType: 'COMMUNITY_CARD',
    identifierLabel: 'Community Card No.',
  },
};

export const VISIT_TYPES = ['OPD', 'EMERGENCY', 'FOLLOW_UP', 'COUNSELING', 'INPATIENT'];
export const VISIT_PRIORITIES = ['EMERGENCY', 'URGENT', 'ROUTINE'];
export const VISIT_STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export const TRIAGE_URGENCIES = [
  { code: 'RESUSCITATION', label: 'Resuscitation (Immediate)', badge: 'bg-red-600 text-white' },
  { code: 'EMERGENCY', label: 'Emergency', badge: 'bg-rose-100 text-rose-800 border border-rose-300' },
  { code: 'URGENT', label: 'Urgent', badge: 'bg-amber-100 text-amber-800 border border-amber-300' },
  { code: 'LESS_URGENT', label: 'Less Urgent', badge: 'bg-sky-100 text-sky-800 border border-sky-300' },
  { code: 'NON_URGENT', label: 'Non-Urgent', badge: 'bg-slate-100 text-slate-700 border border-slate-300' },
];

export const TRIAGE_DESTINATIONS = ['EMERGENCY', 'OPD', 'COUNSELING', 'DIRECT_DISCHARGE'];
export const LAB_ORDER_STATUSES = ['REQUESTED', 'COLLECTED', 'PROCESSING', 'COMPLETED', 'CANCELLED'];
export const ULTRASOUND_STATUSES = ['REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED'];
export const PRESCRIPTION_STATUSES = ['PENDING', 'PARTIALLY_DISPENSED', 'DISPENSED', 'CANCELLED'];
export const ADMISSION_STATUSES = ['ADMITTED', 'DISCHARGED', 'TRANSFERRED'];

export const COUNSELING_SERVICE_TYPES = [
  { code: 'GENERAL_COUNSELING', label: 'General Counseling', hivRestricted: false },
  { code: 'GUIDANCE', label: 'Student Guidance', hivRestricted: false },
  { code: 'PSYCHIATRY_RELATED', label: 'Psychiatry-Related Support', hivRestricted: false },
  { code: 'HIV_COUNSELING', label: 'HIV Counseling (Restricted)', hivRestricted: true },
];
