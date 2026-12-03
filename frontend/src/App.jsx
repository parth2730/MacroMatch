import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth, displayName } from "./context/AuthContext";
import PublicLayout from "./components/PublicLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// TEMPORARY: replace with real pages later
function HomePlaceholder() {
  return <p style={{ padding: 40 }}>Home page coming soon.</p>;
}

function DashboardPlaceholder() {
  const { user, logout } = useAuth();
  return (
    <div style={{ padding: 40 }}>
      <p>Hi, <strong>{displayName(user)}</strong>. Dashboard coming soon.</p>
      <button className="btn btn-primary" onClick={logout} style={{ marginTop: 16 }}>
        Logout
      </button>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePlaceholder />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPlaceholder />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}