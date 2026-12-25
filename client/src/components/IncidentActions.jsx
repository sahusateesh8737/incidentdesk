import { useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { ErrorMessage, Field } from "./ui.jsx";

function AssignForm({ incident, onAssign, busy }) {
  const { data: users, error } = useFetch(api.users);
  const [selected, setSelected] = useState("");
  if (error) return <ErrorMessage error={error} />;
  const options = (users ?? []).filter((user) => user._id !== incident.assignee?._id);

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (await onAssign(selected)) setSelected("");
      }}
    >
      <Field label={incident.assignee ? "Reassign to" : "Assign to"}>
        <select value={selected} onChange={(event) => setSelected(event.target.value)} required>
          <option value="">Choose a person</option>
          {options.map((user) => <option key={user._id} value={user._id}>{user.name}</option>)}
        </select>
      </Field>
      <button className="button secondary" disabled={busy || !selected}>Assign</button>
    </form>
  );
}

/** Buttons shown here mirror the API rules. The API still enforces them. */
export function IncidentActions({ incident, onChange }) {
  const { user, isAdmin } = useAuth();
  const [note, setNote] = useState("");
  const { submit, busy, error, fields } = useSubmit(async (request) => onChange(await request()));

  if (incident.status === "resolved") return null;

  const canChangeStatus = isAdmin || incident.assignee?._id === user._id;
  const assign = (id) => submit(() => api.assign(incident._id, id));

  return (
    <section className="panel actions">
      <h2>Actions</h2>
      <ErrorMessage error={error} />

      {canChangeStatus && incident.status === "open" && (
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => submit(() => api.changeStatus(incident._id, { status: "investigating" }))}
        >
          Start investigating
        </button>
      )}

      {canChangeStatus && incident.status === "investigating" && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit(() => api.changeStatus(incident._id, { status: "resolved", resolutionNote: note }));
          }}
        >
          <Field label="How was it fixed?" error={fields.resolutionNote}>
            <textarea rows={3} maxLength={1000} required value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <button className="button" disabled={busy}>Resolve incident</button>
        </form>
      )}

      {!isAdmin && !incident.assignee && (
        <button type="button" className="button" disabled={busy} onClick={() => assign(user._id)}>
          Claim this incident
        </button>
      )}
      {!canChangeStatus && incident.assignee && (
        <p className="muted">Only {incident.assignee.name} or an admin can change the status.</p>
      )}
      {isAdmin && <AssignForm incident={incident} onAssign={assign} busy={busy} />}
    </section>
  );
}
