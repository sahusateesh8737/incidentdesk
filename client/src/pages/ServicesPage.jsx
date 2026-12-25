import { useState } from "react";
import { api } from "../api/client.js";
import { ErrorMessage, Field, Loading } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { useSubmit } from "../hooks/useSubmit.js";

function ServiceForm({ service, onSaved, onCancel }) {
  const [form, setForm] = useState({ name: service?.name ?? "", description: service?.description ?? "" });
  const { submit, busy, error, fields } = useSubmit(async () => {
    await (service ? api.updateService(service._id, form) : api.createService(form));
    if (!service) setForm({ name: "", description: "" });
    onSaved();
  });
  const bind = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });
  return (
    <form className="panel" onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <h2>{service ? `Edit ${service.name}` : "Add a service"}</h2>
      <ErrorMessage error={error} />
      <Field label="Name" error={fields.name}><input required minLength={2} maxLength={60} {...bind("name")} /></Field>
      <Field label="Description (optional)" error={fields.description}><input maxLength={300} {...bind("description")} /></Field>
      <button className="button" disabled={busy}>{service ? "Save changes" : "Add service"}</button>
      {onCancel && <button type="button" className="link" onClick={onCancel}>Cancel</button>}
    </form>
  );
}

export function ServicesPage() {
  const { isAdmin } = useAuth();
  const { data, error, reload } = useFetch(api.services);
  const [editing, setEditing] = useState(null);
  const toggle = useSubmit(async (service) => {
    await api.updateService(service._id, { isActive: !service.isActive });
    reload();
  });
  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <>
      <div className="page-head"><h1>Services</h1></div>
      <ErrorMessage error={toggle.error} />
      <div className={isAdmin ? "detail" : ""}>
        <ul className="panel services">
          {data.length === 0 && <li className="muted">No services added yet.</li>}
          {data.map((service) => (
            <li key={service._id}>
              <div>
                <strong>{service.name}</strong> {!service.isActive && <span className="badge">Inactive</span>}
                <p className="muted">{service.description}</p>
              </div>
              {isAdmin && (
                <div className="row-actions">
                  <button type="button" className="link" aria-label={`Edit ${service.name}`} onClick={() => setEditing(service)}>Edit</button>
                  <button
                    type="button" className="link" disabled={toggle.busy} onClick={() => toggle.submit(service)}
                    aria-label={`${service.isActive ? "Deactivate" : "Activate"} ${service.name}`}
                  >{service.isActive ? "Deactivate" : "Activate"}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {isAdmin && (
          <ServiceForm
            key={editing?._id ?? "new"}
            service={editing}
            onSaved={() => { setEditing(null); reload(); }}
            onCancel={editing ? () => setEditing(null) : undefined}
          />
        )}
      </div>
    </>
  );
}
