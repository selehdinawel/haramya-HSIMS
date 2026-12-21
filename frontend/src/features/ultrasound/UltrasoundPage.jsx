import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ScanLine } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDateTime } from '../../utils/patientNumber';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';
import { ROLES } from '../../utils/constants';

const US_NOTIF_TITLES = {
  en: 'New Ultrasound Report Ready',
  am: 'የአልትራሳውንድ ውጤት ደርሷል',
  om: 'Bu’aan Altraasaawundii Qophaa’eera',
};

async function sendUltrasoundResultNotification({
  title,
  patientName,
  patientNo,
  scanType,
  impression,
  createdBy = null,
}) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const cleanImpression = impression ? ` (${impression})` : '';
    const { error } = await supabase.from('notifications').insert({
      title,
      message: `${patientName}${patientNo ? ` (${patientNo})` : ''} — ${scanType}${cleanImpression}`,
      type: 'ULTRASOUND_RESULT',
      target_role: ROLES.DOCTOR,
      created_by: createdBy,
    });
    if (error) {
      console.error('Ultrasound result notification error:', error);
    }
  } catch (_err) {
    // Non-blocking notification insert
  }
}

export function UltrasoundPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t, language = 'am' } = useLanguage();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [reportForm, setReportForm] = useState({ findings: '', impression: '' });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const normalizeOrderRow = (row) => {
    const id = row.ultrasound_order_id || row.id;
    const patient =
      row.patient ||
      row.consultation?.visit?.patient ||
      row.visit?.patient ||
      null;

    const rawReport = Array.isArray(row.reports)
      ? row.reports[0]
      : Array.isArray(row.ultrasound_reports)
        ? row.ultrasound_reports[0]
        : typeof row.report === 'object' && row.report !== null
          ? row.report
          : null;

    const reportObj = rawReport
      ? {
          ultrasound_report_id: rawReport.ultrasound_report_id || rawReport.id || null,
          findings: rawReport.findings ?? '',
          impression: rawReport.impression ?? '',
          review_status: rawReport.review_status || 'PENDING_REVIEW',
          report_date: rawReport.report_date || null,
          entered_by: rawReport.entered_by || null,
          reviewed_by: rawReport.reviewed_by || null,
          reviewed_at: rawReport.reviewed_at || null,
        }
      : row.findings || row.report
        ? {
            ultrasound_report_id: null,
            findings: row.findings ?? row.report ?? '',
            impression: row.impression ?? '',
            review_status: row.review_status || 'PENDING_REVIEW',
          }
        : null;

    return {
      ...row,
      ultrasound_order_id: id,
      created_at: row.created_at || row.request_date || row.ordered_at,
      patient,
      report: reportObj,
    };
  };

  const loadUltrasoundOrders = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      setOrders(store.listUltrasoundOrders(user));
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data, error: fetchErr } = await supabase
        .from('ultrasound_orders')
        .select(
          `*,
          consultation:consultations(
            consult_id,
            visit_id,
            visit:visits(
              visit_id,
              patient_id,
              patient:patients(patient_id, patient_number, full_name)
            )
          ),
          ultrasound_reports(
            ultrasound_report_id,
            ultrasound_order_id,
            findings,
            impression,
            report_date,
            entered_by,
            review_status,
            reviewed_by,
            reviewed_at
          )`
        )
        .order('ultrasound_order_id', { ascending: false })
        .limit(50);

      if (fetchErr) throw fetchErr;
      setOrders((data || []).map(normalizeOrderRow));
    } catch (err) {
      setError(err.message || 'Failed to load ultrasound orders from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user]);

  useEffect(() => {
    loadUltrasoundOrders();
  }, [loadUltrasoundOrders]);

  const handleSaveReport = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setError('');

    const orderId = selectedOrder.ultrasound_order_id;
    const existingReportId = selectedOrder.report?.ultrasound_report_id;
    const cleanFindings = reportForm.findings.trim();
    const cleanImpression = reportForm.impression.trim() || null;

    if (!isSupabaseMode || !supabase) {
      store.enterUltrasoundReport(user, orderId, reportForm);
      setFeedback(`Ultrasound findings recorded for ${selectedOrder.scan_type}.`);
      setSelectedOrder(null);
      setReportForm({ findings: '', impression: '' });
      loadUltrasoundOrders();
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ultrasound_order_id: orderId,
        findings: cleanFindings,
        impression: cleanImpression,
        entered_by: user.user_id,
        review_status: 'PENDING_REVIEW',
      };

      if (existingReportId) {
        const { error: repUpdErr } = await supabase
          .from('ultrasound_reports')
          .update({
            findings: payload.findings,
            impression: payload.impression,
            review_status: 'PENDING_REVIEW',
          })
          .eq('ultrasound_report_id', existingReportId);

        if (repUpdErr) throw repUpdErr;
      } else {
        const { error: repInsErr } = await supabase
          .from('ultrasound_reports')
          .insert(payload);

        if (repInsErr) throw repInsErr;
      }

      const { error: ordUpdErr } = await supabase
        .from('ultrasound_orders')
        .update({ status: 'COMPLETED' })
        .eq('ultrasound_order_id', orderId);

      if (ordUpdErr) throw ordUpdErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'ENTER_ULTRASOUND_REPORT',
        table_name: 'ultrasound_reports',
        record_id: orderId,
        safe_metadata: {
          scan_type: selectedOrder.scan_type,
          status: 'COMPLETED',
        },
      });

      // Send notification directly to Doctors
      await sendUltrasoundResultNotification({
        title: US_NOTIF_TITLES[language] || US_NOTIF_TITLES.am,
        patientName: selectedOrder.patient?.full_name || 'Unknown Patient',
        patientNo: selectedOrder.patient?.patient_number || '',
        scanType: selectedOrder.scan_type || 'Ultrasound',
        impression: cleanImpression,
        createdBy: user?.user_id || null,
      });

      setFeedback(`Ultrasound findings recorded for ${selectedOrder.scan_type}.`);
      setSelectedOrder(null);
      setReportForm({ findings: '', impression: '' });
      await loadUltrasoundOrders();
    } catch (err) {
      setError(err.message || 'Failed to save ultrasound report.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewReport = async (order) => {
    setError('');
    const orderId = order.ultrasound_order_id;
    const reportId = order.report?.ultrasound_report_id;

    if (!isSupabaseMode || !supabase) {
      store.reviewUltrasoundReport(user, orderId);
      setFeedback(`Ultrasound report for ${order.scan_type} marked as Reviewed.`);
      loadUltrasoundOrders();
      return;
    }

    setSubmitting(true);
    try {
      let query = supabase.from('ultrasound_reports').update({
        review_status: 'REVIEWED',
        reviewed_by: user.user_id,
        reviewed_at: new Date().toISOString(),
      });

      query = reportId
        ? query.eq('ultrasound_report_id', reportId)
        : query.eq('ultrasound_order_id', orderId);

      const { error: updErr } = await query;
      if (updErr) throw updErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'REVIEW_ULTRASOUND_REPORT',
        table_name: 'ultrasound_reports',
        record_id: reportId || orderId,
        safe_metadata: { scan_type: order.scan_type },
      });

      setFeedback(`Ultrasound report for ${order.scan_type} marked as Reviewed.`);
      await loadUltrasoundOrders();
    } catch (err) {
      setError(err.message || 'Failed to mark ultrasound report reviewed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('ultrasound.title')}
        description={t('ultrasound.subtitle')}
        actions={
          <button
            type="button"
            onClick={loadUltrasoundOrders}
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
            {loading ? 'Loading ultrasound orders from Supabase...' : 'No ultrasound requests recorded.'}
          </div>
        ) : (
          orders.map((o) => (
            <div
              key={o.ultrasound_order_id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <ScanLine className="h-4 w-4 text-cyan-700 dark:text-cyan-400" />
                    <span className="font-semibold text-slate-900 dark:text-white">{o.scan_type}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Patient: <strong>{o.patient?.full_name || 'Unknown Patient'}</strong>{' '}
                    {o.patient?.patient_number ? `(${o.patient.patient_number})` : ''} • Requested:{' '}
                    {o.created_at ? formatDateTime(o.created_at) : '—'}
                  </p>
                  {o.request_details && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Details: {o.request_details}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.status} />
                  {o.report && <StatusBadge status={o.report.review_status} />}
                </div>
              </div>

              {o.report && (
                <div className="mt-3 rounded-xl border border-cyan-200 bg-cyan-50/60 p-3 text-xs text-cyan-950 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-200">
                  <p>
                    <strong>Findings:</strong> {o.report.findings}
                  </p>
                  {o.report.impression && (
                    <p className="mt-0.5">
                      <strong>Impression:</strong> {o.report.impression}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                {can('ENTER_ULTRASOUND_REPORT') && o.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setSelectedOrder(o);
                      setReportForm({
                        findings: o.report?.findings || '',
                        impression: o.report?.impression || '',
                      });
                    }}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {o.report ? 'Update Scan Report' : 'Enter Findings & Report'}
                  </button>
                )}
                {can('REVIEW_ULTRASOUND_REPORT') && o.report && o.report.review_status === 'PENDING_REVIEW' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReviewReport(o)}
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
        title="Enter Ultrasound Findings"
        subtitle={selectedOrder ? `${selectedOrder.scan_type} — ${selectedOrder.patient?.full_name || ''}` : ''}
      >
        <form onSubmit={handleSaveReport} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Findings *
            </label>
            <textarea
              rows={3}
              required
              value={reportForm.findings}
              onChange={(e) => setReportForm({ ...reportForm, findings: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              Clinical Impression
            </label>
            <input
              type="text"
              value={reportForm.impression}
              onChange={(e) => setReportForm({ ...reportForm, impression: e.target.value })}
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
              {submitting ? 'Saving...' : 'Save Report'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}