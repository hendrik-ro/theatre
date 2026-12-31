import {
  isRouteErrorResponse,
  useNavigate,
  useRouteError,
} from "react-router-dom";

const MESSAGES: Record<number, { title: string; text: string }> = {
  401: {
    title: "Login required",
    text: "You need to be logged in to view this page.",
  },
  403: {
    title: "No access",
    text: "You do not have permission to view this page",
  },
  404: {
    title: "Page Not Found",
    text: "The page you were looking for does not exist.",
  },
};

export default function ErrorElement() {
  const error = useRouteError();
  const navigate = useNavigate();
  const status = isRouteErrorResponse(error) ? error.status : 404;
  const info = MESSAGES[status] ?? {
    title: "Something went wrong",
    text: "An unexpected error occured.",
  };

  return (
    <div className="errorPage">
      <h1>THEATRE</h1>
      <h2>
        {status} - {info.title}
      </h2>
      <p>{info.text}</p>
      <div>
        <button className="btn" onClick={() => navigate("/")}>
          Back Home
        </button>
      </div>
    </div>
  );
}
