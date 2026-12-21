# Health Service Information Management System (HSIMS) — Haramaya University

A secure, role-based, web-based Health Service Information Management System built for **Haramaya University Health Center** following the approved HSIMS Project Proposal.

## Technology Stack

- **Frontend:** React.js + Vite
- **Styling:** Tailwind CSS
- **Backend / Database:** Supabase (PostgreSQL, Supabase Auth, Row Level Security)
- **Testing:** Vitest + React Testing Library

## Project Structure

```text
hsims/
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI primitives (badges, cards, modals, guards)
│   │   ├── layouts/          # Main dashboard shell & role-filtered navigation
│   │   ├── pages/            # Login & top-level views
│   │   ├── features/         # Modular clinical & operational modules
│   │   │   ├── patients/     # Student (Red) & Community (Blue) registration, search, profile
│   │   │   ├── visits/       # Visit/encounter lifecycle & emergency bypass
│   │   │   ├── triage/       # Vital signs, urgency, and OPD/Emergency routing
│   │   │   ├── consultations/# OPD & Emergency clinical notes, amendments, orders
│   │   │   ├── laboratory/   # Lab requests, status pipeline, results, review
│   │   │   ├── ultrasound/   # Ultrasound requests, scheduling, findings, review
│   │   │   ├── pharmacy/     # Prescriptions, dispensing, medicine stock
│   │   │   ├── inpatient/    # Admissions, ward/bed assignment, care notes, discharge
│   │   │   ├── counseling/   # Counseling & restricted HIV counseling (isolated access)
│   │   │   ├── reports/      # Role-scoped operational dashboards & aggregate reports
│   │   │   └── admin/        # Staff accounts, multi-role assignment, audit logs
│   │   ├── services/         # Supabase client, data service, RBAC/RLS policy engine
│   │   ├── hooks/            # Auth & store hooks
│   │   ├── utils/            # Formatters, validation, patient number generator
│   │   └── routes/           # Protected route definitions
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql
│       ├── 002_rls_policies.sql
│       └── 003_functions_indexes_seed.sql
└── docs/
    ├── requirements/
    ├── diagrams/
    └── test-cases/
```

## Quick Start

### 1. Local Demo / Sandbox Mode (Zero Configuration)
By default, if `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not set, HSIMS runs in **Local Sandbox Mode** backed by synthetic de-identified Haramaya University test data and an in-browser RBAC/RLS enforcement layer matching the PostgreSQL policies.

```bash
cd frontend
npm install
npm run dev
```

### 2. Connected Supabase Mode
1. Create a Supabase project and run the SQL migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_functions_indexes_seed.sql`
2. Copy `frontend/.env.example` to `frontend/.env` and set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   > **Security Notice:** Never place the Supabase `service_role` key or any privileged secret in frontend code or `VITE_*` environment variables.

### 3. Running Tests

```bash
cd frontend
npm test
```

## Security & Privacy Highlights

- **Student & Community Categories:** Student patients carry `STUDENT` + `RED` card attribute (`STUDENT_ID`); community patients carry `COMMUNITY` + `BLUE` card attribute (`COMMUNITY_CARD`). Card color is an identification attribute only, never clinical priority.
- **Unique Internal Patient Number:** Collision-safe `HU-YYYY-00001` format.
- **Emergency Exception:** Urgent cases can bypass reception registration immediately and complete demographic identity later with full auditability.
- **Restricted Counseling & HIV Isolation:** `HIV_COUNSELING` records are isolated from general search, dashboards, exports, receptionists, lab staff, pharmacists, managers, and administrators.
- **Immutable Clinical Trail:** Finalized consultations require documented amendments rather than silent overwrites or deletion.
