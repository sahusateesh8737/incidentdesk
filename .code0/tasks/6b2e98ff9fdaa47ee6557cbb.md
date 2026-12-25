# Add POST /api/incidents/:id/reopen. Only admins can use it. It requires a reason, works only on resolved incidents and returns 409 otherwise. Set status to investigating, remove resolvedAt and resolutionNote, and add a status entry with the reason to the timeline. Reuse updateIfUnchanged and follow existing route, validator, controller and service structure.

Plan: `6b2e98ff9fdaa47ee6557cbb`
Repositories: sahusateesh8737/incidentdesk

## Tasks

- [ ] Implement and test admin incident reopening

---

Written by code0 when the plan was approved. The plan itself lives outside this
repository — see `~/.code0/plans/` — because a plan can span repositories and is
not a source file. This note is the thread back to it.
