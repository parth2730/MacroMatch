import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { fetchPantry, togglePantry } from "../api/pantry";

const PantryContext = createContext(null);

export function PantryProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState([]);

  useEffect(() => {
    if (!user) {
      setIds([]);
      return;
    }
    fetchPantry()
      .then(setIds)
      .catch((err) => console.warn("Could not load pantry.", err));
  }, [user]);

  const has = useCallback((id) => ids.includes(String(id)), [ids]);

  const toggle = useCallback(async (id) => {
    const next = await togglePantry(id);
    setIds(next);
    return next.includes(String(id));
  }, []);

  return (
    <PantryContext.Provider value={{ ids, has, toggle }}>
      {children}
    </PantryContext.Provider>
  );
}

export function usePantry() {
  const ctx = useContext(PantryContext);
  if (!ctx) throw new Error("usePantry must be used inside <PantryProvider>");
  return ctx;
}