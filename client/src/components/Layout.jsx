import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">IncidentDesk</Link>
        <nav aria-label="Main">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
          <NavLink to="/services">Services</NavLink>
        </nav>
        <div className="account">
          <span>{user.name} <small>({user.role})</small></span>
          <button type="button" onClick={logout}>Log out</button>
        </div>
      </header>
      <main><Outlet /></main>
    </>
  );
}
