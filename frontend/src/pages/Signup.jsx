import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function isValidEmail(email) {
  return email.includes("@") && email.includes(".");
}

function validatePassword(password) {
  if (password === "") return "Please create a password.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(password)) return "Password must contain at least one alphabet.";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number.";
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password))
    return "Password must contain at least one special character.";
  return "";
}

export default function Signup() {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();
    const { password, confirm } = form;

    setMessage("");
    setIsSuccess(false);

    if (name === "") return setMessage("Please enter your name.");
    if (email === "") return setMessage("Please enter your email.");
    if (!isValidEmail(email)) return setMessage("Please enter a valid email address.");

    const passwordError = validatePassword(password);
    if (passwordError) return setMessage(passwordError);

    if (confirm === "") return setMessage("Please confirm your password.");
    if (password !== confirm) return setMessage("Passwords do not match.");

    setSubmitting(true);
    try {
      await signup(name, email, password);
      setMessage("Account created! Redirecting to login...");
      setIsSuccess(true);
      setTimeout(() => navigate("/login"), 900);
    } catch (err) {
      setMessage(err.message || "Could not create your account. Please try again.");
      setIsSuccess(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-section" id="signup-section">
      <div className="auth-box">
        <div className="auth-heading">
          <span className="section-label">GET STARTED</span>
          <h2>
            Create your <span>account.</span>
          </h2>
          <p>Start building meals around your personal nutrition goals.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="signup-name">Name</label>
            <input
              type="text"
              id="signup-name"
              placeholder="Enter your name"
              value={form.name}
              onChange={update("name")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="signup-email">Email</label>
            <input
              type="email"
              id="signup-email"
              placeholder="Enter your email"
              value={form.email}
              onChange={update("email")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="signup-password">Password</label>
            <input
              type="password"
              id="signup-password"
              placeholder="Create a password"
              value={form.password}
              onChange={update("password")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="signup-confirm-password">Confirm password</label>
            <input
              type="password"
              id="signup-confirm-password"
              placeholder="Enter password again"
              value={form.confirm}
              onChange={update("confirm")}
            />
          </div>

          <p className={`form-message ${isSuccess ? "success-message" : ""}`}>{message}</p>

          <button type="submit" className="btn btn-primary auth-button" disabled={submitting}>
            Create account
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <button type="button" onClick={() => navigate("/login")}>
            Login
          </button>
        </p>

        <button type="button" className="back-button" onClick={() => navigate("/")}>
          ← Back to home
        </button>
      </div>
    </section>
  );
}