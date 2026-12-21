import React, { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { TRIAGE_DESTINATIONS, TRIAGE_URGENCIES } from '../../utils/constants';
import { formatDateTime } from '../../utils/patientNumber';
import { supabase } from '../../services/supabaseClient';

const TRIAGE_COPY = {
  en: {
    refresh: 'Refresh',
    dismiss: 'Dismiss',
    formTitle: 'Record Triage Assessment',
    activeVisitLabel: 'Active Visit *',
    selectVisitPlaceholder: 'Select patient visit...',
    chiefComplaintLabel: 'Chief Complaint *',
    chiefComplaintPlaceholder: 'Primary symptom or reason for visit',
    tempLabel: 'Temp (°C)',
    bpLabel: 'BP (mmHg)',
    pulseLabel: 'Pulse (bpm)',
    respRateLabel: 'Resp Rate',
    spo2Label: 'SpO2 (%)',
    weightLabel: 'Weight (kg)',
    urgencyLabel: 'Urgency *',
    routeToLabel: 'Route To *',
    triageNotesLabel: 'Triage Notes',
    savingBtn: 'Saving...',
    saveBtn: 'Save Triage & Route Patient',
    recentTitle: (count) => `Recent Triage Assessments (${count})`,
    loadingTriage: 'Loading triage assessments from Supabase...',
    noTriageYet: 'No triage assessments recorded yet.',
    unknownPatient: 'Unknown Patient',
    vitalTemp: 'Temp:',
    vitalBp: 'BP:',
    vitalPulse: 'Pulse:',
    vitalRr: 'RR:',
    vitalSpo2: 'SpO2:',
    vitalWt: 'Wt:',
    recordedAt: 'Recorded',
    urgencies: {
      RESUSCITATION: 'Resuscitation',
      EMERGENCY: 'Emergency',
      URGENT: 'Urgent',
      LESS_URGENT: 'Less Urgent',
      NON_URGENT: 'Non-Urgent',
      ROUTINE: 'Routine',
    },
    destinations: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
      COUNSELING: 'Counseling',
      LAB: 'Laboratory',
      ULTRASOUND: 'Ultrasound',
      INPATIENT: 'Inpatient Ward',
      PHARMACY: 'Pharmacy',
    },
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
      FOLLOW_UP: 'Follow-Up',
      COUNSELING: 'Counseling',
    },
    loadErr: 'Failed to load triage data from Supabase.',
    selectVisitErr: 'Please select an active patient visit.',
    saveSuccess: 'Triage assessment and routing saved successfully.',
    saveErr: 'Failed to save triage assessment.',
  },
  am: {
    refresh: 'አድስ',
    dismiss: 'ዝጋ',
    formTitle: 'የትሪያጅ ግምገማ መዝግብ',
    activeVisitLabel: 'ንቁ ጉብኝት *',
    selectVisitPlaceholder: 'የታካሚ ጉብኝት ይምረጡ...',
    chiefComplaintLabel: 'ዋና የህመም ቅሬታ *',
    chiefComplaintPlaceholder: 'ዋና የህመም ምልክት ወይም የመምጣት ምክንያት',
    tempLabel: 'ሙቀት (°C)',
    bpLabel: 'የደም ግፊት (mmHg)',
    pulseLabel: 'የልብ ምት (bpm)',
    respRateLabel: 'የአተነፋፈስ ፍጥነት',
    spo2Label: 'ኦክስጅን SpO2 (%)',
    weightLabel: 'ክብደት (kg)',
    urgencyLabel: 'የአስቸኳይነት ደረጃ *',
    routeToLabel: 'መምሪያ ክፍል *',
    triageNotesLabel: 'የትሪያጅ ማስታወሻዎች',
    savingBtn: 'በማስቀመጥ ላይ...',
    saveBtn: 'ትሪያጅ አስቀምጥ እና ታካሚውን አስተላልፍ',
    recentTitle: (count) => `የቅርብ ጊዜ የትሪያጅ ግምገማዎች (${count})`,
    loadingTriage: 'የትሪያጅ ግምገማዎች ከSupabase በመጫን ላይ...',
    noTriageYet: 'እስካሁን የተመዘገበ የትሪያጅ ግምገማ የለም።',
    unknownPatient: 'ያልታወቀ ታካሚ',
    vitalTemp: 'ሙቀት፦',
    vitalBp: 'የደም ግፊት፦',
    vitalPulse: 'የልብ ምት፦',
    vitalRr: 'አተነፋፈስ፦',
    vitalSpo2: 'SpO2፦',
    vitalWt: 'ክብደት፦',
    recordedAt: 'የተመዘገበበት ቀን፦',
    urgencies: {
      RESUSCITATION: 'አፋጣኝ ማዳን (Resuscitation)',
      EMERGENCY: 'ድንገተኛ (Emergency)',
      URGENT: 'አስቸኳይ (Urgent)',
      LESS_URGENT: 'አነስተኛ አስቸኳይ',
      NON_URGENT: 'አስቸኳይ ያልሆነ',
      ROUTINE: 'መደበኛ',
    },
    destinations: {
      OPD: 'OPD (ተመላላሽ ህክምና)',
      EMERGENCY: 'ድንገተኛ ክፍል (Emergency)',
      COUNSELING: 'የምክር አገልግሎት',
      LAB: 'ላብራቶሪ',
      ULTRASOUND: 'አልትራሳውንድ',
      INPATIENT: 'የተኝቶ ህክምና ክፍል',
      PHARMACY: 'ፋርማሲ',
    },
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'ድንገተኛ',
      FOLLOW_UP: 'የክትትል ቀጠሮ',
      COUNSELING: 'የምክር አገልግሎት',
    },
    loadErr: 'የትሪያጅ መረጃን ከSupabase መጫን አልተቻለም።',
    selectVisitErr: 'እባክዎ ንቁ የታካሚ ጉብኝት ይምረጡ።',
    saveSuccess: 'የትሪያጅ ግምገማ እና መምሪያ በተሳካ ሁኔታ ተቀምጧል።',
    saveErr: 'የትሪያጅ ግምገማውን ማስቀመጥ አልተቻለም።',
  },
  om: {
    refresh: 'Haaromsi',
    dismiss: 'Cufi',
    formTitle: 'Madaallii Tiriyaajii Galmeessi',
    activeVisitLabel: 'Daawwannaa Banaa *',
    selectVisitPlaceholder: 'Daawwannaa dhukkubsataa filadhu...',
    chiefComplaintLabel: 'Dhukkuba Ijoo *',
    chiefComplaintPlaceholder: 'Mallattoo dhukkubaa ijoo ykn sababa dhufaatii',
    tempLabel: 'Ho’ina (°C)',
    bpLabel: 'Dhiibbaa Dhiigaa (mmHg)',
    pulseLabel: 'Dhahannaa Onnee (bpm)',
    respRateLabel: 'Saffisa Hargansuu',
    spo2Label: 'Oksijiinii SpO2 (%)',
    weightLabel: 'Ulfaatina (kg)',
    urgencyLabel: 'Sadarkaa Ariifannaa *',
    routeToLabel: 'Kutaa Ergamu *',
    triageNotesLabel: 'Yaadannoo Tiriyaajii',
    savingBtn: 'Ol kaa’aa jira...',
    saveBtn: 'Tiriyaajii Ol Kaa’i fi Dhukkubsataa Dabarsi',
    recentTitle: (count) => `Madaallii Tiriyaajii Dhiyoo (${count})`,
    loadingTriage: 'Madaallii tiriyaajii Supabase irraa fe’aa jira...',
    noTriageYet: 'Hanga ammaatti madaalliin tiriyaajii galmaa’e hin jiru.',
    unknownPatient: 'Dhukkubsataa Hin Beekamne',
    vitalTemp: 'Ho’ina:',
    vitalBp: 'Dhiibbaa Dhiigaa:',
    vitalPulse: 'Onnee:',
    vitalRr: 'Hargansuu:',
    vitalSpo2: 'SpO2:',
    vitalWt: 'Ulfaatina:',
    recordedAt: 'Kan Galmaa’e:',
    urgencies: {
      RESUSCITATION: 'Baraaruu Hatattamaa',
      EMERGENCY: 'Hatattamaa (Emergency)',
      URGENT: 'Ariifachiisaa (Urgent)',
      LESS_URGENT: 'Ariifannaa Xiqqaa',
      NON_URGENT: 'Ariifachiisaa Hin Taane',
      ROUTINE: 'Idilee',
    },
    destinations: {
      OPD: 'OPD (Yaala Deddeebi’aa)',
      EMERGENCY: 'Kutaa Hatattamaa (Emergency)',
      COUNSELING: 'Tajaajila Gorsaa',
      LAB: 'Laabooraatoorii',
      ULTRASOUND: 'Altraasaawundii',
      INPATIENT: 'Kutaa Ciisichaa',
      PHARMACY: 'Faarmaasii',
    },
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Hatattamaa',
      FOLLOW_UP: 'Hordoffii',
      COUNSELING: 'Gorsa',
    },
    loadErr: 'Odeeffannoo tiriyaajii Supabase irraa fe’uun hin danda’amne.',
    selectVisitErr: 'Maaloo daawwannaa dhukkubsataa banaa filadhaa.',
    saveSuccess: 'Madaalliin tiriyaajii fi kallattiin milkaa’inaan ol kaa’ameera.',
    saveErr: 'Madaallii tiriyaajii ol kaa’uun hin danda’amne.',
  },
};

export function TriagePage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t, language = 'am' } = useLanguage();
  const copy = TRIAGE_COPY[language] || TRIAGE_COPY.am;

  const [visits, setVisits] = useState([]);
  const [triageRecords, setTriageRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    visit_id: '',
    chief_complaint: '',
    temperature_c: '',
    blood_pressure: '',
    pulse_bpm: '',
    respiratory_rate: '',
    spo2: '',
    weight_kg: '',
    urgency: 'URGENT',
    destination: 'OPD',
    assessment: '',
  });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadTriageData = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      const localVisits = store
        .listVisits(user)
        .filter((v) => v.status === 'OPEN' || v.status === 'IN_PROGRESS');
      const localTriages = store.listTriageRecords(user);
      setVisits(localVisits);
      setTriageRecords(localTriages);
      if (localVisits[0]?.visit_id) {
        setForm((prev) => ({ ...prev, visit_id: prev.visit_id || localVisits[0].visit_id }));
      }
      return;
    }

    setLoading(true);
    setError('');
    try {
      const visitsQuery = supabase
        .from('visits')
        .select(
          'visit_id, patient_id, visit_date, visit_type, priority, status, patient:patients(patient_id, patient_number, full_name, patient_type, card_color)'
        )
        .in('status', ['OPEN', 'IN_PROGRESS'])
        .order('created_at', { ascending: false });

      const triageQuery = supabase
        .from('triage_records')
        .select(
          'triage_id, visit_id, chief_complaint, temperature_c, blood_pressure, pulse_bpm, respiratory_rate, spo2, weight_kg, urgency, destination, assessment, recorded_at, visit:visits(visit_id, patient:patients(patient_id, patient_number, full_name))'
        )
        .order('recorded_at', { ascending: false })
        .limit(30);

      const [{ data: visitsData, error: visitsErr }, { data: triageData, error: triageErr }] =
        await Promise.all([visitsQuery, triageQuery]);

      if (visitsErr) throw visitsErr;
      if (triageErr) throw triageErr;

      const activeVisits = visitsData || [];
      const formattedTriages = (triageData || []).map((item) => ({
        ...item,
        patient: item.visit?.patient || null,
      }));

      setVisits(activeVisits);
      setTriageRecords(formattedTriages);
      if (activeVisits[0]?.visit_id) {
        setForm((prev) => ({ ...prev, visit_id: prev.visit_id || activeVisits[0].visit_id }));
      }
    } catch (err) {
      setError(err.message || copy.loadErr);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user, copy.loadErr]);

  useEffect(() => {
    loadTriageData();
  }, [loadTriageData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isSupabaseMode || !supabase) {
      try {
        store.recordTriage(user, form);
        setFeedback(copy.saveSuccess);
        setForm((prev) => ({
          ...prev,
          chief_complaint: '',
          temperature_c: '',
          blood_pressure: '',
          pulse_bpm: '',
          respiratory_rate: '',
          spo2: '',
          weight_kg: '',
          assessment: '',
        }));
        loadTriageData();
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
      const payload = {
        visit_id: form.visit_id,
        recorded_by: user.user_id,
        chief_complaint: form.chief_complaint.trim(),
        temperature_c: form.temperature_c !== '' ? Number(form.temperature_c) : null,
        blood_pressure: form.blood_pressure.trim() || null,
        pulse_bpm: form.pulse_bpm !== '' ? parseInt(form.pulse_bpm, 10) : null,
        respiratory_rate: form.respiratory_rate !== '' ? parseInt(form.respiratory_rate, 10) : null,
        spo2: form.spo2 !== '' ? parseInt(form.spo2, 10) : null,
        weight_kg: form.weight_kg !== '' ? Number(form.weight_kg) : null,
        urgency: form.urgency,
        destination: form.destination,
        assessment: form.assessment.trim() || null,
      };

      const { data: createdTriage, error: triageErr } = await supabase
        .from('triage_records')
        .insert(payload)
        .select()
        .single();

      if (triageErr) throw triageErr;

      const { error: visitUpdateErr } = await supabase
        .from('visits')
        .update({ status: 'IN_PROGRESS' })
        .eq('visit_id', form.visit_id);

      if (visitUpdateErr) throw visitUpdateErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'RECORD_TRIAGE',
        table_name: 'triage_records',
        record_id: createdTriage.triage_id,
        safe_metadata: {
          visit_id: form.visit_id,
          urgency: form.urgency,
          destination: form.destination,
        },
      });

      setFeedback(copy.saveSuccess);
      setForm((prev) => ({
        ...prev,
        chief_complaint: '',
        temperature_c: '',
        blood_pressure: '',
        pulse_bpm: '',
        respiratory_rate: '',
        spo2: '',
        weight_kg: '',
        assessment: '',
      }));
      await loadTriageData();
    } catch (err) {
      setError(err.message || copy.saveErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('triage.title')}
        description={t('triage.subtitle')}
        actions={
          <button
            type="button"
            onClick={loadTriageData}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {can('RECORD_TRIAGE') && (
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              {copy.formTitle}
            </h2>
            {error && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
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
                  {visits.map((v) => (
                    <option key={v.visit_id} value={v.visit_id}>
                      {v.patient?.full_name} ({v.patient?.patient_number}) —{' '}
                      {copy.visitTypes[v.visit_type] || v.visit_type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.chiefComplaintLabel}
                </label>
                <input
                  type="text"
                  required
                  value={form.chief_complaint}
                  onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })}
                  placeholder={copy.chiefComplaintPlaceholder}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {copy.tempLabel}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.temperature_c}
                    onChange={(e) => setForm({ ...form, temperature_c: e.target.value })}
                    placeholder="37.2"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {copy.bpLabel}
                  </label>
                  <input
                    type="text"
                    value={form.blood_pressure}
                    onChange={(e) => setForm({ ...form, blood_pressure: e.target.value })}
                    placeholder="120/80"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {copy.pulseLabel}
                  </label>
                  <input
                    type="number"
                    value={form.pulse_bpm}
                    onChange={(e) => setForm({ ...form, pulse_bpm: e.target.value })}
                    placeholder="78"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {copy.respRateLabel}
                  </label>
                  <input
                    type="number"
                    value={form.respiratory_rate}
                    onChange={(e) => setForm({ ...form, respiratory_rate: e.target.value })}
                    placeholder="18"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {copy.spo2Label}
                  </label>
                  <input
                    type="number"
                    value={form.spo2}
                    onChange={(e) => setForm({ ...form, spo2: e.target.value })}
                    placeholder="98"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {copy.weightLabel}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.weight_kg}
                    onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                    placeholder="62.5"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    {copy.urgencyLabel}
                  </label>
                  <select
                    value={form.urgency}
                    onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {TRIAGE_URGENCIES.map((u) => (
                      <option key={u.code} value={u.code}>
                        {copy.urgencies[u.code] || u.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    {copy.routeToLabel}
                  </label>
                  <select
                    value={form.destination}
                    onChange={(e) => setForm({ ...form, destination: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {TRIAGE_DESTINATIONS.map((d) => (
                      <option key={d} value={d}>
                        {copy.destinations[d] || d.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.triageNotesLabel}
                </label>
                <textarea
                  rows={2}
                  value={form.assessment}
                  onChange={(e) => setForm({ ...form, assessment: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {submitting ? copy.savingBtn : copy.saveBtn}
              </button>
            </form>
          </div>
        )}

        <div className={`${can('RECORD_TRIAGE') ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {copy.recentTitle(triageRecords.length)}
          </h2>
          {triageRecords.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {loading ? copy.loadingTriage : copy.noTriageYet}
            </div>
          ) : (
            triageRecords.map((tr) => (
              <div
                key={tr.triage_id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {tr.patient?.full_name || copy.unknownPatient}
                    </span>
                    <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {tr.patient?.patient_number}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={tr.urgency} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      → {copy.destinations[tr.destination] || tr.destination}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {tr.chief_complaint}
                </p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                  <span>{copy.vitalTemp} {tr.temperature_c ?? '—'}°C</span>
                  <span>{copy.vitalBp} {tr.blood_pressure || '—'}</span>
                  <span>{copy.vitalPulse} {tr.pulse_bpm ?? '—'} bpm</span>
                  <span>{copy.vitalRr} {tr.respiratory_rate ?? '—'}/min</span>
                  <span>{copy.vitalSpo2} {tr.spo2 ?? '—'}%</span>
                  <span>{copy.vitalWt} {tr.weight_kg ?? '—'} kg</span>
                </div>
                {tr.assessment && (
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{tr.assessment}</p>
                )}
                <p className="mt-2 text-[11px] text-slate-400">
                  {copy.recordedAt} {formatDateTime(tr.recorded_at)}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}