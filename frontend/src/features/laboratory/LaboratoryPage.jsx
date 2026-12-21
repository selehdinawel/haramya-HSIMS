import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FlaskConical, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDateTime } from '../../utils/patientNumber';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';
import { ROLES } from '../../utils/constants';

const LAB_NOTIF_TITLES = {
  en: 'New Lab Result Ready',
  am: 'የላቦራቶሪ ውጤት ደርሷል',
  om: 'Bu’aan Laabooraatoorii Qophaa’eera',
};

async function sendLabResultNotification({
  title,
  patientName,
  patientNo,
  testName,
  resultSummary,
  createdBy = null,
}) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const cleanResult = resultSummary ? ` (${resultSummary})` : '';
    const { error } = await supabase.from('notifications').insert({
      title,
      message: `${patientName}${patientNo ? ` (${patientNo})` : ''} — ${testName}${cleanResult}`,
      type: 'LAB_RESULT',
      target_role: ROLES.DOCTOR,
      created_by: createdBy,
    });
    if (error) {
      console.error('Lab result notification error:', error);
    }
  } catch (_err) {
    // Non-blocking notification insert
  }
}

export function LaboratoryPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t, language = 'am' } = useLanguage();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [resultForm, setResultForm] = useState({
    result: '',
    reference_range: '',
    interpretation: '',
  });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const normalizeOrderRow = useCallback(
    (row, consultMap = {}, visitMap = {}, patientMap = {}) => {
      const id = row.lab_order_id || row.id;

      const consultObj =
        row.consultation ||
        (row.consultation_id ? consultMap[row.consultation_id] : null) ||
        null;

      const visitId = row.visit_id || consultObj?.visit_id || null;
      const visitObj =
        row.visit ||
        consultObj?.visit ||
        (visitId ? visitMap[visitId] : null) ||
        null;

      const patientId =
        row.patient_id || visitObj?.patient_id || consultObj?.patient_id || null;

      const patient =
        row.patient ||
        visitObj?.patient ||
        consultObj?.patient ||
        (patientId ? patientMap[patientId] : null) ||
        null;

      const hasResult = Boolean(row.result_text || row.result);
      const resultObj = hasResult
        ? typeof row.result === 'object' && row.result !== null
          ? row.result
          : {
              result: row.result_text ?? row.result ?? '',
              reference_range: row.reference_range ?? '',
              interpretation: row.interpretation ?? '',
              review_status: row.review_status || 'PENDING_REVIEW',
            }
        : null;

      return {
        ...row,
        lab_order_id: id,
        request_date: row.request_date || row.created_at || row.ordered_at || null,
        patient,
        result: resultObj,
      };
    },
    []
  );

  const loadLabOrders = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      setOrders(store.listLabOrders(user));
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data: rawOrders, error: fetchErr } = await supabase
        .from('lab_orders')
        .select('*')
        .order('request_date', { ascending: false })
        .limit(50);

      if (fetchErr) throw fetchErr;

      const orderList = rawOrders || [];
      const consultationIds = [
        ...new Set(orderList.map((o) => o.consultation_id).filter(Boolean)),
      ];

      let consultMap = {};
      let visitMap = {};
      let patientMap = {};

      if (consultationIds.length > 0) {
        const { data: consultRows, error: consultErr } = await supabase
          .from('consultations')
          .select('*')
          .in('consult_id', consultationIds);

        if (!consultErr && consultRows) {
          consultMap = Object.fromEntries(
            consultRows.map((c) => [c.consult_id || c.id, c])
          );
        }
      }

      const visitIds = [
        ...new Set(
          [
            ...orderList.map((o) => o.visit_id),
            ...Object.values(consultMap).map((c) => c.visit_id),
          ].filter(Boolean)
        ),
      ];

      if (visitIds.length > 0) {
        const { data: visitRows, error: visitErr } = await supabase
          .from('visits')
          .select('*')
          .in('visit_id', visitIds);

        if (!visitErr && visitRows) {
          visitMap = Object.fromEntries(
            visitRows.map((v) => [v.visit_id || v.id, v])
          );
        }
      }

      const patientIds = [
        ...new Set(
          [
            ...orderList.map((o) => o.patient_id),
            ...Object.values(visitMap).map((v) => v.patient_id),
          ].filter(Boolean)
        ),
      ];

      if (patientIds.length > 0) {
        const { data: patientRows, error: patientErr } = await supabase
          .from('patients')
          .select('*')
          .in('patient_id', patientIds);

        if (!patientErr && patientRows) {
          patientMap = Object.fromEntries(
            patientRows.map((p) => [p.patient_id || p.id, p])
          );
        }
      }

      setOrders(
        orderList.map((row) =>
          normalizeOrderRow(row, consultMap, visitMap, patientMap)
        )
      );
    } catch (err) {
      setError(err.message || 'Failed to load laboratory orders from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user, normalizeOrderRow]);

  useEffect(() => {
    loadLabOrders();
  }, [loadLabOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setError('');

    if (!isSupabaseMode || !supabase) {
      store.updateLabOrderStatus(user, orderId, nextStatus);
      loadLabOrders();
      return;
    }

    setSubmitting(true);
    try {
      const { error: updErr } = await supabase
        .from('lab_orders')
        .update({ status: nextStatus })
        .eq('lab_order_id', orderId);

      if (updErr) throw updErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'UPDATE_LAB_ORDER_STATUS',
        table_name: 'lab_orders',
        record_id: orderId,
        safe_metadata: { status: nextStatus },
      });

      setFeedback(`Lab order marked as ${nextStatus}.`);
      await loadLabOrders();
    } catch (err) {
      setError(err.message || 'Failed to update lab order status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnterResult = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setError('');

    const orderId = selectedOrder.lab_order_id;
    const resultText = resultForm.result.trim();

    if (!isSupabaseMode || !supabase) {
      store.enterLabResult(user, orderId, resultForm);
      setFeedback(`Lab result recorded for ${selectedOrder.requested_test}.`);
      setSelectedOrder(null);
      setResultForm({ result: '', reference_range: '', interpretation: '' });
      loadLabOrders();
      return;
    }

    setSubmitting(true);
    try {
      const { error: updErr } = await supabase
        .from('lab_orders')
        .update({ status: 'COMPLETED' })
        .eq('lab_order_id', orderId);

      if (updErr) throw updErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'ENTER_LAB_RESULT',
        table_name: 'lab_orders',
        record_id: orderId,
        safe_metadata: {
          requested_test: selectedOrder.requested_test,
          status: 'COMPLETED',
          result_summary: resultText,
        },
      });

      // Send notification directly to Doctors
      await sendLabResultNotification({
        title: LAB_NOTIF_TITLES[language] || LAB_NOTIF_TITLES.am,
        patientName: selectedOrder.patient?.full_name || 'Unknown Patient',
        patientNo: selectedOrder.patient?.patient_number || '',
        testName: selectedOrder.requested_test || 'Lab Test',
        resultSummary: resultText,
        createdBy: user?.user_id || null,
      });

      setFeedback(`Lab order marked COMPLETED for ${selectedOrder.requested_test}.`);
      setSelectedOrder(null);
      setResultForm({ result: '', reference_range: '', interpretation: '' });
      await loadLabOrders();
    } catch (err) {
      setError(err.message || 'Failed to save lab result.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewResult = async (order) => {
    setError('');
    const orderId = order.lab_order_id;

    if (!isSupabaseMode || !supabase) {
      store.reviewLabResult(user, orderId);
      setFeedback(`Marked ${order.requested_test} result as Reviewed.`);
      loadLabOrders();
      return;
    }

    setSubmitting(true);
    try {
      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'REVIEW_LAB_RESULT',
        table_name: 'lab_orders',
        record_id: orderId,
        safe_metadata: { requested_test: order.requested_test },
      });

      setFeedback(`Marked ${order.requested_test} result as Reviewed.`);
      await loadLabOrders();
    } catch (err) {
      setError(err.message || 'Failed to mark lab result reviewed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('laboratory.title')}
        description={t('laboratory.subtitle')}
        actions={
          <button
            type="button"
            onClick={loadLabOrders}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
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
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {loading ? 'Loading laboratory orders from Supabase...' : 'No laboratory requests recorded.'}
          </div>
        ) : (
          orders.map((o) => (
            <div
              key={o.lab_order_id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <span className="font-semibold text-slate-900 dark:text-white">{o.requested_test}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Patient: <strong>{o.patient?.full_name || 'Unknown Patient'}</strong>{' '}
                    {o.patient?.patient_number ? `(${o.patient.patient_number})` : ''} • Requested:{' '}
                    {o.request_date ? formatDateTime(o.request_date) : '—'}
                  </p>
                  {o.clinical_notes && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Notes: {o.clinical_notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.status} />
                  {o.result && <StatusBadge status={o.result.review_status} />}
                </div>
              </div>

              {o.result && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <p>
                    <strong>Result:</strong> {o.result.result}
                    {o.result.reference_range ? ` (Ref: ${o.result.reference_range})` : ''}
                  </p>
                  {o.result.interpretation && (
                    <p className="mt-0.5">
                      <strong>Interpretation:</strong> {o.result.interpretation}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                {can('ENTER_LAB_RESULT') && (o.status === 'REQUESTED' || o.status === 'PENDING') && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleStatusChange(o.lab_order_id, 'COLLECTED')}
                    className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800 disabled:opacity-50"
                  >
                    Mark Collected
                  </button>
                )}
                {can('ENTER_LAB_RESULT') && o.status === 'COLLECTED' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleStatusChange(o.lab_order_id, 'PROCESSING')}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 disabled:opacity-50"
                  >
                    Mark Processing
                  </button>
                )}
                {can('ENTER_LAB_RESULT') && o.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setSelectedOrder(o);
                      setResultForm({
                        result: o.result?.result || '',
                        reference_range: o.result?.reference_range || '',
                        interpretation: o.result?.interpretation || '',
                      });
                    }}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {o.result ? 'Update Result' : 'Enter Lab Result'}
                  </button>
                )}
                {can('REVIEW_LAB_RESULT') && o.result && o.result.review_status === 'PENDING_REVIEW' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReviewResult(o)}
                    className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
                  >
                    Clinician Mark Reviewed
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title="Enter Laboratory Result"
        subtitle={selectedOrder ? `${selectedOrder.requested_test} — ${selectedOrder.patient?.full_name || ''}` : ''}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleEnterResult} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Test Result *
            </label>
            <textarea
              rows={3}
              required
              value={resultForm.result}
              onChange={(e) => setResultForm({ ...resultForm, result: e.target.value })}
              placeholder="e.g. Plasmodium falciparum positive (++); WBC 11.4 x10^9/L"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Reference Range
            </label>
            <input
              type="text"
              value={resultForm.reference_range}
              onChange={(e) => setResultForm({ ...resultForm, reference_range: e.target.value })}
              placeholder="e.g. WBC 4.0 - 11.0 x10^9/L"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Lab Interpretation
            </label>
            <input
              type="text"
              value={resultForm.interpretation}
              onChange={(e) => setResultForm({ ...resultForm, interpretation: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSelectedOrder(null)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save & Complete Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}