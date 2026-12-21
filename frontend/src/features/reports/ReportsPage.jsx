import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { formatDateTime } from '../../utils/patientNumber';
import { supabase } from '../../services/supabaseClient';

const REPORT_COPY = {
  en: {
    title: 'Operational & Management Reports',
    subtitlePrefix: 'Aggregate service statistics generated at',
    privacyNote:
      'Management reports show aggregate counts only. Clinical notes and confidential HIV counseling records are excluded from reports.',
    refresh: 'Refresh',
    totalPatients: 'Total Patients',
    student: 'Student',
    community: 'Community',
    activeVisits: 'Active Visits',
    completed: 'Completed',
    pendingLabOrders: 'Pending Lab Orders',
    pendingUltrasound: 'Pending Ultrasound',
    pendingPrescriptions: 'Pending Prescriptions',
    dispensed: 'Dispensed',
    currentInpatients: 'Current Inpatients',
    admittedInWards: 'Admitted in wards',
    visitsByDept: 'Visits by Service Department',
    counselingAggregate: 'Counseling Sessions (Aggregate Total Only)',
    lowStockMedicines: 'Low-Stock Medicines',
    allMedicinesOk: 'All medicines are above reorder thresholds.',
    stock: 'Stock',
    reorder: 'Reorder',
    loadError: 'Failed to load operational report from Supabase.',
    chartsTitle: 'Visual Analytics & Charts',
    chartsSubtitle: 'Interactive aggregate graphs from current report metrics.',
    patientsSplit: 'Patients Distribution',
    visitStatus: 'Visit Status Breakdown',
    ordersSnapshot: 'Orders & Admissions Snapshot',
    pendingLabel: 'Pending / Active',
    completedLabel: 'Completed / Dispensed',
    labShort: 'Lab Orders',
    usShort: 'Ultrasound',
    rxShort: 'Prescriptions',
    admShort: 'Inpatients',
    departments: {
      OPD: 'OPD',
      EMERGENCY: 'Emergency',
      FOLLOW_UP: 'Follow-Up',
      COUNSELING: 'Counseling',
    },
    statuses: {
      OPEN: 'Open',
      IN_PROGRESS: 'In Progress',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled',
    },
  },
  am: {
    title: 'የስራ እና የአመራር ሪፖርቶች',
    subtitlePrefix: 'ጠቅላላ የአገልግሎት ስታቲስቲክስ የተዘጋጀው',
    privacyNote:
      'የአመራር ሪፖርቶች ድምር ቁጥሮችን ብቻ ያሳያሉ። የግል ምርመራ እና ሚስጥራዊ የHIV ምክር መዝገቦች በሪፖርት ውስጥ አይካተቱም።',
    refresh: 'አድስ',
    totalPatients: 'ጠቅላላ ታካሚዎች',
    student: 'ተማሪ',
    community: 'ማህበረሰብ',
    activeVisits: 'በሂደት ላይ ያሉ ጉብኝቶች',
    completed: 'የተጠናቀቁ',
    pendingLabOrders: 'በመጠባበቅ ላይ ያሉ የላቦራቶሪ ትዕዛዞች',
    pendingUltrasound: 'በመጠባበቅ ላይ ያሉ አልትራሳውንድ',
    pendingPrescriptions: 'በመጠባበቅ ላይ ያሉ የመድሃኒት ማዘዣዎች',
    dispensed: 'የተሰጡ',
    currentInpatients: 'አሁን የተኙ ታካሚዎች',
    admittedInWards: 'በክፍሎች ውስጥ የተኙ',
    visitsByDept: 'ጉብኝቶች በአገልግሎት ክፍል',
    counselingAggregate: 'የምክር አገልግሎቶች (ጠቅላላ ድምር ብቻ)',
    lowStockMedicines: 'ክምችታቸው የቀነሰ መድሃኒቶች',
    allMedicinesOk: 'ሁሉም መድሃኒቶች ከዝቅተኛው የክምችት መጠን በላይ ናቸው።',
    stock: 'ክምችት',
    reorder: 'ዝቅተኛ ገደብ',
    loadError: 'ሪፖርቱን ከSupabase መጫን አልተቻለም።',
    chartsTitle: 'የግራፍ ትንታኔ እና ስታቲስቲክስ',
    chartsSubtitle: 'ከአሁኑ የሪፖርት ቁጥሮች የተገነቡ ግራፎች።',
    patientsSplit: 'የታካሚዎች ክፍፍል',
    visitStatus: 'የጉብኝቶች ሁኔታ',
    ordersSnapshot: 'የትዕዛዞች እና የተኙ ታካሚዎች ሁኔታ',
    pendingLabel: 'በመጠባበቅ / ንቁ',
    completedLabel: 'የተጠናቀቁ / የተሰጡ',
    labShort: 'ላቦራቶሪ',
    usShort: 'አልትራሳውንድ',
    rxShort: 'መድሃኒት ማዘዣ',
    admShort: 'የተኙ ታካሚዎች',
    departments: {
      OPD: 'ተመላላሽ ህክምና (OPD)',
      EMERGENCY: 'ድንገተኛ ክፍል (Emergency)',
      FOLLOW_UP: 'የክትትል ቀጠሮ (Follow-Up)',
      COUNSELING: 'የምክር አገልግሎት (Counseling)',
    },
    statuses: {
      OPEN: 'ክፍት',
      IN_PROGRESS: 'በሂደት ላይ',
      COMPLETED: 'የተጠናቀቀ',
      CANCELLED: 'የተሰረዘ',
    },
  },
  om: {
    title: 'Gabaasa Hojii fi Hoggansaa',
    subtitlePrefix: 'Istaatistiksii tajaajilaa waliigalaa kan qophaa’e',
    privacyNote:
      'Gabaasni hoggansaa lakkoofsa waliigalaa qofa agarsiisa. Yaadannoowwan yaalaa fi galmeen gorsaa HIV iccitii ta’an gabaasa keessatti hin hammataman.',
    refresh: 'Haaromsi',
    totalPatients: 'Walii Gala Dhukkubsattootaa',
    student: 'Barataa',
    community: 'Hawaasa',
    activeVisits: 'Daawwannaa Hojii Irra Jiran',
    completed: 'Kan Xumuraman',
    pendingLabOrders: 'Ajaja Laaboraatoorii Eegaa Jiran',
    pendingUltrasound: 'Altiraasaawundii Eegaa Jiran',
    pendingPrescriptions: 'Ajaja Qorichaa Eegaa Jiran',
    dispensed: 'Kan Kennaman',
    currentInpatients: 'Dhukkubsattoota Ciisan',
    admittedInWards: 'Kutaa ciisichaa keessa kan jiran',
    visitsByDept: 'Daawwannaa Kutaa Tajaajilaatiin',
    counselingAggregate: 'Tajaajila Gorsaa (Ida’ama Waliigalaa Qofa)',
    lowStockMedicines: 'Qorichoota Kuusaan Isaanii Hir’ate',
    allMedicinesOk: 'Qorichoonni hundi sadarkaa kuusaa gadi aanaa ol jiru.',
    stock: 'Kuusaa',
    reorder: 'Daangaa Ajajaa',
    loadError: 'Gabaasa Supabase irraa fe’uun hin danda’amne.',
    chartsTitle: 'Xiinxala Giraafii fi Istaatistiksii',
    chartsSubtitle: 'Giraafota lakkoofsa gabaasa ammaa irraa maddan.',
    patientsSplit: 'Qoodama Dhukkubsattootaa',
    visitStatus: 'Haala Daawwannaa',
    ordersSnapshot: 'Haala Ajaja fi Ciisichaa',
    pendingLabel: 'Eegamaa / Banaa',
    completedLabel: 'Xumurame / Kenname',
    labShort: 'Laabooraatoorii',
    usShort: 'Altiraasaawundii',
    rxShort: 'Ajaja Qorichaa',
    admShort: 'Ciisicha',
    departments: {
      OPD: 'Yaala Deddeebi’aa (OPD)',
      EMERGENCY: 'Kutaa Hatattamaa (Emergency)',
      FOLLOW_UP: 'Hordoffii (Follow-Up)',
      COUNSELING: 'Tajaajila Gorsaa (Counseling)',
    },
    statuses: {
      OPEN: 'Banaa',
      IN_PROGRESS: 'Adeemsarra',
      COMPLETED: 'Xumurame',
      CANCELLED: 'Haqame',
    },
  },
};

const EMPTY_REPORT = {
  generated_at: new Date().toISOString(),
  totalPatients: 0,
  studentPatients: 0,
  communityPatients: 0,
  visitStatusCounts: { OPEN: 0, IN_PROGRESS: 0, COMPLETED: 0, CANCELLED: 0 },
  visitTypeCounts: { OPD: 0, EMERGENCY: 0, FOLLOW_UP: 0, COUNSELING: 0 },
  pendingLabOrders: 0,
  completedLabOrders: 0,
  pendingUltrasoundOrders: 0,
  completedUltrasoundOrders: 0,
  pendingPrescriptions: 0,
  dispensedPrescriptions: 0,
  currentInpatients: 0,
  totalCounselingSessions: 0,
  lowStockCount: 0,
  lowStockMedicines: [],
};

function HorizontalBar({ label, value, max, barClass = 'bg-emerald-600' }) {
  const safeMax = Math.max(Number(max) || 0, 1);
  const pct = Math.min(100, Math.round(((Number(value) || 0) / safeMax) * 100));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="font-mono font-semibold text-slate-900 dark:text-white">{value ?? 0}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ReportChartsSection({ report, copy }) {
  const studentCount = Number(report.studentPatients || 0);
  const communityCount = Number(report.communityPatients || 0);
  const totalSplit = Math.max(studentCount + communityCount, 1);
  const studentPct = Math.round((studentCount / totalSplit) * 100);
  const circumference = 2 * Math.PI * 42;
  const studentStroke = (studentPct / 100) * circumference;

  const statusEntries = Object.entries(report.visitStatusCounts || {});
  const maxStatus = Math.max(1, ...statusEntries.map(([, v]) => Number(v) || 0));

  const deptEntries = Object.entries(report.visitTypeCounts || {});
  const maxDept = Math.max(1, ...deptEntries.map(([, v]) => Number(v) || 0));

  const orderRows = [
    {
      label: copy.labShort,
      pending: Number(report.pendingLabOrders || 0),
      done: Number(report.completedLabOrders || 0),
    },
    {
      label: copy.usShort,
      pending: Number(report.pendingUltrasoundOrders || 0),
      done: Number(report.completedUltrasoundOrders || 0),
    },
    {
      label: copy.rxShort,
      pending: Number(report.pendingPrescriptions || 0),
      done: Number(report.dispensedPrescriptions || 0),
    },
    {
      label: copy.admShort,
      pending: Number(report.currentInpatients || 0),
      done: 0,
    },
  ];

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {copy.chartsTitle}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{copy.chartsSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 1. Patient distribution ring */}
        <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
          <h3 className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {copy.patientsSplit}
          </h3>
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 110 110" className="h-28 w-28 shrink-0 -rotate-90">
              <circle
                cx="55"
                cy="55"
                r="42"
                fill="none"
                stroke="currentColor"
                strokeWidth="14"
                className="text-sky-500/25"
              />
              <circle
                cx="55"
                cy="55"
                r="42"
                fill="none"
                stroke="currentColor"
                strokeWidth="14"
                strokeDasharray={`${studentStroke} ${circumference}`}
                className="text-emerald-600"
              />
            </svg>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                <span className="text-slate-700 dark:text-slate-300">
                  {copy.student}: <strong>{studentCount}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-500/60" />
                <span className="text-slate-700 dark:text-slate-300">
                  {copy.community}: <strong>{communityCount}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Orders & Admissions stacked bars */}
        <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.ordersSnapshot}
            </h3>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                {copy.pendingLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                {copy.completedLabel}
              </span>
            </div>
          </div>
          <div className="space-y-3">
            {orderRows.map((row) => {
              const sum = Math.max(row.pending + row.done, 1);
              const pendingPct = Math.round((row.pending / sum) * 100);
              const donePct = Math.round((row.done / sum) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                    <span className="font-mono text-slate-500">
                      {row.pending} / {row.done}
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="bg-amber-500" style={{ width: `${pendingPct}%` }} />
                    <div className="bg-emerald-600" style={{ width: `${donePct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Visit status & department bars */}
        <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800 space-y-4">
          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.visitStatus}
            </h3>
            <div className="space-y-2.5">
              {statusEntries.map(([status, count]) => (
                <HorizontalBar
                  key={status}
                  label={copy.statuses?.[status] || status}
                  value={count}
                  max={maxStatus}
                  barClass={
                    status === 'COMPLETED'
                      ? 'bg-emerald-600'
                      : status === 'CANCELLED'
                        ? 'bg-rose-500'
                        : 'bg-sky-600'
                  }
                />
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <h3 className="mb-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.visitsByDept}
            </h3>
            <div className="space-y-2.5">
              {deptEntries.map(([dept, count]) => (
                <HorizontalBar
                  key={dept}
                  label={copy.departments?.[dept] || dept}
                  value={count}
                  max={maxDept}
                  barClass="bg-indigo-600"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ReportsPage() {
  useStoreRevision();
  const { user, store, isSupabaseMode } = useAuth();
  const { language = 'am' } = useLanguage();

  const copy = REPORT_COPY[language] || REPORT_COPY.am;

  const [report, setReport] = useState(() =>
    !isSupabaseMode ? store.getOperationalReport(user) : EMPTY_REPORT
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      setReport(store.getOperationalReport(user));
      return;
    }

    setLoading(true);
    setError('');
    try {
      const [
        patientsRes,
        visitsRes,
        labRes,
        usRes,
        rxRes,
        admRes,
        medsRes,
        cnsRes,
      ] = await Promise.all([
        supabase.from('patients').select('patient_id, patient_type'),
        supabase.from('visits').select('visit_id, status, visit_type'),
        supabase.from('lab_orders').select('lab_order_id, status'),
        supabase.from('ultrasound_orders').select('ultrasound_order_id, status'),
        supabase.from('prescriptions').select('prescription_id, status'),
        supabase.from('admissions').select('admission_id, status'),
        supabase.from('medicines').select('medicine_id, name, strength, stock_quantity, reorder_level'),
        supabase.from('counseling_records').select('counsel_id'),
      ]);

      for (const r of [patientsRes, visitsRes, labRes, usRes, rxRes, admRes, medsRes, cnsRes]) {
        if (r.error) {
          throw r.error;
        }
      }

      const patients = patientsRes.data || [];
      const visits = visitsRes.data || [];
      const labOrders = labRes.data || [];
      const usOrders = usRes.data || [];
      const prescriptions = rxRes.data || [];
      const admissions = admRes.data || [];
      const medicines = medsRes.data || [];
      const counseling = cnsRes.data || [];

      const studentPatients = patients.filter((p) => p.patient_type === 'STUDENT').length;
      const communityPatients = patients.filter((p) => p.patient_type === 'COMMUNITY').length;

      const visitStatusCounts = { OPEN: 0, IN_PROGRESS: 0, COMPLETED: 0, CANCELLED: 0 };
      const visitTypeCounts = { OPD: 0, EMERGENCY: 0, FOLLOW_UP: 0, COUNSELING: 0 };

      for (const v of visits) {
        if (v.status && Object.prototype.hasOwnProperty.call(visitStatusCounts, v.status)) {
          visitStatusCounts[v.status] += 1;
        }
        if (v.visit_type && Object.prototype.hasOwnProperty.call(visitTypeCounts, v.visit_type)) {
          visitTypeCounts[v.visit_type] += 1;
        }
      }

      const pendingLabOrders = labOrders.filter((o) => o.status !== 'COMPLETED').length;
      const completedLabOrders = labOrders.filter((o) => o.status === 'COMPLETED').length;

      const pendingUltrasoundOrders = usOrders.filter((o) => o.status !== 'COMPLETED').length;
      const completedUltrasoundOrders = usOrders.filter((o) => o.status === 'COMPLETED').length;

      const pendingPrescriptions = prescriptions.filter((rx) => rx.status !== 'DISPENSED').length;
      const dispensedPrescriptions = prescriptions.filter((rx) => rx.status === 'DISPENSED').length;

      const currentInpatients = admissions.filter((a) => a.status === 'ADMITTED').length;

      const lowStockMedicines = medicines.filter(
        (m) => Number(m.stock_quantity) <= Number(m.reorder_level)
      );

      setReport({
        generated_at: new Date().toISOString(),
        totalPatients: patients.length,
        studentPatients,
        communityPatients,
        visitStatusCounts,
        visitTypeCounts,
        pendingLabOrders,
        completedLabOrders,
        pendingUltrasoundOrders,
        completedUltrasoundOrders,
        pendingPrescriptions,
        dispensedPrescriptions,
        currentInpatients,
        totalCounselingSessions: counseling.length,
        lowStockCount: lowStockMedicines.length,
        lowStockMedicines,
      });
    } catch (err) {
      setError(err.message || copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user, copy.loadError]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const statBlocks = [
    {
      key: 'totalPatients',
      label: copy.totalPatients,
      value: report.totalPatients,
      note: `${report.studentPatients} ${copy.student} • ${report.communityPatients} ${copy.community}`,
    },
    {
      key: 'activeVisits',
      label: copy.activeVisits,
      value: (report.visitStatusCounts?.OPEN || 0) + (report.visitStatusCounts?.IN_PROGRESS || 0),
      note: `${report.visitStatusCounts?.COMPLETED || 0} ${copy.completed}`,
    },
    {
      key: 'pendingLab',
      label: copy.pendingLabOrders,
      value: report.pendingLabOrders,
      note: `${report.completedLabOrders} ${copy.completed}`,
    },
    {
      key: 'pendingUs',
      label: copy.pendingUltrasound,
      value: report.pendingUltrasoundOrders,
      note: `${report.completedUltrasoundOrders} ${copy.completed}`,
    },
    {
      key: 'pendingRx',
      label: copy.pendingPrescriptions,
      value: report.pendingPrescriptions,
      note: `${report.dispensedPrescriptions} ${copy.dispensed}`,
    },
    {
      key: 'inpatients',
      label: copy.currentInpatients,
      value: report.currentInpatients,
      note: copy.admittedInWards,
    },
  ];

  return (
    <div>
      <PageHeader
        title={copy.title}
        description={`${copy.subtitlePrefix} ${formatDateTime(report.generated_at)}.`}
        actions={
          <button
            type="button"
            onClick={loadReport}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {copy.refresh}
          </button>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3 dark:border-blue-800 dark:bg-blue-950/40">
        <ShieldCheck className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-900 dark:text-blue-200">{copy.privacyNote}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statBlocks.map((b) => (
          <div
            key={b.key}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">{b.label}</span>
              <BarChart3 className="h-4 w-4 text-emerald-700" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {loading ? '...' : b.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{b.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            {copy.visitsByDept}
          </h2>
          <div className="space-y-3 text-sm">
            {Object.entries(report.visitTypeCounts || {}).map(([dept, count]) => (
              <div
                key={dept}
                className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800"
              >
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {copy.departments[dept] || dept}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{count}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{copy.counselingAggregate}</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {report.totalCounselingSessions}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            {copy.lowStockMedicines} ({report.lowStockCount})
          </h2>
          {!report.lowStockMedicines || report.lowStockMedicines.length === 0 ? (
            <p className="text-sm text-emerald-700 dark:text-emerald-400">
              {copy.allMedicinesOk}
            </p>
          ) : (
            <div className="space-y-2 text-sm">
              {report.lowStockMedicines.map((m) => (
                <div
                  key={m.medicine_id}
                  className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 dark:border-rose-900 dark:bg-rose-950/40"
                >
                  <span className="font-medium text-rose-950 dark:text-rose-200">
                    {m.name} ({m.strength})
                  </span>
                  <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                    {copy.stock}: {m.stock_quantity} / {copy.reorder}: {m.reorder_level}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ReportChartsSection report={report} copy={copy} />
    </div>
  );
}