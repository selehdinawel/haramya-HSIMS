import React, { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  CheckCircle2,
  Edit3,
  FlaskConical,
  Lock,
  Pill,
  RefreshCw,
  ScanLine,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDateTime } from '../../utils/patientNumber';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';
import { ROLES } from '../../utils/constants';

const ROLE_TARGETS = {
  LAB: ROLES.LAB_TECH,
  ULTRASOUND: ROLES.ULTRASOUND_STAFF,
  PHARMACY: ROLES.PHARMACIST,
  INPATIENT: ROLES.NURSE,
};

async function sendStaffNotification({
  title,
  message,
  type = 'INFO',
  target_role = 'ALL',
  created_by = null,
}) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.from('notifications').insert({
      title,
      message,
      type,
      target_role,
      created_by,
    });
    if (error) {
      console.error('Notification insert error:', error);
    }
  } catch (_err) {
    // Non-blocking notification insert
  }
}

const CONSULT_COPY = {
  en: {
    refresh: 'Refresh',
    dismiss: 'Dismiss',
    formTitle: 'New Clinical Consultation',
    activeVisitLabel: 'Active Visit *',
    selectVisitPlaceholder: 'Select visit...',
    deptLabel: 'Dept',
    depts: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
    },
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
      FOLLOW_UP: 'Follow-Up',
      COUNSELING: 'Counseling',
    },
    historyLabel: 'History & Symptoms',
    examLabel: 'Physical Examination',
    diagnosisLabel: 'Clinician Diagnosis *',
    diagnosisPlaceholder: 'Clinician-entered diagnosis',
    planLabel: 'Treatment Plan & Follow-Up',
    finalizeCheckbox: 'Finalize record (subsequent edits require an audit-logged amendment reason)',
    savingBtn: 'Saving...',
    saveConsultBtn: 'Save Consultation',
    recordsTitle: (count) => `Consultation Records (${count})`,
    loadingRecords: 'Loading consultation records from Supabase...',
    noRecords: 'No consultation records found.',
    unknownPatient: 'Unknown Patient',
    diagnosisPrefix: 'Diagnosis:',
    finalizedBadge: 'Finalized',
    historyPrefix: 'History:',
    examPrefix: 'Exam:',
    planPrefix: 'Plan:',
    orderLabBtn: 'Order Lab',
    orderUltrasoundBtn: 'Order Ultrasound',
    prescribeBtn: 'Prescribe',
    admitBtn: 'Admit',
    amendAuditedBtn: 'Amend (Audited)',
    editFinalizeBtn: 'Edit / Finalize',
    cancelBtn: 'Cancel',
    submitBtn: 'Submit',
    submittingBtn: 'Submitting...',
    labModalTitle: 'Order Laboratory Test',
    requestedTestLabel: 'Requested Test *',
    requestedTestPlaceholder: 'e.g. Complete Blood Count (CBC)',
    clinicalNotesLabel: 'Clinical Notes',
    usModalTitle: 'Order Ultrasound Scan',
    scanTypeLabel: 'Scan Type *',
    scanTypePlaceholder: 'e.g. Abdominal Ultrasound',
    requestDetailsLabel: 'Request Details',
    appointmentDateLabel: 'Preferred Date',
    rxModalTitle: 'Prescribe Medication',
    medicineLabel: 'Medicine *',
    doseLabel: 'Dose *',
    frequencyLabel: 'Frequency *',
    durationLabel: 'Duration *',
    quantityLabel: 'Quantity *',
    instructionsLabel: 'Instructions',
    rxNotesLabel: 'Prescription Notes',
    admModalTitle: 'Admit Patient to Inpatient Ward',
    wardBedLabel: 'Ward / Bed *',
    wardBedPlaceholder: 'General Ward - Bed 01',
    admReasonLabel: 'Admission Reason *',
    careNotesLabel: 'Care Notes',
    amendModalTitle: 'Amend Consultation Record',
    amendReasonLabel: 'Amendment Reason (Audit Logged) *',
    amendReasonPlaceholder: 'Explain why this consultation is being updated...',
    loadErr: 'Failed to load consultations from Supabase.',
    selectVisitErr: 'Please select an active patient visit.',
    consultSavedMsg: 'Clinical consultation recorded and linked to visit.',
    saveConsultErr: 'Failed to save consultation.',
    labOrderedMsg: (test) => `Lab request (${test}) created.`,
    labErr: 'Failed to create lab order.',
    usOrderedMsg: (scan) => `Ultrasound request (${scan}) created.`,
    usErr: 'Failed to create ultrasound order.',
    rxSentMsg: 'Prescription sent to Pharmacy.',
    rxErr: 'Failed to create prescription.',
    admRecordedMsg: (name) => `Inpatient admission recorded for ${name}.`,
    defaultPatientLabel: 'patient',
    admErr: 'Failed to admit patient.',
    amendLoggedMsg: 'Clinical amendment logged with audit trail.',
    defaultAmendReason: 'Clinical record updated',
    amendErr: 'Failed to amend consultation.',
    notifLabTitle: 'New Lab Order',
    notifUsTitle: 'New Ultrasound Order',
    notifRxTitle: 'New Medication Prescription',
    notifAdmitTitle: 'New Inpatient Admission',
  },
  am: {
    refresh: 'አድስ',
    dismiss: 'ዝጋ',
    formTitle: 'አዲስ የህክምና ምርመራ መዝግብ',
    activeVisitLabel: 'ንቁ ጉብኝት *',
    selectVisitPlaceholder: 'ጉብኝት ይምረጡ...',
    deptLabel: 'ክፍል',
    depts: {
      OPD: 'OPD',
      EMERGENCY: 'ድንገተኛ (Emergency)',
    },
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'ድንገተኛ',
      FOLLOW_UP: 'የክትትል ቀጠሮ',
      COUNSELING: 'የምክር አገልግሎት',
    },
    historyLabel: 'የህመም ታሪክ እና ምልክቶች',
    examLabel: 'አካላዊ ምርመራ',
    diagnosisLabel: 'የሐኪም ምርመራ ውጤት (Diagnosis) *',
    diagnosisPlaceholder: 'በሐኪም የተገለጸ የህመም አይነት',
    planLabel: 'የህክምና እቅድ እና ክትትል',
    finalizeCheckbox: 'መዝገቡን ያጽድቁ (ከዚህ በኋላ የሚደረጉ ማሻሻያዎች ምክንያት በኦዲት ይመዘገባሉ)',
    savingBtn: 'በማስቀመጥ ላይ...',
    saveConsultBtn: 'ምርመራ አስቀምጥ',
    recordsTitle: (count) => `የምርመራ መዝገቦች (${count})`,
    loadingRecords: 'የምርመራ መዝገቦች ከSupabase በመጫን ላይ...',
    noRecords: 'የተመዘገበ የምርመራ መዝገብ አልተገኘም።',
    unknownPatient: 'ያልታወቀ ታካሚ',
    diagnosisPrefix: 'ምርመራ ውጤት፦',
    finalizedBadge: 'የጸደቀ',
    historyPrefix: 'ታሪክ፦',
    examPrefix: 'አካላዊ ምርመራ፦',
    planPrefix: 'እቅድ፦',
    orderLabBtn: 'ላብራቶሪ እዘዝ',
    orderUltrasoundBtn: 'አልትራሳውንድ እዘዝ',
    prescribeBtn: 'መድሃኒት እዘዝ',
    admitBtn: 'አስገባ (Admit)',
    amendAuditedBtn: 'አሻሽል (በኦዲት)',
    editFinalizeBtn: 'አርም / አጽድቅ',
    cancelBtn: 'ሰርዝ',
    submitBtn: 'ላክ',
    submittingBtn: 'በመላክ ላይ...',
    labModalTitle: 'የላብራቶሪ ምርመራ እዘዝ',
    requestedTestLabel: 'የተጠየቀ ምርመራ *',
    requestedTestPlaceholder: 'ለምሳሌ Complete Blood Count (CBC)',
    clinicalNotesLabel: 'ክሊኒካዊ ማስታወሻዎች',
    usModalTitle: 'የአልትራሳውንድ ምርመራ እዘዝ',
    scanTypeLabel: 'የስካን አይነት *',
    scanTypePlaceholder: 'ለምሳሌ Abdominal Ultrasound',
    requestDetailsLabel: 'የትዕዛዝ ዝርዝር',
    appointmentDateLabel: 'ተመራጭ ቀን',
    rxModalTitle: 'መድሃኒት እዘዝ',
    medicineLabel: 'መድሃኒት *',
    doseLabel: 'መጠን (Dose) *',
    frequencyLabel: 'ድግግሞሽ (Frequency) *',
    durationLabel: 'ቆይታ (Duration) *',
    quantityLabel: 'ብዛት *',
    instructionsLabel: 'የአጠቃቀም መመሪያ',
    rxNotesLabel: 'የማዘዣ ማስታወሻ',
    admModalTitle: 'ታካሚውን ወደ ተኝቶ ህክምና ክፍል አስገባ',
    wardBedLabel: 'ክፍል / አልጋ *',
    wardBedPlaceholder: 'ጠቅላላ ክፍል - አልጋ 01',
    admReasonLabel: 'የመግቢያ ምክንያት *',
    careNotesLabel: 'የእንክብካቤ ማስታወሻ',
    amendModalTitle: 'የምርመራ መዝገብ አሻሽል',
    amendReasonLabel: 'የማሻሻያ ምክንያት (በኦዲት ይመዘገባል) *',
    amendReasonPlaceholder: 'ይህ ምርመራ ለምን እንደተሻሻለ ይግለጹ...',
    loadErr: 'የምርመራ መረጃን ከSupabase መጫን አልተቻለም።',
    selectVisitErr: 'እባክዎ ንቁ የታካሚ ጉብኝት ይምረጡ።',
    consultSavedMsg: 'የህክምና ምርመራው ተመዝግቦ ከጉብኝቱ ጋር ተያይዟል።',
    saveConsultErr: 'ምርመራውን ማስቀመጥ አልተቻለም።',
    labOrderedMsg: (test) => `የላብራቶሪ ጥያቄ (${test}) ተፈጥሯል።`,
    labErr: 'የላብራቶሪ ትዕዛዝ መፍጠር አልተቻለም።',
    usOrderedMsg: (scan) => `የአልትራሳውንድ ጥያቄ (${scan}) ተፈጥሯል።`,
    usErr: 'የአልትራሳውንድ ትዕዛዝ መፍጠር አልተቻለም።',
    rxSentMsg: 'የመድሃኒት ማዘዣ ወደ ፋርማሲ ተልኳል።',
    rxErr: 'ማዘዣ መፍጠር አልተቻለም።',
    admRecordedMsg: (name) => `ለ${name} የተኝቶ ህክምና መግቢያ ተመዝግቧል።`,
    defaultPatientLabel: 'ታካሚ',
    admErr: 'ታካሚውን ማስገባት አልተቻለም።',
    amendLoggedMsg: 'የምርመራ ማሻሻያ በኦዲት መዝገብ ተመዝግቧል።',
    defaultAmendReason: 'ክሊኒካዊ መዝገብ ተሻሽሏል',
    amendErr: 'ምርመራውን ማሻሻል አልተቻለም።',
    notifLabTitle: 'አዲስ የላቦራቶሪ ትእዛዝ',
    notifUsTitle: 'አዲስ የአልትራሳውንድ ትእዛዝ',
    notifRxTitle: 'አዲስ የመድሃኒት ማዘዣ',
    notifAdmitTitle: 'አዲስ የተኝቶ ህክምና መግቢያ',
  },
  om: {
    refresh: 'Haaromsi',
    dismiss: 'Cufi',
    formTitle: 'Qorannoo Yaalaa Haaraa Galmeessi',
    activeVisitLabel: 'Daawwannaa Banaa *',
    selectVisitPlaceholder: 'Daawwannaa filadhu...',
    deptLabel: 'Kutaa',
    depts: {
      OPD: 'OPD',
      EMERGENCY: 'Hatattamaa',
    },
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Hatattamaa',
      FOLLOW_UP: 'Hordoffii',
      COUNSELING: 'Gorsa',
    },
    historyLabel: 'Seenaa Dhukkubaa fi Mallattoolee',
    examLabel: 'Qorannoo Qaamaa',
    diagnosisLabel: 'Adda Baasaa Dhukkubaa (Diagnosis) *',
    diagnosisPlaceholder: 'Maqaa dhukkubaa ogeessaan galmaa’e',
    planLabel: 'Karoora Yaalaa fi Hordoffii',
    finalizeCheckbox: 'Galmee mirkaneessi (fooyya’insi itti aanu sababa waliin ni galmaa’a)',
    savingBtn: 'Ol kaa’aa jira...',
    saveConsultBtn: 'Qorannoo Ol Kaa’i',
    recordsTitle: (count) => `Galmee Qorannoo (${count})`,
    loadingRecords: 'Galmee qorannoo Supabase irraa fe’aa jira...',
    noRecords: 'Galmeen qorannoo hin argamne.',
    unknownPatient: 'Dhukkubsataa Hin Beekamne',
    diagnosisPrefix: 'Adda Baasaa:',
    finalizedBadge: 'Mirkanaa’eera',
    historyPrefix: 'Seenaa:',
    examPrefix: 'Qorannoo:',
    planPrefix: 'Karoora:',
    orderLabBtn: 'Laabooraatoorii Ajaji',
    orderUltrasoundBtn: 'Altraasaawundii Ajaji',
    prescribeBtn: 'Qoricha Ajaji',
    admitBtn: 'Ciisichaaf Galchi',
    amendAuditedBtn: 'Fooyyessi (Odiitii)',
    editFinalizeBtn: 'Gulaali / Mirkaneessi',
    cancelBtn: 'Haqi',
    submitBtn: 'Ergi',
    submittingBtn: 'Ergaa jira...',
    labModalTitle: 'Qorannoo Laabooraatoorii Ajaji',
    requestedTestLabel: 'Qorannoo Gaafatame *',
    requestedTestPlaceholder: 'fkn Complete Blood Count (CBC)',
    clinicalNotesLabel: 'Yaadannoo Yaalaa',
    usModalTitle: 'Altraasaawundii Ajaji',
    scanTypeLabel: 'Gosa Iskaanii *',
    scanTypePlaceholder: 'fkn Abdominal Ultrasound',
    requestDetailsLabel: 'Ibsa Ajajaa',
    appointmentDateLabel: 'Guyyaa Filatamaa',
    rxModalTitle: 'Qoricha Ajaji',
    medicineLabel: 'Qoricha *',
    doseLabel: 'Hamma (Dose) *',
    frequencyLabel: 'Irra Deebii *',
    durationLabel: 'Yeroo *',
    quantityLabel: 'Baay’ina *',
    instructionsLabel: 'Qajeelfama Fudhannaa',
    rxNotesLabel: 'Yaadannoo Ajajaa',
    admModalTitle: 'Dhukkubsataa Kutaa Ciisichaatti Galchi',
    wardBedLabel: 'Kutaa / Siree *',
    wardBedPlaceholder: 'Kutaa Waliigalaa - Siree 01',
    admReasonLabel: 'Sababa Seensaa *',
    careNotesLabel: 'Yaadannoo Kunuunsaa',
    amendModalTitle: 'Galmee Qorannoo Fooyyessi',
    amendReasonLabel: 'Sababa Fooyya’insaa (Odiitiin Galmaa’a) *',
    amendReasonPlaceholder: 'Sababa qorannoon kun itti fooyya’e ibsi...',
    loadErr: 'Galmee qorannoo Supabase irraa fe’uun hin danda’amne.',
    selectVisitErr: 'Maaloo daawwannaa dhukkubsataa banaa filadhaa.',
    consultSavedMsg: 'Qorannoon yaalaa galmaa’ee daawwannaa waliin walqabsiifameera.',
    saveConsultErr: 'Qorannoo ol kaa’uun hin danda’amne.',
    labOrderedMsg: (test) => `Gaaffiin laabooraatoorii (${test}) uumameera.`,
    labErr: 'Ajaja laabooraatoorii uumuun hin danda’amne.',
    usOrderedMsg: (scan) => `Gaaffiin altraasaawundii (${scan}) uumameera.`,
    usErr: 'Ajaja altraasaawundii uumuun hin danda’amne.',
    rxSentMsg: 'Ajajni qorichaa gara Faarmaasiitti ergameera.',
    rxErr: 'Ajaja qorichaa uumuun hin danda’amne.',
    admRecordedMsg: (name) => `${name}f seensi kutaa ciisichaa galmaa’eera.`,
    defaultPatientLabel: 'dhukkubsataa',
    admErr: 'Dhukkubsataa ciisichaaf galchuun hin danda’amne.',
    amendLoggedMsg: 'Fooyya’insi qorannoo odiitii waliin galmaa’eera.',
    defaultAmendReason: 'Galmeen yaalaa fooyya’eera',
    amendErr: 'Qorannoo fooyyessuun hin danda’amne.',
    notifLabTitle: 'Ajaja Laabooraatoorii Haaraa',
    notifUsTitle: 'Ajaja Altraasaawundii Haaraa',
    notifRxTitle: 'Ajaja Qoricha Haaraa',
    notifAdmitTitle: 'Seensa Kutaa Ciisichaa Haaraa',
  },
};

export function ConsultationsPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t, language = 'am' } = useLanguage();
  const copy = CONSULT_COPY[language] || CONSULT_COPY.am;

  const isClinician = (user?.roles || []).some((r) =>
    ['DOCTOR', 'CLINICIAN', 'ADMINISTRATOR'].includes(String(r).toUpperCase())
  );
  const canWriteConsult = isClinician || can('WRITE_CONSULTATION');
  const canOrderLab = isClinician || can('ORDER_LAB');
  const canOrderUltrasound = isClinician || can('ORDER_ULTRASOUND');
  const canPrescribe = isClinician || can('WRITE_PRESCRIPTION');
  const canAdmit = isClinician || can('ADMIT_PATIENT');

  const [consultations, setConsultations] = useState([]);
  const [activeVisits, setActiveVisits] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    visit_id: '',
    department: 'OPD',
    history: '',
    symptoms: '',
    examination: '',
    diagnosis: '',
    treatment_plan: '',
    interventions: '',
    disposition: '',
    follow_up: '',
    is_finalized: false,
  });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [labTarget, setLabTarget] = useState(null);
  const [labForm, setLabForm] = useState({ requested_test: '', clinical_notes: '' });

  const [usTarget, setUsTarget] = useState(null);
  const [usForm, setUsForm] = useState({ scan_type: '', request_details: '', appointment_date: '' });

  const [rxTarget, setRxTarget] = useState(null);
  const [rxForm, setRxForm] = useState({
    medicine_id: '',
    dose: '',
    frequency: 'BID',
    duration: '5 days',
    quantity: 10,
    instructions: '',
    notes: '',
  });

  const [admTarget, setAdmTarget] = useState(null);
  const [admForm, setAdmForm] = useState({ ward_or_bed: '', reason: '', care_notes: '' });

  const [amendTarget, setAmendTarget] = useState(null);
  const [amendForm, setAmendForm] = useState({ diagnosis: '', treatment_plan: '', reason: '' });

  const loadConsultationData = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      const localConsults = store.listConsultations(user);
      const localVisits = store
        .listVisits(user)
        .filter((v) => v.status === 'OPEN' || v.status === 'IN_PROGRESS');
      const localMeds = can('VIEW_PHARMACY') || isClinician ? store.listMedicines(user) : [];
      setConsultations(localConsults);
      setActiveVisits(localVisits);
      setMedicines(localMeds);
      if (localVisits[0]?.visit_id) {
        setForm((prev) => ({ ...prev, visit_id: prev.visit_id || localVisits[0].visit_id }));
      }
      if (localMeds[0]?.medicine_id) {
        setRxForm((prev) => ({ ...prev, medicine_id: prev.medicine_id || localMeds[0].medicine_id }));
      }
      return;
    }

    setLoading(true);
    setError('');
    try {
      const consultQuery = supabase
        .from('consultations')
        .select(
          'consult_id, visit_id, clinician_id, department, history, symptoms, examination, diagnosis, treatment_plan, interventions, disposition, follow_up, is_finalized, created_at, visit:visits(visit_id, patient_id, visit_type, status, patient:patients(patient_id, patient_number, full_name, patient_type, card_color))'
        )
        .order('created_at', { ascending: false })
        .limit(40);

      const visitsQuery = supabase
        .from('visits')
        .select(
          'visit_id, patient_id, visit_type, priority, status, patient:patients(patient_id, patient_number, full_name)'
        )
        .in('status', ['OPEN', 'IN_PROGRESS'])
        .order('created_at', { ascending: false });

      const medsQuery =
        can('VIEW_PHARMACY') || isClinician
          ? supabase
              .from('medicines')
              .select('medicine_id, name, strength, form, stock_quantity')
              .order('name', { ascending: true })
          : Promise.resolve({ data: [], error: null });

      const [
        { data: consultData, error: consultErr },
        { data: visitsData, error: visitsErr },
        { data: medsData, error: medsErr },
      ] = await Promise.all([consultQuery, visitsQuery, medsQuery]);

      if (consultErr) throw consultErr;
      if (visitsErr) throw visitsErr;
      if (medsErr) throw medsErr;

      const formattedConsults = (consultData || []).map((item) => ({
        ...item,
        patient: item.visit?.patient || null,
        amendments: [],
      }));
      const openVisits = visitsData || [];
      const medList = medsData || [];

      setConsultations(formattedConsults);
      setActiveVisits(openVisits);
      setMedicines(medList);

      if (openVisits[0]?.visit_id) {
        setForm((prev) => ({ ...prev, visit_id: prev.visit_id || openVisits[0].visit_id }));
      }
      if (medList[0]?.medicine_id) {
        setRxForm((prev) => ({ ...prev, medicine_id: prev.medicine_id || medList[0].medicine_id }));
      }
    } catch (err) {
      setError(err.message || copy.loadErr);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user, can, isClinician, copy.loadErr]);

  useEffect(() => {
    loadConsultationData();
  }, [loadConsultationData]);

  const handleCreateConsult = async (e) => {
    e.preventDefault();
    setError('');

    if (!isSupabaseMode || !supabase) {
      try {
        store.createConsultation(user, form);
        setFeedback(copy.consultSavedMsg);
        setForm((prev) => ({
          ...prev,
          history: '',
          symptoms: '',
          examination: '',
          diagnosis: '',
          treatment_plan: '',
          interventions: '',
          disposition: '',
          follow_up: '',
          is_finalized: false,
        }));
        loadConsultationData();
      } catch (err) {
        setError(err.message);
      }
      return;
    }

    if (!form.visit_id) {
      setError(copy.selectVisitErr);
      return;
    }

    setSubmitting(true);
    try {
      const { data: created, error: consultErr } = await supabase
        .from('consultations')
        .insert({
          visit_id: form.visit_id,
          clinician_id: user.user_id,
          department: form.department,
          history: form.history.trim() || null,
          symptoms: form.symptoms.trim() || null,
          examination: form.examination.trim() || null,
          diagnosis: form.diagnosis.trim(),
          treatment_plan: form.treatment_plan.trim() || null,
          interventions: form.interventions.trim() || null,
          disposition: form.disposition.trim() || null,
          follow_up: form.follow_up.trim() || null,
          is_finalized: Boolean(form.is_finalized),
        })
        .select()
        .single();

      if (consultErr) throw consultErr;

      await supabase.from('visits').update({ status: 'IN_PROGRESS' }).eq('visit_id', form.visit_id);

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'WRITE_CONSULTATION',
        table_name: 'consultations',
        record_id: created.consult_id,
        safe_metadata: {
          visit_id: form.visit_id,
          department: form.department,
          is_finalized: Boolean(form.is_finalized),
        },
      });

      setFeedback(copy.consultSavedMsg);
      setForm((prev) => ({
        ...prev,
        history: '',
        symptoms: '',
        examination: '',
        diagnosis: '',
        treatment_plan: '',
        interventions: '',
        disposition: '',
        follow_up: '',
        is_finalized: false,
      }));
      await loadConsultationData();
    } catch (err) {
      setError(err.message || copy.saveConsultErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderLab = async (e) => {
    e.preventDefault();
    if (!labTarget) return;
    setError('');

    const patientName = labTarget.patient?.full_name || copy.unknownPatient;
    const patientNo = labTarget.patient?.patient_number || '';
    const testName = labForm.requested_test.trim();

    if (!isSupabaseMode || !supabase) {
      store.createLabOrder(user, { consultation_id: labTarget.consult_id, ...labForm });
      setFeedback(copy.labOrderedMsg(testName));
      setLabTarget(null);
      setLabForm({ requested_test: '', clinical_notes: '' });
      return;
    }

    setSubmitting(true);
    try {
      const { data: created, error: err } = await supabase
        .from('lab_orders')
        .insert({
          consultation_id: labTarget.consult_id,
          requester_id: user.user_id,
          requested_test: testName,
          clinical_notes: labForm.clinical_notes.trim() || null,
          status: 'REQUESTED',
        })
        .select()
        .single();

      if (err) throw err;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'CREATE_LAB_ORDER',
        table_name: 'lab_orders',
        record_id: created.lab_order_id || created.id || labTarget.consult_id,
        safe_metadata: { requested_test: testName },
      });

      await sendStaffNotification({
        title: copy.notifLabTitle,
        message: `${patientName}${patientNo ? ` (${patientNo})` : ''} — ${testName}`,
        type: 'LAB_ORDER',
        target_role: ROLE_TARGETS.LAB,
        created_by: user?.user_id || null,
      });

      setFeedback(copy.labOrderedMsg(testName));
      setLabTarget(null);
      setLabForm({ requested_test: '', clinical_notes: '' });
    } catch (err) {
      setError(err.message || copy.labErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderUltrasound = async (e) => {
    e.preventDefault();
    if (!usTarget) return;
    setError('');

    const patientName = usTarget.patient?.full_name || copy.unknownPatient;
    const patientNo = usTarget.patient?.patient_number || '';
    const scanName = usForm.scan_type.trim();

    if (!isSupabaseMode || !supabase) {
      store.createUltrasoundOrder(user, { consultation_id: usTarget.consult_id, ...usForm });
      setFeedback(copy.usOrderedMsg(scanName));
      setUsTarget(null);
      setUsForm({ scan_type: '', request_details: '', appointment_date: '' });
      return;
    }

    setSubmitting(true);
    try {
      const { data: created, error: err } = await supabase
        .from('ultrasound_orders')
        .insert({
          consultation_id: usTarget.consult_id,
          requester_id: user.user_id,
          scan_type: scanName,
          request_details: usForm.request_details.trim() || null,
          status: 'REQUESTED',
        })
        .select()
        .single();

      if (err) throw err;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'CREATE_ULTRASOUND_ORDER',
        table_name: 'ultrasound_orders',
        record_id: created.ultrasound_order_id || created.id || usTarget.consult_id,
        safe_metadata: { scan_type: scanName },
      });

      await sendStaffNotification({
        title: copy.notifUsTitle,
        message: `${patientName}${patientNo ? ` (${patientNo})` : ''} — ${scanName}`,
        type: 'ULTRASOUND_ORDER',
        target_role: ROLE_TARGETS.ULTRASOUND,
        created_by: user?.user_id || null,
      });

      setFeedback(copy.usOrderedMsg(scanName));
      setUsTarget(null);
      setUsForm({ scan_type: '', request_details: '', appointment_date: '' });
    } catch (err) {
      setError(err.message || copy.usErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRx = async (e) => {
    e.preventDefault();
    if (!rxTarget) return;
    setError('');

    const patientName = rxTarget.patient?.full_name || copy.unknownPatient;
    const patientNo = rxTarget.patient?.patient_number || '';
    const medObj = medicines.find((m) => String(m.medicine_id) === String(rxForm.medicine_id));
    const medLabel = medObj ? `${medObj.name} (${rxForm.quantity})` : `Qty: ${rxForm.quantity}`;

    if (!isSupabaseMode || !supabase) {
      store.createPrescription(user, {
        consultation_id: rxTarget.consult_id,
        notes: rxForm.notes,
        items: [
          {
            medicine_id: rxForm.medicine_id,
            dose: rxForm.dose,
            frequency: rxForm.frequency,
            duration: rxForm.duration,
            quantity: Number(rxForm.quantity),
            instructions: rxForm.instructions,
          },
        ],
      });
      setFeedback(copy.rxSentMsg);
      setRxTarget(null);
      return;
    }

    setSubmitting(true);
    try {
      const { data: createdRx, error: rxErr } = await supabase
        .from('prescriptions')
        .insert({
          consultation_id: rxTarget.consult_id,
          prescriber_id: user.user_id,
          notes: rxForm.notes.trim() || null,
          status: 'PENDING',
        })
        .select()
        .single();

      if (rxErr) throw rxErr;

      const rxId = createdRx.prescription_id || createdRx.id;
      const { error: itemErr } = await supabase.from('prescription_items').insert({
        prescription_id: rxId,
        medicine_id: rxForm.medicine_id,
        dose: rxForm.dose.trim(),
        frequency: rxForm.frequency.trim(),
        duration: rxForm.duration.trim(),
        quantity: Number(rxForm.quantity),
        instructions: rxForm.instructions.trim() || null,
      });

      if (itemErr) throw itemErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'CREATE_PRESCRIPTION',
        table_name: 'prescriptions',
        record_id: rxId || rxTarget.consult_id,
        safe_metadata: { medicine_id: rxForm.medicine_id, quantity: Number(rxForm.quantity) },
      });

      await sendStaffNotification({
        title: copy.notifRxTitle,
        message: `${patientName}${patientNo ? ` (${patientNo})` : ''} — ${medLabel}`,
        type: 'PRESCRIPTION',
        target_role: ROLE_TARGETS.PHARMACY,
        created_by: user?.user_id || null,
      });

      setFeedback(copy.rxSentMsg);
      setRxTarget(null);
    } catch (err) {
      setError(err.message || copy.rxErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdmit = async (e) => {
    e.preventDefault();
    if (!admTarget) return;
    setError('');

    const patientName = admTarget.patient?.full_name || copy.defaultPatientLabel;
    const patientNo = admTarget.patient?.patient_number || '';
    const wardBed = admForm.ward_or_bed.trim();

    if (!isSupabaseMode || !supabase) {
      store.admitPatient(user, {
        patient_id: admTarget.patient?.patient_id,
        visit_id: admTarget.visit_id,
        ...admForm,
      });
      setFeedback(copy.admRecordedMsg(patientName));
      setAdmTarget(null);
      return;
    }

    setSubmitting(true);
    try {
      const { data: createdAdm, error: admErr } = await supabase
        .from('admissions')
        .insert({
          patient_id: admTarget.patient?.patient_id || admTarget.visit?.patient_id,
          visit_id: admTarget.visit_id,
          admitted_by: user.user_id,
          ward_or_bed: wardBed,
          reason: admForm.reason.trim(),
          care_notes: admForm.care_notes.trim() || null,
          status: 'ADMITTED',
        })
        .select()
        .single();

      if (admErr) throw admErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'ADMIT_PATIENT',
        table_name: 'admissions',
        record_id: createdAdm.admission_id || createdAdm.id || admTarget.visit_id,
        safe_metadata: { ward_or_bed: wardBed },
      });

      await sendStaffNotification({
        title: copy.notifAdmitTitle,
        message: `${patientName}${patientNo ? ` (${patientNo})` : ''} — ${wardBed}`,
        type: 'ADMISSION',
        target_role: ROLE_TARGETS.INPATIENT,
        created_by: user?.user_id || null,
      });

      setFeedback(copy.admRecordedMsg(patientName));
      setAdmTarget(null);
    } catch (err) {
      setError(err.message || copy.admErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAmend = async (e) => {
    e.preventDefault();
    if (!amendTarget) return;
    setError('');

    if (!isSupabaseMode || !supabase) {
      try {
        store.amendConsultation(
          user,
          amendTarget.consult_id,
          { diagnosis: amendForm.diagnosis, treatment_plan: amendForm.treatment_plan, is_finalized: true },
          amendForm.reason
        );
        setFeedback(copy.amendLoggedMsg);
        setAmendTarget(null);
        loadConsultationData();
      } catch (err) {
        setError(err.message);
      }
      return;
    }

    setSubmitting(true);
    try {
      const { error: updErr } = await supabase
        .from('consultations')
        .update({
          diagnosis: amendForm.diagnosis.trim(),
          treatment_plan: amendForm.treatment_plan.trim() || null,
          is_finalized: true,
        })
        .eq('consult_id', amendTarget.consult_id);

      if (updErr) throw updErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'AMEND_CONSULTATION',
        table_name: 'consultations',
        record_id: amendTarget.consult_id,
        safe_metadata: {
          reason: amendForm.reason.trim() || copy.defaultAmendReason,
          diagnosis: amendForm.diagnosis.trim(),
        },
      });

      setFeedback(copy.amendLoggedMsg);
      setAmendTarget(null);
      await loadConsultationData();
    } catch (err) {
      setError(err.message || copy.amendErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('consultations.title')}
        description={t('consultations.subtitle')}
        actions={
          <button
            type="button"
            onClick={loadConsultationData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {copy.refresh}
          </button>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback}
          </span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs font-semibold underline">
            {copy.dismiss}
          </button>
        </div>
      )}

      {error && !labTarget && !usTarget && !rxTarget && !admTarget && !amendTarget && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {canWriteConsult && (
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              {copy.formTitle}
            </h2>

            {error && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateConsult} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    {copy.activeVisitLabel}
                  </label>
                  <select
                    required
                    value={form.visit_id}
                    onChange={(e) => setForm({ ...form, visit_id: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">{copy.selectVisitPlaceholder}</option>
                    {activeVisits.map((v) => (
                      <option key={v.visit_id} value={v.visit_id}>
                        {v.patient?.full_name} ({v.patient?.patient_number}) —{' '}
                        {copy.visitTypes[v.visit_type] || v.visit_type}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    {copy.deptLabel}
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="OPD">{copy.depts.OPD}</option>
                    <option value="EMERGENCY">{copy.depts.EMERGENCY}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.historyLabel}
                </label>
                <textarea
                  rows={2}
                  value={form.history}
                  onChange={(e) => setForm({ ...form, history: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.examLabel}
                </label>
                <textarea
                  rows={2}
                  value={form.examination}
                  onChange={(e) => setForm({ ...form, examination: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.diagnosisLabel}
                </label>
                <input
                  type="text"
                  required
                  value={form.diagnosis}
                  onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                  placeholder={copy.diagnosisPlaceholder}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.planLabel}
                </label>
                <textarea
                  rows={2}
                  value={form.treatment_plan}
                  onChange={(e) => setForm({ ...form, treatment_plan: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={form.is_finalized}
                  onChange={(e) => setForm({ ...form, is_finalized: e.target.checked })}
                  className="rounded border-slate-300"
                />
                {copy.finalizeCheckbox}
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {submitting ? copy.savingBtn : copy.saveConsultBtn}
              </button>
            </form>
          </div>
        )}

        <div className={`${canWriteConsult ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {copy.recordsTitle(consultations.length)}
            </h2>
            {loading && <span className="text-xs text-slate-500">{copy.loadingRecords}</span>}
          </div>

          {consultations.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {loading ? copy.loadingRecords : copy.noRecords}
            </div>
          ) : (
            consultations.map((c) => (
              <div
                key={c.consult_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {c.patient?.full_name || copy.unknownPatient}{' '}
                      <span className="font-mono text-xs text-slate-500">
                        ({c.patient?.patient_number})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {copy.depts[c.department] || c.department} • {formatDateTime(c.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={c.is_finalized ? 'FINALIZED' : 'DRAFT'} />
                    {c.is_finalized && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Lock className="h-3 w-3" /> {copy.finalizedBadge}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1 dark:bg-slate-800/70">
                  <p>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {copy.diagnosisPrefix}
                    </span>{' '}
                    {c.diagnosis}
                  </p>
                  {c.history && (
                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {copy.historyPrefix}
                      </span>{' '}
                      {c.history}
                    </p>
                  )}
                  {c.examination && (
                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {copy.examPrefix}
                      </span>{' '}
                      {c.examination}
                    </p>
                  )}
                  {c.treatment_plan && (
                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {copy.planPrefix}
                      </span>{' '}
                      {c.treatment_plan}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {canOrderLab && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setLabTarget(c);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <FlaskConical className="h-3.5 w-3.5 text-indigo-600" />
                      {copy.orderLabBtn}
                    </button>
                  )}
                  {canOrderUltrasound && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setUsTarget(c);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ScanLine className="h-3.5 w-3.5 text-cyan-600" />
                      {copy.orderUltrasoundBtn}
                    </button>
                  )}
                  {canPrescribe && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setRxTarget(c);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pill className="h-3.5 w-3.5 text-emerald-600" />
                      {copy.prescribeBtn}
                    </button>
                  )}
                  {canAdmit && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setAdmTarget(c);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <BedDouble className="h-3.5 w-3.5 text-amber-600" />
                      {copy.admitBtn}
                    </button>
                  )}
                  {canWriteConsult && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setAmendTarget(c);
                        setAmendForm({
                          diagnosis: c.diagnosis,
                          treatment_plan: c.treatment_plan || '',
                          reason: '',
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {c.is_finalized ? copy.amendAuditedBtn : copy.editFinalizeBtn}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal open={Boolean(labTarget)} onClose={() => setLabTarget(null)} title={copy.labModalTitle}>
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleOrderLab} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.requestedTestLabel}
            </label>
            <input
              type="text"
              required
              value={labForm.requested_test}
              onChange={(e) => setLabForm({ ...labForm, requested_test: e.target.value })}
              placeholder={copy.requestedTestPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.clinicalNotesLabel}
            </label>
            <textarea
              rows={2}
              value={labForm.clinical_notes}
              onChange={(e) => setLabForm({ ...labForm, clinical_notes: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLabTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:text-slate-200"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? copy.submittingBtn : copy.submitBtn}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(usTarget)} onClose={() => setUsTarget(null)} title={copy.usModalTitle}>
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleOrderUltrasound} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.scanTypeLabel}
            </label>
            <input
              type="text"
              required
              value={usForm.scan_type}
              onChange={(e) => setUsForm({ ...usForm, scan_type: e.target.value })}
              placeholder={copy.scanTypePlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.requestDetailsLabel}
            </label>
            <textarea
              rows={2}
              value={usForm.request_details}
              onChange={(e) => setUsForm({ ...usForm, request_details: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.appointmentDateLabel}
            </label>
            <input
              type="date"
              value={usForm.appointment_date}
              onChange={(e) => setUsForm({ ...usForm, appointment_date: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setUsTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:text-slate-200"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-cyan-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? copy.submittingBtn : copy.submitBtn}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(rxTarget)} onClose={() => setRxTarget(null)} title={copy.rxModalTitle}>
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleCreateRx} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.medicineLabel}
            </label>
            <select
              value={rxForm.medicine_id}
              onChange={(e) => setRxForm({ ...rxForm, medicine_id: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {medicines.map((m) => (
                <option key={m.medicine_id} value={m.medicine_id}>
                  {m.name} ({m.strength} • stock: {m.stock_quantity})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.doseLabel}
              </label>
              <input
                type="text"
                required
                value={rxForm.dose}
                onChange={(e) => setRxForm({ ...rxForm, dose: e.target.value })}
                placeholder="500mg"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.frequencyLabel}
              </label>
              <input
                type="text"
                required
                value={rxForm.frequency}
                onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.durationLabel}
              </label>
              <input
                type="text"
                required
                value={rxForm.duration}
                onChange={(e) => setRxForm({ ...rxForm, duration: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.quantityLabel}
              </label>
              <input
                type="number"
                min={1}
                required
                value={rxForm.quantity}
                onChange={(e) => setRxForm({ ...rxForm, quantity: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.instructionsLabel}
            </label>
            <input
              type="text"
              value={rxForm.instructions}
              onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.rxNotesLabel}
            </label>
            <input
              type="text"
              value={rxForm.notes}
              onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRxTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:text-slate-200"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? copy.submittingBtn : copy.submitBtn}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(admTarget)} onClose={() => setAdmTarget(null)} title={copy.admModalTitle}>
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleAdmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.wardBedLabel}
            </label>
            <input
              type="text"
              required
              value={admForm.ward_or_bed}
              onChange={(e) => setAdmForm({ ...admForm, ward_or_bed: e.target.value })}
              placeholder={copy.wardBedPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.admReasonLabel}
            </label>
            <textarea
              rows={2}
              required
              value={admForm.reason}
              onChange={(e) => setAdmForm({ ...admForm, reason: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.careNotesLabel}
            </label>
            <textarea
              rows={2}
              value={admForm.care_notes}
              onChange={(e) => setAdmForm({ ...admForm, care_notes: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdmTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:text-slate-200"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? copy.submittingBtn : copy.submitBtn}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(amendTarget)} onClose={() => setAmendTarget(null)} title={copy.amendModalTitle}>
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleAmend} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.diagnosisLabel}
            </label>
            <input
              type="text"
              required
              value={amendForm.diagnosis}
              onChange={(e) => setAmendForm({ ...amendForm, diagnosis: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.planLabel}
            </label>
            <textarea
              rows={2}
              value={amendForm.treatment_plan}
              onChange={(e) => setAmendForm({ ...amendForm, treatment_plan: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.amendReasonLabel}
            </label>
            <textarea
              rows={2}
              required
              value={amendForm.reason}
              onChange={(e) => setAmendForm({ ...amendForm, reason: e.target.value })}
              placeholder={copy.amendReasonPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAmendTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:text-slate-200"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? copy.submittingBtn : copy.submitBtn}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}