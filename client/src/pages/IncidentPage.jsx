import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { IncidentActions } from "../components/IncidentActions.jsx";
import { Timeline } from "../components/Timeline.jsx";
import { Badge, ErrorMessage, Field, Loading } from "../components/ui.jsx";
import { formatDate, formatDuration } from "../format.js";
import { useFetch } from "../hooks/useFetch.js";
import { useSubmit } from "../hooks/useSubmit.js";

function CommentForm({ incidentId, onChange }) {
  const [message, setMessage] = useState("");
  const { submit, busy, error, fields } = useSubmit(async () => {
    onChange(await api.comment(incidentId, message));
    setMessage("");
  });
  return (
    <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
      {!fields.message && <ErrorMessage error={error} />}
      <Field label="Add a comment" error={fields.message}>
        <textarea rows={3} maxLength={1000} required value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <button className="button secondary" disabled={busy}>Comment</button>
    </form>
  );
}

export function IncidentPage() {
  const { id } = useParams();
  const { data: incident, error, reload, setData } = useFetch(() => api.incident(id), id);
  if (error) return <ErrorMessage error={error} onRetry={error.status === 404 ? undefined : reload} />;
  if (!incident) return <Loading />;

  const details = [
    ["Service", incident.service?.name],
    ["Reported by", incident.reporter?.name],
    ["Assignee", incident.assignee?.name ?? "Unassigned"],
    ["Reported", formatDate(incident.createdAt)],
  ];
  if (incident.resolvedAt) {
    details.push(
      ["Resolved", formatDate(incident.resolvedAt)],
      ["Time to resolve", formatDuration(new Date(incident.resolvedAt) - new Date(incident.createdAt))]
    );
  }

  return (
    <>
      <p><Link to="/incidents">← All incidents</Link></p>
      <h1>{incident.title}</h1>
      <p className="badges"><Badge kind={incident.status} /><Badge kind={incident.severity} /></p>
      <div className="detail">
        <div>
          <section className="panel">
            <h2>Description</h2>
            <p className="prose">{incident.description}</p>
          </section>
          <section className="panel">
            <h2>Timeline</h2>
            <Timeline entries={incident.timeline} />
            <CommentForm incidentId={incident._id} onChange={setData} />
          </section>
        </div>
        <aside>
          <section className="panel">
            <h2>Details</h2>
            <dl className="facts">
              {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </section>
          <IncidentActions incident={incident} onChange={setData} />
        </aside>
      </div>
    </>
  );
}
