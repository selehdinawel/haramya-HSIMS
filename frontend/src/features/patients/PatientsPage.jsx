import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  FolderOpen,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { PageHeader } from '../../components/PageHeader';
import { PatientCardBadge } from '../../components/PatientCardBadge';
import { Modal } from '../../components/Modal';
import { PATIENT_TYPES, ROLES } from '../../utils/constants';
import { formatDate } from '../../utils/patientNumber';
import {
  ETHIOPIA_REGIONS,
  OTHER_LOCATION_OPTION,
  getWeredasForZone,
  getZonesForRegion,
} from '../../utils/ethiopiaLocations';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';

const EMPTY_ADDRESS_PARTS = {
  region: '',
  zone: '',
  wereda: '',
  kebele: '',
  houseNo: '',
};

const EMPTY_CUSTOM_ADDRESS_PARTS = {
  zone: '',
  wereda: '',
  kebele: '',
};

function formatStructuredAddress(parts) {
  return [
    parts.region?.trim() && `Region: ${parts.region.trim()}`,
    parts.zone?.trim() && `Zone/Sub-zone: ${parts.zone.trim()}`,
    parts.wereda?.trim() && `Wereda: ${parts.wereda.trim()}`,
    parts.kebele?.trim() && `Kebele: ${parts.kebele.trim()}`,
    parts.houseNo?.trim() && `House No: ${parts.houseNo.trim()}`,
  ]
    .filter(Boolean)
    .join(' | ');
}

const PATIENTS_COPY = {
  en: {
    refresh: 'Refresh',
    dismiss: 'Dismiss',
    loadingPatients: 'Loading patients from Supabase...',
    noMatchingPatients: 'No matching patients found.',
    colPatientNo: 'Patient No.',
    colFullName: 'Full Name',
    colCategoryCard: 'Category & Card',
    colIdentifier: 'Identifier',
    colDobSex: 'DOB / Sex',
    colPhone: 'Phone',
    colActions: 'Actions',
    pendingEmergency: 'Pending / Emergency Provisional',
    unidentifiedEmergency: 'Unidentified Emergency Patient',
    profileBtn: 'Profile',
    openVisitBtn: 'Open Visit',
    appointmentBtn: 'Appointment',
    callBtn: 'Call',
    noPhone: 'No phone',
    sexMap: {
      MALE: 'Male',
      FEMALE: 'Female',
      OTHER: 'Other',
      UNKNOWN: 'Unknown',
    },
    idTypeMap: {
      STUDENT_ID: 'STUDENT_ID',
      COMMUNITY_CARD: 'COMMUNITY_CARD',
    },
    regModalTitle: 'Register New Patient',
    regModalSubtitle: 'Business Rule: Verify existing records before creating a new patient profile.',
    possibleDupTitle: 'Possible Existing Record(s) Found:',
    dupExactId: 'Exact Identifier Match',
    dupSamePhone: 'Same Phone Number',
    dupSameName: 'Same Full Name',
    openRecord: 'Open Record',
    patientCategoryLabel: 'Patient Category',
    studentRedOpt: 'Student (Red Card)',
    communityBlueOpt: 'Community (Blue Card)',
    identifierFallback: 'Card / Identifier',
    studentIdPlaceholder: 'Write student ID (optional)',
    communityIdPlaceholder: 'Write card number (optional)',
    fullNameLabel: 'Full Name *',
    phoneLabel: 'Phone Number',
    dobLabel: 'Date of Birth',
    sexLabel: 'Sex',
    addressSectionLabel: 'Address Details',
    selectRegionOpt: '-- Select Region --',
    selectZoneOpt: '-- Select Zone / Sub-zone --',
    otherOption: 'Other / Custom',
    regionLabel: 'Region',
    zoneLabel: 'Zone / Sub-zone',
    zonePlaceholder: 'e.g. East Hararghe',
    weredaLabel: 'Wereda (Optional)',
    weredaPlaceholder: 'e.g. Haramaya',
    kebeleLabel: 'Kebele (Optional)',
    kebelePlaceholder: 'e.g. 02',
    houseNoLabel: 'House No. (Optional)',
    houseNoPlaceholder: 'e.g. 412',
    checkDuplicatesBtn: 'Check Possible Duplicates',
    cancelBtn: 'Cancel',
    savingBtn: 'Saving...',
    savePatientBtn: 'Save Patient Profile',
    visitModalTitle: 'Open New Patient Visit',
    visitTypeLabel: 'Visit Type',
    visitTypes: {
      OPD: 'OPD (Outpatient)',
      EMERGENCY: 'Emergency',
      FOLLOW_UP: 'Follow-Up',
      COUNSELING: 'Counseling',
    },
    priorityLabel: 'Priority',
    priorities: {
      ROUTINE: 'Routine',
      URGENT: 'Urgent',
      EMERGENCY: 'Emergency',
    },
    creatingBtn: 'Creating...',
    createVisitBtn: 'Create Visit',
    apptModalTitle: 'Schedule Appointment',
    apptDateLabel: 'Appointment Date *',
    apptTimeLabel: 'Appointment Time *',
    apptDepartmentLabel: 'Department / Clinic',
    apptDepartments: {
      OPD: 'OPD (Outpatient)',
      FOLLOW_UP: 'Follow-Up Clinic',
      COUNSELING: 'Counseling & HIV',
      LAB: 'Laboratory',
      ULTRASOUND: 'Ultrasound',
      PHARMACY: 'Pharmacy',
    },
    apptNotesLabel: 'Notes / Reason',
    apptNotesPlaceholder: 'Optional notes for the appointment...',
    schedulingBtn: 'Scheduling...',
    saveApptBtn: 'Save Appointment',
    dayScheduleTitle: 'Appointments on Selected Date',
    loadingSchedule: 'Loading appointments...',
    noApptsForDate: 'No appointments scheduled for this date.',
    statusLabels: {
      SCHEDULED: 'Scheduled',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled',
    },
    completeBtn: 'Complete',
    cancelApptBtn: 'Cancel',
    reopenBtn: 'Re-open',
    statusUpdateErr: 'Failed to update appointment status.',
    conflictWarning: (timeStr) =>
      `Note: Another appointment already exists around ${timeStr}.`,
    loadErr: 'Failed to load patients from Supabase.',
    supabaseNotConfigured: 'Supabase is not configured.',
    nameRequired: 'Full Name is required.',
    duplicateIdErr: (idVal, name, patNo) =>
      `Identifier "${idVal}" is already registered to ${name} (${patNo}).`,
    registerErr: 'Failed to register patient.',
    registeredMsg: (name, patNo, cardColor) =>
      `Registered ${name} (${patNo} • ${cardColor} Card).`,
    visitErr: 'Failed to create visit.',
    visitCreatedMsg: (vType, name, patNo) =>
      `Opened ${vType} visit for ${name} (${patNo}).`,
    apptErr: 'Failed to schedule appointment.',
    apptRequired: 'Appointment date and time are required.',
    apptCreatedMsg: (name, patNo, dateStr, timeStr) =>
      `Scheduled appointment for ${name} (${patNo}) on ${dateStr} at ${timeStr}.`,
    notifNewPatientTitle: 'New Patient Registered',
    notifNewVisitTitle: 'New Visit Opened',
    notifNewApptTitle: 'New Appointment Scheduled',
  },
  am: {
    refresh: 'አድስ',
    dismiss: 'ዝጋ',
    loadingPatients: 'የታካሚ መረጃ ከSupabase በመጫን ላይ...',
    noMatchingPatients: 'የሚዛመድ ታካሚ አልተገኘም።',
    colPatientNo: 'የታካሚ ቁጥር',
    colFullName: 'ሙሉ ስም',
    colCategoryCard: 'ምድብ እና ካርድ',
    colIdentifier: 'መለያ ቁጥር',
    colDobSex: 'የትውልድ ቀን / ጾታ',
    colPhone: 'ስልክ',
    colActions: 'ድርጊቶች',
    pendingEmergency: 'በመጠባበቅ ላይ / ጊዜያዊ ድንገተኛ',
    unidentifiedEmergency: 'ማንነቱ ያልታወቀ ድንገተኛ ታካሚ',
    profileBtn: 'መገለጫ',
    openVisitBtn: 'ጉብኝት ክፈት',
    appointmentBtn: 'ቀጠሮ',
    callBtn: 'ደውል',
    noPhone: 'ስልክ የለም',
    sexMap: {
      MALE: 'ወንድ',
      FEMALE: 'ሴት',
      OTHER: 'ሌላ',
      UNKNOWN: 'ያልታወቀ',
    },
    idTypeMap: {
      STUDENT_ID: 'የተማሪ መታወቂያ',
      COMMUNITY_CARD: 'የማህበረሰብ ካርድ',
    },
    regModalTitle: 'አዲስ ታካሚ መዝግብ',
    regModalSubtitle: 'የስራ ደንብ፦ አዲስ ታካሚ ከመመዝገብዎ በፊት ነባር መዝገቦችን ያረጋግጡ።',
    possibleDupTitle: 'ተመሳሳይ ነባር መዝገብ(ቦች) ተገኝቷል፦',
    dupExactId: 'ትክክለኛ የመለያ ቁጥር ተመሳሳይነት',
    dupSamePhone: 'ተመሳሳይ ስልክ ቁጥር',
    dupSameName: 'ተመሳሳይ ሙሉ ስም',
    openRecord: 'መዝገብ ክፈት',
    patientCategoryLabel: 'የታካሚ ምድብ',
    studentRedOpt: 'ተማሪ (ቀይ ካርድ)',
    communityBlueOpt: 'ማህበረሰብ (ሰማያዊ ካርድ)',
    identifierFallback: 'የካርድ / መለያ ቁጥር',
    studentIdPlaceholder: 'የተማሪ መታወቂያ ይጻፉ (አማራጭ)',
    communityIdPlaceholder: 'የካርድ ቁጥር ይጻፉ (አማራጭ)',
    fullNameLabel: 'ሙሉ ስም *',
    phoneLabel: 'ስልክ ቁጥር',
    dobLabel: 'የትውልድ ቀን',
    sexLabel: 'ጾታ',
    addressSectionLabel: 'የአድራሻ ዝርዝር',
    selectRegionOpt: '-- ክልል ይምረጡ --',
    selectZoneOpt: '-- ዞን / ክፍለ ከተማ ይምረጡ --',
    otherOption: 'ሌላ / ብጁ',
    regionLabel: 'ክልል (Region)',
    zoneLabel: 'ዞን / ክፍለ ከተማ',
    zonePlaceholder: 'ለምሳሌ ምስራቅ ሐረርጌ',
    weredaLabel: 'ወረዳ (አማራጭ)',
    weredaPlaceholder: 'ለምሳሌ ሐረማያ',
    kebeleLabel: 'ቀበሌ (አማራጭ)',
    kebelePlaceholder: 'ለምሳሌ 02',
    houseNoLabel: 'የቤት ቁጥር (አማራጭ)',
    houseNoPlaceholder: 'ለምሳሌ 412',
    checkDuplicatesBtn: 'ድግግሞሽ ያረጋግጡ',
    cancelBtn: 'ሰርዝ',
    savingBtn: 'በማስቀመጥ ላይ...',
    savePatientBtn: 'የታካሚ መዝገብ አስቀምጥ',
    visitModalTitle: 'አዲስ የታካሚ ጉብኝት ክፈት',
    visitTypeLabel: 'የጉብኝት አይነት',
    visitTypes: {
      OPD: 'ተመላላሽ ህክምና (OPD)',
      EMERGENCY: 'ድንገተኛ (Emergency)',
      FOLLOW_UP: 'የክትትል ቀጠሮ (Follow-Up)',
      COUNSELING: 'የምክር አገልግሎት (Counseling)',
    },
    priorityLabel: 'የቅድሚያ ደረጃ',
    priorities: {
      ROUTINE: 'መደበኛ (Routine)',
      URGENT: 'አስቸኳይ (Urgent)',
      EMERGENCY: 'ድንገተኛ (Emergency)',
    },
    creatingBtn: 'በመፍጠር ላይ...',
    createVisitBtn: 'ጉብኝት ፍጠር',
    apptModalTitle: 'ቀጠሮ ያስይዙ',
    apptDateLabel: 'የቀጠሮ ቀን *',
    apptTimeLabel: 'የቀጠሮ ሰዓት *',
    apptDepartmentLabel: 'ክፍል / ክሊኒክ',
    apptDepartments: {
      OPD: 'ተመላላሽ ህክምና (OPD)',
      FOLLOW_UP: 'የክትትል ክሊኒክ (Follow-Up)',
      COUNSELING: 'ምክር እና HIV',
      LAB: 'ላቦራቶሪ',
      ULTRASOUND: 'አልትራሳውንድ',
      PHARMACY: 'ፋርማሲ',
    },
    apptNotesLabel: 'ማስታወሻ / ምክንያት',
    apptNotesPlaceholder: 'ተጨማሪ ማስታወሻ ካለ...',
    schedulingBtn: 'በማስያዝ ላይ...',
    saveApptBtn: 'ቀጠሮ አስቀምጥ',
    dayScheduleTitle: 'በተመረጠው ቀን ያሉ ቀጠሮዎች',
    loadingSchedule: 'ቀጠሮዎች በመጫን ላይ...',
    noApptsForDate: 'በዚህ ቀን የተያዘ ቀጠሮ የለም።',
    statusLabels: {
      SCHEDULED: 'ተይዟል',
      COMPLETED: 'ተጠናቋል',
      CANCELLED: 'ተሰርዟል',
    },
    completeBtn: 'አጠናቅቅ',
    cancelApptBtn: 'ሰርዝ',
    reopenBtn: 'እንደገና ክፈት',
    statusUpdateErr: 'የቀጠሮውን ሁኔታ ማዘመን አልተቻለም።',
    conflictWarning: (timeStr) =>
      `ማሳሰቢያ፦ በ${timeStr} አካባቢ ሌላ ቀጠሮ አለ።`,
    loadErr: 'የታካሚ መረጃን ከSupabase መጫን አልተቻለም።',
    supabaseNotConfigured: 'Supabase አልተዋቀረም።',
    nameRequired: 'ሙሉ ስም ያስፈልጋል።',
    duplicateIdErr: (idVal, name, patNo) =>
      `መለያ "${idVal}" ቀድሞ ለ${name} (${patNo}) ተመዝግቧል።`,
    registerErr: 'ታካሚውን መመዝገብ አልተቻለም።',
    registeredMsg: (name, patNo, cardColor) =>
      `${name} (${patNo} • ${cardColor} ካርድ) ተመዝግቧል።`,
    visitErr: 'ጉብኝቱን መክፈት አልተቻለም።',
    visitCreatedMsg: (vType, name, patNo) =>
      `ለ${name} (${patNo}) የ${vType} ጉብኝት ተከፍቷል።`,
    apptErr: 'ቀጠሮውን ማስያዝ አልተቻለም።',
    apptRequired: 'የቀጠሮ ቀን እና ሰዓት ያስፈልጋሉ።',
    apptCreatedMsg: (name, patNo, dateStr, timeStr) =>
      `ለ${name} (${patNo}) በ${dateStr} በ${timeStr} ቀጠሮ ተይዟል።`,
    notifNewPatientTitle: 'አዲስ ታካሚ ተመዝግቧል',
    notifNewVisitTitle: 'አዲስ ጉብኝት ተከፍቷል',
    notifNewApptTitle: 'አዲስ ቀጠሮ ተይዟል',
  },
  om: {
    refresh: 'Haaromsi',
    dismiss: 'Cufi',
    loadingPatients: 'Odeeffannoo dhukkubsattootaa Supabase irraa fe’aa jira...',
    noMatchingPatients: 'Dhukkubsataan walsimu hin argamne.',
    colPatientNo: 'Lakkoofsa Dhukkubsataa',
    colFullName: 'Maqaa Guutuu',
    colCategoryCard: 'Ramaddii fi Kaardii',
    colIdentifier: 'Eenyummeessaa',
    colDobSex: 'Guyyaa Dhalootaa / Saala',
    colPhone: 'Bilbila',
    colActions: 'Gochawwan',
    pendingEmergency: 'Eegaa Jira / Yeroo Hatattamaa',
    unidentifiedEmergency: 'Dhukkubsataa Hatattamaa Hin Beekamne',
    profileBtn: 'Ibsa Guutuu',
    openVisitBtn: 'Daawwannaa Bani',
    appointmentBtn: 'Beellama',
    callBtn: 'Bilbili',
    noPhone: 'Bilbilli hin jiru',
    sexMap: {
      MALE: 'Dhiira',
      FEMALE: 'Dhalaa',
      OTHER: 'Kan Biraa',
      UNKNOWN: 'Hin Beekamne',
    },
    idTypeMap: {
      STUDENT_ID: 'Eenyummeessaa Barataa',
      COMMUNITY_CARD: 'Kaardii Hawaasaa',
    },
    regModalTitle: 'Dhukkubsataa Haaraa Galmeessi',
    regModalSubtitle: 'Seera Hojii: Galmee duraa mirkaneessaa dura galmee haaraa uumuu.',
    possibleDupTitle: 'Galmee(wwan) Duraan Jiran Argamaniiru:',
    dupExactId: 'Eenyummeessaa Sirrii Walsimu',
    dupSamePhone: 'Lakkoofsa Bilbilaa Walsimu',
    dupSameName: 'Maqaa Guutuu Walsimu',
    openRecord: 'Galmee Bani',
    patientCategoryLabel: 'Ramaddii Dhukkubsataa',
    studentRedOpt: 'Barataa (Kaardii Diimaa)',
    communityBlueOpt: 'Hawaasa (Kaardii Cuquliisaa)',
    identifierFallback: 'Kaardii / Eenyummeessaa',
    studentIdPlaceholder: 'ID barataa barreessi (dirqama miti)',
    communityIdPlaceholder: 'Lakkoofsa kaardii barreessi (dirqama miti)',
    fullNameLabel: 'Maqaa Guutuu *',
    phoneLabel: 'Lakkoofsa Bilbilaa',
    dobLabel: 'Guyyaa Dhalootaa',
    sexLabel: 'Saala',
    addressSectionLabel: 'Ibsa Teessoo',
    selectRegionOpt: '-- Naannoo Filadhu --',
    selectZoneOpt: '-- Godina / Kutaa Magaalaa Filadhu --',
    otherOption: 'Kan Biraa',
    regionLabel: 'Naannoo (Region)',
    zoneLabel: 'Godina / Kutaa Magaalaa',
    zonePlaceholder: 'fkn Harargee Bahaa',
    weredaLabel: 'Aanaa (Dirqama miti)',
    weredaPlaceholder: 'fkn Haramaya',
    kebeleLabel: 'Ganda (Dirqama miti)',
    kebelePlaceholder: 'fkn 02',
    houseNoLabel: 'Lakkoofsa Manaa (Dirqama miti)',
    houseNoPlaceholder: 'fkn 412',
    checkDuplicatesBtn: 'Irra Deebii Mirkaneessi',
    cancelBtn: 'Haqi',
    savingBtn: 'Ol kaa’aa jira...',
    savePatientBtn: 'Galmee Dhukkubsataa Ol Kaa’i',
    visitModalTitle: 'Daawwannaa Dhukkubsataa Haaraa Bani',
    visitTypeLabel: 'Gosa Daawwannaa',
    visitTypes: {
      OPD: 'Yaala Deddeebi’aa (OPD)',
      EMERGENCY: 'Hatattamaa (Emergency)',
      FOLLOW_UP: 'Hordoffii (Follow-Up)',
      COUNSELING: 'Gorsa (Counseling)',
    },
    priorityLabel: 'Sadarkaa Dursaa',
    priorities: {
      ROUTINE: 'Idilee (Routine)',
      URGENT: 'Ariifachiisaa (Urgent)',
      EMERGENCY: 'Hatattamaa (Emergency)',
    },
    creatingBtn: 'Uumaa jira...',
    createVisitBtn: 'Daawwannaa Uumi',
    apptModalTitle: 'Beellama Qabsiisi',
    apptDateLabel: 'Guyyaa Beellamaa *',
    apptTimeLabel: 'Sa’aatii Beellamaa *',
    apptDepartmentLabel: 'Kutaa / Kilinika',
    apptDepartments: {
      OPD: 'Yaala Deddeebi’aa (OPD)',
      FOLLOW_UP: 'Kilinika Hordoffii (Follow-Up)',
      COUNSELING: 'Gorsa fi HIV',
      LAB: 'Laaboraatoorii',
      ULTRASOUND: 'Altiraasaawundii',
      PHARMACY: 'Faarmaasii',
    },
    apptNotesLabel: 'Yaadannoo / Sababa',
    apptNotesPlaceholder: 'Yaadannoo dabalataa yoo jiraate...',
    schedulingBtn: 'Qabsiisaa jira...',
    saveApptBtn: 'Beellama Ol Kaa’i',
    dayScheduleTitle: 'Beellamoota Guyyaa Filatameef Qabaman',
    loadingSchedule: 'Beellamoonni fe’amaa jiru...',
    noApptsForDate: 'Guyyaa kanaaf beellamni hin qabamne.',
    statusLabels: {
      SCHEDULED: 'Qabameera',
      COMPLETED: 'Xumurameera',
      CANCELLED: 'Haqameera',
    },
    completeBtn: 'Xumuri',
    cancelApptBtn: 'Haqi',
    reopenBtn: 'Irra Deebi’i Bani',
    statusUpdateErr: 'Haala beellamaa haaromsuun hin danda’amne.',
    conflictWarning: (timeStr) =>
      `Hubachiisa: Naannoo sa’aatii ${timeStr}tti beellamni biraa jira.`,
    loadErr: 'Odeeffannoo dhukkubsattootaa Supabase irraa fe’uun hin danda’amne.',
    supabaseNotConfigured: 'Supabase hin qindaa’ine.',
    nameRequired: 'Maqaa Guutuu barbaachisa.',
    duplicateIdErr: (idVal, name, patNo) =>
      `Eenyummeessaan "${idVal}" duraan ${name} (${patNo})f galmaa’eera.`,
    registerErr: 'Dhukkubsataa galmeessuun hin danda’amne.',
    registeredMsg: (name, patNo, cardColor) =>
      `${name} (${patNo} • Kaardii ${cardColor}) galmaa’eera.`,
    visitErr: 'Daawwannaa banuun hin danda’amne.',
    visitCreatedMsg: (vType, name, patNo) =>
      `${name} (${patNo})f daawwannaan ${vType} banameera.`,
    apptErr: 'Beellama qabsiisuun hin danda’amne.',
    apptRequired: 'Guyyaa fi sa’atiin beellamaa barbaachisoodha.',
    apptCreatedMsg: (name, patNo, dateStr, timeStr) =>
      `${name} (${patNo})f guyyaa ${dateStr} sa’aatii ${timeStr} irratti beellamni qabameera.`,
    notifNewPatientTitle: 'አዲስ ታካሚ ተመዝግቧል',
    notifNewVisitTitle: 'አዲስ ጉብኝት ተከፍቷል',
    notifNewApptTitle: 'አዲስ ቀጠሮ ተይዟል',
  },
};

function sanitizeTelHref(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[^+\d]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

function normalizeTimeHM(timeVal) {
  if (!timeVal) return '';
  return String(timeVal).slice(0, 5);
}

function formatAppointmentPatientName(patientInfo, copy) {
  const rawName = (patientInfo?.full_name || '').trim();
  const isUnidentified =
    patientInfo?.is_emergency_provisional ||
    !rawName ||
    rawName.toLowerCase() === 'unidentified emergency patient';

  return isUnidentified ? copy.unidentifiedEmergency : rawName;
}

async function sendStaffNotification({
  title,
  message,
  type = 'INFO',
  target_role = 'ADMINISTRATOR,MANAGER',
  created_by = null,
}) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('notifications').insert({
      title,
      message,
      type,
      target_role,
      created_by,
    });
  } catch (_err) {
    // Non-blocking notification insert
  }
}

export function PatientsPage() {
  const { user, can, hasAnyRole } = useAuth();
  const { t, language = 'am' } = useLanguage();
  const copy = PATIENTS_COPY[language] || PATIENTS_COPY.am;

  const [allPatients, setAllPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingApptId, setUpdatingApptId] = useState(null);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [regModalOpen, setRegModalOpen] = useState(false);
  const [visitModalPatient, setVisitModalPatient] = useState(null);
  const [visitType, setVisitType] = useState('OPD');
  const [visitPriority, setVisitPriority] = useState('ROUTINE');

  const [apptModalPatient, setApptModalPatient] = useState(null);
  const [apptForm, setApptForm] = useState({
    appointment_date: '',
    appointment_time: '09:00',
    department: 'OPD',
    notes: '',
  });
  const [dayAppointments, setDayAppointments] = useState([]);
  const [loadingAppts, setLoadingAppts] = useState(false);

  const [form, setForm] = useState({
    patient_type: 'STUDENT',
    full_name: '',
    identifier_value: '',
    date_of_birth: '',
    sex: 'MALE',
    phone_number: '',
    address: '',
  });
  const [addressParts, setAddressParts] = useState(EMPTY_ADDRESS_PARTS);
  const [customAddressParts, setCustomAddressParts] = useState(EMPTY_CUSTOM_ADDRESS_PARTS);
  const [duplicateWarnings, setDuplicateWarnings] = useState([]);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState('');

  const canRegisterPatient =
    can('REGISTER_PATIENT') && !hasAnyRole(['DOCTOR', 'NURSE']);
  const canScheduleAppointment =
    can('CREATE_VISIT') || can('MANAGE_APPOINTMENTS');

  const loadPatients = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setAllPatients([]);
      return;
    }

    setLoading(true);
    setFormError('');
    try {
      const { data, error } = await supabase
        .from('patients')
        .select(
          'patient_id, patient_number, full_name, patient_type, card_color, date_of_birth, sex, phone_number, address, address_region, address_zone, address_wereda, address_kebele, address_house_no, is_emergency_provisional, created_at, identifiers:patient_identifiers(identifier_id, identifier_type, identifier_value)'
        )
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }
      setAllPatients(data || []);
    } catch (err) {
      setFormError(err.message || copy.loadErr);
    } finally {
      setLoading(false);
    }
  }, [copy.loadErr]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const loadAppointmentsForDate = useCallback(async (dateStr) => {
    if (!dateStr || !isSupabaseConfigured || !supabase) {
      setDayAppointments([]);
      return;
    }

    setLoadingAppts(true);
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select(
          'appointment_id, patient_id, appointment_date, appointment_time, department, notes, status, patient:patients(patient_id, patient_number, full_name, phone_number, is_emergency_provisional)'
        )
        .eq('appointment_date', dateStr)
        .order('appointment_time', { ascending: true });

      if (error) {
        throw error;
      }
      setDayAppointments(data || []);
    } catch (_err) {
      setDayAppointments([]);
    } finally {
      setLoadingAppts(false);
    }
  }, []);

  useEffect(() => {
    if (apptModalPatient && apptForm.appointment_date) {
      loadAppointmentsForDate(apptForm.appointment_date);
    }
  }, [apptModalPatient, apptForm.appointment_date, loadAppointmentsForDate]);

  const conflictingAppt = useMemo(() => {
    const selectedHM = normalizeTimeHM(apptForm.appointment_time);
    if (!selectedHM) return null;
    return dayAppointments.find(
      (a) =>
        a.status !== 'CANCELLED' &&
        normalizeTimeHM(a.appointment_time) === selectedHM
    );
  }, [dayAppointments, apptForm.appointment_time]);

  const patients = useMemo(() => {
    let list = allPatients;
    if (categoryFilter !== 'ALL') {
      list = list.filter((p) => p.patient_type === categoryFilter);
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      return list;
    }
    return list.filter((p) => {
      const matchesCore =
        p.patient_number?.toLowerCase().includes(q) ||
        p.full_name?.toLowerCase().includes(q) ||
        p.phone_number?.toLowerCase().includes(q) ||
        p.address?.toLowerCase().includes(q) ||
        p.address_region?.toLowerCase().includes(q) ||
        p.address_zone?.toLowerCase().includes(q) ||
        p.address_wereda?.toLowerCase().includes(q) ||
        p.address_kebele?.toLowerCase().includes(q) ||
        p.address_house_no?.toLowerCase().includes(q);
      const matchesId = (p.identifiers || []).some((id) =>
        id.identifier_value?.toLowerCase().includes(q)
      );
      return matchesCore || matchesId;
    });
  }, [allPatients, query, categoryFilter]);

  const handleRunDuplicateCheck = () => {
    const cleanId = form.identifier_value.trim().toLowerCase();
    const cleanName = form.full_name.trim().toLowerCase();
    const cleanPhone = form.phone_number.trim();

    const warnings = [];
    for (const p of allPatients) {
      const idMatch =
        cleanId &&
        (p.identifiers || []).some((i) => i.identifier_value?.trim().toLowerCase() === cleanId);
      if (idMatch) {
        warnings.push({ patient: p, reason: copy.dupExactId });
        continue;
      }
      if (cleanPhone && p.phone_number && p.phone_number.trim() === cleanPhone) {
        warnings.push({ patient: p, reason: copy.dupSamePhone });
        continue;
      }
      if (cleanName && p.full_name && p.full_name.trim().toLowerCase() === cleanName) {
        warnings.push({ patient: p, reason: copy.dupSameName });
      }
    }
    setDuplicateWarnings(warnings);
  };

  const generateNextPatientNumber = async () => {
    const year = new Date().getFullYear();
    const prefix = `HU-${year}-`;

    const { data, error } = await supabase
      .from('patients')
      .select('patient_number')
      .like('patient_number', `${prefix}%`);

    if (error) {
      throw error;
    }

    let maxSeq = 0;
    for (const row of data || []) {
      const num = parseInt(String(row.patient_number || '').slice(prefix.length), 10);
      if (!Number.isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
    return `${prefix}${String(maxSeq + 1).padStart(5, '0')}`;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!canRegisterPatient) {
      setFormError(copy.registerErr);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setFormError(copy.supabaseNotConfigured);
      return;
    }

    setSubmitting(true);
    try {
      const cleanName = form.full_name.trim();
      const cleanIdentifier = form.identifier_value.trim();
      if (!cleanName) {
        throw new Error(copy.nameRequired);
      }

      if (cleanIdentifier) {
        const duplicateId = allPatients.find((p) =>
          (p.identifiers || []).some(
            (i) => i.identifier_value?.trim().toLowerCase() === cleanIdentifier.toLowerCase()
          )
        );
        if (duplicateId) {
          throw new Error(
            copy.duplicateIdErr(cleanIdentifier, duplicateId.full_name, duplicateId.patient_number)
          );
        }
      }

      const patientNumber = await generateNextPatientNumber();
      const normalizedType = form.patient_type === 'COMMUNITY' ? 'COMMUNITY' : 'STUDENT';
      const cardColor = normalizedType === 'STUDENT' ? 'RED' : 'BLUE';
      const identifierType = normalizedType === 'STUDENT' ? 'STUDENT_ID' : 'COMMUNITY_CARD';
      const normalizedSex = ['MALE', 'FEMALE', 'OTHER', 'UNKNOWN'].includes(form.sex)
        ? form.sex
        : 'UNKNOWN';

      const resolvedAddressParts = {
        region: addressParts.region,
        zone:
          addressParts.zone === OTHER_LOCATION_OPTION
            ? customAddressParts.zone
            : addressParts.zone,
        wereda:
          addressParts.wereda === OTHER_LOCATION_OPTION
            ? customAddressParts.wereda
            : addressParts.wereda,
        kebele:
          addressParts.kebele === OTHER_LOCATION_OPTION
            ? customAddressParts.kebele
            : addressParts.kebele,
        houseNo: addressParts.houseNo,
      };

      const cleanRegion = resolvedAddressParts.region?.trim() || null;
      const cleanZone = resolvedAddressParts.zone?.trim() || null;
      const cleanWereda = resolvedAddressParts.wereda?.trim() || null;
      const cleanKebele = resolvedAddressParts.kebele?.trim() || null;
      const cleanHouseNo = resolvedAddressParts.houseNo?.trim() || null;

      const combinedAddress =
        formatStructuredAddress(resolvedAddressParts) || form.address.trim() || null;

      const { data: insertedPatient, error: patErr } = await supabase
        .from('patients')
        .insert({
          patient_number: patientNumber,
          full_name: cleanName,
          patient_type: normalizedType,
          card_color: cardColor,
          date_of_birth: form.date_of_birth || null,
          sex: normalizedSex,
          phone_number: form.phone_number.trim() || null,
          address: combinedAddress,
          address_region: cleanRegion,
          address_zone: cleanZone,
          address_wereda: cleanWereda,
          address_kebele: cleanKebele,
          address_house_no: cleanHouseNo,
          is_emergency_provisional: false,
          created_by: user?.user_id || null,
        })
        .select()
        .single();

      if (patErr) {
        throw patErr;
      }

      if (cleanIdentifier) {
        const { error: idErr } = await supabase.from('patient_identifiers').insert({
          patient_id: insertedPatient.patient_id,
          identifier_type: identifierType,
          identifier_value: cleanIdentifier,
          is_primary: true,
        });

        if (idErr) {
          throw idErr;
        }
      }

      try {
        await supabase.from('audit_logs').insert({
          actor_id: user?.user_id || null,
          action: 'REGISTER_PATIENT',
          table_name: 'patients',
          record_id: insertedPatient.patient_id,
          safe_metadata: {
            patient_number: patientNumber,
            patient_type: normalizedType,
            card_color: cardColor,
          },
        });
      } catch (_auditErr) {
        // Ignore non-blocking audit log error
      }

      await sendStaffNotification({
        title: copy.notifNewPatientTitle,
        message: `${cleanName} (${patientNumber} • ${cardColor})`,
        type: 'NEW_PATIENT',
        target_role: `${ROLES.ADMINISTRATOR},${ROLES.MANAGER}`,
        created_by: user?.user_id || null,
      });

      setFeedback(copy.registeredMsg(cleanName, patientNumber, cardColor));
      setRegModalOpen(false);
      setForm({
        patient_type: 'STUDENT',
        full_name: '',
        identifier_value: '',
        date_of_birth: '',
        sex: 'MALE',
        phone_number: '',
        address: '',
      });
      setAddressParts(EMPTY_ADDRESS_PARTS);
      setCustomAddressParts(EMPTY_CUSTOM_ADDRESS_PARTS);
      setDuplicateWarnings([]);
      await loadPatients();
    } catch (err) {
      console.error('REGISTER_PATIENT_ERROR:', err);
      const detail = err?.details || err?.hint || '';
      setFormError(
        detail ? `${err.message || copy.registerErr} (${detail})` : err.message || copy.registerErr
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateVisit = async (e) => {
    e.preventDefault();
    if (!visitModalPatient) return;

    if (!isSupabaseConfigured || !supabase) {
      setFormError(copy.supabaseNotConfigured);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const { data: createdVisit, error: visitErr } = await supabase
        .from('visits')
        .insert({
          patient_id: visitModalPatient.patient_id,
          visit_type: visitType,
          priority: visitPriority,
          status: 'OPEN',
          created_by: user?.user_id || null,
        })
        .select()
        .single();

      if (visitErr) {
        throw visitErr;
      }

      try {
        await supabase.from('audit_logs').insert({
          actor_id: user?.user_id || null,
          action: 'CREATE_VISIT',
          table_name: 'visits',
          record_id: createdVisit.visit_id,
          safe_metadata: {
            patient_number: visitModalPatient.patient_number,
            visit_type: visitType,
            priority: visitPriority,
          },
        });
      } catch (_auditErr) {
        // Ignore non-blocking audit log error
      }

      const displayName = formatAppointmentPatientName(visitModalPatient, copy);
      const visitLabel = copy.visitTypes[visitType] || visitType;

      await sendStaffNotification({
        title: copy.notifNewVisitTitle,
        message: `${displayName} (${visitModalPatient.patient_number}) — ${visitLabel}`,
        type: 'VISIT',
        target_role: ROLES.NURSE,
        created_by: user?.user_id || null,
      });

      setFeedback(
        copy.visitCreatedMsg(
          visitLabel,
          displayName,
          visitModalPatient.patient_number
        )
      );
      setVisitModalPatient(null);
    } catch (err) {
      setFormError(err.message || copy.visitErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    if (!apptModalPatient) return;

    if (!isSupabaseConfigured || !supabase) {
      setFormError(copy.supabaseNotConfigured);
      return;
    }

    if (!apptForm.appointment_date || !apptForm.appointment_time) {
      setFormError(copy.apptRequired);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const { data: createdAppt, error: apptErr } = await supabase
        .from('appointments')
        .insert({
          patient_id: apptModalPatient.patient_id,
          appointment_date: apptForm.appointment_date,
          appointment_time: apptForm.appointment_time,
          department: apptForm.department,
          notes: apptForm.notes.trim() || null,
          status: 'SCHEDULED',
          created_by: user?.user_id || null,
        })
        .select()
        .single();

      if (apptErr) {
        throw apptErr;
      }

      try {
        await supabase.from('audit_logs').insert({
          actor_id: user?.user_id || null,
          action: 'CREATE_APPOINTMENT',
          table_name: 'appointments',
          record_id: createdAppt.appointment_id,
          safe_metadata: {
            patient_number: apptModalPatient.patient_number,
            appointment_date: apptForm.appointment_date,
            appointment_time: apptForm.appointment_time,
            department: apptForm.department,
          },
        });
      } catch (_auditErr) {
        // Ignore non-blocking audit log error
      }

      const displayName = formatAppointmentPatientName(apptModalPatient, copy);

      await sendStaffNotification({
        title: copy.notifNewApptTitle,
        message: `${displayName} (${apptModalPatient.patient_number}) — ${apptForm.appointment_date} ${apptForm.appointment_time}`,
        type: 'APPOINTMENT',
        target_role: `${ROLES.ADMINISTRATOR},${ROLES.MANAGER}`,
        created_by: user?.user_id || null,
      });

      setFeedback(
        copy.apptCreatedMsg(
          displayName,
          apptModalPatient.patient_number,
          apptForm.appointment_date,
          apptForm.appointment_time
        )
      );
      await loadAppointmentsForDate(apptForm.appointment_date);
      setApptModalPatient(null);
    } catch (err) {
      setFormError(err.message || copy.apptErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateAppointmentStatus = async (appointmentId, nextStatus) => {
    if (!appointmentId || !isSupabaseConfigured || !supabase) return;

    setUpdatingApptId(appointmentId);
    setFormError('');
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status: nextStatus })
        .eq('appointment_id', appointmentId);

      if (error) {
        throw error;
      }

      setDayAppointments((prev) =>
        prev.map((a) =>
          a.appointment_id === appointmentId ? { ...a, status: nextStatus } : a
        )
      );

      try {
        await supabase.from('audit_logs').insert({
          actor_id: user?.user_id || null,
          action: 'UPDATE_APPOINTMENT_STATUS',
          table_name: 'appointments',
          record_id: appointmentId,
          safe_metadata: { status: nextStatus },
        });
      } catch (_auditErr) {
        // Ignore non-blocking audit log error
      }
    } catch (err) {
      setFormError(err.message || copy.statusUpdateErr);
    } finally {
      setUpdatingApptId(null);
    }
  };

  const selectedTypeMeta = PATIENT_TYPES[form.patient_type] || {
    identifierLabel: copy.identifierFallback,
  };

  const regionZones = getZonesForRegion(addressParts.region);
  const effectiveZone =
    addressParts.zone === OTHER_LOCATION_OPTION
      ? customAddressParts.zone
      : addressParts.zone;
  const _zoneWeredas = getWeredasForZone(effectiveZone);

  return (
    <div>
      <PageHeader
        title={t('patients.title')}
        description={t('patients.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadPatients}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {copy.refresh}
            </button>
            {canRegisterPatient && (
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setDuplicateWarnings([]);
                  setAddressParts(EMPTY_ADDRESS_PARTS);
                  setCustomAddressParts(EMPTY_CUSTOM_ADDRESS_PARTS);
                  setRegModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs"
              >
                <UserPlus className="h-4 w-4" />
                {t('patients.registerBtn')}
              </button>
            )}
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-xs font-semibold underline"
          >
            {copy.dismiss}
          </button>
        </div>
      )}

      {formError && !regModalOpen && !visitModalPatient && !apptModalPatient && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {formError}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('patients.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="ALL">{t('patients.allCategories')}</option>
          <option value="STUDENT">{copy.studentRedOpt}</option>
          <option value="COMMUNITY">{copy.communityBlueOpt}</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">{copy.colPatientNo}</th>
              <th className="px-4 py-3">{copy.colFullName}</th>
              <th className="px-4 py-3">{copy.colCategoryCard}</th>
              <th className="px-4 py-3">{copy.colIdentifier}</th>
              <th className="px-4 py-3">{copy.colDobSex}</th>
              <th className="px-4 py-3">{copy.colPhone}</th>
              <th className="px-4 py-3 text-right">{copy.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  {copy.loadingPatients}
                </td>
              </tr>
            ) : patients.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  {copy.noMatchingPatients}
                </td>
              </tr>
            ) : (
              patients.map((p) => {
                const telHref = sanitizeTelHref(p.phone_number);
                const primaryId = p.identifiers?.[0]?.identifier_value || '—';
                return (
                  <tr key={p.patient_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {p.patient_number}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {p.is_emergency_provisional ? copy.unidentifiedEmergency : p.full_name}
                    </td>
                    <td className="px-4 py-3">
                      <PatientCardBadge
                        patientType={p.patient_type}
                        cardColor={p.card_color}
                        isProvisional={p.is_emergency_provisional}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                      {primaryId}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {formatDate(p.date_of_birth)} • {copy.sexMap[p.sex] || p.sex}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                      {p.phone_number || copy.noPhone}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          to={`/patients/${p.patient_id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          {copy.profileBtn}
                        </Link>
                        {can('CREATE_VISIT') && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormError('');
                              setVisitType('OPD');
                              setVisitPriority('ROUTINE');
                              setVisitModalPatient(p);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {copy.openVisitBtn}
                          </button>
                        )}
                        {canScheduleAppointment && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormError('');
                              const todayStr = new Date().toISOString().slice(0, 10);
                              setApptForm({
                                appointment_date: todayStr,
                                appointment_time: '09:00',
                                department: 'OPD',
                                notes: '',
                              });
                              setApptModalPatient(p);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            {copy.appointmentBtn}
                          </button>
                        )}
                        {telHref && (
                          <a
                            href={telHref}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                            {copy.callBtn}
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Register Modal */}
      <Modal
        open={regModalOpen}
        onClose={() => setRegModalOpen(false)}
        title={copy.regModalTitle}
      >
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          {copy.regModalSubtitle}
        </p>

        {formError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {formError}
          </div>
        )}

        {duplicateWarnings.length > 0 && (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <p className="font-semibold">{copy.possibleDupTitle}</p>
            <ul className="mt-1.5 space-y-1">
              {duplicateWarnings.map((w) => (
                <li key={w.patient.patient_id} className="flex items-center justify-between gap-2">
                  <span>
                    {w.patient.full_name} ({w.patient.patient_number}) — {w.reason}
                  </span>
                  <Link
                    to={`/patients/${w.patient.patient_id}`}
                    className="font-semibold underline"
                  >
                    {copy.openRecord}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {copy.patientCategoryLabel}
              </label>
              <select
                value={form.patient_type}
                onChange={(e) => setForm({ ...form, patient_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="STUDENT">{copy.studentRedOpt}</option>
                <option value="COMMUNITY">{copy.communityBlueOpt}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {selectedTypeMeta.identifierLabel}
              </label>
              <input
                type="text"
                value={form.identifier_value}
                onChange={(e) => setForm({ ...form, identifier_value: e.target.value })}
                placeholder={
                  form.patient_type === 'STUDENT'
                    ? copy.studentIdPlaceholder
                    : copy.communityIdPlaceholder
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              {copy.fullNameLabel}
            </label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {copy.phoneLabel}
              </label>
              <input
                type="text"
                value={form.phone_number}
                onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {copy.dobLabel}
              </label>
              <input
                type="date"
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {copy.sexLabel}
              </label>
              <select
                value={form.sex}
                onChange={(e) => setForm({ ...form, sex: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="MALE">{copy.sexMap.MALE}</option>
                <option value="FEMALE">{copy.sexMap.FEMALE}</option>
                <option value="OTHER">{copy.sexMap.OTHER}</option>
                <option value="UNKNOWN">{copy.sexMap.UNKNOWN}</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {copy.addressSectionLabel}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  {copy.regionLabel}
                </label>
                <select
                  value={addressParts.region}
                  onChange={(e) => {
                    setAddressParts({
                      ...addressParts,
                      region: e.target.value,
                      zone: '',
                      wereda: '',
                      kebele: '',
                    });
                    setCustomAddressParts(EMPTY_CUSTOM_ADDRESS_PARTS);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">{copy.selectRegionOpt}</option>
                  {ETHIOPIA_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  {copy.zoneLabel}
                </label>
                <select
                  disabled={!addressParts.region}
                  value={addressParts.zone}
                  onChange={(e) => {
                    setAddressParts({
                      ...addressParts,
                      zone: e.target.value,
                      wereda: '',
                      kebele: '',
                    });
                    setCustomAddressParts((prev) => ({ ...prev, wereda: '', kebele: '' }));
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">{copy.selectZoneOpt}</option>
                  {regionZones.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                  <option value={OTHER_LOCATION_OPTION}>{copy.otherOption}</option>
                </select>
                {addressParts.zone === OTHER_LOCATION_OPTION && (
                  <input
                    type="text"
                    placeholder={copy.zonePlaceholder}
                    value={customAddressParts.zone}
                    onChange={(e) =>
                      setCustomAddressParts({ ...customAddressParts, zone: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  {copy.weredaLabel}
                </label>
                <input
                  type="text"
                  placeholder={copy.weredaPlaceholder}
                  value={
                    addressParts.wereda === OTHER_LOCATION_OPTION
                      ? customAddressParts.wereda
                      : addressParts.wereda
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setAddressParts((prev) => ({ ...prev, wereda: val }));
                    setCustomAddressParts((prev) => ({ ...prev, wereda: val }));
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  {copy.kebeleLabel}
                </label>
                <input
                  type="text"
                  placeholder={copy.kebelePlaceholder}
                  value={
                    addressParts.kebele === OTHER_LOCATION_OPTION
                      ? customAddressParts.kebele
                      : addressParts.kebele
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setAddressParts((prev) => ({ ...prev, kebele: val }));
                    setCustomAddressParts((prev) => ({ ...prev, kebele: val }));
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  {copy.houseNoLabel}
                </label>
                <input
                  type="text"
                  placeholder={copy.houseNoPlaceholder}
                  value={addressParts.houseNo}
                  onChange={(e) =>
                    setAddressParts({ ...addressParts, houseNo: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleRunDuplicateCheck}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <Search className="h-3.5 w-3.5" />
              {copy.checkDuplicatesBtn}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRegModalOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {submitting ? copy.savingBtn : copy.savePatientBtn}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Open Visit Modal */}
      <Modal
        open={Boolean(visitModalPatient)}
        onClose={() => setVisitModalPatient(null)}
        title={copy.visitModalTitle}
      >
        {visitModalPatient && (
          <form onSubmit={handleCreateVisit} className="space-y-4">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {visitModalPatient.full_name} ({visitModalPatient.patient_number})
            </p>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {copy.visitTypeLabel}
              </label>
              <select
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {Object.entries(copy.visitTypes).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {copy.priorityLabel}
              </label>
              <select
                value={visitPriority}
                onChange={(e) => setVisitPriority(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {Object.entries(copy.priorities).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVisitModalPatient(null)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {submitting ? copy.creatingBtn : copy.createVisitBtn}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Appointment Modal */}
      <Modal
        open={Boolean(apptModalPatient)}
        onClose={() => setApptModalPatient(null)}
        title={copy.apptModalTitle}
      >
        {apptModalPatient && (
          <div className="space-y-4">
            <form onSubmit={handleCreateAppointment} className="space-y-4">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {formatAppointmentPatientName(apptModalPatient, copy)} ({apptModalPatient.patient_number})
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                    {copy.apptDateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={apptForm.appointment_date}
                    onChange={(e) =>
                      setApptForm({ ...apptForm, appointment_date: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                    {copy.apptTimeLabel}
                  </label>
                  <input
                    type="time"
                    required
                    value={apptForm.appointment_time}
                    onChange={(e) =>
                      setApptForm({ ...apptForm, appointment_time: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {conflictingAppt && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <Clock className="h-4 w-4 shrink-0" />
                  {copy.conflictWarning(normalizeTimeHM(apptForm.appointment_time))}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  {copy.apptDepartmentLabel}
                </label>
                <select
                  value={apptForm.department}
                  onChange={(e) => setApptForm({ ...apptForm, department: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {Object.entries(copy.apptDepartments).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  {copy.apptNotesLabel}
                </label>
                <textarea
                  rows={2}
                  value={apptForm.notes}
                  onChange={(e) => setApptForm({ ...apptForm, notes: e.target.value })}
                  placeholder={copy.apptNotesPlaceholder}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApptModalPatient(null)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submitting ? copy.schedulingBtn : copy.saveApptBtn}
                </button>
              </div>
            </form>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase text-slate-500">
                {copy.dayScheduleTitle}
              </h3>
              {loadingAppts ? (
                <p className="mt-2 text-xs text-slate-500">{copy.loadingSchedule}</p>
              ) : dayAppointments.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">{copy.noApptsForDate}</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {dayAppointments.map((a) => (
                    <div
                      key={a.appointment_id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div>
                        <span className="font-mono font-semibold">
                          {normalizeTimeHM(a.appointment_time)}
                        </span>{' '}
                        — {formatAppointmentPatientName(a.patient, copy)} ({a.department})
                        <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-slate-700">
                          {copy.statusLabels[a.status] || a.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {a.status === 'SCHEDULED' && (
                          <>
                            <button
                              type="button"
                              disabled={updatingApptId === a.appointment_id}
                              onClick={() =>
                                handleUpdateAppointmentStatus(a.appointment_id, 'COMPLETED')
                              }
                              className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              {copy.completeBtn}
                            </button>
                            <button
                              type="button"
                              disabled={updatingApptId === a.appointment_id}
                              onClick={() =>
                                handleUpdateAppointmentStatus(a.appointment_id, 'CANCELLED')
                              }
                              className="inline-flex items-center gap-0.5 rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              <XCircle className="h-3 w-3" />
                              {copy.cancelApptBtn}
                            </button>
                          </>
                        )}
                        {a.status !== 'SCHEDULED' && (
                          <button
                            type="button"
                            disabled={updatingApptId === a.appointment_id}
                            onClick={() =>
                              handleUpdateAppointmentStatus(a.appointment_id, 'SCHEDULED')
                            }
                            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {copy.reopenBtn}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}