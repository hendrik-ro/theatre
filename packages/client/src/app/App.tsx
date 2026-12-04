import {
  Link,
  Outlet,
  createHashRouter,
  RouterProvider,
} from "react-router-dom";
import ErrorElement from "../components/ErrorElement";
import Statistics from "../features/statistics/Statistics";

const Layout = () => {
  return (
    <div className="app">
      <nav className="appNav">
        <Link to="/">Theatre</Link>
        <Link to="/statistics">Statistics</Link>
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
      children: [{ path: "statistics", element: <Statistics /> }],
    },
  ]);
  return <RouterProvider router={router} />;
}

export default App;
