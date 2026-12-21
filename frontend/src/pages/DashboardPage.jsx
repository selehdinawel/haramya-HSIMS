import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  ClipboardList,
  FlaskConical,
  HeartHandshake,
  Pill,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useStoreRevision } from '../hooks/useHsimsData';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { PatientCardBadge } from '../components/PatientCardBadge';
import { formatDateTime } from '../utils/patientNumber';
import { supabase } from '../services/supabaseClient';

export function DashboardPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t, lang } = useLanguage();

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    patients: [],
    visits: [],
    labOrders: [],
    usOrders: [],
    prescriptions: [],
    admissions: [],
    activeStaffCount: 0,
  });

  const getStatusLabel = (rawStatus) => {
    if (!rawStatus) return '';
    const key = String(rawStatus).trim().toUpperCase().replace(/\s+/g, '_');
    const translated = t(`statuses.${key}`);
    if (translated !== `statuses.${key}`) return translated;

    const fallbackMap = {
      ALL: { am: 'ሁሉም', om: 'HUNDA', en: 'ALL' },
      OPEN: { am: 'ክፍት', om: 'BANA', en: 'OPEN' },
      IN_PROGRESS: { am: 'በሂደት ላይ', om: 'ADEEMSA IRRA', en: 'IN PROGRESS' },
      COMPLETED: { am: 'ተጠናቋል', om: 'XUMURAME', en: 'COMPLETED' },
      CANCELLED: { am: 'ተሰርዟል', om: 'HAQAME', en: 'CANCELLED' },
      PENDING: { am: 'በመጠባበቅ ላይ', om: 'EEGAA JIRA', en: 'PENDING' },
      ROUTINE: { am: 'መደበኛ', om: 'IDILEE', en: 'ROUTINE' },
      URGENT: { am: 'አስቸኳይ', om: 'ARIIFACHIISAA', en: 'URGENT' },
      EMERGENCY: { am: 'ድንገተኛ', om: 'TASAA', en: 'EMERGENCY' },
    };

    return fallbackMap[key]?.[lang] || rawStatus.replaceAll('_', ' ');
  };

  const L = {
    refresh: lang === 'am' ? 'አድስ' : lang === 'om' ? 'Haaromsi' : 'Refresh',
    emergency: lang === 'am' ? 'ድንገተኛ' : lang === 'om' ? 'Tasaa' : 'Emergency',
    completed: lang === 'am' ? 'ተጠናቋል' : lang === 'om' ? 'Xumurame' : 'Completed',
    awaitingDispensing:
      lang === 'am'
        ? 'መድኃኒት መስጠት በመጠባበቅ ላይ'
        : lang === 'om'
        ? 'Kenna qorichaa eegaa jira'
        : 'Awaiting dispensing',
    admittedToWard:
      lang === 'am'
        ? 'በዎርድ / አልጋ ላይ የተኙ'
        : lang === 'om'
        ? 'Kutaa / siree irra ciisan'
        : 'Admitted to ward/bed',
    activeStaffAccounts:
      lang === 'am'
        ? 'ንቁ የሰራተኛ መለያዎች'
        : lang === 'om'
        ? 'Eenyummeessaa hojjetaa banaa'
        : 'Active staff accounts',
    arrived: lang === 'am' ? 'የደረሰበት ሰዓት' : lang === 'om' ? 'Kan ga’e' : 'Arrived',
    dept: lang === 'am' ? 'ክፍል' : lang === 'om' ? 'Kutaa' : 'Dept',
    chiefComplaint: lang === 'am' ? 'ዋና ቅሬታ' : lang === 'om' ? 'Komii ijoo' : 'Chief Complaint',
    awaitingTriage:
      lang === 'am' ? 'ትሪያጅ በመጠባበቅ ላይ' : lang === 'om' ? 'Tiraajii eegaa jira' : 'Awaiting Triage',
  };

  const loadDashboardData = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      setData({
        patients: can('VIEW_PATIENTS') ? store.searchPatients(user, '') : [],
        visits: can('VIEW_VISITS') ? store.listVisits(user) : [],
        labOrders: can('VIEW_LAB') ? store.listLabOrders(user) : [],
        usOrders: can('VIEW_ULTRASOUND') ? store.listUltrasoundOrders(user) : [],
        prescriptions: can('VIEW_PHARMACY') ? store.listPrescriptions(user) : [],
        admissions: can('VIEW_INPATIENT') ? store.listAdmissions(user) : [],
        activeStaffCount: can('MANAGE_USERS')
          ? store.listStaffAccounts(user).filter((s) => s.is_active).length
          : 0,
      });
      return;
    }

    setLoading(true);
    try {
      const [
        patientsRes,
        visitsRes,
        labRes,
        usRes,
        rxRes,
        admRes,
        staffRes,
      ] = await Promise.all([
        can('VIEW_PATIENTS') || can('VIEW_REPORTS')
          ? supabase.from('patients').select('patient_id, patient_type')
          : Promise.resolve({ data: [] }),
        can('VIEW_VISITS')
          ? supabase
              .from('visits')
              .select(
                'visit_id, patient_id, visit_date, visit_type, priority, status, patient:patients(patient_id, full_name, patient_number, patient_type, card_color, is_emergency_provisional), triage_records(chief_complaint)'
              )
              .order('visit_date', { ascending: false })
          : Promise.resolve({ data: [] }),
        can('VIEW_LAB')
          ? supabase.from('lab_orders').select('lab_order_id, status')
          : Promise.resolve({ data: [] }),
        can('VIEW_ULTRASOUND')
          ? supabase.from('ultrasound_orders').select('ultrasound_order_id, status')
          : Promise.resolve({ data: [] }),
        can('VIEW_PHARMACY')
          ? supabase.from('prescriptions').select('prescription_id, status')
          : Promise.resolve({ data: [] }),
        can('VIEW_INPATIENT')
          ? supabase.from('admissions').select('admission_id, status')
          : Promise.resolve({ data: [] }),
        can('MANAGE_USERS')
          ? supabase.from('profiles').select('user_id, is_active').eq('is_active', true)
          : Promise.resolve({ data: [] }),
      ]);

      const mappedVisits = (visitsRes.data || []).map((v) => ({
        ...v,
        triage: Array.isArray(v.triage_records) ? v.triage_records[0] || null : v.triage_records || null,
      }));

      setData({
        patients: patientsRes.data || [],
        visits: mappedVisits,
        labOrders: labRes.data || [],
        usOrders: usRes.data || [],
        prescriptions: rxRes.data || [],
        admissions: admRes.data || [],
        activeStaffCount: (staffRes.data || []).length,
      });
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, can, store, user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const { patients, visits, labOrders, usOrders, prescriptions, admissions, activeStaffCount } = data;

  const activeVisits = visits.filter((v) => v.status === 'OPEN' || v.status === 'IN_PROGRESS');
  const emergencyVisits = activeVisits.filter((v) => v.visit_type === 'EMERGENCY');
  const pendingLabs = labOrders.filter((o) => ['REQUESTED', 'COLLECTED', 'PROCESSING'].includes(o.status));
  const pendingUs = usOrders.filter((o) => ['REQUESTED', 'SCHEDULED'].includes(o.status));
  const pendingRx = prescriptions.filter((r) => ['PENDING', 'PARTIALLY_DISPENSED'].includes(r.status));
  const activeAdmissions = admissions.filter((a) => a.status === 'ADMITTED');

  const studentCount = patients.filter((p) => p.patient_type === 'STUDENT').length;
  const communityCount = patients.filter((p) => p.patient_type === 'COMMUNITY').length;

  const cards = [
    can('VIEW_PATIENTS') && {
      label: t('dashboard.registeredPatients'),
      value: patients.length,
      sub: `${studentCount} ${t('patients.studentLabel')} • ${communityCount} ${t('patients.communityLabel')}`,
      icon: Users,
      to: '/patients',
      color: 'text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-950/60 dark:border-sky-800',
    },
    can('VIEW_VISITS') && {
      label: t('dashboard.activeVisits'),
      value: activeVisits.length,
      sub: `${emergencyVisits.length} ${L.emergency}`,
      icon: ClipboardList,
      to: '/visits',
      color: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/60 dark:border-indigo-800',
    },
    can('VIEW_LAB') && {
      label: t('dashboard.pendingLab'),
      value: pendingLabs.length,
      sub: `${labOrders.filter((o) => o.status === 'COMPLETED').length} ${L.completed}`,
      icon: FlaskConical,
      to: '/laboratory',
      color: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-800',
    },
    can('VIEW_ULTRASOUND') && {
      label: t('dashboard.pendingUs'),
      value: pendingUs.length,
      sub: `${usOrders.filter((o) => o.status === 'COMPLETED').length} ${L.completed}`,
      icon: ScanLine,
      to: '/ultrasound',
      color: 'text-cyan-700 bg-cyan-50 border-cyan-200 dark:text-cyan-300 dark:bg-cyan-950/60 dark:border-cyan-800',
    },
    can('VIEW_PHARMACY') && {
      label: t('dashboard.pendingRx'),
      value: pendingRx.length,
      sub: L.awaitingDispensing,
      icon: Pill,
      to: '/pharmacy',
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800',
    },
    can('VIEW_INPATIENT') && {
      label: t('dashboard.currentInpatients'),
      value: activeAdmissions.length,
      sub: L.admittedToWard,
      icon: BedDouble,
      to: '/inpatient',
      color: 'text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-300 dark:bg-purple-950/60 dark:border-purple-800',
    },
    can('VIEW_REPORTS') && !can('VIEW_PATIENTS') && {
      label: t('dashboard.totalPatientsAgg'),
      value: patients.length,
      sub: `${studentCount} ${t('patients.studentLabel')} • ${communityCount} ${t('patients.communityLabel')}`,
      icon: Users,
      to: '/reports',
      color: 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/60 dark:border-blue-800',
    },
    can('MANAGE_USERS') && {
      label: t('dashboard.systemAdmin'),
      value: activeStaffCount,
      sub: L.activeStaffAccounts,
      icon: ShieldCheck,
      to: '/admin',
      color: 'text-slate-700 bg-slate-100 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:border-slate-700',
    },
  ].filter(Boolean);

  return (
    <div>
      <PageHeader
        title={`${t('dashboard.welcome')}, ${user?.full_name}`}
        description={t('dashboard.subtitle')}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadDashboardData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {L.refresh}
            </button>
            {can('REGISTER_PATIENT') && (
              <Link
                to="/patients"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                {t('dashboard.searchRegister')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            {can('CREATE_VISIT') && (
              <Link
                to="/visits"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <AlertTriangle className="h-4 w-4" />
                {t('dashboard.emergencyQueue')}
              </Link>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-600"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{card.label}</span>
                <div className={`rounded-xl border p-2.5 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {loading ? '...' : card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</p>
            </Link>
          );
        })}
      </div>

      {can('VIEW_VISITS') && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('dashboard.activeQueueTitle')}
              </h2>
            </div>
            <Link to="/visits" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
              {t('dashboard.viewAllVisits')}
            </Link>
          </div>
          {activeVisits.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">{t('dashboard.noActiveVisits')}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeVisits.slice(0, 6).map((v) => (
                <div
                  key={v.visit_id}
                  className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/patients/${v.patient_id}`}
                        className="font-semibold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400"
                      >
                        {v.patient?.full_name}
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
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {L.arrived}: {formatDateTime(v.visit_date)} • {L.dept}: {v.visit_type}
                      {v.triage ? ` • ${L.chiefComplaint}: ${v.triage.chief_complaint}` : ` • ${L.awaitingTriage}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={getStatusLabel(v.priority)} />
                    <StatusBadge status={getStatusLabel(v.status)} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(can('VIEW_GENERAL_COUNSELING') || can('VIEW_HIV_COUNSELING')) && (
        <div className="mt-6 rounded-2xl border border-purple-200 bg-purple-50/70 p-5 flex items-center justify-between dark:border-purple-800 dark:bg-purple-950/40">
          <div className="flex items-center gap-3">
            <HeartHandshake className="h-6 w-6 text-purple-700 dark:text-purple-300" />
            <div>
              <p className="text-sm font-semibold text-purple-950 dark:text-purple-200">
                {t('dashboard.counselingWorkspace')}
              </p>
              <p className="text-xs text-purple-800 dark:text-purple-300">{t('dashboard.counselingWorkspaceDesc')}</p>
            </div>
          </div>
          <Link
            to="/counseling"
            className="rounded-xl bg-purple-700 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-800"
          >
            {t('dashboard.openCounseling')}
          </Link>
        </div>
      )}
    </div>
  );
}