import { useEffect, useMemo, useRef, useState } from "react";
import { fetchFoods } from "../api/foods";
import { usePantry } from "../context/PantryContext";
import FoodDetailModal from "../components/FoodDetailModal";
import "../styles/foods.css";

const HIGH_PROTEIN_RATIO = 0.12;
const LOW_CALORIE_MAX = 130;
const DIETS = [
  ["all", "All diets"],
  ["vegetarian", "Vegetarian"],
  ["non-vegetarian", "Non-vegetarian"],
  ["vegan", "Vegan"],
];

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const round1 = (n) => Math.round(n * 10) / 10;

export default function Foods() {
  const [foods, setFoods] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [diet, setDiet] = useState("all");
  const [highProtein, setHighProtein] = useState(false);
  const [lowCalorie, setLowCalorie] = useState(false);
  const [selected, setSelected] = useState(null);

  const { has, toggle } = usePantry();
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }

  async function handlePantry(food) {
    setBusyId(food.id);
    try {
      const nowIn = await toggle(food.id);
      showToast(nowIn ? `${food.name} added to pantry.` : `${food.name} removed from pantry.`);
    } catch (err) {
      showToast(err.message || "Could not update your pantry.");
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    fetchFoods()
      .then((data) => {
        setFoods(data);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const categories = useMemo(
    () => [...new Set(foods.map((f) => f.category))].sort(),
    [foods]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods
      .filter((f) => {
        if (q && !f.name.toLowerCase().includes(q)) return false;
        if (category !== "all" && f.category !== category) return false;
        if (diet !== "all" && f.diet !== diet) return false;
        if (highProtein && f.protein / f.servingSize < HIGH_PROTEIN_RATIO) return false;
        if (lowCalorie && f.calories > LOW_CALORIE_MAX) return false;
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [foods, search, category, diet, highProtein, lowCalorie]);

  return (
    <main className="foods-main">
      <div className="foods-header">
        <span className="section-label">FOOD EXPLORER</span>
        <h1>Browse the food database</h1>
        <p className="foods-subtext">
          Every food here comes from MacroMatch's local nutrition database — the same data the
          Meal Calculator's recommendation engine searches through.
        </p>
      </div>

      <section className="filter-panel" aria-label="Food filters">
        <div className="filter-row">
          <div className="filter-field search-field">
            <label htmlFor="food-search">Search foods</label>
            <span className="search-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              id="food-search"
              placeholder="Search by food name…"
              autoComplete="off"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-field category-field">
            <label htmlFor="food-category">Category</label>
            <select id="food-category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{cap(c)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="filter-field">
          <span className="field-label">Diet</span>
          <div className="pill-row">
            {DIETS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`pill${diet === value ? " active" : ""}`}
                onClick={() => setDiet(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-field">
          <span className="field-label">Quick filters</span>
          <div className="pill-row">
            <button
              type="button"
              className={`pill toggle-pill${highProtein ? " active" : ""}`}
              aria-pressed={highProtein}
              onClick={() => setHighProtein((v) => !v)}
            >
              High Protein
            </button>
            <button
              type="button"
              className={`pill toggle-pill${lowCalorie ? " active" : ""}`}
              aria-pressed={lowCalorie}
              onClick={() => setLowCalorie((v) => !v)}
            >
              Low Calorie
            </button>
          </div>
        </div>
      </section>

      <p className="result-count">
        {status === "ready" && `${filtered.length} food${filtered.length === 1 ? "" : "s"}`}
      </p>

      <div className="foods-grid" aria-live="polite">
        {status === "loading" && <div className="foods-status-state">Loading foods…</div>}
        {status === "error" && (
          <div className="foods-status-state error-state">
            Couldn't load the food database. Please try refreshing the page.
          </div>
        )}
        {status === "ready" && filtered.length === 0 && (
          <div className="foods-empty-state">
            <div className="state-icon">🔍</div>
            <h3>No foods match those filters</h3>
            <p>Try clearing a filter, such as the category or diet selection, to see more results.</p>
          </div>
        )}
        {status === "ready" &&
          filtered.map((food) => (
            <article className="food-card" key={food.id}>
              <div className="food-card-top">
                <h3>{food.name}</h3>
                <span className={`db-diet-tag ${food.diet}`}>{cap(food.diet)}</span>
              </div>
              <p className="food-card-meta">
                {cap(food.category)} · per {food.servingSize}{food.unit}
              </p>
              <div className="food-macro-strip">
                <div className="food-macro-cell cal"><strong>{Math.round(food.calories)}</strong><span>KCAL</span></div>
                <div className="food-macro-cell protein"><strong>{round1(food.protein)}g</strong><span>PROTEIN</span></div>
                <div className="food-macro-cell carbs"><strong>{round1(food.carbs)}g</strong><span>CARBS</span></div>
                <div className="food-macro-cell fat"><strong>{round1(food.fat)}g</strong><span>FAT</span></div>
              </div>
              <div className="food-card-actions">
                <button
                  type="button"
                  className={`btn btn-secondary pantry-add-btn${has(food.id) ? " in-pantry" : ""}`}
                  disabled={busyId === food.id}
                  aria-pressed={has(food.id)}
                  onClick={() => handlePantry(food)}
                >
                  {has(food.id) ? "✓ In pantry" : "Add to Available"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelected(food)}
                  aria-label={`View details for ${food.name}`}
                >
                  Details
                </button>
              </div>
            </article>
          ))}
      </div>

      <FoodDetailModal food={selected} onClose={() => setSelected(null)} />

      <div className={`mm-toast${toast ? " visible" : ""}`}>{toast}</div>
    </main>
  );
}