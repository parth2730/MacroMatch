import { Routes, Route, Navigate } from "react-router-dom";
import { displayName, useAuth } from "./context/AuthContext";
import PublicLayout from "./components/PublicLayout";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Foods from "./pages/Foods";

// TEMPORARY: replace with real pages later
function HomePlaceholder() {
  return <p style={{ padding: 40 }}>Home page coming soon.</p>;
}

function DashboardPlaceholder() {
  const { user } = useAuth();
  return (
    <p style={{ padding: 40 }}>
      Hi, <strong>{displayName(user)}</strong>. Dashboard coming soon.
    </p>
  );
}

function ComingSoon({ name }) {
  return <p style={{ padding: 40 }}>{name} coming soon.</p>;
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
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPlaceholder />} />
          <Route path="/foods" element={<Foods />} />
          <Route path="/calculator" element={<ComingSoon name="Meal Calculator" />} />
          <Route path="/progress" element={<ComingSoon name="Progress" />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}