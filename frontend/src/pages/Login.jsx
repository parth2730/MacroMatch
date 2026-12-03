import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function isValidEmail(email) {
  return email.includes("@") && email.includes(".");
}

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const cleanEmail = email.trim();

    setMessage("");
    setIsSuccess(false);

    if (cleanEmail === "") return setMessage("Please enter your email.");
    if (!isValidEmail(cleanEmail)) return setMessage("Please enter a valid email address.");
    if (password === "") return setMessage("Please enter your password.");

    setSubmitting(true);
    try {
      await login(cleanEmail, password);
      setMessage("Login successful! Redirecting...");
      setIsSuccess(true);
      setTimeout(() => navigate("/dashboard"), 500);
    } catch (err) {
      setMessage(err.message || "Login failed. Please try again.");
      setIsSuccess(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-section" id="login-section">
      <div className="auth-box">
        <div className="auth-heading">
          <span className="section-label">WELCOME BACK</span>
          <h2>
            Login to <span>MacroMatch.</span>
          </h2>
          <p>Continue planning meals that fit your nutrition goals.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              type="email"
              id="login-email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              type="password"
              id="login-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <p className={`form-message ${isSuccess ? "success-message" : ""}`}>{message}</p>

          <button type="submit" className="btn btn-primary auth-button" disabled={submitting}>
            Login
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?{" "}
          <button type="button" onClick={() => navigate("/signup")}>
            Create account
          </button>
        </p>

        <button type="button" className="back-button" onClick={() => navigate("/")}>
          ← Back to home
        </button>
      </div>
    </section>
  );
}