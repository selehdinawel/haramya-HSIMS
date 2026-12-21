-- =============================================================================
-- HSIMS: Migration 003 - Indexes, Operational Views, Functions & Safe Seed Data
-- =============================================================================

-- Performance indexes for patient search, visits, orders, and audit lookups
CREATE INDEX IF NOT EXISTS idx_patients_number ON public.patients (patient_number);
CREATE INDEX IF NOT EXISTS idx_patients_full_name ON public.patients (lower(full_name));
CREATE INDEX IF NOT EXISTS idx_patient_identifiers_lookup ON public.patient_identifiers (identifier_type, identifier_value);
CREATE INDEX IF NOT EXISTS idx_visits_patient_date ON public.visits (patient_id, visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_visits_status ON public.visits (status);
CREATE INDEX IF NOT EXISTS idx_triage_visit ON public.triage_records (visit_id);
CREATE INDEX IF NOT EXISTS idx_consultations_visit ON public.consultations (visit_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_status ON public.lab_orders (status);
CREATE INDEX IF NOT EXISTS idx_ultrasound_orders_status ON public.ultrasound_orders (status);
CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON public.prescriptions (status);
CREATE INDEX IF NOT EXISTS idx_admissions_status ON public.admissions (status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs (timestamp DESC);

-- -----------------------------------------------------------------------------
-- Safe Aggregate Operational Reporting View (No identifiable HIV/counseling notes)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_operational_summary AS
SELECT
  (SELECT COUNT(*) FROM public.patients) AS total_patients,
  (SELECT COUNT(*) FROM public.patients WHERE patient_type = 'STUDENT') AS student_patients,
  (SELECT COUNT(*) FROM public.patients WHERE patient_type = 'COMMUNITY') AS community_patients,
  (SELECT COUNT(*) FROM public.visits WHERE status IN ('OPEN', 'IN_PROGRESS')) AS active_visits,
  (SELECT COUNT(*) FROM public.visits WHERE visit_type = 'EMERGENCY' AND status IN ('OPEN', 'IN_PROGRESS')) AS active_emergencies,
  (SELECT COUNT(*) FROM public.lab_orders WHERE status IN ('REQUESTED', 'COLLECTED', 'PROCESSING')) AS pending_lab_orders,
  (SELECT COUNT(*) FROM public.ultrasound_orders WHERE status IN ('REQUESTED', 'SCHEDULED')) AS pending_ultrasound_orders,
  (SELECT COUNT(*) FROM public.prescriptions WHERE status IN ('PENDING', 'PARTIALLY_DISPENSED')) AS pending_prescriptions,
  (SELECT COUNT(*) FROM public.admissions WHERE status = 'ADMITTED') AS current_inpatients,
  (SELECT COUNT(*) FROM public.medicines WHERE stock_quantity <= reorder_level) AS low_stock_medicines;

-- -----------------------------------------------------------------------------
-- Transactional Dispensing Function (Updates stock & prescription status safely)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.dispense_prescription_item(
  p_prescription_item_id UUID,
  p_quantity_dispensed INTEGER,
  p_instructions_given TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dispensing_id UUID;
  v_medicine_id UUID;
  v_prescription_id UUID;
  v_stock INTEGER;
  v_total_prescribed INTEGER;
  v_total_dispensed INTEGER;
BEGIN
  IF NOT public.has_role('PHARMACIST') THEN
    RAISE EXCEPTION 'Access denied: only active pharmacists may dispense medications.';
  END IF;

  SELECT pi.medicine_id, pi.prescription_id
  INTO v_medicine_id, v_prescription_id
  FROM public.prescription_items pi
  WHERE pi.prescription_item_id = p_prescription_item_id;

  IF v_medicine_id IS NULL THEN
    RAISE EXCEPTION 'Prescription item not found.';
  END IF;

  SELECT stock_quantity INTO v_stock
  FROM public.medicines
  WHERE medicine_id = v_medicine_id
  FOR UPDATE;

  IF v_stock < p_quantity_dispensed THEN
    RAISE EXCEPTION 'Insufficient medicine stock available.';
  END IF;

  UPDATE public.medicines
  SET stock_quantity = stock_quantity - p_quantity_dispensed,
      updated_at = now()
  WHERE medicine_id = v_medicine_id;

  INSERT INTO public.dispensing_records (
    prescription_item_id, pharmacist_id, quantity_dispensed, instructions_given, notes
  ) VALUES (
    p_prescription_item_id, auth.uid(), p_quantity_dispensed, p_instructions_given, p_notes
  )
  RETURNING dispensing_id INTO v_dispensing_id;

  SELECT COALESCE(SUM(pi.quantity), 0),
         COALESCE((
           SELECT SUM(dr.quantity_dispensed)
           FROM public.dispensing_records dr
           JOIN public.prescription_items pi2 ON pi2.prescription_item_id = dr.prescription_item_id
           WHERE pi2.prescription_id = v_prescription_id
         ), 0)
  INTO v_total_prescribed, v_total_dispensed
  FROM public.prescription_items pi
  WHERE pi.prescription_id = v_prescription_id;

  UPDATE public.prescriptions
  SET status = CASE
    WHEN v_total_dispensed >= v_total_prescribed THEN 'DISPENSED'
    WHEN v_total_dispensed > 0 THEN 'PARTIALLY_DISPENSED'
    ELSE 'PENDING'
  END
  WHERE prescription_id = v_prescription_id;

  INSERT INTO public.audit_logs (actor_id, action, table_name, record_id, safe_metadata)
  VALUES (
    auth.uid(),
    'DISPENSE_MEDICINE',
    'dispensing_records',
    v_dispensing_id,
    jsonb_build_object('prescription_id', v_prescription_id, 'quantity_dispensed', p_quantity_dispensed)
  );

  RETURN v_dispensing_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- Seed Approved Roles & Non-Sensitive Medicine Formulary Reference Data
-- -----------------------------------------------------------------------------
INSERT INTO public.roles (role_code, role_name, description) VALUES
  ('ADMINISTRATOR', 'Administrator', 'Manage system configuration, staff accounts, roles, and audit records without automatic clinical access.'),
  ('RECEPTIONIST', 'Receptionist / Card Clerk', 'Register and search student/community patients, verify identifiers, and open visits.'),
  ('NURSE', 'Nurse / Triage Staff', 'Record triage assessment, vital signs, urgency, and emergency/OPD routing.'),
  ('DOCTOR', 'Doctor / Clinician', 'Document consultations, diagnosis, treatment plans, investigation orders, and prescriptions.'),
  ('LAB_TECH', 'Laboratory Technician', 'Manage laboratory test requests and enter results for clinician review.'),
  ('ULTRASOUND_STAFF', 'Ultrasound Staff', 'Manage ultrasound requests, appointments, and enter scan findings/reports.'),
  ('PHARMACIST', 'Pharmacist', 'View prescriptions, record dispensing, and manage medicine stock levels.'),
  ('COUNSELOR', 'Counselor', 'Manage general counseling, guidance, and psychiatry-related service records.'),
  ('HIV_COUNSELOR', 'HIV Counselor', 'Manage restricted HIV counseling records with minimal necessary access.'),
  ('MANAGER', 'Health Center Manager', 'View approved aggregate operational reports and service statistics.')
ON CONFLICT (role_code) DO NOTHING;

INSERT INTO public.medicines (name, strength, form, stock_quantity, reorder_level) VALUES
  ('Amoxicillin', '500 mg', 'Capsule', 420, 100),
  ('Paracetamol', '500 mg', 'Tablet', 850, 200),
  ('Artemether / Lumefantrine', '20 mg / 120 mg', 'Tablet', 180, 60),
  ('Oral Rehydration Salts (ORS)', '20.5 g', 'Sachet', 300, 80),
  ('Omeprazole', '20 mg', 'Capsule', 210, 50),
  ('Ciprofloxacin', '500 mg', 'Tablet', 140, 50),
  ('Metronidazole', '400 mg', 'Tablet', 260, 60),
  ('Ibuprofen', '400 mg', 'Tablet', 390, 100),
  ('Ceftriaxone', '1 g', 'Injection', 45, 30),
  ('Salbutamol', '100 mcg/dose', 'Inhaler', 22, 15)
ON CONFLICT (name, strength, form) DO NOTHING;
