import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { ErrorMessage, Field, Loading } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { capitalize, SEVERITIES } from "../format.js";
import { useFetch } from "../hooks/useFetch.js";
import { useSubmit } from "../hooks/useSubmit.js";

export function NewIncidentPage() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const services = useFetch(api.services);
  const [form, setForm] = useState({ title: "", description: "", service: "", severity: "" });
  const [assignToMe, setAssignToMe] = useState(false);
  const { submit, busy, error, fields } = useSubmit(async () => {
    const incident = await api.createIncident({ ...form, ...(assignToMe && { assignee: user._id }) });
    navigate(`/incidents/${incident._id}`);
  });
  const bind = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    required: true,
  });

  if (services.error) return <ErrorMessage error={services.error} onRetry={services.reload} />;
  if (!services.data) return <Loading />;

  const active = services.data.filter((service) => service.isActive);
  if (!active.length) {
    return (
      <p className="panel empty">
        There are no active services to report against.{" "}
        {isAdmin ? <Link to="/services">Add a service</Link> : "Ask an admin to add one."}
      </p>
    );
  }

  return (
    <form className="panel narrow" onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <h1>Report incident</h1>
      <ErrorMessage error={error} />
      <Field label="Title" error={fields.title}>
        <input minLength={5} maxLength={120} placeholder="Payments failing at checkout" {...bind("title")} />
      </Field>
      <Field label="What is happening?" error={fields.description}>
        <textarea rows={5} maxLength={2000} {...bind("description")} />
      </Field>
      <div className="two-col">
        <Field label="Service" error={fields.service}>
          <select {...bind("service")}>
            <option value="">Choose a service</option>
            {active.map((service) => <option key={service._id} value={service._id}>{service.name}</option>)}
          </select>
        </Field>
        <Field label="Severity" error={fields.severity}>
          <select {...bind("severity")}>
            <option value="">Choose a severity</option>
            {SEVERITIES.map((value) => <option key={value} value={value}>{capitalize(value)}</option>)}
          </select>
        </Field>
      </div>
      <label className="check">
        <input type="checkbox" checked={assignToMe} onChange={(event) => setAssignToMe(event.target.checked)} />
        Assign this to me
      </label>
      <button className="button" disabled={busy}>Report incident</button>
    </form>
  );
}
