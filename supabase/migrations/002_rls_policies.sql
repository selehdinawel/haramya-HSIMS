-- =============================================================================
-- HSIMS: Migration 002 - Row Level Security (RLS) Policies & Least Privilege
-- =============================================================================

-- Helper functions to evaluate active staff status and assigned roles cleanly
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
      AND p.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role(p_role_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.user_id
    JOIN public.roles r ON r.role_id = ur.role_id
    WHERE p.user_id = auth.uid()
      AND p.is_active = TRUE
      AND r.role_code = p_role_code
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(p_role_codes TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.user_id
    JOIN public.roles r ON r.role_id = ur.role_id
    WHERE p.user_id = auth.uid()
      AND p.is_active = TRUE
      AND r.role_code = ANY(p_role_codes)
  );
$$;

-- Enable RLS on all application tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_identifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.triage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_amendments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ultrasound_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ultrasound_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispensing_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counseling_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 1. Profiles, Roles, User Roles
-- -----------------------------------------------------------------------------
CREATE POLICY "profiles_self_or_admin_select" ON public.profiles
  FOR SELECT USING (
    auth.uid() = user_id OR public.has_any_role(ARRAY['ADMINISTRATOR', 'MANAGER'])
  );

CREATE POLICY "profiles_admin_insert" ON public.profiles
  FOR INSERT WITH CHECK (public.has_role('ADMINISTRATOR'));

CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE USING (public.has_role('ADMINISTRATOR'))
  WITH CHECK (public.has_role('ADMINISTRATOR'));

CREATE POLICY "roles_active_staff_select" ON public.roles
  FOR SELECT USING (public.is_active_staff());

CREATE POLICY "user_roles_self_or_admin_select" ON public.user_roles
  FOR SELECT USING (
    auth.uid() = user_id OR public.has_role('ADMINISTRATOR')
  );

CREATE POLICY "user_roles_admin_manage" ON public.user_roles
  FOR ALL USING (public.has_role('ADMINISTRATOR'))
  WITH CHECK (public.has_role('ADMINISTRATOR'));

-- -----------------------------------------------------------------------------
-- 2. Patients & Patient Identifiers
-- -----------------------------------------------------------------------------
CREATE POLICY "patients_staff_select" ON public.patients
  FOR SELECT USING (
    public.has_any_role(ARRAY[
      'RECEPTIONIST', 'NURSE', 'DOCTOR', 'LAB_TECH',
      'ULTRASOUND_STAFF', 'PHARMACIST', 'COUNSELOR', 'HIV_COUNSELOR'
    ])
  );

CREATE POLICY "patients_reception_nurse_insert" ON public.patients
  FOR INSERT WITH CHECK (
    public.has_any_role(ARRAY['RECEPTIONIST', 'NURSE', 'DOCTOR'])
  );

CREATE POLICY "patients_reception_update" ON public.patients
  FOR UPDATE USING (
    public.has_any_role(ARRAY['RECEPTIONIST', 'NURSE'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['RECEPTIONIST', 'NURSE'])
  );

CREATE POLICY "patient_identifiers_staff_select" ON public.patient_identifiers
  FOR SELECT USING (
    public.has_any_role(ARRAY[
      'RECEPTIONIST', 'NURSE', 'DOCTOR', 'LAB_TECH',
      'ULTRASOUND_STAFF', 'PHARMACIST', 'COUNSELOR', 'HIV_COUNSELOR'
    ])
  );

CREATE POLICY "patient_identifiers_reception_insert" ON public.patient_identifiers
  FOR INSERT WITH CHECK (
    public.has_any_role(ARRAY['RECEPTIONIST', 'NURSE'])
  );

-- -----------------------------------------------------------------------------
-- 3. Visits & Triage
-- -----------------------------------------------------------------------------
CREATE POLICY "visits_staff_select" ON public.visits
  FOR SELECT USING (
    public.has_any_role(ARRAY[
      'RECEPTIONIST', 'NURSE', 'DOCTOR', 'LAB_TECH',
      'ULTRASOUND_STAFF', 'PHARMACIST', 'COUNSELOR', 'HIV_COUNSELOR'
    ])
  );

CREATE POLICY "visits_reception_nurse_doctor_insert" ON public.visits
  FOR INSERT WITH CHECK (
    public.has_any_role(ARRAY['RECEPTIONIST', 'NURSE', 'DOCTOR'])
  );

CREATE POLICY "visits_clinical_reception_update" ON public.visits
  FOR UPDATE USING (
    public.has_any_role(ARRAY['RECEPTIONIST', 'NURSE', 'DOCTOR'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['RECEPTIONIST', 'NURSE', 'DOCTOR'])
  );

CREATE POLICY "triage_clinical_select" ON public.triage_records
  FOR SELECT USING (
    public.has_any_role(ARRAY['NURSE', 'DOCTOR', 'COUNSELOR', 'HIV_COUNSELOR'])
  );

CREATE POLICY "triage_nurse_doctor_insert" ON public.triage_records
  FOR INSERT WITH CHECK (
    public.has_any_role(ARRAY['NURSE', 'DOCTOR'])
  );

-- -----------------------------------------------------------------------------
-- 4. Consultations & Amendments (Administrator explicitly excluded by default)
-- -----------------------------------------------------------------------------
CREATE POLICY "consultations_clinical_select" ON public.consultations
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE', 'PHARMACIST'])
  );

CREATE POLICY "consultations_doctor_insert" ON public.consultations
  FOR INSERT WITH CHECK (public.has_role('DOCTOR'));

CREATE POLICY "consultations_doctor_update" ON public.consultations
  FOR UPDATE USING (public.has_role('DOCTOR'))
  WITH CHECK (public.has_role('DOCTOR'));

CREATE POLICY "clinical_amendments_doctor_select" ON public.clinical_amendments
  FOR SELECT USING (public.has_role('DOCTOR'));

CREATE POLICY "clinical_amendments_doctor_insert" ON public.clinical_amendments
  FOR INSERT WITH CHECK (public.has_role('DOCTOR'));

-- -----------------------------------------------------------------------------
-- 5. Laboratory & Ultrasound Orders and Results
-- -----------------------------------------------------------------------------
CREATE POLICY "lab_orders_select" ON public.lab_orders
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE', 'LAB_TECH'])
  );

CREATE POLICY "lab_orders_doctor_insert" ON public.lab_orders
  FOR INSERT WITH CHECK (public.has_role('DOCTOR'));

CREATE POLICY "lab_orders_labtech_doctor_update" ON public.lab_orders
  FOR UPDATE USING (
    public.has_any_role(ARRAY['DOCTOR', 'LAB_TECH'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['DOCTOR', 'LAB_TECH'])
  );

CREATE POLICY "lab_results_select" ON public.lab_results
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE', 'LAB_TECH'])
  );

CREATE POLICY "lab_results_labtech_insert" ON public.lab_results
  FOR INSERT WITH CHECK (public.has_role('LAB_TECH'));

CREATE POLICY "lab_results_review_update" ON public.lab_results
  FOR UPDATE USING (
    public.has_any_role(ARRAY['DOCTOR', 'LAB_TECH'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['DOCTOR', 'LAB_TECH'])
  );

CREATE POLICY "ultrasound_orders_select" ON public.ultrasound_orders
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE', 'ULTRASOUND_STAFF'])
  );

CREATE POLICY "ultrasound_orders_doctor_insert" ON public.ultrasound_orders
  FOR INSERT WITH CHECK (public.has_role('DOCTOR'));

CREATE POLICY "ultrasound_orders_staff_update" ON public.ultrasound_orders
  FOR UPDATE USING (
    public.has_any_role(ARRAY['DOCTOR', 'ULTRASOUND_STAFF'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['DOCTOR', 'ULTRASOUND_STAFF'])
  );

CREATE POLICY "ultrasound_reports_select" ON public.ultrasound_reports
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE', 'ULTRASOUND_STAFF'])
  );

CREATE POLICY "ultrasound_reports_staff_insert" ON public.ultrasound_reports
  FOR INSERT WITH CHECK (public.has_role('ULTRASOUND_STAFF'));

CREATE POLICY "ultrasound_reports_review_update" ON public.ultrasound_reports
  FOR UPDATE USING (
    public.has_any_role(ARRAY['DOCTOR', 'ULTRASOUND_STAFF'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['DOCTOR', 'ULTRASOUND_STAFF'])
  );

-- -----------------------------------------------------------------------------
-- 6. Pharmacy, Medicines, Prescriptions & Dispensing
-- -----------------------------------------------------------------------------
CREATE POLICY "medicines_staff_select" ON public.medicines
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'PHARMACIST', 'NURSE'])
  );

CREATE POLICY "medicines_pharmacist_manage" ON public.medicines
  FOR ALL USING (public.has_role('PHARMACIST'))
  WITH CHECK (public.has_role('PHARMACIST'));

CREATE POLICY "prescriptions_select" ON public.prescriptions
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'PHARMACIST', 'NURSE'])
  );

CREATE POLICY "prescriptions_doctor_insert" ON public.prescriptions
  FOR INSERT WITH CHECK (public.has_role('DOCTOR'));

CREATE POLICY "prescriptions_pharmacist_doctor_update" ON public.prescriptions
  FOR UPDATE USING (
    public.has_any_role(ARRAY['DOCTOR', 'PHARMACIST'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['DOCTOR', 'PHARMACIST'])
  );

CREATE POLICY "prescription_items_select" ON public.prescription_items
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'PHARMACIST', 'NURSE'])
  );

CREATE POLICY "prescription_items_doctor_insert" ON public.prescription_items
  FOR INSERT WITH CHECK (public.has_role('DOCTOR'));

CREATE POLICY "dispensing_records_select" ON public.dispensing_records
  FOR SELECT USING (
    public.has_any_role(ARRAY['PHARMACIST', 'DOCTOR'])
  );

CREATE POLICY "dispensing_records_pharmacist_insert" ON public.dispensing_records
  FOR INSERT WITH CHECK (public.has_role('PHARMACIST'));

-- -----------------------------------------------------------------------------
-- 7. Inpatient Admissions
-- -----------------------------------------------------------------------------
CREATE POLICY "admissions_clinical_select" ON public.admissions
  FOR SELECT USING (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE'])
  );

CREATE POLICY "admissions_clinical_insert" ON public.admissions
  FOR INSERT WITH CHECK (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE'])
  );

CREATE POLICY "admissions_clinical_update" ON public.admissions
  FOR UPDATE USING (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE'])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['DOCTOR', 'NURSE'])
  );

-- -----------------------------------------------------------------------------
-- 8. Counseling & HIV Counseling (Strict Confidentiality Isolation)
--    - Receptionists, Lab Techs, Pharmacists, Administrators, and Managers CANNOT access.
--    - General/Guidance/Psychiatry counseling: COUNSELOR or HIV_COUNSELOR (and treating DOCTOR if authorized).
--    - HIV_COUNSELING: ONLY HIV_COUNSELOR (minimal necessary access).
-- -----------------------------------------------------------------------------
CREATE POLICY "counseling_restricted_select" ON public.counseling_records
  FOR SELECT USING (
    (is_hiv_restricted = TRUE AND public.has_role('HIV_COUNSELOR'))
    OR
    (is_hiv_restricted = FALSE AND public.has_any_role(ARRAY['COUNSELOR', 'HIV_COUNSELOR', 'DOCTOR']))
  );

CREATE POLICY "counseling_restricted_insert" ON public.counseling_records
  FOR INSERT WITH CHECK (
    (service_type = 'HIV_COUNSELING' AND public.has_role('HIV_COUNSELOR'))
    OR
    (service_type <> 'HIV_COUNSELING' AND public.has_any_role(ARRAY['COUNSELOR', 'HIV_COUNSELOR']))
  );

CREATE POLICY "counseling_restricted_update" ON public.counseling_records
  FOR UPDATE USING (
    (is_hiv_restricted = TRUE AND public.has_role('HIV_COUNSELOR') AND counselor_id = auth.uid())
    OR
    (is_hiv_restricted = FALSE AND public.has_any_role(ARRAY['COUNSELOR', 'HIV_COUNSELOR']))
  )
  WITH CHECK (
    (service_type = 'HIV_COUNSELING' AND public.has_role('HIV_COUNSELOR'))
    OR
    (service_type <> 'HIV_COUNSELING' AND public.has_any_role(ARRAY['COUNSELOR', 'HIV_COUNSELOR']))
  );

-- -----------------------------------------------------------------------------
-- 9. Audit Logs (Read by Admin & Manager; Append-only by active staff)
-- -----------------------------------------------------------------------------
CREATE POLICY "audit_logs_admin_manager_select" ON public.audit_logs
  FOR SELECT USING (
    public.has_any_role(ARRAY['ADMINISTRATOR', 'MANAGER'])
  );

CREATE POLICY "audit_logs_active_staff_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (
    public.is_active_staff() AND actor_id = auth.uid()
  );
