# HSIMS Architecture & Entity Relationship Overview

## Patient Workflow

```mermaid
flowchart LR
  A["Patient Arrives"] --> B{"Apparent Emergency?"}
  B -- Yes --> E["Emergency Bypass & Immediate Stabilization"]
  B -- No --> C["Card Room: Search Before Create"]
  C --> D["Open Visit"]
  E --> D
  D --> F["Triage & Vital Signs"]
  F --> G["Emergency or OPD Consultation"]
  G --> H["Lab / Ultrasound Orders"]
  H --> I["Clinician Result Review"]
  I --> J["Prescription & Pharmacy Dispensing"]
  G --> K["Inpatient Admission / Counseling"]
```

## Role Isolation Matrix

- **Administrator:** Manages profiles, roles, activation status, and audit logs. Excluded from clinical consultation notes and HIV counseling records by default.
- **Receptionist:** Patient search, registration (after search), demographic updates, and visit creation. Denied clinical notes, lab results, and counseling records.
- **Nurse / Triage:** Triage records, vitals, emergency bypass intake, inpatient care support. Denied HIV counseling records.
- **Doctor / Clinician:** Consultations, amendments, lab/ultrasound orders & result review, prescriptions, inpatient admissions. Denied HIV counseling unless explicitly granted `HIV_COUNSELOR`.
- **Lab Technician:** Lab order queue (`REQUESTED` -> `COLLECTED` -> `PROCESSING` -> `COMPLETED`) and result entry.
- **Ultrasound Staff:** Ultrasound order queue and findings/impression reports.
- **Pharmacist:** Prescriptions, dispensing records, medicine inventory management.
- **Counselor / HIV Counselor:** General counseling/guidance/psychiatry (`COUNSELOR`) and isolated HIV counseling (`HIV_COUNSELOR` only).
- **Health Center Manager:** Aggregate operational statistics and audit summaries only; no identifiable clinical or HIV records.
