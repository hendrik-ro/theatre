import {
  Link,
  Navigate,
  Outlet,
  createHashRouter,
  RouterProvider,
} from "react-router-dom";
import ErrorElement from "../components/ErrorElement";
import LandingPage from "../features/landing/LandingPage";
import { AuthProvider, useAuth } from "../features/auth/AuthContext";
import LoginPage from "../features/auth/LoginPage";
import RegisterPage from "../features/auth/RegisterPage";
import MoviesPage from "../features/movies/MoviesPage";
import WatchlistPage from "../features/movies/WatchlistPage";
import MovieDetailPage from "../features/movies/MovieDetailPage";
import MovieFormPage from "../features/movies/MovieFormPage";
import RequireAuth from "../features/auth/RequireAuth";

const Layout = () => {
  const { status, user, logout } = useAuth();
  return (
    <div className="app">
      <nav className="appNav">
        <Link to="/">Theatre</Link>
        <Link to="/movies">Movies</Link>
        {status === "authenticated" && <Link to="/watchlist">Watchlist</Link>}
        {status === "authenticated" ? (
          <span className="appNavAuth">
            <span className="appNavUser">{user?.username}</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void logout()}
            >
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
      {/* Child routes render here */}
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
        // The landing page greets with the library statistics.
        { index: true, element: <LandingPage /> },
        // Old /statistics bookmarks land on the new home.
        { path: "statistics", element: <Navigate to="/" replace /> },
        // Browsing is public, matching the API: list/detail/meta all
        // allow anonymous access. Personal feature routes are gated by
        // RequireAuth, matching the API's requireAuth.
        { path: "movies", element: <MoviesPage /> },
        { path: "movies/:movieId", element: <MovieDetailPage /> },
        // Write routes are requireAuth on the server; RequireAuth gates
        // them here the same way. The static `new` segment outranks the
        // dynamic `:movieId`, so /movies/new never hits the detail page.
        {
          element: <RequireAuth />,
          children: [
            { path: "watchlist", element: <WatchlistPage /> },
            { path: "movies/new", element: <MovieFormPage /> },
            { path: "movies/:movieId/edit", element: <MovieFormPage /> },
          ],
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
