# HSIMS Requirements Traceability Matrix (FR-01 to FR-20 & Business Rules)

| ID | Requirement Summary | Implemented In |
|---|---|---|
| FR-01 | Staff authentication before accessing protected modules | `services/authContext.jsx`, `pages/LoginPage.jsx`, `routes/ProtectedRoute.jsx` |
| FR-02 | Register student and community patients | `features/patients/PatientRegistrationModal.jsx`, `services/hsimsStore.js` |
| FR-03 | Store Student ID or Community Card identifier | `patient_identifiers` table, `services/hsimsStore.js` |
| FR-04 | Represent student/red-card and community/blue-card clearly | `components/PatientCardBadge.jsx`, `features/patients/` |
| FR-05 | Unique internal patient number `HU-YYYY-00001` | `generate_patient_number()` in `001_initial_schema.sql`, `utils/patientNumber.js` |
| FR-06 | Search by patient number/identifiers + duplicate check | `features/patients/PatientsPage.jsx`, `utils/validation.js` |
| FR-07 | Create and manage patient visits/encounters | `features/visits/VisitsPage.jsx` |
| FR-08 | Record triage details, vital signs, urgency, and routing | `features/triage/TriagePage.jsx` |
| FR-09 | Support emergency and OPD encounter documentation | `features/consultations/ConsultationsPage.jsx`, `features/visits/EmergencyBypassModal.jsx` |
| FR-10 | Record history, examination, diagnosis, plan, follow-up | `features/consultations/ConsultationsPage.jsx` |
| FR-11 | Create lab requests and record test results and status | `features/laboratory/LaboratoryPage.jsx` |
| FR-12 | Create ultrasound requests and record report/findings/status | `features/ultrasound/UltrasoundPage.jsx` |
| FR-13 | Create prescriptions and allow pharmacists to record dispensing | `features/consultations/`, `features/pharmacy/PharmacyPage.jsx` |
| FR-14 | Record inpatient admission and discharge information | `features/inpatient/InpatientPage.jsx` |
| FR-15 | Counseling and HIV counseling records with restricted access | `features/counseling/CounselingPage.jsx`, `002_rls_policies.sql` |
| FR-16 | Dashboards and reports based on current user permissions | `features/reports/ReportsPage.jsx`, `pages/DashboardPage.jsx` |
| FR-17 | Record important user actions in an audit log | `audit_logs` table, `features/admin/AdminPage.jsx` |
| FR-18 | Administrators activate/deactivate accounts & assign roles | `features/admin/AdminPage.jsx` |
| FR-19 | Preserve links between patients, visits, consultations, tests, prescriptions, admissions | Normalized FK schema + `features/patients/PatientProfilePage.jsx` |
| FR-20 | Validate required fields and prevent invalid/incomplete transactions | `utils/validation.js`, PostgreSQL CHECK constraints |
