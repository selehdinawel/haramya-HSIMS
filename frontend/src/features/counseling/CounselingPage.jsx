import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, HeartHandshake, Lock } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { PageHeader } from '../../components/PageHeader';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';
import { COUNSELING_SERVICE_TYPES, ROLES } from '../../utils/constants';
import { formatDateTime } from '../../utils/patientNumber';

const COUNSELING_COPY = {
  en: {
    formTitle: 'Record Counseling Session',
    patientVisitLabel: 'Patient Visit *',
    selectVisitPlaceholder: 'Select visit...',
    serviceCategoryLabel: 'Service Category *',
    restrictedNotesLabel: 'Restricted Notes *',
    followUpPlanLabel: 'Follow-up Plan',
    savingBtn: 'Saving...',
    saveBtn: 'Save Confidential Record',
    recordsTitle: (count) => `Authorized Counseling Records (${count})`,
    loadingRecords: 'Loading records from Supabase...',
    noRecords: 'No counseling records visible for your current role.',
    patientFallback: 'Patient',
    followUpPrefix: 'Follow-up:',
    recordedAt: 'Recorded',
    supabaseNotConfigured: 'Supabase is not configured.',
    loadErr: 'Failed to load counseling records from Supabase.',
    saveSuccess: 'Confidential counseling record saved to Supabase.',
    saveErr: 'Failed to save counseling record.',
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
      FOLLOW_UP: 'Follow-Up',
      COUNSELING: 'Counseling',
    },
    serviceTypes: {
      GENERAL_COUNSELING: 'General Counseling',
      PSYCHIATRY_RELATED: 'Psychiatry Related',
      HIV_COUNSELING: 'HIV Counseling',
      HIV_VCT: 'HIV VCT',
      SUBSTANCE_ABUSE: 'Substance Abuse Counseling',
      ADHERENCE_COUNSELING: 'Adherence Counseling',
    },
  },
  am: {
    formTitle: 'የምክር አገልግሎት ክፍለ-ጊዜ መዝግብ',
    patientVisitLabel: 'የታካሚ ጉብኝት *',
    selectVisitPlaceholder: 'ጉብኝት ይምረጡ...',
    serviceCategoryLabel: 'የአገልግሎት አይነት *',
    restrictedNotesLabel: 'ሚስጥራዊ ማስታወሻዎች *',
    followUpPlanLabel: 'የክትትል እቅድ',
    savingBtn: 'በማስቀመጥ ላይ...',
    saveBtn: 'ሚስጥራዊ መዝገብ አስቀምጥ',
    recordsTitle: (count) => `የተፈቀዱ የምክር መዝገቦች (${count})`,
    loadingRecords: 'መዝገቦች ከSupabase በመጫን ላይ...',
    noRecords: 'ለአሁኑ ሚናዎ የሚታዩ የምክር መዝገቦች የሉም።',
    patientFallback: 'ታካሚ',
    followUpPrefix: 'ክትትል፦',
    recordedAt: 'የተመዘገበበት ቀን፦',
    supabaseNotConfigured: 'Supabase አልተዋቀረም።',
    loadErr: 'የምክር መዝገቦችን ከSupabase መጫን አልተቻለም።',
    saveSuccess: 'ሚስጥራዊ የምክር መዝገብ በSupabase ተቀምጧል።',
    saveErr: 'የምክር መዝገቡን ማስቀመጥ አልተቻለም።',
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'ድንገተኛ',
      FOLLOW_UP: 'የክትትል ቀጠሮ',
      COUNSELING: 'የምክር አገልግሎት',
    },
    serviceTypes: {
      GENERAL_COUNSELING: 'አጠቃላይ ምክር',
      PSYCHIATRY_RELATED: 'ከስነ-አእምሮ ጋር የተያያዘ',
      HIV_COUNSELING: 'የHIV ምክር አገልግሎት',
      HIV_VCT: 'የHIV ምርመራና ምክር (VCT)',
      SUBSTANCE_ABUSE: 'ከሱስ ጋር የተያያዘ ምክር',
      ADHERENCE_COUNSELING: 'የመድሃኒት አወሳሰድ ምክር',
    },
  },
  om: {
    formTitle: 'Tajaajila Gorsaa Galmeessi',
    patientVisitLabel: 'Daawwannaa Dhukkubsataa *',
    selectVisitPlaceholder: 'Daawwannaa filadhu...',
    serviceCategoryLabel: 'Gosa Tajaajilaa *',
    restrictedNotesLabel: 'Yaadannoo Iccitii *',
    followUpPlanLabel: 'Karoora Hordoffii',
    savingBtn: 'Ol kaa’aa jira...',
    saveBtn: 'Galmee Iccitii Ol Kaa’i',
    recordsTitle: (count) => `Galmee Gorsaa Hayyamame (${count})`,
    loadingRecords: 'Galmeen Supabase irraa fe’aa jira...',
    noRecords: 'Gahee kee ammaatiif galmeen gorsaa mul’atu hin jiru.',
    patientFallback: 'Dhukkubsataa',
    followUpPrefix: 'Hordoffii:',
    recordedAt: 'Kan Galmaa’e:',
    supabaseNotConfigured: 'Supabase hin qophoofne.',
    loadErr: 'Galmee gorsaa Supabase irraa fe’uun hin danda’amne.',
    saveSuccess: 'Galmeen gorsaa iccitii Supabase keessatti ol kaa’ameera.',
    saveErr: 'Galmee gorsaa ol kaa’uun hin danda’amne.',
    visitTypes: {
      OPD: 'OPD',
      EMERGENCY: 'Hatattamaa',
      FOLLOW_UP: 'Hordoffii',
      COUNSELING: 'Gorsa',
    },
    serviceTypes: {
      GENERAL_COUNSELING: 'Gorsa Waliigalaa',
      PSYCHIATRY_RELATED: 'Kan Sammuu Waliin Walqabatu',
      HIV_COUNSELING: 'Gorsa HIV',
      HIV_VCT: 'Qorannoo fi Gorsa HIV (VCT)',
      SUBSTANCE_ABUSE: 'Gorsa Araadaa',
      ADHERENCE_COUNSELING: 'Gorsa Fudhannaa Qorichaa',
    },
  },
};

export function CounselingPage() {
  const { user, hasRole, can } = useAuth();
  const { t, language = 'am' } = useLanguage();
  const copy = COUNSELING_COPY[language] || COUNSELING_COPY.am;

  const [records, setRecords] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const allowedServiceTypes = COUNSELING_SERVICE_TYPES.filter((item) =>
    item.hivRestricted ? hasRole(ROLES.HIV_COUNSELOR) : can('WRITE_GENERAL_COUNSELING')
  );

  const [form, setForm] = useState({
    visit_id: '',
    service_type: allowedServiceTypes[0]?.code || 'GENERAL_COUNSELING',
    attendance_status: 'ATTENDED',
    restricted_notes: '',
    follow_up_plan: '',
  });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setRecords([]);
      setVisits([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data: counselingData, error: recErr } = await supabase
        .from('counseling_records')
        .select('*')
        .order('created_at', { ascending: false });
      if (recErr) throw recErr;

      let visitsData = [];
      if (can('VIEW_VISITS')) {
        const { data: vData, error: vErr } = await supabase
          .from('visits')
          .select('*, patient:patients(*)')
          .order('created_at', { ascending: false });
        if (vErr) throw vErr;
        visitsData = vData || [];
      }

      const visitMap = Object.fromEntries(visitsData.map((v) => [v.visit_id || v.id, v]));
      const enrichedRecords = (counselingData || []).map((r) => ({
        ...r,
        patient: r.patient || visitMap[r.visit_id]?.patient || null,
      }));

      setRecords(enrichedRecords);
      setVisits(visitsData);

      if (visitsData.length > 0) {
        setForm((prev) => ({
          ...prev,
          visit_id: prev.visit_id || visitsData[0].visit_id || visitsData[0].id || '',
        }));
      }
    } catch (err) {
      setError(err.message || copy.loadErr);
    } finally {
      setLoading(false);
    }
  }, [can, copy.loadErr]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!isSupabaseConfigured || !supabase) {
      setError(copy.supabaseNotConfigured);
      return;
    }

    setSubmitting(true);
    try {
      const selectedService = COUNSELING_SERVICE_TYPES.find((s) => s.code === form.service_type);

      const payload = {
        visit_id: form.visit_id,
        service_type: form.service_type,
        counselor_id: user?.user_id || null,
        attendance_status: form.attendance_status || 'ATTENDED',
        restricted_notes: form.restricted_notes.trim(),
        follow_up_plan: form.follow_up_plan.trim() || null,
      };

      const { data: created, error: insErr } = await supabase
        .from('counseling_records')
        .insert(payload)
        .select()
        .single();
      if (insErr) throw insErr;

      if (user?.user_id) {
        await supabase.from('audit_logs').insert({
          actor_id: user.user_id,
          action: 'RECORD_COUNSELING_SESSION',
          table_name: 'counseling_records',
          record_id: created?.counsel_id || created?.id || null,
          safe_metadata: {
            visit_id: form.visit_id,
            service_type: form.service_type,
            is_hiv_restricted: Boolean(selectedService?.hivRestricted),
          },
        });
      }

      setFeedback(copy.saveSuccess);
      setForm((prev) => ({ ...prev, restricted_notes: '', follow_up_plan: '' }));
      await loadData();
    } catch (err) {
      setError(err.message || copy.saveErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('counseling.title')}
        description={t('counseling.subtitle')}
      />

      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {allowedServiceTypes.length > 0 && (
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-purple-700" />
              {copy.formTitle}
            </h2>
            {error && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.patientVisitLabel}
                </label>
                <select
                  required
                  value={form.visit_id}
                  onChange={(e) => setForm({ ...form, visit_id: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">{copy.selectVisitPlaceholder}</option>
                  {visits.map((v) => {
                    const vid = v.visit_id || v.id;
                    return (
                      <option key={vid} value={vid}>
                        {v.patient?.full_name} ({v.patient?.patient_number}) —{' '}
                        {copy.visitTypes[v.visit_type] || v.visit_type}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.serviceCategoryLabel}
                </label>
                <select
                  value={form.service_type}
                  onChange={(e) => setForm({ ...form, service_type: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {allowedServiceTypes.map((item) => (
                    <option key={item.code} value={item.code}>
                      {copy.serviceTypes[item.code] || item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.restrictedNotesLabel}
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.restricted_notes}
                  onChange={(e) => setForm({ ...form, restricted_notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  {copy.followUpPlanLabel}
                </label>
                <input
                  type="text"
                  value={form.follow_up_plan}
                  onChange={(e) => setForm({ ...form, follow_up_plan: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
              >
                {submitting ? copy.savingBtn : copy.saveBtn}
              </button>
            </form>
          </div>
        )}

        <div className={`${allowedServiceTypes.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {copy.recordsTitle(records.length)}
          </h2>
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              {copy.loadingRecords}
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              {copy.noRecords}
            </div>
          ) : (
            records.map((r) => (
              <div
                key={r.counsel_id || r.id}
                className={`rounded-2xl border p-5 shadow-xs ${
                  r.is_hiv_restricted ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className={`h-4 w-4 ${r.is_hiv_restricted ? 'text-rose-700' : 'text-purple-700'}`} />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {r.patient?.full_name || copy.patientFallback}
                    </span>
                    <span className="font-mono text-xs text-slate-500">{r.patient?.patient_number || ''}</span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      r.is_hiv_restricted ? 'bg-rose-100 text-rose-800' : 'bg-purple-100 text-purple-800'
                    }`}
                  >
                    {copy.serviceTypes[r.service_type] || (r.service_type || '').replaceAll('_', ' ')}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-800 dark:text-slate-200">{r.restricted_notes}</p>
                {r.follow_up_plan && (
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <strong>{copy.followUpPrefix}</strong> {r.follow_up_plan}
                  </p>
                )}
                <p className="mt-2 text-[11px] text-slate-400">
                  {copy.recordedAt} {formatDateTime(r.created_at)}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}