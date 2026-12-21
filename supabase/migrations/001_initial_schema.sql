-- =============================================================================
-- HSIMS: Haramaya University Health Service Information Management System
-- Migration 001: Normalized Relational Schema, Constraints, Patient Numbering
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Staff Profiles and Role-Based Access Control (RBAC)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  department VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.roles (
  role_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_code VARCHAR(40) NOT NULL UNIQUE CHECK (
    role_code IN (
      'ADMINISTRATOR',
      'RECEPTIONIST',
      'NURSE',
      'DOCTOR',
      'LAB_TECH',
      'ULTRASOUND_STAFF',
      'PHARMACIST',
      'COUNSELOR',
      'HIV_COUNSELOR',
      'MANAGER'
    )
  ),
  role_name VARCHAR(100) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_role_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(role_id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(user_id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id)
);

-- -----------------------------------------------------------------------------
-- 2. Patient Registry, Categories (Student/Red, Community/Blue), Identifiers
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.patient_number_sequences (
  year_num INTEGER PRIMARY KEY,
  last_seq INTEGER NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION public.generate_patient_number()
RETURNS VARCHAR(20)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;
  v_seq  INTEGER;
BEGIN
  INSERT INTO public.patient_number_sequences (year_num, last_seq)
  VALUES (v_year, 1)
  ON CONFLICT (year_num)
  DO UPDATE SET last_seq = public.patient_number_sequences.last_seq + 1
  RETURNING last_seq INTO v_seq;

  RETURN 'HU-' || v_year::TEXT || '-' || LPAD(v_seq::TEXT, 5, '0');
END;
$$;

CREATE TABLE IF NOT EXISTS public.patients (
  patient_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_number VARCHAR(20) NOT NULL UNIQUE DEFAULT public.generate_patient_number(),
  patient_type VARCHAR(20) NOT NULL CHECK (patient_type IN ('STUDENT', 'COMMUNITY')),
  card_color VARCHAR(10) NOT NULL CHECK (card_color IN ('RED', 'BLUE')),
  full_name VARCHAR(200) NOT NULL,
  date_of_birth DATE,
  sex VARCHAR(16) NOT NULL DEFAULT 'UNKNOWN' CHECK (sex IN ('MALE', 'FEMALE', 'OTHER', 'UNKNOWN')),
  phone_number VARCHAR(40),
  address TEXT,
  is_emergency_provisional BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(user_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_patient_category_card_color CHECK (
    (patient_type = 'STUDENT' AND card_color = 'RED')
    OR (patient_type = 'COMMUNITY' AND card_color = 'BLUE')
  )
);

CREATE TABLE IF NOT EXISTS public.patient_identifiers (
  identifier_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(patient_id) ON DELETE CASCADE,
  identifier_type VARCHAR(30) NOT NULL CHECK (identifier_type IN ('STUDENT_ID', 'COMMUNITY_CARD')),
  identifier_value VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (identifier_type, identifier_value)
);

-- -----------------------------------------------------------------------------
-- 3. Visits & Triage
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.visits (
  visit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(patient_id) ON DELETE RESTRICT,
  visit_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  visit_type VARCHAR(25) NOT NULL CHECK (visit_type IN ('OPD', 'EMERGENCY', 'FOLLOW_UP', 'COUNSELING', 'INPATIENT')),
  priority VARCHAR(25) NOT NULL DEFAULT 'ROUTINE' CHECK (priority IN ('EMERGENCY', 'URGENT', 'ROUTINE')),
  status VARCHAR(25) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  is_emergency_bypass BOOLEAN NOT NULL DEFAULT FALSE,
  outcome TEXT,
  created_by UUID REFERENCES public.profiles(user_id),
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.triage_records (
  triage_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id UUID NOT NULL REFERENCES public.visits(visit_id) ON DELETE RESTRICT,
  chief_complaint TEXT NOT NULL,
  temperature_c NUMERIC(4,1),
  blood_pressure VARCHAR(20),
  pulse_bpm INTEGER,
  respiratory_rate INTEGER,
  spo2 INTEGER,
  weight_kg NUMERIC(5,2),
  urgency VARCHAR(25) NOT NULL CHECK (urgency IN ('RESUSCITATION', 'EMERGENCY', 'URGENT', 'LESS_URGENT', 'NON_URGENT')),
  assessment TEXT,
  destination VARCHAR(30) NOT NULL CHECK (destination IN ('EMERGENCY', 'OPD', 'COUNSELING', 'DIRECT_DISCHARGE')),
  recorded_by UUID REFERENCES public.profiles(user_id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 4. Clinical Consultations (OPD & Emergency) & Immutable Amendment Trail
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consultations (
  consult_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id UUID NOT NULL REFERENCES public.visits(visit_id) ON DELETE RESTRICT,
  clinician_id UUID NOT NULL REFERENCES public.profiles(user_id),
  department VARCHAR(20) NOT NULL DEFAULT 'OPD' CHECK (department IN ('OPD', 'EMERGENCY')),
  history TEXT,
  symptoms TEXT,
  examination TEXT,
  diagnosis TEXT NOT NULL,
  treatment_plan TEXT,
  interventions TEXT,
  disposition VARCHAR(40),
  follow_up TEXT,
  is_finalized BOOLEAN NOT NULL DEFAULT FALSE,
  finalized_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.clinical_amendments (
  amendment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name VARCHAR(50) NOT NULL,
  record_id UUID NOT NULL,
  reason TEXT NOT NULL,
  previous_snapshot JSONB NOT NULL,
  new_snapshot JSONB NOT NULL,
  amended_by UUID NOT NULL REFERENCES public.profiles(user_id),
  amended_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 5. Laboratory & Ultrasound Investigations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lab_orders (
  lab_order_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID NOT NULL REFERENCES public.consultations(consult_id) ON DELETE RESTRICT,
  requested_test VARCHAR(200) NOT NULL,
  clinical_notes TEXT,
  request_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  status VARCHAR(25) NOT NULL DEFAULT 'REQUESTED' CHECK (
    status IN ('REQUESTED', 'COLLECTED', 'PROCESSING', 'COMPLETED', 'CANCELLED')
  ),
  requester_id UUID NOT NULL REFERENCES public.profiles(user_id)
);

CREATE TABLE IF NOT EXISTS public.lab_results (
  lab_result_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lab_order_id UUID NOT NULL UNIQUE REFERENCES public.lab_orders(lab_order_id) ON DELETE RESTRICT,
  result TEXT NOT NULL,
  reference_range VARCHAR(120),
  interpretation TEXT,
  result_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  entered_by UUID NOT NULL REFERENCES public.profiles(user_id),
  review_status VARCHAR(25) NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (
    review_status IN ('PENDING_REVIEW', 'REVIEWED')
  ),
  reviewed_by UUID REFERENCES public.profiles(user_id),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.ultrasound_orders (
  ultrasound_order_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID NOT NULL REFERENCES public.consultations(consult_id) ON DELETE RESTRICT,
  scan_type VARCHAR(160) NOT NULL,
  request_details TEXT,
  appointment_date TIMESTAMPTZ,
  status VARCHAR(25) NOT NULL DEFAULT 'REQUESTED' CHECK (
    status IN ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED')
  ),
  requester_id UUID NOT NULL REFERENCES public.profiles(user_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ultrasound_reports (
  ultrasound_report_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ultrasound_order_id UUID NOT NULL UNIQUE REFERENCES public.ultrasound_orders(ultrasound_order_id) ON DELETE RESTRICT,
  findings TEXT NOT NULL,
  impression TEXT,
  report_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  entered_by UUID NOT NULL REFERENCES public.profiles(user_id),
  review_status VARCHAR(25) NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (
    review_status IN ('PENDING_REVIEW', 'REVIEWED')
  ),
  reviewed_by UUID REFERENCES public.profiles(user_id),
  reviewed_at TIMESTAMPTZ
);

-- -----------------------------------------------------------------------------
-- 6. Pharmacy, Medicines, Prescriptions & Dispensing
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medicines (
  medicine_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(160) NOT NULL,
  strength VARCHAR(60) NOT NULL,
  form VARCHAR(60) NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  reorder_level INTEGER NOT NULL DEFAULT 10 CHECK (reorder_level >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (name, strength, form)
);

CREATE TABLE IF NOT EXISTS public.prescriptions (
  prescription_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID NOT NULL REFERENCES public.consultations(consult_id) ON DELETE RESTRICT,
  prescriber_id UUID NOT NULL REFERENCES public.profiles(user_id),
  prescribed_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (
    status IN ('PENDING', 'PARTIALLY_DISPENSED', 'DISPENSED', 'CANCELLED')
  ),
  notes TEXT
);

CREATE TABLE IF NOT EXISTS public.prescription_items (
  prescription_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID NOT NULL REFERENCES public.prescriptions(prescription_id) ON DELETE CASCADE,
  medicine_id UUID NOT NULL REFERENCES public.medicines(medicine_id) ON DELETE RESTRICT,
  dose VARCHAR(80) NOT NULL,
  frequency VARCHAR(80) NOT NULL,
  duration VARCHAR(80) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  instructions TEXT
);

CREATE TABLE IF NOT EXISTS public.dispensing_records (
  dispensing_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_item_id UUID NOT NULL REFERENCES public.prescription_items(prescription_item_id) ON DELETE RESTRICT,
  pharmacist_id UUID NOT NULL REFERENCES public.profiles(user_id),
  quantity_dispensed INTEGER NOT NULL CHECK (quantity_dispensed > 0),
  dispensing_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  instructions_given TEXT,
  notes TEXT
);

-- -----------------------------------------------------------------------------
-- 7. Inpatient Admissions & Discharge
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admissions (
  admission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(patient_id) ON DELETE RESTRICT,
  visit_id UUID NOT NULL REFERENCES public.visits(visit_id) ON DELETE RESTRICT,
  admission_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  reason TEXT NOT NULL,
  ward_or_bed VARCHAR(80) NOT NULL,
  care_notes TEXT,
  discharge_date TIMESTAMPTZ,
  discharge_summary TEXT,
  status VARCHAR(25) NOT NULL DEFAULT 'ADMITTED' CHECK (status IN ('ADMITTED', 'DISCHARGED', 'TRANSFERRED')),
  admitted_by UUID NOT NULL REFERENCES public.profiles(user_id),
  discharged_by UUID REFERENCES public.profiles(user_id)
);

-- -----------------------------------------------------------------------------
-- 8. Restricted Counseling & HIV Counseling Records
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.counseling_records (
  counsel_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id UUID NOT NULL REFERENCES public.visits(visit_id) ON DELETE RESTRICT,
  service_type VARCHAR(40) NOT NULL CHECK (
    service_type IN ('GENERAL_COUNSELING', 'GUIDANCE', 'PSYCHIATRY_RELATED', 'HIV_COUNSELING')
  ),
  is_hiv_restricted BOOLEAN GENERATED ALWAYS AS (service_type = 'HIV_COUNSELING') STORED,
  counselor_id UUID NOT NULL REFERENCES public.profiles(user_id),
  attendance_status VARCHAR(30) NOT NULL DEFAULT 'ATTENDED',
  restricted_notes TEXT NOT NULL,
  follow_up_plan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 9. Audit Logs (Safe Metadata Only — Never Duplicates Sensitive Clinical Text)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(user_id),
  action VARCHAR(60) NOT NULL,
  table_name VARCHAR(60) NOT NULL,
  record_id UUID,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  safe_metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);
