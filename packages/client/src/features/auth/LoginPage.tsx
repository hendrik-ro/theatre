// Login page: client-side validation with the same shared schema the
// server uses, so field errors match what the API would reject.
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { userLoginSchema } from "@theatre/shared";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../../api/client";
import { firstFieldErrors } from "./fieldErrors";
import { useAuth } from "./AuthContext";

export default function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Set by RequireAuth when it redirected here from a protected route.
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = userLoginSchema.safeParse({
      username: data.get("username"),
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
      await login(parsed.data);
      navigate(from, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Login failed",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="authPage">
      <h2>Log in</h2>
      <form className="authForm" onSubmit={handleSubmit} noValidate>
        <label>
          Username
          <input name="username" autoComplete="username" autoFocus />
          {fieldErrors.username && (
            <span className="authError">{fieldErrors.username}</span>
          )}
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
          />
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
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="authSwitch">
        No account yet? <Link to="/register">Register</Link>
      </p>
    </section>
  );
}
