import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Edit3, Lock, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { PatientCardBadge } from '../../components/PatientCardBadge';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDate, formatDateTime } from '../../utils/patientNumber';
import { supabase } from '../../services/supabaseClient';

export function PatientProfilePage() {
  useStoreRevision();
  const { patientId } = useParams();
  const { user, can, store, isSupabaseMode } = useAuth();

  const [profile, setProfile] = useState(() =>
    !isSupabaseMode ? store.getPatientProfile(user, patientId) : null
  );
  const [loading, setLoading] = useState(isSupabaseMode);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadProfile = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      setProfile(store.getPatientProfile(user, patientId));
      setLoading(false);
      return;
    }

    if (!patientId) {
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data: patient, error: patientErr } = await supabase
        .from('patients')
        .select('*')
        .eq('patient_id', patientId)
        .maybeSingle();

      if (patientErr) throw patientErr;
      if (!patient) {
        setProfile(null);
        return;
      }

      const [
        identifiersRes,
        visitsRes,
        triageRes,
        consultRes,
        labRes,
        usRes,
        rxRes,
        admRes,
        cnsRes,
      ] = await Promise.all([
        supabase.from('patient_identifiers').select('*').eq('patient_id', patientId),
        supabase
          .from('visits')
          .select('*')
          .eq('patient_id', patientId)
          .order('visit_date', { ascending: false }),
        can('VIEW_TRIAGE')
          ? supabase
              .from('triage_records')
              .select('*')
              .eq('patient_id', patientId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        can('VIEW_CONSULTATIONS')
          ? supabase
              .from('consultations')
              .select('*')
              .eq('patient_id', patientId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        can('VIEW_LAB')
          ? supabase
              .from('lab_orders')
              .select('*')
              .eq('patient_id', patientId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        can('VIEW_ULTRASOUND')
          ? supabase
              .from('ultrasound_orders')
              .select('*')
              .eq('patient_id', patientId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        can('VIEW_PHARMACY')
          ? supabase
              .from('prescriptions')
              .select('*, items:prescription_items(*, medicine:medicines(name, strength))')
              .eq('patient_id', patientId)
              .order('prescribed_date', { ascending: false })
          : Promise.resolve({ data: [] }),
        can('VIEW_INPATIENT')
          ? supabase
              .from('admissions')
              .select('*')
              .eq('patient_id', patientId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        can('VIEW_GENERAL_COUNSELING') || can('VIEW_HIV_COUNSELING')
          ? supabase
              .from('counseling_records')
              .select('*')
              .eq('patient_id', patientId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
      ]);

      setProfile({
        patient: {
          ...patient,
          identifiers: identifiersRes.data || patient.identifiers || [],
        },
        visits: visitsRes.data || [],
        triage: triageRes.data || [],
        consultations: consultRes.data || [],
        labOrders: labRes.data || [],
        ultrasoundOrders: usRes.data || [],
        prescriptions: (rxRes.data || []).map((rx) => ({
          ...rx,
          items: rx.items || [],
        })),
        admissions: admRes.data || [],
        counseling: cnsRes.data || [],
      });
    } catch (err) {
      setError(err.message || 'Failed to load patient profile.');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user, patientId, can]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <RefreshCw className="mx-auto h-5 w-5 animate-spin text-emerald-600" />
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Loading patient profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-slate-600 dark:text-slate-300">Patient record not found.</p>
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
        <Link to="/patients" className="mt-3 inline-block text-sm font-semibold text-emerald-700 underline">
          Back to Patient Registry
        </Link>
      </div>
    );
  }

  const {
    patient,
    visits = [],
    triage = [],
    consultations = [],
    labOrders = [],
    ultrasoundOrders = [],
    prescriptions = [],
    admissions = [],
    counseling = [],
  } = profile;

  const openEditModal = () => {
    setError('');
    setEditForm({
      full_name: patient.full_name,
      identifier_value: patient.identifiers?.[0]?.identifier_value || '',
      phone_number: patient.phone_number || '',
      address: patient.address || '',
      date_of_birth: patient.date_of_birth || '',
      sex: patient.sex || 'UNKNOWN',
      is_emergency_provisional: false,
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isSupabaseMode && supabase) {
        const { error: updateErr } = await supabase
          .from('patients')
          .update({
            full_name: editForm.full_name,
            phone_number: editForm.phone_number || null,
            address: editForm.address || null,
            date_of_birth: editForm.date_of_birth || null,
            sex: editForm.sex,
            is_emergency_provisional: false,
          })
          .eq('patient_id', patient.patient_id);

        if (updateErr) throw updateErr;

        await loadProfile();
      } else {
        store.updatePatientDemographics(user, patient.patient_id, editForm);
        setProfile(store.getPatientProfile(user, patient.patient_id));
      }

      setMessage('Patient demographic record updated.');
      setEditOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <Link to="/patients" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Patient Registry
        </Link>
      </div>

      <PageHeader
        title={patient.full_name}
        description={`Internal Patient No: ${patient.patient_number} • Registered ${formatDate(patient.created_at)}`}
        actions={
          can('UPDATE_PATIENT_DEMOGRAPHICS') && (
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Edit3 className="h-4 w-4" />
              {patient.is_emergency_provisional ? 'Complete Emergency Identity' : 'Update Demographics'}
            </button>
          )
        }
      />

      {message && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Demographics & Identifiers</h2>
          <PatientCardBadge
            patientType={patient.patient_type}
            cardColor={patient.card_color}
            isProvisional={patient.is_emergency_provisional}
          />
          <dl className="space-y-2 text-sm pt-2">
            <div className="flex justify-between">
              <dt className="text-slate-500">Patient No.</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white">{patient.patient_number}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Identifiers</dt>
              <dd className="font-medium text-slate-900 dark:text-white text-right">
                {patient.identifiers?.length
                  ? patient.identifiers.map((i) => `${i.identifier_type}: ${i.identifier_value}`).join(' | ')
                  : 'None yet'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Date of Birth</dt>
              <dd className="text-slate-900 dark:text-white">{formatDate(patient.date_of_birth)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Sex</dt>
              <dd className="text-slate-900 dark:text-white">{patient.sex}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Phone</dt>
              <dd className="text-slate-900 dark:text-white">{patient.phone_number || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Address</dt>
              <dd className="text-slate-900 dark:text-white text-right">{patient.address || '—'}</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {/* Visits */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Visits / Encounters ({visits.length})</h2>
            {visits.length === 0 ? (
              <p className="text-sm text-slate-500">No visits recorded.</p>
            ) : (
              <div className="space-y-2">
                {visits.map((v) => (
                  <div key={v.visit_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-800/50">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{v.visit_type}</span>
                      <span className="ml-2 text-xs text-slate-500">{formatDateTime(v.visit_date)}</span>
                      {v.is_emergency_bypass && (
                        <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                          Emergency Bypass
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={v.priority} />
                      <StatusBadge status={v.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Triage */}
          {can('VIEW_TRIAGE') && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Triage & Vitals ({triage.length})</h2>
              {triage.length === 0 ? (
                <p className="text-sm text-slate-500">No triage entries available.</p>
              ) : (
                <div className="space-y-3">
                  {triage.map((t) => (
                    <div key={t.triage_id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-800/50">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900 dark:text-white">{t.chief_complaint}</span>
                        <StatusBadge status={t.urgency} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Temp: {t.temperature_c ?? '—'}°C • BP: {t.blood_pressure || '—'} • Pulse: {t.pulse_bpm ?? '—'} bpm • SpO2: {t.spo2 ?? '—'}% • Dest: {t.destination}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Consultations */}
          {can('VIEW_CONSULTATIONS') && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Consultations ({consultations.length})</h2>
              {consultations.length === 0 ? (
                <p className="text-sm text-slate-500">No consultations recorded.</p>
              ) : (
                <div className="space-y-3">
                  {consultations.map((c) => (
                    <div key={c.consult_id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-800/50">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {c.department} — {c.diagnosis}
                        </span>
                        <span className="text-xs text-slate-500">{formatDateTime(c.created_at)}</span>
                      </div>
                      {c.treatment_plan && <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">Plan: {c.treatment_plan}</p>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Lab & Ultrasound */}
          {(can('VIEW_LAB') || can('VIEW_ULTRASOUND')) && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Investigations (Lab & Ultrasound)</h2>
              <div className="space-y-2 text-sm">
                {labOrders.map((o) => (
                  <div key={o.lab_order_id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900 dark:text-white">Lab: {o.requested_test}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    {o.result && (
                      <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                        Result: {o.result.result} ({o.result.review_status})
                      </p>
                    )}
                  </div>
                ))}
                {ultrasoundOrders.map((o) => (
                  <div key={o.ultrasound_order_id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900 dark:text-white">Ultrasound: {o.scan_type}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    {o.report && (
                      <p className="mt-1 text-xs text-cyan-800 dark:text-cyan-300">
                        Findings: {o.report.findings}
                      </p>
                    )}
                  </div>
                ))}
                {labOrders.length === 0 && ultrasoundOrders.length === 0 && (
                  <p className="text-slate-500">No laboratory or ultrasound investigations recorded.</p>
                )}
              </div>
            </section>
          )}

          {/* Prescriptions */}
          {can('VIEW_PHARMACY') && prescriptions.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Prescriptions ({prescriptions.length})</h2>
              <div className="space-y-2 text-sm">
                {prescriptions.map((rx) => (
                  <div key={rx.prescription_id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Prescribed {formatDateTime(rx.prescribed_date)}</span>
                      <StatusBadge status={rx.status} />
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {(rx.items || []).map((it) => (
                        <li key={it.prescription_item_id}>
                          - {it.medicine?.name} ({it.medicine?.strength}) — {it.dose}, {it.frequency} x {it.duration} (Qty: {it.quantity})
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Admissions */}
          {can('VIEW_INPATIENT') && admissions.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Inpatient Admissions ({admissions.length})</h2>
              <div className="space-y-2 text-sm">
                {admissions.map((a) => (
                  <div key={a.admission_id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">{a.ward_or_bed}</span>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">Reason: {a.reason}</p>
                    {a.discharge_summary && (
                      <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">Discharge Summary: {a.discharge_summary}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Restricted Counseling Notice */}
          {(can('VIEW_GENERAL_COUNSELING') || can('VIEW_HIV_COUNSELING')) && counseling.length > 0 && (
            <section className="rounded-2xl border border-purple-200 bg-purple-50 p-5 shadow-xs dark:border-purple-900 dark:bg-purple-950/30">
              <div className="flex items-center gap-2 mb-3">
                <Lock className="h-4 w-4 text-purple-700 dark:text-purple-400" />
                <h2 className="text-base font-semibold text-purple-950 dark:text-purple-200">
                  Authorized Counseling Records ({counseling.length})
                </h2>
              </div>
              <div className="space-y-2 text-sm">
                {counseling.map((c) => (
                  <div key={c.counsel_id} className="rounded-xl border border-purple-200 bg-white p-3 dark:border-purple-800 dark:bg-slate-900">
                    <p className="text-xs font-bold text-purple-900 dark:text-purple-300">
                      {c.service_type?.replaceAll('_', ' ')}
                    </p>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{c.restricted_notes}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={patient.is_emergency_provisional ? 'Complete Provisional Emergency Identity' : 'Update Patient Demographics'}
      >
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}
        {editForm && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  {patient.patient_type === 'STUDENT' ? 'University Student ID' : 'Community Card No.'}
                </label>
                <input
                  type="text"
                  value={editForm.identifier_value}
                  onChange={(e) => setEditForm({ ...editForm, identifier_value: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">DOB</label>
                <input
                  type="date"
                  value={editForm.date_of_birth}
                  onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Sex</label>
                <select
                  value={editForm.sex}
                  onChange={(e) => setEditForm({ ...editForm, sex: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Phone</label>
                <input
                  type="text"
                  value={editForm.phone_number}
                  onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Address</label>
              <input
                type="text"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}