import { useCallback, useEffect, useRef, useState } from "react";
import { fetchFoods } from "../api/foods";
import { usePantry } from "../context/PantryContext";
import { getTodayTotals, getSavedMeals, saveMeal, addToTodayLog } from "../api/meals";
import { DEFAULT_GOAL, getGoal, saveGoal, fetchRecommendations } from "../api/calculator";
import "../styles/calculator.css";

const TOLERANCE_PERCENT = 8;
const MEAL_TYPES = [
  ["breakfast", "Breakfast"],
  ["lunch", "Lunch"],
  ["dinner", "Dinner"],
  ["snack", "Snack"],
];
const DIETS = [
  ["vegetarian", "Vegetarian"],
  ["non-vegetarian", "Non Vegetarian"],
  ["vegan", "Vegan"],
];
const RANK_META = [
  { badge: "🥇", label: "BEST MATCH", cardClass: "best-match" },
  { badge: "🥈", label: "OPTION 2", cardClass: "" },
  { badge: "🥉", label: "OPTION 3", cardClass: "" },
  { badge: "🏅", label: "OPTION 4", cardClass: "" },
  { badge: "🏅", label: "OPTION 5", cardClass: "" },
];

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const round1 = (n) => Math.round(n * 10) / 10;
const formatQty = (item) =>
  item.unit === "piece"
    ? `${item.quantity} ${item.quantity === 1 ? "piece" : "pieces"}`
    : `${item.quantity} ${item.unit}`;

export default function Calculator() {
  const { ids: pantryIds, has, toggle } = usePantry();

  const [remaining, setRemaining] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [inputs, setInputs] = useState({ calories: "", protein: "", carbs: "", fat: "" });
  const [mealType, setMealType] = useState("lunch");
  const [diet, setDiet] = useState("vegetarian");
  const [maxItems, setMaxItems] = useState(3);
  const [useWhatIHave, setUseWhatIHave] = useState(false);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);

  const [results, setResults] = useState(null); // null = empty state
  const [savedMeals, setSavedMeals] = useState([]);
  const [loggedIdx, setLoggedIdx] = useState([]);

  const [goalOpen, setGoalOpen] = useState(false);
  const [goalForm, setGoalForm] = useState({ calories: "", protein: "", carbs: "", fat: "" });

  const [dbOpen, setDbOpen] = useState(false);
  const [dbSubtitle, setDbSubtitle] = useState("");
  const [foods, setFoods] = useState([]);

  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }

  const loadRemaining = useCallback(async () => {
    const goal = await getGoal();
    let logged = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    try {
      logged = await getTodayTotals();
    } catch (err) {
      console.warn("Could not load today's totals.", err);
    }
    const next = {
      calories: Math.max(0, Math.round(goal.calories - logged.calories)),
      protein: Math.max(0, round1(goal.protein - logged.protein)),
      carbs: Math.max(0, round1(goal.carbs - logged.carbs)),
      fat: Math.max(0, round1(goal.fat - logged.fat)),
    };
    setRemaining(next);
    return next;
  }, []);

  useEffect(() => {
    loadRemaining().then((r) =>
      setInputs({
        calories: String(Math.round(r.calories / 4)),
        protein: String(Math.round(r.protein / 4)),
        carbs: String(Math.round(r.carbs / 4)),
        fat: String(Math.round(r.fat / 4)),
      })
    );
  }, [loadRemaining]);

  async function toggleGoalEditor() {
    const goal = await getGoal();
    setGoalForm({
      calories: String(goal.calories),
      protein: String(goal.protein),
      carbs: String(goal.carbs),
      fat: String(goal.fat),
    });
    setGoalOpen((v) => !v);
  }

  async function handleSaveGoal() {
    const goal = {
      calories: parseFloat(goalForm.calories) || DEFAULT_GOAL.calories,
      protein: parseFloat(goalForm.protein) || DEFAULT_GOAL.protein,
      carbs: parseFloat(goalForm.carbs) || DEFAULT_GOAL.carbs,
      fat: parseFloat(goalForm.fat) || DEFAULT_GOAL.fat,
    };
    try {
      await saveGoal(goal);
      await loadRemaining();
      setGoalOpen(false);
      showToast("Daily goal updated.");
    } catch (err) {
      showToast(err.message || "Could not update the daily goal.");
    }
  }

  function validate() {
    const values = {};
    for (const key of ["calories", "protein", "carbs", "fat"]) {
      const raw = String(inputs[key]).trim();
      const v = parseFloat(raw);
      if (raw === "" || isNaN(v)) return { message: `Please enter a value for ${key}.` };
      if (v < 0) return { message: "Nutrition targets can't be negative." };
      if (v > 5000)
        return { message: `That ${key} target looks unrealistically high. Try a smaller number.` };
      values[key] = v;
    }
    if (values.calories === 0 && (values.protein > 0 || values.carbs > 0 || values.fat > 0)) {
      return { message: "Calories can't be 0 if you have macro targets." };
    }
    return { values };
  }

  async function handleGenerate() {
    setError("");
    const check = validate();
    if (check.message) {
      setError(check.message);
      return;
    }

    setGenerating(true);
    let result = null;
    try {
      result = await fetchRecommendations({
        ...check.values,
        mealType,
        diet,
        maxItems,
        useWhatIHave,
      });
    } catch (err) {
      console.error("Recommendation request failed:", err);
      setResults(null);
      setError(err.message || "Something went wrong generating meals. Please try again.");
      setGenerating(false);
      return;
    }
    setGenerating(false);

    if (!result?.recommendations?.length) {
      setResults(null);
      if (result?.reason === "empty-pantry") {
        setError('Your pantry list is empty. Add items via "Manage pantry list" or turn off "Use What I Have".');
      } else if (result?.reason === "no-foods") {
        setError("No foods in the database match this diet and meal type yet.");
      } else {
        setError("No meals matched — try a different diet, meal type, or allow more items.");
      }
      return;
    }

    try {
      setSavedMeals(await getSavedMeals());
    } catch (err) {
      console.warn("Could not load saved meals.", err);
    }
    setLoggedIdx([]);
    setResults(result.recommendations);
  }

  async function handleSave(meal) {
    try {
      const res = await saveMeal(meal);
      setSavedMeals(res.meals.length ? res.meals : [...savedMeals, meal]);
      showToast(res.added ? "Meal saved." : "Already saved.");
    } catch (err) {
      showToast(err.message || "Could not save the meal.");
    }
  }

  async function handleLog(meal, index) {
    try {
      await addToTodayLog(meal);
      setLoggedIdx((prev) => [...prev, index]);
      await loadRemaining();
      showToast("Added to today's log.");
    } catch (err) {
      showToast(err.message || "Could not add the meal to your log.");
    }
  }

  async function openDatabase(forPantry) {
    setDbSubtitle(
      forPantry
        ? 'Tick "Pantry" next to any food you have at home, then enable "Use What I Have".'
        : "Everything the recommendation engine can search."
    );
    setDbOpen(true);
    if (foods.length) return;
    try {
      const list = await fetchFoods();
      setFoods(list);
      if (!forPantry) setDbSubtitle(`${list.length} foods available to the recommendation engine.`);
    } catch (err) {
      showToast(err.message || "Could not load the food database.");
    }
  }

  async function handlePantryToggle(id) {
    try {
      const nowIn = await toggle(id);
      showToast(nowIn ? "Added to pantry." : "Removed from pantry.");
    } catch (err) {
      showToast(err.message || "Could not update pantry.");
    }
  }

  function handlePantryCheckbox(e) {
    const checked = e.target.checked;
    setUseWhatIHave(checked);
    if (checked && pantryIds.length === 0) {
      showToast("Your pantry is empty — manage it below to use this option.");
    }
  }

  const isSaved = (meal) => savedMeals.some((m) => m.signature === meal.signature);
  const setInput = (key) => (e) => setInputs((p) => ({ ...p, [key]: e.target.value }));
  const setGoalField = (key) => (e) => setGoalForm((p) => ({ ...p, [key]: e.target.value }));

  return (
    <main className="calc-main">
      <div className="calc-grid">
        <section className="calc-panel">
          <div className="target-header">
            <h2>Your remaining target today</h2>
            <button className="edit-goal-btn" onClick={toggleGoalEditor}>Edit goal</button>
          </div>

          <div className="target-summary">
            <div className="target-box"><span>Calories</span><strong>{remaining.calories} kcal</strong></div>
            <div className="target-box"><span>Protein</span><strong>{remaining.protein} g</strong></div>
            <div className="target-box"><span>Carbs</span><strong>{remaining.carbs} g</strong></div>
            <div className="target-box"><span>Fat</span><strong>{remaining.fat} g</strong></div>
          </div>

          {goalOpen && (
            <div className="goal-editor">
              <div className="input-grid">
                {[
                  ["calories", "Daily calories (kcal)"],
                  ["protein", "Daily protein (g)"],
                  ["carbs", "Daily carbs (g)"],
                  ["fat", "Daily fat (g)"],
                ].map(([key, label]) => (
                  <div className="input-group" key={key}>
                    <label htmlFor={`goal-${key}`}>{label}</label>
                    <input
                      type="number"
                      id={`goal-${key}`}
                      min="0"
                      value={goalForm[key]}
                      onChange={setGoalField(key)}
                    />
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" onClick={handleSaveGoal}>Save goal</button>
            </div>
          )}

          <div className="input-grid">
            {[
              ["calories", "Calories (kcal)", "e.g. 414"],
              ["protein", "Protein (g)", "e.g. 28"],
              ["carbs", "Carbs (g)", "e.g. 46"],
              ["fat", "Fat (g)", "e.g. 13"],
            ].map(([key, label, ph]) => (
              <div className="input-group" key={key}>
                <label htmlFor={`input-${key}`}>{label}</label>
                <input
                  type="number"
                  id={`input-${key}`}
                  placeholder={ph}
                  min="0"
                  value={inputs[key]}
                  onChange={setInput(key)}
                />
              </div>
            ))}
          </div>

          <p className="field-error">{error}</p>

          <div className="selector-group">
            <span className="field-label">Meal type</span>
            <div className="pill-row">
              {MEAL_TYPES.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`pill${mealType === value ? " active" : ""}`}
                  onClick={() => setMealType(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="selector-group">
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
            <p className="diet-hint">
              Vegetarian also includes vegan-friendly foods. Vegan shows vegan-only options.
            </p>
          </div>

          <div className="selector-group">
            <span className="field-label">
              Maximum food items: <strong>{maxItems}</strong>
            </span>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={maxItems}
              onChange={(e) => setMaxItems(parseInt(e.target.value, 10))}
            />
          </div>

          <p className="tolerance-note">
            Tolerance band: ±<span>{TOLERANCE_PERCENT}</span>% (edit in your goal)
          </p>

          <label className="pantry-card" htmlFor="use-pantry-checkbox">
            <div className="pantry-card-top">
              <input
                type="checkbox"
                id="use-pantry-checkbox"
                checked={useWhatIHave}
                onChange={handlePantryCheckbox}
              />
              <span>Use What I Have</span>
            </div>
            <p>Restrict the search to ingredients you already have at home.</p>
            <button
              type="button"
              className="pantry-manage-btn"
              onClick={(e) => {
                e.preventDefault();
                openDatabase(true);
              }}
            >
              Manage pantry list
            </button>
          </label>

          <button
            className="btn btn-primary btn-large btn-block generate-btn"
            onClick={handleGenerate}
            disabled={generating}
          >
            <span className="generate-icon">✦</span> {generating ? "Generating…" : "Generate Best Meal"}
          </button>
        </section>

        <section className="calc-results">
          {!results ? (
            <div className="state empty-state">
              <div className="state-icon">🍽</div>
              <h3>Ready when you are</h3>
              <p>
                Set your target on the left and hit Generate Best Meal. The engine compares
                available food combinations and shows the top ranked matches.
              </p>
              <button className="btn btn-secondary" onClick={() => openDatabase(false)}>
                Browse the food database
              </button>
            </div>
          ) : (
            <div className="results-list">
              {results.map((meal, index) => {
                const rank = RANK_META[index] || {
                  badge: "🏅",
                  label: `OPTION ${index + 1}`,
                  cardClass: "",
                };
                const saved = isSaved(meal);
                const logged = loggedIdx.includes(index);
                return (
                  <div className={`result-card ${rank.cardClass}`} key={index}>
                    <div className="result-card-header">
                      <span className="rank-label">{rank.badge} {rank.label}</span>
                      <span className={meal.withinTolerance ? "tolerance-badge" : "tolerance-badge outside"}>
                        {meal.withinTolerance ? "Within tolerance" : "Closest match"}
                      </span>
                    </div>
                    <div className="result-card-body">
                      <div className="result-card-title-row">
                        <div>
                          <h3>{meal.name}</h3>
                          <div className="meta">
                            {cap(meal.mealType)} · {meal.itemCount} Items · {meal.dietLabel}
                          </div>
                        </div>
                        <div className="match-score">
                          <strong>{meal.matchScore}%</strong>
                          <span>Match score</span>
                        </div>
                      </div>
                      <div className="item-list">
                        {meal.items.map((item, i) => (
                          <div className="item-row" key={i}>
                            <span>{item.name}</span>
                            <span className="item-qty">{formatQty(item)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="macro-totals">
                        <div className="macro-total-box cal"><strong>{Math.round(meal.totals.calories)}</strong><span>Cal</span></div>
                        <div className="macro-total-box protein"><strong>{round1(meal.totals.protein)}g</strong><span>Protein</span></div>
                        <div className="macro-total-box carbs"><strong>{round1(meal.totals.carbs)}g</strong><span>Carbs</span></div>
                        <div className="macro-total-box fat"><strong>{round1(meal.totals.fat)}g</strong><span>Fat</span></div>
                      </div>
                      <div className="result-card-actions">
                        <button
                          className={`btn btn-secondary save-meal-btn${saved ? " saved" : ""}`}
                          onClick={() => handleSave(meal)}
                        >
                          {saved ? "♥ Saved" : "♡ Save Meal"}
                        </button>
                        <button
                          className={`btn btn-primary add-log-btn${logged ? " added" : ""}`}
                          disabled={logged}
                          onClick={() => handleLog(meal, index)}
                        >
                          {logged ? "✓ Added to Log" : "+ Add to Today's Log"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {dbOpen && (
        <div
          className="mm-modal-overlay visible"
          onClick={(e) => e.target === e.currentTarget && setDbOpen(false)}
        >
          <div className="mm-modal">
            <div className="mm-modal-header">
              <div>
                <h3>Food database</h3>
                <p>{dbSubtitle}</p>
              </div>
              <button className="mm-modal-close" onClick={() => setDbOpen(false)}>✕</button>
            </div>
            <div className="mm-modal-body">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Name</th><th>Category</th><th>Diet</th><th>Meal types</th><th>Serving</th>
                    <th>Cal</th><th>Protein</th><th>Carbs</th><th>Fat</th><th>Pantry</th>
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
                      <td>
                        <input
                          type="checkbox"
                          className="pantry-toggle"
                          checked={has(f.id)}
                          onChange={() => handlePantryToggle(f.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className={`mm-toast${toast ? " visible" : ""}`}>{toast}</div>
    </main>
  );
}