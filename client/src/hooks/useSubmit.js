import { useState } from "react";

/** Tracks the busy and error state of a form or button action. */
export function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (...args) => {
    setBusy(true);
    setError(null);
    try {
      await action(...args);
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { submit, busy, error, fields: error?.fields ?? {} };
}
