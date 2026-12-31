// Registration page. The server auto-logs the new user in (201 +
// auth cookies), so a successful register transitions straight into
// the authenticated state — no separate login step.
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { userRegistrationSchema } from "@theatre/shared";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../../api/client";
import { firstFieldErrors } from "./fieldErrors";
import { useAuth } from "./AuthContext";

export default function RegisterPage() {
  const { status, register } = useAuth();
  const navigate = useNavigate();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = userRegistrationSchema.safeParse({
      username: data.get("username"),
      email: data.get("email"),
      password: data.get("password"),
    });
    if (!parsed.success) {
      setFieldErrors(
        firstFieldErrors(z.flattenError(parsed.error).fieldErrors),
      );
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setSubmitting(true);
    try {
      await register(parsed.data);
      navigate("/", { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Registration failed",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="authPage">
      <h2>Register</h2>
      <form className="authForm" onSubmit={handleSubmit} noValidate>
        <label>
          Username
          <input name="username" autoComplete="username" autoFocus />
          {fieldErrors.username && (
            <span className="authError">{fieldErrors.username}</span>
          )}
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" />
          {fieldErrors.email && (
            <span className="authError">{fieldErrors.email}</span>
          )}
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="new-password" />
          {fieldErrors.password && (
            <span className="authError">{fieldErrors.password}</span>
          )}
        </label>
        {serverError && <p className="authError">{serverError}</p>}
        <button
          type="submit"
          className="btn btn-lg btn-primary"
          disabled={submitting}
        >
          {submitting ? "Registering…" : "Register"}
        </button>
      </form>
      <p className="authSwitch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}
