import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, displayName } from "../context/AuthContext";
import { fetchFoods } from "../api/foods";
import {
  getSavedMeals,
  removeSavedMeal,
  getTodayLog,
  removeFromLog,
  getTodayTotals,
} from "../api/meals";
import "../styles/dashboard.css";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const round1 = (n) => Math.round(n * 10) / 10;

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [totals, setTotals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [todayLog, setTodayLog] = useState([]);
  const [saved, setSaved] = useState([]);
  const [savedError, setSavedError] = useState(false);

  const [savedOpen, setSavedOpen] = useState(false);
  const [dbOpen, setDbOpen] = useState(false);
  const [foods, setFoods] = useState([]);

  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }

  const loadToday = useCallback(async () => {
    try {
      const [t, log] = await Promise.all([getTodayTotals(), getTodayLog()]);
      setTotals(t);
      setTodayLog(log);
    } catch (err) {
      showToast(err.message || "Could not load today's summary.");
    }
  }, []);

  const loadSaved = useCallback(async () => {
    try {
      setSaved(await getSavedMeals());
      setSavedError(false);
    } catch {
      setSavedError(true);
    }
  }, []);

  useEffect(() => {
    loadToday();
    loadSaved();
  }, [loadToday, loadSaved]);

  async function handleRemoveLog(logId) {
    try {
      await removeFromLog(logId);
      await loadToday();
      showToast("Removed from today's log.");
    } catch (err) {
      showToast(err.message || "Could not remove the meal.");
    }
  }

  async function handleRemoveSaved(savedId) {
    try {
      await removeSavedMeal(savedId);
      await loadSaved();
      showToast("Removed from saved meals.");
    } catch (err) {
      showToast(err.message || "Could not remove the saved meal.");
    }
  }

  async function openDatabase() {
    setDbOpen(true);
    if (foods.length) return;
    try {
      setFoods(await fetchFoods());
    } catch (err) {
      showToast(err.message || "Could not load the food database.");
    }
  }

  const savedText = savedError
    ? "Could not load saved meals."
    : saved.length === 0
    ? "No meals saved yet."
    : `${saved.length} meal${saved.length === 1 ? "" : "s"} saved.`;

  const dateText = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <main className="dashboard-main">
      <section className="dashboard-hero">
        <div>
          <span className="section-label">DASHBOARD</span>
          <h1>Welcome back, {displayName(user)}.</h1>
          <p className="dashboard-subtext">
            Here's where your nutrition targets meet real meals.
          </p>
        </div>
      </section>

      <section className="today-summary">
        <div className="summary-heading">
          <h2>Today's log</h2>
          <span className="light-text">{dateText}</span>
        </div>
        <div className="summary-grid">
          <div className="summary-card">
            <span className="small-label">Calories logged</span>
            <strong>{Math.round(totals.calories)}</strong>
            <small>kcal</small>
          </div>
          <div className="summary-card">
            <span className="small-label">Protein</span>
            <strong>{round1(totals.protein)}</strong>
            <small>g</small>
          </div>
          <div className="summary-card">
            <span className="small-label">Carbs</span>
            <strong>{round1(totals.carbs)}</strong>
            <small>g</small>
          </div>
          <div className="summary-card">
            <span className="small-label">Fat</span>
            <strong>{round1(totals.fat)}</strong>
            <small>g</small>
          </div>
        </div>
        {todayLog.length === 0 && (
          <p className="empty-log-note">
            Nothing logged yet today — generate a meal and add it to your log.
          </p>
        )}
      </section>

      <section className="feature-cards">
        <div
          className="feature-card-large"
          onClick={(e) => {
            if (e.target.closest("button")) return;
            navigate("/calculator");
          }}
        >
          <div className="feature-icon">🍽</div>
          <div>
            <h3>Meal Calculator</h3>
            <p>Find the best meal according to your calorie and macro targets.</p>
          </div>
          <button className="btn btn-primary btn-large" onClick={() => navigate("/calculator")}>
            Open Calculator →
          </button>
        </div>

        <div className="feature-card-small">
          <div className="feature-icon">📖</div>
          <h3>Food Database</h3>
          <p>Browse every food available to the recommendation engine.</p>
          <button className="btn btn-secondary" onClick={openDatabase}>
            Browse database
          </button>
        </div>

        <div className="feature-card-small">
          <div className="feature-icon">♡</div>
          <h3>Saved Meals</h3>
          <p>{savedText}</p>
          <button className="btn btn-secondary" onClick={() => setSavedOpen(true)}>
            View saved meals
          </button>
        </div>
      </section>

      {todayLog.length > 0 && (
        <section className="today-log-list-section">
          <h2>Meals logged today</h2>
          <div className="today-log-list">
            {[...todayLog].reverse().map((entry) => (
              <div className="today-log-item" key={entry.logId}>
                <div>
                  <div className="log-item-name">{entry.name}</div>
                  <div className="log-item-meta">
                    {cap(entry.mealType || "")} · {entry.itemCount} items
                  </div>
                </div>
                <div className="log-item-right">
                  <div className="log-item-macros">
                    {Math.round(entry.totals.calories)} Cal · {round1(entry.totals.protein)}g P ·{" "}
                    {round1(entry.totals.carbs)}g C · {round1(entry.totals.fat)}g F
                  </div>
                  <button
                    type="button"
                    className="log-item-delete-btn"
                    aria-label={`Remove ${entry.name} from today's log`}
                    onClick={() => handleRemoveLog(entry.logId)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Food database modal */}
      {dbOpen && (
        <div
          className="mm-modal-overlay visible"
          onClick={(e) => e.target === e.currentTarget && setDbOpen(false)}
        >
          <div className="mm-modal">
            <div className="mm-modal-header">
              <div>
                <h3>Food database</h3>
                <p>
                  {foods.length
                    ? `${foods.length} foods available to the recommendation engine.`
                    : "Everything the recommendation engine can search."}
                </p>
              </div>
              <button className="mm-modal-close" onClick={() => setDbOpen(false)}>✕</button>
            </div>
            <div className="mm-modal-body">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Name</th><th>Category</th><th>Diet</th><th>Meal types</th>
                    <th>Serving</th><th>Cal</th><th>Protein</th><th>Carbs</th><th>Fat</th>
                  </tr>
                </thead>
                <tbody>
                  {foods.map((f) => (
                    <tr key={f.id}>
                      <td>{f.name}</td>
                      <td>{f.category}</td>
                      <td><span className={`db-diet-tag ${f.diet}`}>{cap(f.diet)}</span></td>
                      <td>{(f.mealTypes || []).map(cap).join(", ")}</td>
                      <td>{f.servingSize} {f.unit}</td>
                      <td>{f.calories}</td>
                      <td>{f.protein}g</td>
                      <td>{f.carbs}g</td>
                      <td>{f.fat}g</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Saved meals modal */}
      {savedOpen && (
        <div
          className="mm-modal-overlay visible"
          onClick={(e) => e.target === e.currentTarget && setSavedOpen(false)}
        >
          <div className="mm-modal">
            <div className="mm-modal-header">
              <div>
                <h3>Saved meals</h3>
                <p>Meals you've bookmarked from the calculator.</p>
              </div>
              <button className="mm-modal-close" onClick={() => setSavedOpen(false)}>✕</button>
            </div>
            <div className="mm-modal-body">
              {savedError && <p className="empty-state-text">Could not load saved meals.</p>}
              {!savedError && saved.length === 0 && (
                <p className="empty-state-text">
                  You haven't saved any meals yet. Generate a meal in the calculator and hit "Save Meal".
                </p>
              )}
              {saved.map((meal) => (
                <div className="saved-meal-row" key={meal.savedId}>
                  <div>
                    <div className="saved-meal-name">{meal.name}</div>
                    <div className="saved-meal-meta">
                      {cap(meal.mealType || "")} · {meal.itemCount} items ·{" "}
                      {Math.round(meal.totals.calories)} Cal · {round1(meal.totals.protein)}g protein
                    </div>
                  </div>
                  <button
                    type="button"
                    className="log-item-delete-btn"
                    aria-label={`Unsave ${meal.name}`}
                    onClick={() => handleRemoveSaved(meal.savedId)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={`mm-toast${toast ? " visible" : ""}`}>{toast}</div>
    </main>
  );
}