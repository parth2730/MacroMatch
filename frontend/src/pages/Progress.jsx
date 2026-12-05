import { useEffect, useState } from "react";
import { getGoal, DEFAULT_GOAL } from "../api/calculator";
import { getFullLog, todayString } from "../api/meals";
import "../styles/progress.css";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EMPTY = { calories: 0, protein: 0, carbs: 0, fat: 0 };
const round1 = (n) => Math.round(n * 10) / 10;

function parseDateStr(s) {
  const [y, m, d] = s.split("-").map((n) => parseInt(n, 10));
  return new Date(y, m - 1, d);
}

function dateToStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function getWeekDateStrings(todayStr) {
  const today = parseDateStr(todayStr);
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return dateToStr(d);
  });
}

function totalsForDate(log, dateStr) {
  return log
    .filter((e) => e.date === dateStr)
    .reduce(
      (t, e) => ({
        calories: t.calories + (e.totals?.calories || 0),
        protein: t.protein + (e.totals?.protein || 0),
        carbs: t.carbs + (e.totals?.carbs || 0),
        fat: t.fat + (e.totals?.fat || 0),
      }),
      { ...EMPTY }
    );
}

const hasAnyLog = (t) => t.calories > 0 || t.protein > 0 || t.carbs > 0 || t.fat > 0;

function niceCeil(v) {
  if (v <= 10) return 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / magnitude;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * magnitude;
}

function LineChart({ values, color }) {
  const width = 560;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 34 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const rawMax = Math.max(0, ...values);
  const niceMax = niceCeil(rawMax <= 0 ? 10 : rawMax);
  const steps = 4;
  const stepVal = niceMax / steps;

  const points = values.map((v, i) => ({
    x: pad.left + (values.length > 1 ? (innerW / (values.length - 1)) * i : innerW / 2),
    y: pad.top + innerH - (v / niceMax) * innerH,
  }));

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" preserveAspectRatio="xMidYMid meet">
      {Array.from({ length: steps + 1 }, (_, g) => {
        const y = pad.top + innerH - ((g * stepVal) / niceMax) * innerH;
        return (
          <g key={g}>
            <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} className="chart-grid-line" />
            <text x={pad.left - 8} y={y + 3} className="chart-axis-label" textAnchor="end">
              {Math.round(g * stepVal)}
            </text>
          </g>
        );
      })}
      <path d={pathD} className="chart-line" style={{ stroke: color }} />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="4" className="chart-dot" style={{ fill: color }} />
      ))}
      {points.map((p, i) => (
        <text key={i} x={p.x} y={height - 8} className="chart-axis-label" textAnchor="middle">
          {DAY_LABELS[i]}
        </text>
      ))}
    </svg>
  );
}

function Bar({ label, current, target, unit, fillClass, isCalories }) {
  const cur = isCalories ? Math.round(current) : round1(current);
  const tar = isCalories ? Math.round(target) : round1(target);
  const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
  return (
    <div className="progress-row-item">
      <div className="progress-row-head">
        <span>{label}</span>
        <span>{cur} / {tar} {unit}</span>
      </div>
      <div className="progress-bar">
        <div className={`progress-fill ${fillClass}`} style={{ width: `${pct}%` }}></div>
      </div>
    </div>
  );
}

export default function Progress() {
  const [goal, setGoal] = useState(DEFAULT_GOAL);
  const [log, setLog] = useState([]);

  useEffect(() => {
    getGoal().then(setGoal);
    getFullLog()
      .then(setLog)
      .catch((err) => console.warn("Could not load meal history.", err));
  }, []);

  const todayStr = todayString();
  const weekDates = getWeekDateStrings(todayStr);
  const weekTotals = weekDates.map((ds) => totalsForDate(log, ds));
  const todayTotals = weekTotals[weekDates.indexOf(todayStr)] || EMPTY;
  const loggedDays = weekTotals.filter(hasAnyLog);

  let avgCalories = 0;
  let avgProtein = 0;
  let goalCompletion = 0;
  let bestDay = "—";

  if (loggedDays.length > 0) {
    avgCalories = loggedDays.reduce((s, t) => s + t.calories, 0) / loggedDays.length;
    avgProtein = loggedDays.reduce((s, t) => s + t.protein, 0) / loggedDays.length;
    const completionSum = loggedDays.reduce((s, t) => {
      const pct = goal.calories > 0 ? (t.calories / goal.calories) * 100 : 0;
      return s + Math.min(100, pct);
    }, 0);
    goalCompletion = Math.round(completionSum / loggedDays.length);

    let bestIndex = -1;
    let bestCalories = -1;
    weekTotals.forEach((t, i) => {
      if (hasAnyLog(t) && t.calories > bestCalories) {
        bestCalories = t.calories;
        bestIndex = i;
      }
    });
    if (bestIndex >= 0) bestDay = DAY_LABELS[bestIndex];
  }

  const empty = loggedDays.length === 0 ? " is-empty" : "";

  const proteinCal = todayTotals.protein * 4;
  const carbsCal = todayTotals.carbs * 4;
  const fatCal = todayTotals.fat * 9;
  const totalCal = proteinCal + carbsCal + fatCal;
  const proteinPct = totalCal > 0 ? Math.round((proteinCal / totalCal) * 100) : 0;
  const carbsPct = totalCal > 0 ? Math.round((carbsCal / totalCal) * 100) : 0;
  const fatPct = totalCal > 0 ? Math.max(0, 100 - proteinPct - carbsPct) : 0;

  return (
    <main className="progress-main">
      <section className="progress-hero">
        <span className="section-label">PROGRESS</span>
        <h1>Progress &amp; Analytics</h1>
        <p className="progress-subtext">
          Everything here is calculated from your logged meals — log a meal from the calculator
          and these numbers update immediately.
        </p>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span className="small-label">AVERAGE DAILY CALORIES</span>
          <strong className={empty.trim()}>{Math.round(avgCalories)} kcal</strong>
        </div>
        <div className="stat-card">
          <span className="small-label">AVERAGE PROTEIN</span>
          <strong className={empty.trim()}>{round1(avgProtein)} g</strong>
        </div>
        <div className="stat-card">
          <span className="small-label">GOAL COMPLETION</span>
          <strong className={empty.trim()}>{goalCompletion}%</strong>
        </div>
        <div className="stat-card">
          <span className="small-label">BEST DAY THIS WEEK</span>
          <strong className={empty.trim()}>{bestDay}</strong>
        </div>
      </section>

      <section className="progress-card">
        <h2>Today's progress</h2>
        <div className="progress-rows">
          <Bar label="Calories" current={todayTotals.calories} target={goal.calories} unit="kcal" fillClass="cal" isCalories />
          <Bar label="Protein" current={todayTotals.protein} target={goal.protein} unit="g" fillClass="protein" />
          <Bar label="Carbs" current={todayTotals.carbs} target={goal.carbs} unit="g" fillClass="carbs" />
          <Bar label="Fat" current={todayTotals.fat} target={goal.fat} unit="g" fillClass="fat" />
        </div>
      </section>

      <section className="charts-grid">
        <div className="chart-card">
          <h2>Weekly calories</h2>
          <div className="chart-wrap">
            <LineChart values={weekTotals.map((t) => t.calories)} color="var(--green)" />
          </div>
        </div>
        <div className="chart-card">
          <h2>Weekly protein</h2>
          <div className="chart-wrap">
            <LineChart values={weekTotals.map((t) => t.protein)} color="#69bfff" />
          </div>
        </div>
      </section>

      <section className="macro-distribution-card">
        <h2>Macro distribution today</h2>
        {totalCal <= 0 ? (
          <p className="macro-dist-empty">
            Log a meal to see how your calories split across macros.
          </p>
        ) : (
          <div className="macro-dist-body">
            <div className="macro-dist-bar">
              <div className="macro-dist-segment protein" style={{ width: `${proteinPct}%` }}></div>
              <div className="macro-dist-segment carbs" style={{ width: `${carbsPct}%` }}></div>
              <div className="macro-dist-segment fat" style={{ width: `${fatPct}%` }}></div>
            </div>
            <div className="macro-dist-legend">
              {[
                ["protein", "Protein", proteinPct],
                ["carbs", "Carbs", carbsPct],
                ["fat", "Fat", fatPct],
              ].map(([cls, label, pct]) => (
                <div className="macro-dist-legend-item" key={cls}>
                  <span className={`macro-dot ${cls}`}></span>
                  <span><strong>{pct}%</strong> {label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}