import { useEffect } from "react";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const round1 = (n) => Math.round(n * 10) / 10;

export default function FoodDetailModal({ food, onClose }) {
  useEffect(() => {
    if (!food) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [food, onClose]);

  if (!food) return null;

  const rows = [
    ["Calories", `${Math.round(food.calories)} kcal`],
    ["Protein", `${round1(food.protein)} g`],
    ["Carbohydrates", `${round1(food.carbs)} g`],
    ["Fat", `${round1(food.fat)} g`],
    ["Best for", (food.mealTypes || []).map(cap).join(", ")],
  ];

  return (
    <div
      className="mm-modal-overlay visible"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="mm-modal" role="dialog" aria-modal="true" aria-labelledby="food-detail-title">
        <div className="mm-modal-header">
          <div>
            <h3 id="food-detail-title">{food.name}</h3>
            <p className="food-detail-meta">
              {cap(food.category)} · per {food.servingSize}{food.unit} · {cap(food.diet)}
            </p>
          </div>
          <button className="mm-modal-close" onClick={onClose} aria-label="Close details" autoFocus>
            ✕
          </button>
        </div>
        <div className="mm-modal-body">
          <div className="food-detail-list">
            {rows.map(([label, value]) => (
              <div className="food-detail-row" key={label}>
                <span>{label}</span>
                <span>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}