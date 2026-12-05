import { api } from "./api";

export const DEFAULT_GOAL = { calories: 2200, protein: 150, carbs: 220, fat: 65 };

export async function getGoal() {
  try {
    const data = await api.get("/goal");
    return { ...DEFAULT_GOAL, ...(data?.goal || {}) };
  } catch (err) {
    console.warn("Could not load daily goal.", err);
    return { ...DEFAULT_GOAL };
  }
}

export async function saveGoal(goal) {
  await api.put("/goal", goal);
}

export function fetchRecommendations(payload) {
  return api.post("/recommendations", payload);
}