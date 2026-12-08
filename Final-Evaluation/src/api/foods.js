import { api } from "./api";

export async function fetchFoods() {
  const data = await api.get("/foods");
  const list = Array.isArray(data) ? data : data?.foods || [];
  return list.map((f) => ({ ...f, id: f.id || f._id }));
}