import { Link, useNavigate } from "react-router-dom";

export default function PublicNavbar() {
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <Link to="/" className="logo">
        <span className="logo-mark">M</span>
        <span>MacroMatch</span>
      </Link>

      <nav className="nav-links">
        <Link to="/#how-it-works">How it works</Link>
        <Link to="/#features">Features</Link>
      </nav>

      <div className="nav-actions">
        <button className="btn btn-login" onClick={() => navigate("/login")}>
          Login
        </button>
        <button className="btn btn-primary" onClick={() => navigate("/signup")}>
          Get Started
        </button>
      </div>
    </header>
  );
}