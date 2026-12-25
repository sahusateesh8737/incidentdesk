import { useState } from "react";
import { Link } from "react-router-dom";
import { ErrorMessage, Field } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSubmit } from "../hooks/useSubmit.js";

export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const auth = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const { submit, busy, error, fields } = useSubmit(() =>
    isRegister ? auth.register(form) : auth.login({ email: form.email, password: form.password })
  );
  const bind = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    required: true,
  });

  return (
    <main className="auth">
      <p className="brand">IncidentDesk</p>
      <form className="panel" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <h1>{isRegister ? "Create an account" : "Log in"}</h1>
        <ErrorMessage error={error} />
        {isRegister && (
          <Field label="Name" error={fields.name}>
            <input autoComplete="name" minLength={2} maxLength={50} {...bind("name")} />
          </Field>
        )}
        <Field label="Email" error={fields.email}>
          <input type="email" autoComplete="email" {...bind("email")} />
        </Field>
        <Field label={isRegister ? "Password (at least 8 characters)" : "Password"} error={fields.password}>
          <input
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 8 : undefined}
            {...bind("password")}
          />
        </Field>
        <button className="button" disabled={busy}>{isRegister ? "Create account" : "Log in"}</button>
      </form>
      <p>
        {isRegister ? "Already have an account? " : "New here? "}
        <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link>
      </p>
    </main>
  );
}
