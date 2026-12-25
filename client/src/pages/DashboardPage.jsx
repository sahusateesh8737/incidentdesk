import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { ErrorMessage, Loading } from "../components/ui.jsx";
import { capitalize, formatDuration, SEVERITIES } from "../format.js";
import { useFetch } from "../hooks/useFetch.js";

function BarList({ rows, empty }) {
  const max = Math.max(...rows.map((row) => row.count), 0);
  if (!max) return <p className="muted">{empty}</p>;
  return (
    <ul className="bars">
      {rows.map(({ key, label, count, to }) => (
        <li key={key}>
          <Link to={to}>{label}</Link>
          <span className="track"><span className={`fill fill-${key}`} style={{ width: `${(count / max) * 100}%` }} /></span>
          <b>{count}</b>
        </li>
      ))}
    </ul>
  );
}

export function DashboardPage() {
  const { data, error, reload } = useFetch(api.dashboard);
  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const stats = [
    ["Open", data.byStatus.open],
    ["Investigating", data.byStatus.investigating],
    ["Resolved", data.byStatus.resolved],
    ["Average time to resolve", formatDuration(data.avgResolutionMs)],
  ];

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link className="button" to="/incidents/new">Report incident</Link>
      </div>
      <dl className="stats">
        {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="two-col">
        <section className="panel">
          <h2>Unresolved by severity</h2>
          <BarList
            empty="Nothing is unresolved right now."
            rows={SEVERITIES.map((key) => ({
              key, label: capitalize(key), count: data.unresolvedBySeverity[key], to: `/incidents?severity=${key}`,
            }))}
          />
        </section>
        <section className="panel">
          <h2>Most affected services</h2>
          <BarList
            empty="No incidents reported yet."
            rows={data.topServices.map((row) => ({
              key: row._id, label: row.name, count: row.count, to: `/incidents?service=${row._id}`,
            }))}
          />
        </section>
      </div>
    </>
  );
}
