// Pathless layout route: gate child routes on the session. While the
// initial session check runs, children are not rendered at all — this
// avoids flashing the protected UI (or a redirect) before the cookies
// have been probed.
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <p>Loading…</p>;
  }
  if (status === "anonymous") {
    // `from` lets the login page send the user back after signing in.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
