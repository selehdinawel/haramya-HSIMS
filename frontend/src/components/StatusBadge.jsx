import React from 'react';
import { useLanguage } from '../hooks/useLanguage';

const STATUS_STYLES = {
  OPEN: 'bg-sky-100 text-sky-800 border-sky-200',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  REQUESTED: 'bg-amber-100 text-amber-800 border-amber-200',
  COLLECTED: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  PROCESSING: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  SCHEDULED: 'bg-sky-100 text-sky-800 border-sky-200',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  PARTIALLY_DISPENSED: 'bg-orange-100 text-orange-800 border-orange-200',
  DISPENSED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  ADMITTED: 'bg-purple-100 text-purple-800 border-purple-200',
  DISCHARGED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  TRANSFERRED: 'bg-slate-100 text-slate-700 border-slate-200',
  PENDING_REVIEW: 'bg-amber-100 text-amber-800 border-amber-200',
  REVIEWED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  RESUSCITATION: 'bg-red-600 text-white border-red-700',
  EMERGENCY: 'bg-rose-100 text-rose-800 border-rose-300',
  URGENT: 'bg-amber-100 text-amber-800 border-amber-300',
  LESS_URGENT: 'bg-sky-100 text-sky-800 border-sky-200',
  NON_URGENT: 'bg-slate-100 text-slate-700 border-slate-200',
  ROUTINE: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_LABELS = {
  am: {
    OPEN: 'ክፍት',
    IN_PROGRESS: 'በሂደት ላይ',
    COMPLETED: 'የተጠናቀቀ',
    CANCELLED: 'የተሰረዘ',
    REQUESTED: 'የተጠየቀ',
    COLLECTED: 'የተሰበሰበ',
    PROCESSING: 'በመከናወን ላይ',
    SCHEDULED: 'የተያዘ ቀጠሮ',
    PENDING: 'በመጠባበቅ ላይ',
    PARTIALLY_DISPENSED: 'በከፊል የተሰጠ',
    DISPENSED: 'የተሰጠ',
    ADMITTED: 'የገባ (Admitted)',
    DISCHARGED: 'የወጣ (Discharged)',
    TRANSFERRED: 'የተላለፈ',
    PENDING_REVIEW: 'ግምገማ በመጠባበቅ ላይ',
    REVIEWED: 'የተገመገመ',
    RESUSCITATION: 'አፋጣኝ ማዳን (Resuscitation)',
    EMERGENCY: 'ድንገተኛ',
    URGENT: 'አስቸኳይ',
    LESS_URGENT: 'አነስተኛ አስቸኳይ',
    NON_URGENT: 'አስቸኳይ ያልሆነ',
    ROUTINE: 'መደበኛ',
  },
  om: {
    OPEN: 'Bana',
    IN_PROGRESS: 'Hojii Irra Jira',
    COMPLETED: 'Xumurameera',
    CANCELLED: 'Haqameera',
    REQUESTED: 'Gaafatameera',
    COLLECTED: 'Walitti Qabameera',
    PROCESSING: 'Adeemsa Irra Jira',
    SCHEDULED: 'Beellamameera',
    PENDING: 'Eegaa Jira',
    PARTIALLY_DISPENSED: 'Gar Tokko Kennameera',
    DISPENSED: 'Kennameera',
    ADMITTED: 'Seeneera',
    DISCHARGED: 'Ba’eera',
    TRANSFERRED: 'Darbeera',
    PENDING_REVIEW: 'Ilaalamuu Eegaa Jira',
    REVIEWED: 'Ilaalameera',
    RESUSCITATION: 'Baraaruu Hatattamaa',
    EMERGENCY: 'Hatattamaa',
    URGENT: 'Ariifachiisaa',
    LESS_URGENT: 'Ariifannaa Xiqqaa',
    NON_URGENT: 'Ariifachiisaa Hin Taane',
    ROUTINE: 'Idilee',
  },
  en: {},
};

export function StatusBadge({ status }) {
  const { language = 'am' } = useLanguage();
  const normalized = String(status || '').toUpperCase();
  const cls = STATUS_STYLES[normalized] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label =
    STATUS_LABELS[language]?.[normalized] || normalized.replaceAll('_', ' ');

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {label}
    </span>
  );
}