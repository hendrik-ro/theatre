// Add/edit movie form, one component for both modes. Create posts
// movieInputSchema (empty optional fields are omitted); edit patches
// the full object, where an emptied field sends null to clear it —
// movieUpdateSchema's nullish semantics: absent = leave, null = clear.
// Payloads are validated with the shared schemas before sending, so
// client-side errors match what the server would reject.
import { useState, type FormEvent } from "react";
import { genres, movieInputSchema, movieUpdateSchema } from "@theatre/shared";
import { Link, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { ApiError, errorMessage } from "../../api/client";
import { addMovie, fetchMovie, updateMovie } from "../../api/movies";
import { useApi } from "../../hooks/useApi";
import { firstFieldErrors } from "../auth/fieldErrors";
import { genreLabel } from "../../utils/format";

type FieldErrors = Record<string, string>;

export default function MovieFormPage() {
  const { movieId } = useParams();
  const isEdit = movieId !== undefined;

  // In edit mode the form renders only once the movie has loaded, so
  // the inner component's useState initializers see the loaded values.
  const {
    data: movie,
    error,
    loading,
  } = useApi(
    () => (isEdit ? fetchMovie(movieId) : Promise.resolve(null)),
    isEdit ? movieId : "new",
  );

  if (isEdit && loading) {
    return (
      <section className="movieFormPage">
        <p>Loading…</p>
      </section>
    );
  }
  if (isEdit && error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <section className="movieFormPage">
        <p>
          {notFound
            ? "This movie does not exist (or was removed)."
            : `Could not load the movie: ${error.message}`}
        </p>
        <p>
          <Link to="/movies">← Back to movies</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="movieFormPage">
      <p>
        <Link to={isEdit ? `/movies/${movieId}` : "/movies"}>← Back</Link>
      </p>
      <h2>{isEdit ? "Edit movie" : "Add movie"}</h2>
      <MovieForm movieId={isEdit ? movieId : undefined} movie={movie} />
    </section>
  );
}

function MovieForm({
  movieId,
  movie,
}: {
  movieId?: string;
  movie: ApiMovieShape | null;
}) {
  const isEdit = movieId !== undefined;
  const navigate = useNavigate();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    const year = String(data.get("year") ?? "");
    const runtime = String(data.get("runtime") ?? "");
    const genre = String(data.get("genre") ?? "");

    // Create: empty → undefined (omit); edit: empty → null (clear).
    const clearValue = (raw: string) =>
      raw === "" ? (isEdit ? null : undefined) : Number(raw);

    if (isEdit) {
      const parsed = movieUpdateSchema.safeParse({
        name,
        year: year === "" ? null : Number(year),
        runtime: runtime === "" ? null : Number(runtime),
        genre: genre === "" ? null : genre,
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
        const updated = await updateMovie(movieId, parsed.data);
        navigate(`/movies/${updated.id}`, { replace: true });
      } catch (err) {
        setServerError(errorMessage(err, "Saving failed"));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const parsed = movieInputSchema.safeParse({
      name,
      year: clearValue(year),
      runtime: clearValue(runtime),
      genre: genre === "" ? undefined : genre,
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
      const created = await addMovie(parsed.data);
      navigate(`/movies/${created.id}`, { replace: true });
    } catch (err) {
      setServerError(errorMessage(err, "Saving failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="movieForm" onSubmit={handleSubmit} noValidate>
      <label>
        Name
        <input
          name="name"
          defaultValue={movie?.name ?? ""}
          autoFocus
          aria-invalid={fieldErrors.name !== undefined}
        />
        {fieldErrors.name && (
          <span className="authError">{fieldErrors.name}</span>
        )}
      </label>
      <label>
        Year
        <input
          name="year"
          type="number"
          defaultValue={movie?.year ?? ""}
          placeholder="e.g. 1999"
          aria-invalid={fieldErrors.year !== undefined}
        />
        {fieldErrors.year && (
          <span className="authError">{fieldErrors.year}</span>
        )}
      </label>
      <label>
        Runtime (minutes)
        <input
          name="runtime"
          type="number"
          defaultValue={movie?.runtime ?? ""}
          placeholder="e.g. 136"
          aria-invalid={fieldErrors.runtime !== undefined}
        />
        {fieldErrors.runtime && (
          <span className="authError">{fieldErrors.runtime}</span>
        )}
      </label>
      <label>
        Genre
        <select
          name="genre"
          defaultValue={movie?.genre ?? ""}
          aria-invalid={fieldErrors.genre !== undefined}
        >
          <option value="">No genre</option>
          {genres.map((genre) => (
            <option key={genre} value={genre}>
              {genreLabel(genre)}
            </option>
          ))}
        </select>
        {fieldErrors.genre && (
          <span className="authError">{fieldErrors.genre}</span>
        )}
      </label>
      {serverError && <p className="authError">{serverError}</p>}
      <button type="submit" className="btn btn-lg" disabled={submitting}>
        {submitting ? "Saving…" : isEdit ? "Save changes" : "Add movie"}
      </button>
    </form>
  );
}

// Local structural type: keeps the inner form independent of which
// wire schema the parent passes (plain vs rated rows both have the
// editable fields).
type ApiMovieShape = {
  name: string;
  year: number | null;
  runtime: number | null;
  genre: string | null;
};
