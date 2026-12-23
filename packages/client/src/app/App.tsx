import {
  Link,
  Outlet,
  createHashRouter,
  RouterProvider,
} from "react-router-dom";
import ErrorElement from "../components/ErrorElement";
import Statistics from "../features/statistics/Statistics";
import { AuthProvider, useAuth } from "../features/auth/AuthContext";
import RequireAuth from "../features/auth/RequireAuth";
import LoginPage from "../features/auth/LoginPage";
import RegisterPage from "../features/auth/RegisterPage";

const Layout = () => {
  const { status, user, logout } = useAuth();
  return (
    <div className="app">
      <nav className="appNav">
        <Link to="/">Theatre</Link>
        <Link to="/statistics">Statistics</Link>
        {status === "authenticated" ? (
          <span className="appNavAuth">
            <span className="appNavUser">{user?.username}</span>
            <button type="button" onClick={() => void logout()}>
              Log out
            </button>
          </span>
        ) : (
          <span className="appNavAuth">
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </span>
        )}
      </nav>
      {/* Child routes (e.g. /statistics) render here */}
      <Outlet />
    </div>
  );
};

export function App() {
  const router = createHashRouter([
    {
      path: "/",
      element: <Layout />,
      errorElement: <ErrorElement />,
      children: [
        {
          // Pathless guard: protected routes nest below it.
          element: <RequireAuth />,
          children: [{ path: "statistics", element: <Statistics /> }],
        },
        { path: "login", element: <LoginPage /> },
        { path: "register", element: <RegisterPage /> },
      ],
    },
  ]);
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;
