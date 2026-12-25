import { Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout.jsx";
import { ErrorMessage, Loading } from "./components/ui.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { AuthPage } from "./pages/AuthPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { IncidentPage } from "./pages/IncidentPage.jsx";
import { IncidentsPage } from "./pages/IncidentsPage.jsx";
import { NewIncidentPage } from "./pages/NewIncidentPage.jsx";
import { ServicesPage } from "./pages/ServicesPage.jsx";

function Guard({ when, redirectTo }) {
  return when ? <Outlet /> : <Navigate to={redirectTo} replace />;
}

export function App() {
  const { user, loading, error } = useAuth();
  if (loading) return <main><Loading /></main>;
  if (error) return <main><ErrorMessage error={error} onRetry={() => window.location.reload()} /></main>;

  return (
    <Routes>
      <Route element={<Guard when={!user} redirectTo="/" />}>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      </Route>
      <Route element={<Guard when={user} redirectTo="/login" />}>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/incidents/new" element={<NewIncidentPage />} />
          <Route path="/incidents/:id" element={<IncidentPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="*" element={<p className="panel empty">Page not found. <Link to="/">Go to the dashboard</Link></p>} />
        </Route>
      </Route>
    </Routes>
  );
}
