import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth, displayName } from "../context/AuthContext";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <>
      <header className="navbar">
        <Link to="/" className="logo">
          <span className="logo-mark">M</span>
          <span>MacroMatch</span>
        </Link>
        <nav className="nav-links">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/calculator">Meal Calculator</NavLink>
          <NavLink to="/foods">Food Explorer</NavLink>
          <NavLink to="/progress">Progress</NavLink>
        </nav>
        <div className="nav-actions">
          <span className="nav-user">{displayName(user)}</span>
          <button className="btn btn-secondary" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <Outlet />

      <footer className="footer">
        <div className="logo">
          <span className="logo-mark">M</span>
          <span>MacroMatch</span>
        </div>
        <p>Reverse your macros. Build your meal.</p>
      </footer>
    </>
  );
}