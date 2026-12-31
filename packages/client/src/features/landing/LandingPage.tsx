// Landing page: a greeting with quick actions on top, the library
// statistics below. Statistics keeps its own loading/error/empty
// states, so it embeds as-is.
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import Statistics from "../statistics/Statistics";

export default function LandingPage() {
  const { status, user } = useAuth();
  // While the initial session probe runs (status "loading"), the
  // anonymous variant shows briefly before swapping to the
  // personalized one — the hero is not blocked on the probe.
  const authed = status === "authenticated";

  return (
    <div className="landing">
      <header className="landingHero">
        <h1>
          {authed ? `Welcome back, ${user?.username}` : "Welcome to Theatre"}
        </h1>
        <p>Track, rate and watchlist movies in your shared library.</p>
        <nav className="landingActions">
          <Link className="btn btn-lg btn-primary" to="/movies">
            Browse movies
          </Link>
          {authed ? (
            <Link className="btn btn-lg" to="/movies/new">
              Add a movie
            </Link>
          ) : (
            <>
              <Link className="btn btn-lg" to="/login">
                Log in
              </Link>
              <Link className="btn btn-lg" to="/register">
                Create an account
              </Link>
            </>
          )}
        </nav>
      </header>
      <Statistics />
    </div>
  );
}
