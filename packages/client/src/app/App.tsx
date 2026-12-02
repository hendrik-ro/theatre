import { createHashRouter, RouterProvider } from "react-router-dom";
import ErrorElement from "../components/ErrorElement";

const Layout = () => {
  return (
    <div className="app">
      <h1>Theatre</h1>
    </div>
  );
};

export function App() {
  const router = createHashRouter([
    {
      path: "/",
      element: <Layout />,
      errorElement: <ErrorElement />,
      children: [],
    },
  ]);
  return <RouterProvider router={router} />;
}

export default App;
