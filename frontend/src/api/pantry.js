import { api } from "./api";

const toIds = (data) => (Array.isArray(data?.foodIds) ? data.foodIds.map(String) : []);

export async function fetchPantry() {
  return toIds(await api.get("/pantry"));
}

export async function togglePantry(foodId) {
  return toIds(await api.post(`/pantry/${encodeURIComponent(foodId)}/toggle`));
}