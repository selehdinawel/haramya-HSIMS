
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { LanguageProvider } from './hooks/useLanguage';

import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { LoginPage } from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './features/patients/PatientsPage';
import { PatientProfilePage } from './features/patients/PatientProfilePage';
import { VisitsPage } from './features/visits/VisitsPage';
import { TriagePage } from './features/triage/TriagePage';
import { ConsultationsPage } from './features/consultations/ConsultationsPage';
import { LaboratoryPage } from './features/laboratory/LaboratoryPage';
import { UltrasoundPage } from './features/ultrasound/UltrasoundPage';
import { PharmacyPage } from './features/pharmacy/PharmacyPage';
import { InpatientPage } from './features/inpatient/InpatientPage';
import { CounselingPage } from './features/counseling/CounselingPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { AdminPage } from './features/admin/AdminPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Authentication Routes */}
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/forgot-password"
        element={<ForgotPasswordPage />}
      />

      <Route
        path="/reset-password"
        element={<ResetPasswordPage />}
      />

      {/* Protected Application Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />

        <Route
          path="patients"
          element={
            <ProtectedRoute permission="VIEW_PATIENTS">
              <PatientsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="patients/:patientId"
          element={
            <ProtectedRoute permission="VIEW_PATIENTS">
              <PatientProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="visits"
          element={
            <ProtectedRoute permission="VIEW_VISITS">
              <VisitsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="triage"
          element={
            <ProtectedRoute permission="VIEW_TRIAGE">
              <TriagePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="consultations"
          element={
            <ProtectedRoute permission="VIEW_CONSULTATIONS">
              <ConsultationsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="laboratory"
          element={
            <ProtectedRoute permission="VIEW_LAB">
              <LaboratoryPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="ultrasound"
          element={
            <ProtectedRoute permission="VIEW_ULTRASOUND">
              <UltrasoundPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="pharmacy"
          element={
            <ProtectedRoute permission="VIEW_PHARMACY">
              <PharmacyPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="inpatient"
          element={
            <ProtectedRoute permission="VIEW_INPATIENT">
              <InpatientPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="counseling"
          element={
            <ProtectedRoute
              anyOfPermissions={[
                'VIEW_GENERAL_COUNSELING',
                'VIEW_HIV_COUNSELING',
              ]}
            >
              <CounselingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="reports"
          element={
            <ProtectedRoute permission="VIEW_REPORTS">
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin"
          element={
            <ProtectedRoute
              anyOfPermissions={['MANAGE_USERS', 'VIEW_AUDIT_LOGS']}
            >
              <AdminPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Unknown Routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}
