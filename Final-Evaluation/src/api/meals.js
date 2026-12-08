import { api } from "./api";

export function todayString() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export async function getSavedMeals() {
  const data = await api.get("/meals/saved");
  return Array.isArray(data?.meals) ? data.meals : [];
}

export async function removeSavedMeal(savedId) {
  await api.del(`/meals/saved/${encodeURIComponent(savedId)}`);
}

export async function getTodayLog() {
  const data = await api.get(`/meals/log?date=${todayString()}`);
  return Array.isArray(data?.log) ? data.log : [];
}

export async function removeFromLog(logId) {
  await api.del(`/meals/log/${encodeURIComponent(logId)}?date=${todayString()}`);
}

export async function getTodayTotals() {
  const data = await api.get("/meals/log/totals");
  return data?.totals || { calories: 0, protein: 0, carbs: 0, fat: 0 };
}

export async function saveMeal(meal) {
  const data = await api.post("/meals/saved", meal);
  return {
    added: !!data?.added,
    meals: Array.isArray(data?.meals) ? data.meals : [],
  };
}

export async function addToTodayLog(meal) {
  await api.post("/meals/log", meal);
}

export async function getFullLog() {
  const data = await api.get("/meals/log");
  return Array.isArray(data?.log) ? data.log : [];
}
