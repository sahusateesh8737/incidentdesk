import { cloneElement, useId } from "react";
import { capitalize } from "../format.js";

export const Badge = ({ kind }) => <span className={`badge badge-${kind}`}>{capitalize(kind)}</span>;

export function Field({ label, error, children }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? `${id}-error` : undefined,
      })}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert" role="alert">
      <span>{error.message}</span>
      {onRetry && <button type="button" className="button secondary" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export const Loading = () => <p className="muted" role="status">Loading…</p>;
