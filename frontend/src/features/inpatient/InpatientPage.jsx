import React, { useCallback, useEffect, useState } from 'react';
import { BedDouble, CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDateTime } from '../../utils/patientNumber';
import { supabase } from '../../services/supabaseClient';

export function InpatientPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t } = useLanguage();

  const [admissions, setAdmissions] = useState([]);
  const [activeVisits, setActiveVisits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [admitOpen, setAdmitOpen] = useState(false);
  const [admitForm, setAdmitForm] = useState({
    visit_id: '',
    ward_or_bed: 'Observation Ward - Bed 01',
    reason: '',
    care_notes: '',
  });
  const [dischargeTarget, setDischargeTarget] = useState(null);
  const [dischargeForm, setDischargeForm] = useState({ discharge_summary: '', care_notes: '' });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const normalizeAdmissionRow = (row) => {
    const id = row.admission_id || row.id;
    const patient = row.patient || row.visit?.patient || null;
    return {
      ...row,
      admission_id: id,
      admission_date: row.admission_date || row.created_at,
      patient,
    };
  };

  const normalizeVisitRow = (row) => {
    const id = row.visit_id || row.id;
    const patient = row.patient || null;
    return {
      ...row,
      visit_id: id,
      patient_id: row.patient_id || patient?.patient_id,
      patient,
    };
  };

  const loadInpatientData = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      const localAdmissions = store.listAdmissions(user);
      const localVisits = store
        .listVisits(user)
        .filter((v) => v.status === 'OPEN' || v.status === 'IN_PROGRESS');
      setAdmissions(localAdmissions);
      setActiveVisits(localVisits);
      setAdmitForm((prev) => ({
        ...prev,
        visit_id: prev.visit_id || localVisits[0]?.visit_id || '',
      }));
      return;
    }

    setLoading(true);
    setError('');
    try {
      const admQuery = supabase
        .from('admissions')
        .select('*, visit:visits(visit_id, patient_id, status, patient:patients(patient_id, patient_number, full_name))')
        .order('admission_id', { ascending: false })
        .limit(50);

      const visitQuery = supabase
        .from('visits')
        .select('*, patient:patients(patient_id, patient_number, full_name)')
        .in('status', ['OPEN', 'IN_PROGRESS'])
        .order('visit_id', { ascending: false });

      const [{ data: admData, error: admErr }, { data: visitData, error: visitErr }] = await Promise.all([
        admQuery,
        visitQuery,
      ]);

      if (admErr) throw admErr;
      if (visitErr) throw visitErr;

      const normalizedAdmissions = (admData || []).map(normalizeAdmissionRow);
      const normalizedVisits = (visitData || []).map(normalizeVisitRow);

      setAdmissions(normalizedAdmissions);
      setActiveVisits(normalizedVisits);
      setAdmitForm((prev) => ({
        ...prev,
        visit_id: prev.visit_id || normalizedVisits[0]?.visit_id || '',
      }));
    } catch (err) {
      setError(err.message || 'Failed to load inpatient data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user]);

  useEffect(() => {
    loadInpatientData();
  }, [loadInpatientData]);

  const handleAdmit = async (e) => {
    e.preventDefault();
    setError('');

    const visit = activeVisits.find((v) => String(v.visit_id) === String(admitForm.visit_id));
    if (!visit) {
      setError('Please select a valid active visit.');
      return;
    }

    if (!isSupabaseMode || !supabase) {
      store.admitPatient(user, {
        patient_id: visit.patient_id,
        visit_id: visit.visit_id,
        ward_or_bed: admitForm.ward_or_bed,
        reason: admitForm.reason,
        care_notes: admitForm.care_notes,
      });
      setFeedback(`Patient admitted to ${admitForm.ward_or_bed}.`);
      setAdmitOpen(false);
      setAdmitForm((prev) => ({ ...prev, reason: '', care_notes: '' }));
      loadInpatientData();
      return;
    }

    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const { data: created, error: insErr } = await supabase
        .from('admissions')
        .insert({
          patient_id: visit.patient_id,
          visit_id: visit.visit_id,
          ward_or_bed: admitForm.ward_or_bed.trim(),
          reason: admitForm.reason.trim(),
          care_notes: admitForm.care_notes.trim() || null,
          status: 'ADMITTED',
          admission_date: nowIso,
        })
        .select()
        .single();

      if (insErr) throw insErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'ADMIT_PATIENT',
        table_name: 'admissions',
        record_id: created.admission_id || created.id,
        safe_metadata: {
          visit_id: visit.visit_id,
          ward_or_bed: admitForm.ward_or_bed.trim(),
        },
      });

      setFeedback(`Patient admitted to ${admitForm.ward_or_bed}.`);
      setAdmitOpen(false);
      setAdmitForm((prev) => ({ ...prev, reason: '', care_notes: '' }));
      await loadInpatientData();
    } catch (err) {
      setError(err.message || 'Failed to admit patient.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDischarge = async (e) => {
    e.preventDefault();
    if (!dischargeTarget) return;
    setError('');

    const admId = dischargeTarget.admission_id;

    if (!isSupabaseMode || !supabase) {
      store.dischargePatient(user, admId, dischargeForm);
      setFeedback(`Patient ${dischargeTarget.patient?.full_name || ''} discharged.`);
      setDischargeTarget(null);
      loadInpatientData();
      return;
    }

    setSubmitting(true);
    try {
      const { error: updErr } = await supabase
        .from('admissions')
        .update({
          status: 'DISCHARGED',
          discharge_summary: dischargeForm.discharge_summary.trim(),
          care_notes: dischargeForm.care_notes.trim() || dischargeTarget.care_notes || null,
          discharge_date: new Date().toISOString(),
        })
        .eq('admission_id', admId);

      if (updErr) throw updErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'DISCHARGE_PATIENT',
        table_name: 'admissions',
        record_id: admId,
        safe_metadata: {
          discharge_summary: dischargeForm.discharge_summary.trim(),
        },
      });

      setFeedback(`Patient ${dischargeTarget.patient?.full_name || ''} discharged.`);
      setDischargeTarget(null);
      await loadInpatientData();
    } catch (err) {
      setError(err.message || 'Failed to discharge patient.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('inpatient.title')}
        description={t('inpatient.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadInpatientData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {can('MANAGE_INPATIENT') && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setAdmitOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800"
              >
                <Plus className="h-4 w-4" />
                {t('inpatient.newAdmission')}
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
          <button type="button" onClick={() => setFeedback('')} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {error && !admitOpen && !dischargeTarget && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {admissions.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {loading ? 'Loading admissions from Supabase...' : 'No inpatient admissions recorded.'}
          </div>
        ) : (
          admissions.map((a) => (
            <div
              key={a.admission_id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <BedDouble className="h-4 w-4 text-purple-700 dark:text-purple-400" />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {a.patient?.full_name || 'Unknown Patient'}
                    </span>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {a.patient?.patient_number}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-purple-900 dark:text-purple-300">{a.ward_or_bed}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Admitted: {a.admission_date ? formatDateTime(a.admission_date) : '—'} • Reason: {a.reason}
                  </p>
                  {a.care_notes && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Care Notes: {a.care_notes}</p>
                  )}
                  {a.discharge_summary && (
                    <p className="mt-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                      <strong>
                        Discharge ({a.discharge_date ? formatDateTime(a.discharge_date) : '—'}):
                      </strong>{' '}
                      {a.discharge_summary}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  {can('MANAGE_INPATIENT') && a.status === 'ADMITTED' && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setError('');
                        setDischargeTarget(a);
                        setDischargeForm({ discharge_summary: '', care_notes: a.care_notes || '' });
                      }}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Discharge Patient
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={admitOpen} onClose={() => setAdmitOpen(false)} title="Admit Patient" maxWidth="max-w-md">
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>
        )}
        <form onSubmit={handleAdmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Active Visit *
            </label>
            <select
              required
              value={admitForm.visit_id}
              onChange={(e) => setAdmitForm({ ...admitForm, visit_id: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Select visit...</option>
              {activeVisits.map((v) => (
                <option key={v.visit_id} value={v.visit_id}>
                  {v.patient?.full_name || 'Patient'} ({v.patient?.patient_number || v.visit_id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Ward / Bed *
            </label>
            <input
              type="text"
              required
              value={admitForm.ward_or_bed}
              onChange={(e) => setAdmitForm({ ...admitForm, ward_or_bed: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Admission Reason *
            </label>
            <textarea
              rows={2}
              required
              value={admitForm.reason}
              onChange={(e) => setAdmitForm({ ...admitForm, reason: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Care Notes
            </label>
            <textarea
              rows={2}
              value={admitForm.care_notes}
              onChange={(e) => setAdmitForm({ ...admitForm, care_notes: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdmitOpen(false)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Admitting...' : 'Admit'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(dischargeTarget)}
        onClose={() => setDischargeTarget(null)}
        title="Discharge Inpatient"
        subtitle={dischargeTarget ? dischargeTarget.patient?.full_name || '' : ''}
        maxWidth="max-w-md"
      >
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>
        )}
        <form onSubmit={handleDischarge} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Discharge Summary *
            </label>
            <textarea
              rows={3}
              required
              value={dischargeForm.discharge_summary}
              onChange={(e) => setDischargeForm({ ...dischargeForm, discharge_summary: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDischargeTarget(null)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Discharging...' : 'Confirm Discharge'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}