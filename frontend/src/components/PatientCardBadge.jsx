import React from 'react';
import { useLanguage } from '../hooks/useLanguage';

/**
 * Displays Student (Red Card) or Community (Blue Card) category explicitly as an
 * identification aid — never as a clinical priority indicator (Proposal Section 1.2).
 */
export function PatientCardBadge({ patientType, cardColor, isProvisional = false }) {
  const { t } = useLanguage();
  const isStudent = patientType === 'STUDENT';
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
          isStudent
            ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800'
            : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
        }`}
        title="Identification card color only — not a clinical priority"
      >
        <span
          className={`h-2 w-2 rounded-full ${isStudent ? 'bg-red-600' : 'bg-blue-600'}`}
          aria-hidden="true"
        />
        {isStudent ? t('patients.studentLabel') : t('patients.communityLabel')} (
        {cardColor || (isStudent ? 'RED' : 'BLUE')} {t('patients.cardSuffix')})
      </span>
      {isProvisional && (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800">
          {t('patients.provisional')}
        </span>
      )}
    </div>
  );
}
