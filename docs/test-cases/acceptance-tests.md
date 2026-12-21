# HSIMS Acceptance Test Suite (AT-01 to AT-10)

All 10 proposal acceptance test cases are automated in `frontend/src/test/hsims.test.jsx`:

- **AT-01:** Register a student patient with valid Student ID -> saved as `STUDENT` with `RED` card attribute and `HU-YYYY-00001` number.
- **AT-02:** Register a community patient with community card -> saved as `COMMUNITY` with `BLUE` card attribute.
- **AT-03:** Search using patient number -> locates patient without duplicate creation.
- **AT-04:** Create a second visit for an existing patient -> linked to same patient; longitudinal history preserved.
- **AT-05:** Record triage and route to OPD -> triage vitals, urgency, and destination saved.
- **AT-06:** Create lab request and enter result -> linked to order/consultation and visible to authorized clinician.
- **AT-07:** Create prescription and dispense medicine -> dispensing recorded and stock decremented safely.
- **AT-08:** Attempt restricted counseling / HIV access using unauthorized role -> denied by RBAC/RLS policy layer.
- **AT-09:** Deactivate a staff account -> deactivated user blocked from accessing protected modules.
- **AT-10:** Generate a management report -> only aggregate operational data returned; no confidential HIV/counseling notes exposed.
