import React from 'react';

const CHART_COPY = {
  en: {
    title: 'Visual Analytics Overview',
    subtitle: 'Aggregate counts only — no personal or HIV records.',
    patientsSplit: 'Patients by Category',
    students: 'Students',
    community: 'Community',
    workloadStatus: 'Orders & Admissions Snapshot',
    pending: 'Pending / Active',
    completed: 'Completed / Discharged',
    lab: 'Lab Orders',
    ultrasound: 'Ultrasound',
    prescriptions: 'Prescriptions',
    admissions: 'Admissions',
    visitsByDept: 'Visits by Service Department',
  },
  am: {
    title: 'የግራፍ ትንታኔ እይታ',
    subtitle: 'አጠቃላይ ቁጥሮች ብቻ — የግል ወይም የHIV መዝገቦች አልተካተቱም።',
    patientsSplit: 'ታካሚዎች በምድብ',
    students: 'ተማሪ',
    community: 'ማህበረሰብ',
    workloadStatus: 'የትዕዛዞች እና የተኙ ታካሚዎች ሁኔታ',
    pending: 'በመጠባበቅ / ንቁ',
    completed: 'የተጠናቀቁ / የወጡ',
    lab: 'ላቦራቶሪ',
    ultrasound: 'አልትራሳውንድ',
    prescriptions: 'መድሃኒት ማዘዣ',
    admissions: 'የተኙ ታካሚዎች',
    visitsByDept: 'ጉብኝቶች በአገልግሎት ክፍል',
  },
  om: {
    title: 'Ilaalcha Giraafii Xiinxalaa',
    subtitle: 'Lakkoofsa waliigalaa qofa — galmee dhuunfaa ykn HIV hin dabalatu.',
    patientsSplit: 'Dhukkubsattoota Gosaan',
    students: 'Barattoota',
    community: 'Hawaasa',
    workloadStatus: 'Haala Ajaja fi Ciisichaa',
    pending: 'Eegamaa / Banaa',
    completed: 'Xumurame / Ba’e',
    lab: 'Laabooraatoorii',
    ultrasound: 'Altraasaawundii',
    prescriptions: 'Ajaja Qorichaa',
    admissions: 'Ciisicha',
    visitsByDept: 'Daawwannaa Kutaa Tajaajilaa',
  },
};

function BarRow({ label, value, max, barClass = 'bg-emerald-500' }) {
  const safeMax = Math.max(max, 1);
  const pct = Math.min(100, Math.round((Number(value || 0) / safeMax) * 100));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="font-mono font-semibold text-slate-900 dark:text-white">
          {value ?? 0}
        </span>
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

export function AdminReportCharts({ stats, departmentBreakdown = [], language = 'am' }) {
  const copy = CHART_COPY[language] || CHART_COPY.am;

  const studentCount = Number(stats?.studentPatients ?? 0);
  const communityCount = Number(stats?.communityPatients ?? 0);
  const totalPatients = Math.max(studentCount + communityCount, 1);
  const studentPct = Math.round((studentCount / totalPatients) * 100);

  const workloadRows = [
    {
      label: copy.lab,
      pending: stats?.pendingLabCount ?? 0,
      done: stats?.completedLabCount ?? 0,
    },
    {
      label: copy.ultrasound,
      pending: stats?.pendingUltrasoundCount ?? 0,
      done: stats?.completedUltrasoundCount ?? 0,
    },
    {
      label: copy.prescriptions,
      pending: stats?.pendingRxCount ?? 0,
      done: stats?.dispensedRxCount ?? 0,
    },
    {
      label: copy.admissions,
      pending: stats?.admittedCount ?? 0,
      done: stats?.dischargedCount ?? 0,
    },
  ];

  const maxDeptCount = Math.max(
    1,
    ...(departmentBreakdown || []).map((d) => Number(d.count ?? d.value ?? 0))
  );

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">{copy.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{copy.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 1. Patient distribution ring */}
        <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
          <h3 className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {copy.patientsSplit}
          </h3>
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0 -rotate-90">
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="currentColor"
                strokeWidth="16"
                className="text-sky-500/25"
              />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="currentColor"
                strokeWidth="16"
                strokeDasharray={`${(studentPct / 100) * 276.46} 276.46`}
                className="text-emerald-500"
              />
            </svg>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-slate-600 dark:text-slate-300">
                  {copy.students}: <strong>{studentCount}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-500/60" />
                <span className="text-slate-600 dark:text-slate-300">
                  {copy.community}: <strong>{communityCount}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Workload stacked bars */}
        <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.workloadStatus}
            </h3>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                {copy.pending}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {copy.completed}
              </span>
            </div>
          </div>
          <div className="space-y-3">
            {workloadRows.map((row) => {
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
                    <div className="bg-emerald-500" style={{ width: `${donePct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Department breakdown */}
        <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
          <h3 className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {copy.visitsByDept}
          </h3>
          <div className="space-y-3">
            {(departmentBreakdown || []).map((dept) => (
              <BarRow
                key={dept.label || dept.name}
                label={dept.label || dept.name}
                value={dept.count ?? dept.value ?? 0}
                max={maxDeptCount}
                barClass="bg-indigo-500"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}