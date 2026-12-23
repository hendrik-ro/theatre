import {
  Link,
  Outlet,
  createHashRouter,
  RouterProvider,
} from "react-router-dom";
import ErrorElement from "../components/ErrorElement";
import Statistics from "../features/statistics/Statistics";
import { AuthProvider, useAuth } from "../features/auth/AuthContext";
import LoginPage from "../features/auth/LoginPage";
import RegisterPage from "../features/auth/RegisterPage";
import MoviesPage from "../features/movies/MoviesPage";
import MovieDetailPage from "../features/movies/MovieDetailPage";

const Layout = () => {
  const { status, user, logout } = useAuth();
  return (
    <div className="app">
      <nav className="appNav">
        <Link to="/">Theatre</Link>
        <Link to="/movies">Movies</Link>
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
        // Browsing is public, matching the API: list/detail/meta all
        // allow anonymous access. Protected feature routes (adding,
        // rating, watchlist) arrive with the next step and will use
        // RequireAuth then.
        { path: "movies", element: <MoviesPage /> },
        { path: "movies/:movieId", element: <MovieDetailPage /> },
        { path: "statistics", element: <Statistics /> },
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
