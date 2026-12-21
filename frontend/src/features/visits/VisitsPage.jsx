import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { PatientCardBadge } from '../../components/PatientCardBadge';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDateTime } from '../../utils/patientNumber';
import { supabase } from '../../services/supabaseClient';

const VISITS_COPY = {
  en: {
    refresh: 'Refresh',
    dismiss: 'Dismiss',
    statuses: {
      ALL: 'ALL',
      OPEN: 'OPEN',
      IN_PROGRESS: 'IN PROGRESS',
      COMPLETED: 'COMPLETED',
      CANCELLED: 'CANCELLED',
    },
    loadingVisits: 'Loading visits from Supabase...',
    noVisitsForFilter: 'No visits found for the selected filter.',
    unknownPatient: 'Unknown Patient',
    openedLabel: 'Opened:',
    typeLabel: 'Type:',
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
      FOLLOW_UP: 'Follow-Up',
      COUNSELING: 'Counseling',
    },
    visitTypeOptions: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
      FOLLOW_UP: 'Follow-Up',
      COUNSELING: 'Counseling',
    },
    emergencyBypassTag: 'Emergency Registration Bypass',
    outcomeLabel: 'Outcome:',
    closeVisitBtn: 'Close Visit',
    openVisitModalTitle: 'Open Patient Visit',
    selectPatientLabel: 'Select Patient',
    visitTypeFieldLabel: 'Visit Type',
    priorityFieldLabel: 'Priority',
    priorities: {
      ROUTINE: 'Routine',
      URGENT: 'Urgent',
      EMERGENCY: 'Emergency',
    },
    cancelBtn: 'Cancel',
    openingBtn: 'Opening...',
    openVisitSubmitBtn: 'Open Visit',
    bypassModalTitle: 'Emergency Bypass Intake',
    bypassModalSubtitle:
      'Safety Refinement (Section 1.3): Immediate clinical attention without waiting for card room registration.',
    tempNameLabel: 'Temporary / Spoken Name (Optional if unconscious)',
    tempNamePlaceholder: 'e.g. Unidentified Emergency Patient',
    initCategoryLabel: 'Initial Category Estimate',
    studentRedOpt: 'Student (Red Card)',
    communityBlueOpt: 'Community (Blue Card)',
    chiefComplaintLabel: 'Immediate Emergency Presentation',
    chiefComplaintPlaceholder: 'e.g. Acute respiratory distress / trauma...',
    creatingBtn: 'Creating...',
    createEmergencyBtn: 'Create Immediate Emergency Encounter',
    loadVisitsErr: 'Failed to load visits from Supabase.',
    selectPatientErr: 'Please select a patient first.',
    createVisitErr: 'Failed to create visit.',
    createdVisitMsg: (vType) => `Created ${vType} visit.`,
    bypassErr: 'Failed to create emergency bypass encounter.',
    bypassCreatedMsg: (name, patNo) =>
      `Emergency bypass encounter created for ${name} (${patNo}). Identity details can be completed after urgent stabilization.`,
    defaultEmergencyPatName: (patNo) => `Emergency Patient (${patNo})`,
    chiefComplaintPrefix: 'Chief Complaint:',
    defaultCloseOutcome: 'Discharged / Encounter Closed',
    closeVisitErr: 'Failed to close visit.',
    closedVisitMsg: (name) => `Closed visit for ${name}.`,
  },
  am: {
    refresh: 'አድስ',
    dismiss: 'ዝጋ',
    statuses: {
      ALL: 'ሁሉም',
      OPEN: 'ክፍት',
      IN_PROGRESS: 'በሂደት ላይ',
      COMPLETED: 'የተጠናቀቀ',
      CANCELLED: 'የተሰረዘ',
    },
    loadingVisits: 'ጉብኝቶች ከSupabase በመጫን ላይ...',
    noVisitsForFilter: 'ለተመረጠው ሁኔታ የተመዘገበ ጉብኝት አልተገኘም።',
    unknownPatient: 'ያልታወቀ ታካሚ',
    openedLabel: 'የተከፈተበት ቀን፦',
    typeLabel: 'አይነት፦',
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'ድንገተኛ (EMERGENCY)',
      FOLLOW_UP: 'የክትትል ቀጠሮ (FOLLOW_UP)',
      COUNSELING: 'የምክር አገልግሎት (COUNSELING)',
    },
    visitTypeOptions: {
      OPD: 'ተመላላሽ ህክምና (OPD)',
      EMERGENCY: 'ድንገተኛ (Emergency)',
      FOLLOW_UP: 'የክትትል ቀጠሮ (Follow-Up)',
      COUNSELING: 'የምክር አገልግሎት (Counseling)',
    },
    emergencyBypassTag: 'ፈጣን የድንገተኛ አገልግሎት መግቢያ',
    outcomeLabel: 'ውጤት / ሁኔታ፦',
    closeVisitBtn: 'ጉብኝት ዝጋ',
    openVisitModalTitle: 'የታካሚ ጉብኝት ክፈት',
    selectPatientLabel: 'ታካሚ ይምረጡ',
    visitTypeFieldLabel: 'የጉብኝት አይነት',
    priorityFieldLabel: 'የቅድሚያ ደረጃ',
    priorities: {
      ROUTINE: 'መደበኛ (Routine)',
      URGENT: 'አስቸኳይ (Urgent)',
      EMERGENCY: 'ድንገተኛ (Emergency)',
    },
    cancelBtn: 'ሰርዝ',
    openingBtn: 'በመክፈት ላይ...',
    openVisitSubmitBtn: 'ጉብኝት ክፈት',
    bypassModalTitle: 'ድንገተኛ ፈጣን መቀበያ',
    bypassModalSubtitle:
      'የደህንነት መመሪያ፦ የካርድ ክፍል ምዝገባ ሳይጠበቅ አፋጣኝ የህክምና እርዳታ መስጠት።',
    tempNameLabel: 'ጊዜያዊ / የተነገረ ስም (ራስን ስቶ ከሆነ አማራጭ)',
    tempNamePlaceholder: 'ለምሳሌ ያልታወቀ ድንገተኛ ታካሚ',
    initCategoryLabel: 'የመጀመሪያ ምድብ ግምት',
    studentRedOpt: 'ተማሪ (ቀይ ካርድ)',
    communityBlueOpt: 'ማህበረሰብ (ሰማያዊ ካርድ)',
    chiefComplaintLabel: 'አፋጣኝ የድንገተኛ ህመም ምልክት / ቅሬታ',
    chiefComplaintPlaceholder: 'ለምሳሌ ከባድ የመተንፈስ ችግር / ጉዳት...',
    creatingBtn: 'በመፍጠር ላይ...',
    createEmergencyBtn: 'አፋጣኝ የድንገተኛ ጉብኝት ፍጠር',
    loadVisitsErr: 'የጉብኝት መረጃን ከSupabase መጫን አልተቻለም።',
    selectPatientErr: 'መጀመሪያ ታካሚ ይምረጡ።',
    createVisitErr: 'ጉብኝቱን መፍጠር አልተቻለም።',
    createdVisitMsg: (vType) => `${vType} ጉብኝት ተፈጥሯል።`,
    bypassErr: 'የድንገተኛ ፈጣን ጉብኝት መፍጠር አልተቻለም።',
    bypassCreatedMsg: (name, patNo) =>
      `ለ${name} (${patNo}) ፈጣን የድንገተኛ ጉብኝት ተፈጥሯል። የመታወቂያ መረጃ ከህክምና ማረጋጋት በኋላ ሊሟላ ይችላል።`,
    defaultEmergencyPatName: (patNo) => `ድንገተኛ ታካሚ (${patNo})`,
    chiefComplaintPrefix: 'ዋና ቅሬታ፦',
    defaultCloseOutcome: 'ታካሚው ወጥቷል / ጉብኝት ተዘግቷል',
    closeVisitErr: 'ጉብኝቱን መዝጋት አልተቻለም።',
    closedVisitMsg: (name) => `የ${name} ጉብኝት ተዘግቷል።`,
  },
  om: {
    refresh: 'Haaromsi',
    dismiss: 'Cufi',
    statuses: {
      ALL: 'HUNDA',
      OPEN: 'BANA',
      IN_PROGRESS: 'HOJII IRRA JIRA',
      COMPLETED: 'XUMURAMEERA',
      CANCELLED: 'HAQAMEERA',
    },
    loadingVisits: 'Daawwannaa Supabase irraa fe’aa jira...',
    noVisitsForFilter: 'Haala filatameef daawwannaan hin argamne.',
    unknownPatient: 'Dhukkubsataa Hin Beekamne',
    openedLabel: 'Kan Baname:',
    typeLabel: 'Gosa:',
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Hatattamaa (EMERGENCY)',
      FOLLOW_UP: 'Hordoffii (FOLLOW_UP)',
      COUNSELING: 'Gorsa (COUNSELING)',
    },
    visitTypeOptions: {
      OPD: 'Yaala Deddeebi’aa (OPD)',
      EMERGENCY: 'Hatattamaa (Emergency)',
      FOLLOW_UP: 'Hordoffii (Follow-Up)',
      COUNSELING: 'Gorsa (Counseling)',
    },
    emergencyBypassTag: 'Seensa Hatattamaa Kallattii',
    outcomeLabel: 'Bu’aa / Haala:',
    closeVisitBtn: 'Daawwannaa Cufi',
    openVisitModalTitle: 'Daawwannaa Dhukkubsataa Bani',
    selectPatientLabel: 'Dhukkubsataa Filadhu',
    visitTypeFieldLabel: 'Gosa Daawwannaa',
    priorityFieldLabel: 'Sadarkaa Dursaa',
    priorities: {
      ROUTINE: 'Idilee (Routine)',
      URGENT: 'Ariifachiisaa (Urgent)',
      EMERGENCY: 'Hatattamaa (Emergency)',
    },
    cancelBtn: 'Haqi',
    openingBtn: 'Banaa jira...',
    openVisitSubmitBtn: 'Daawwannaa Bani',
    bypassModalTitle: 'Seensa Hatattamaa Kallattii',
    bypassModalSubtitle:
      'Qajeelfama Nageenyaa: Galmee kutaa kaardii eeguu malee yaala hatattamaa kennuu.',
    tempNameLabel: 'Maqaa Yeroo / Kan Dubbatame (Yoo of wallaale filannoo)',
    tempNamePlaceholder: 'fkn Dhukkubsataa Hatattamaa Hin Beekamne',
    initCategoryLabel: 'Tilmaama Ramaddii Jalqabaa',
    studentRedOpt: 'Barataa (Kaardii Diimaa)',
    communityBlueOpt: 'Hawaasa (Kaardii Cuquliisaa)',
    chiefComplaintLabel: 'Rakkoo / Dhukkuba Hatattamaa',
    chiefComplaintPlaceholder: 'fkn Rakkoo hargansuu cimaa / miidhama...',
    creatingBtn: 'Uumaa jira...',
    createEmergencyBtn: 'Daawwannaa Hatattamaa Kallattii Uumi',
    loadVisitsErr: 'Daawwannaa Supabase irraa fe’uun hin danda’amne.',
    selectPatientErr: 'Jalqaba dhukkubsataa filadhaa.',
    createVisitErr: 'Daawwannaa uumuun hin danda’amne.',
    createdVisitMsg: (vType) => `Daawwannaan ${vType} uumameera.`,
    bypassErr: 'Daawwannaa hatattamaa uumuun hin danda’amne.',
    bypassCreatedMsg: (name, patNo) =>
      `${name} (${patNo})f daawwannaan hatattamaa uumameera. Odeeffannoo eenyummaa erga tasgabbaa’ee booda guutamuu danda’a.`,
    defaultEmergencyPatName: (patNo) => `Dhukkubsataa Hatattamaa (${patNo})`,
    chiefComplaintPrefix: 'Dhukkuba Ijoo:',
    defaultCloseOutcome: 'Ba’eera / Daawwannaan Cufameera',
    closeVisitErr: 'Daawwannaa cufuun hin danda’amne.',
    closedVisitMsg: (name) => `Daawwannaan ${name} cufameera.`,
  },
};

export function VisitsPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t, language = 'am' } = useLanguage();
  const copy = VISITS_COPY[language] || VISITS_COPY.am;

  const [visits, setVisits] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [newVisitOpen, setNewVisitOpen] = useState(false);
  const [bypassOpen, setBypassOpen] = useState(false);
  const [visitForm, setVisitForm] = useState({
    patient_id: '',
    visit_type: 'OPD',
    priority: 'ROUTINE',
  });
  const [bypassForm, setBypassForm] = useState({
    temporaryName: '',
    patientType: 'STUDENT',
    chiefComplaint: '',
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadVisitsData = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      const localVisits = store.listVisits(user);
      const localPatients = can('VIEW_PATIENTS') ? store.searchPatients(user, '') : [];
      setVisits(localVisits);
      setPatients(localPatients);
      if (localPatients[0]?.patient_id) {
        setVisitForm((prev) => ({ ...prev, patient_id: prev.patient_id || localPatients[0].patient_id }));
      }
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const visitsQuery = supabase
        .from('visits')
        .select(
          'visit_id, patient_id, visit_date, visit_type, priority, status, is_emergency_bypass, outcome, created_at, patient:patients(patient_id, patient_number, full_name, patient_type, card_color, is_emergency_provisional)'
        )
        .order('created_at', { ascending: false });

      const patientsQuery = can('VIEW_PATIENTS')
        ? supabase
            .from('patients')
            .select('patient_id, patient_number, full_name, patient_type, card_color, is_emergency_provisional')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [], error: null });

      const [{ data: visitsData, error: visitsErr }, { data: patientsData, error: patientsErr }] =
        await Promise.all([visitsQuery, patientsQuery]);

      if (visitsErr) throw visitsErr;
      if (patientsErr) throw patientsErr;

      const list = visitsData || [];
      const patList = patientsData || [];
      setVisits(list);
      setPatients(patList);
      if (patList[0]?.patient_id) {
        setVisitForm((prev) => ({ ...prev, patient_id: prev.patient_id || patList[0].patient_id }));
      }
    } catch (err) {
      setErrorMsg(err.message || copy.loadVisitsErr);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user, can, copy.loadVisitsErr]);

  useEffect(() => {
    loadVisitsData();
  }, [loadVisitsData]);

  const filteredVisits = visits.filter((v) => (statusFilter === 'ALL' ? true : v.status === statusFilter));

  const generateNextPatientNumber = () => {
    const year = new Date().getFullYear();
    const prefix = `HU-${year}-`;
    let maxSeq = 0;
    for (const p of patients) {
      if (p.patient_number?.startsWith(prefix)) {
        const num = parseInt(p.patient_number.slice(prefix.length), 10);
        if (!Number.isNaN(num) && num > maxSeq) {
          maxSeq = num;
        }
      }
    }
    return `${prefix}${String(maxSeq + 1).padStart(5, '0')}`;
  };

  const handleCreateVisit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isSupabaseMode || !supabase) {
      const created = store.createVisit(user, visitForm);
      setFeedback(copy.createdVisitMsg(copy.visitTypes[created.visit_type] || created.visit_type));
      setNewVisitOpen(false);
      loadVisitsData();
      return;
    }

    if (!visitForm.patient_id) {
      setErrorMsg(copy.selectPatientErr);
      return;
    }

    setSubmitting(true);
    try {
      const { data: created, error } = await supabase
        .from('visits')
        .insert({
          patient_id: visitForm.patient_id,
          visit_type: visitForm.visit_type,
          priority: visitForm.priority,
          status: 'OPEN',
          is_emergency_bypass: false,
          created_by: user.user_id,
        })
        .select()
        .single();

      if (error) throw error;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'CREATE_VISIT',
        table_name: 'visits',
        record_id: created.visit_id,
        safe_metadata: {
          patient_id: visitForm.patient_id,
          visit_type: visitForm.visit_type,
          priority: visitForm.priority,
        },
      });

      setFeedback(copy.createdVisitMsg(copy.visitTypes[created.visit_type] || created.visit_type));
      setNewVisitOpen(false);
      await loadVisitsData();
    } catch (err) {
      setErrorMsg(err.message || copy.createVisitErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmergencyBypass = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isSupabaseMode || !supabase) {
      const res = store.createEmergencyBypassEncounter(user, bypassForm);
      setFeedback(copy.bypassCreatedMsg(res.patient.full_name, res.patient.patient_number));
      setBypassOpen(false);
      setBypassForm({ temporaryName: '', patientType: 'STUDENT', chiefComplaint: '' });
      loadVisitsData();
      return;
    }

    setSubmitting(true);
    try {
      const patientNumber = generateNextPatientNumber();
      const cardColor = bypassForm.patientType === 'STUDENT' ? 'RED' : 'BLUE';
      const tempName = bypassForm.temporaryName.trim() || copy.defaultEmergencyPatName(patientNumber);

      const { data: createdPatient, error: patErr } = await supabase
        .from('patients')
        .insert({
          patient_number: patientNumber,
          full_name: tempName,
          patient_type: bypassForm.patientType,
          card_color: cardColor,
          sex: 'UNKNOWN',
          is_emergency_provisional: true,
          created_by: user.user_id,
        })
        .select()
        .single();

      if (patErr) throw patErr;

      const { data: createdVisit, error: visitErr } = await supabase
        .from('visits')
        .insert({
          patient_id: createdPatient.patient_id,
          visit_type: 'EMERGENCY',
          priority: 'EMERGENCY',
          status: 'OPEN',
          is_emergency_bypass: true,
          outcome: `${copy.chiefComplaintPrefix} ${bypassForm.chiefComplaint.trim()}`,
          created_by: user.user_id,
        })
        .select()
        .single();

      if (visitErr) throw visitErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'EMERGENCY_BYPASS_INTAKE',
        table_name: 'visits',
        record_id: createdVisit.visit_id,
        safe_metadata: {
          patient_number: patientNumber,
          patient_type: bypassForm.patientType,
          is_emergency_bypass: true,
        },
      });

      setFeedback(copy.bypassCreatedMsg(tempName, patientNumber));
      setBypassOpen(false);
      setBypassForm({ temporaryName: '', patientType: 'STUDENT', chiefComplaint: '' });
      await loadVisitsData();
    } catch (err) {
      setErrorMsg(err.message || copy.bypassErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseVisit = async (visit) => {
    setErrorMsg('');
    if (!isSupabaseMode || !supabase) {
      store.updateVisitStatus(user, visit.visit_id, 'COMPLETED', copy.defaultCloseOutcome);
      loadVisitsData();
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('visits')
        .update({
          status: 'COMPLETED',
          outcome: visit.outcome || copy.defaultCloseOutcome,
        })
        .eq('visit_id', visit.visit_id);

      if (error) throw error;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'CLOSE_VISIT',
        table_name: 'visits',
        record_id: visit.visit_id,
        safe_metadata: { status: 'COMPLETED' },
      });

      setFeedback(copy.closedVisitMsg(visit.patient?.full_name || visit.visit_id));
      await loadVisitsData();
    } catch (err) {
      setErrorMsg(err.message || copy.closeVisitErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('visits.title')}
        description={t('visits.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadVisitsData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {copy.refresh}
            </button>
            {can('CREATE_VISIT') && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setBypassOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 shadow-xs"
                >
                  <AlertTriangle className="h-4 w-4" />
                  {t('visits.emergencyBypassBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setVisitForm({
                      patient_id: patients[0]?.patient_id || '',
                      visit_type: 'OPD',
                      priority: 'ROUTINE',
                    });
                    setNewVisitOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  {t('visits.openVisitBtn')}
                </button>
              </>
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
          <button type="button" onClick={() => setFeedback('')} className="text-xs font-semibold underline">
            {copy.dismiss}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {['ALL', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
              statusFilter === st
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
            }`}
          >
            {copy.statuses[st] || st.replaceAll('_', ' ')}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredVisits.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {loading ? copy.loadingVisits : copy.noVisitsForFilter}
          </div>
        ) : (
          filteredVisits.map((v) => (
            <div
              key={v.visit_id}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/patients/${v.patient_id}`}
                    className="text-base font-semibold text-slate-900 hover:text-emerald-700 dark:text-white dark:hover:text-emerald-400"
                  >
                    {v.patient?.full_name || copy.unknownPatient}
                  </Link>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {v.patient?.patient_number}
                  </span>
                  {v.patient && (
                    <PatientCardBadge
                      patientType={v.patient.patient_type}
                      cardColor={v.patient.card_color}
                      isProvisional={v.patient.is_emergency_provisional}
                    />
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {copy.openedLabel} {formatDateTime(v.visit_date || v.created_at)} • {copy.typeLabel}{' '}
                  <strong>{copy.visitTypes[v.visit_type] || v.visit_type}</strong>
                  {v.is_emergency_bypass && ` • ${copy.emergencyBypassTag}`}
                </p>
                {v.outcome && (
                  <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                    {copy.outcomeLabel} {v.outcome}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={v.priority} />
                <StatusBadge status={v.status} />
                {can('UPDATE_VISIT') && v.status !== 'COMPLETED' && v.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleCloseVisit(v)}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                  >
                    {copy.closeVisitBtn}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Open Visit Modal */}
      <Modal
        open={newVisitOpen}
        onClose={() => setNewVisitOpen(false)}
        title={copy.openVisitModalTitle}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateVisit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.selectPatientLabel}
            </label>
            <select
              required
              value={visitForm.patient_id}
              onChange={(e) => setVisitForm({ ...visitForm, patient_id: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {patients.map((p) => (
                <option key={p.patient_id} value={p.patient_id}>
                  {p.full_name} ({p.patient_number})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.visitTypeFieldLabel}
            </label>
            <select
              value={visitForm.visit_type}
              onChange={(e) => setVisitForm({ ...visitForm, visit_type: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="OPD">{copy.visitTypeOptions.OPD}</option>
              <option value="EMERGENCY">{copy.visitTypeOptions.EMERGENCY}</option>
              <option value="FOLLOW_UP">{copy.visitTypeOptions.FOLLOW_UP}</option>
              <option value="COUNSELING">{copy.visitTypeOptions.COUNSELING}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.priorityFieldLabel}
            </label>
            <select
              value={visitForm.priority}
              onChange={(e) => setVisitForm({ ...visitForm, priority: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="ROUTINE">{copy.priorities.ROUTINE}</option>
              <option value="URGENT">{copy.priorities.URGENT}</option>
              <option value="EMERGENCY">{copy.priorities.EMERGENCY}</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewVisitOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? copy.openingBtn : copy.openVisitSubmitBtn}
            </button>
          </div>
        </form>
      </Modal>

      {/* Emergency Bypass Modal */}
      <Modal
        open={bypassOpen}
        onClose={() => setBypassOpen(false)}
        title={copy.bypassModalTitle}
        subtitle={copy.bypassModalSubtitle}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleEmergencyBypass} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.tempNameLabel}
            </label>
            <input
              type="text"
              value={bypassForm.temporaryName}
              onChange={(e) => setBypassForm({ ...bypassForm, temporaryName: e.target.value })}
              placeholder={copy.tempNamePlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.initCategoryLabel}
            </label>
            <select
              value={bypassForm.patientType}
              onChange={(e) => setBypassForm({ ...bypassForm, patientType: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="STUDENT">{copy.studentRedOpt}</option>
              <option value="COMMUNITY">{copy.communityBlueOpt}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.chiefComplaintLabel}
            </label>
            <textarea
              rows={3}
              required
              value={bypassForm.chiefComplaint}
              onChange={(e) => setBypassForm({ ...bypassForm, chiefComplaint: e.target.value })}
              placeholder={copy.chiefComplaintPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBypassOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {submitting ? copy.creatingBtn : copy.createEmergencyBtn}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}