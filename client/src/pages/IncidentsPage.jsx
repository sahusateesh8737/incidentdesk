import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { Badge, ErrorMessage, Loading } from "../components/ui.jsx";
import { capitalize, formatDate, SEVERITIES, STATUSES } from "../format.js";
import { useFetch } from "../hooks/useFetch.js";

export function IncidentsPage() {
  // Filters live in the URL, so they survive refreshes and can be shared.
  const [params, setParams] = useSearchParams();
  const query = Object.fromEntries(params);
  const { data, error, loading, reload } = useFetch(() => api.incidents(query), params.toString());
  const services = useFetch(api.services);
  const urlSearch = query.search ?? "";
  const [search, setSearch] = useState(urlSearch);

  const setParam = (name, value) =>
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set(name, value);
      else next.delete(name);
      if (name !== "page") next.delete("page");
      return next;
    });

  useEffect(() => setSearch(urlSearch), [urlSearch]);
  useEffect(() => {
    if (search.trim() === urlSearch) return;
    const timer = setTimeout(() => setParam("search", search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const filter = (name, label, options) => (
    <select aria-label={label} value={query[name] ?? ""} onChange={(e) => setParam(name, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );
  const named = (values) => values.map((value) => [value, capitalize(value)]);

  return (
    <>
      <div className="page-head">
        <h1>Incidents</h1>
        <Link className="button" to="/incidents/new">Report incident</Link>
      </div>
      <div className="filters">
        <input
          type="search" aria-label="Search by title" placeholder="Search by title" maxLength={100}
          value={search} onChange={(event) => setSearch(event.target.value)}
        />
        {filter("status", "All statuses", named(STATUSES))}
        {filter("severity", "All severities", named(SEVERITIES))}
        {filter("service", "All services", (services.data ?? []).map((s) => [s._id, s.name]))}
        {params.size > 0 && <button type="button" className="link" onClick={() => setParams({})}>Clear</button>}
      </div>

      <ErrorMessage error={error} onRetry={reload} />
      {!data && loading && <Loading />}
      {data?.items.length === 0 && (
        <p className="panel empty">{params.size ? "No incidents match these filters." : "No incidents reported yet."}</p>
      )}
      {data?.items.length > 0 && (
        <>
          <div className="table-wrap" aria-busy={loading}>
            <table>
              <thead>
                <tr><th>Title</th><th>Service</th><th>Severity</th><th>Status</th><th>Assignee</th><th>Reported</th></tr>
              </thead>
              <tbody>
                {data.items.map((incident) => (
                  <tr key={incident._id}>
                    <td><Link to={`/incidents/${incident._id}`}>{incident.title}</Link></td>
                    <td>{incident.service?.name}</td>
                    <td><Badge kind={incident.severity} /></td>
                    <td><Badge kind={incident.status} /></td>
                    <td>{incident.assignee?.name ?? <span className="muted">Unassigned</span>}</td>
                    <td className="nowrap">{formatDate(incident.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span className="muted">{data.total} {data.total === 1 ? "incident" : "incidents"}</span>
            <button
              type="button" className="button secondary" disabled={data.page <= 1}
              onClick={() => setParam("page", String(data.page - 1))}
            >Previous</button>
            <span>Page {data.page} of {data.pages}</span>
            <button
              type="button" className="button secondary" disabled={data.page >= data.pages}
              onClick={() => setParam("page", String(data.page + 1))}
            >Next</button>
          </div>
        </>
      )}
    </>
  );
}
