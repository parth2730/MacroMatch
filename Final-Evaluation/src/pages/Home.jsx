import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/home.css";

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, [location.key, location.hash]);

  function scrollToHow() {
    document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge">
            <span className="status-dot"></span>
            Reverse nutrition, simplified
          </div>
          <h1>
            Your macros.
            <br />
            <span>Your meals.</span>
            <br />
            Perfectly matched.
          </h1>
          <p className="hero-text">
            Tell us your calorie and macro targets. MacroMatch finds food combinations that get
            you as close as possible to your goals.
          </p>
          <div className="hero-buttons">
            <button className="btn btn-primary btn-large" onClick={() => navigate("/signup")}>
              Start Planning →
            </button>
            <button className="btn btn-secondary btn-large" onClick={scrollToHow}>
              See how it works
            </button>
          </div>
        </div>

        <div className="macro-preview">
          <div className="preview-header">
            <div>
              <span className="small-label">YOUR DAILY TARGET</span>
              <h3>Nutrition goals</h3>
            </div>
            <div className="preview-icon">✦</div>
          </div>
          <div className="calorie-box">
            <span>Daily calories</span>
            <strong>2,200</strong>
            <small>kcal</small>
          </div>
          <div className="macro-grid">
            <div className="macro-card">
              <div className="macro-top"><span className="macro-dot protein"></span>Protein</div>
              <strong>150g</strong>
            </div>
            <div className="macro-card">
              <div className="macro-top"><span className="macro-dot carbs"></span>Carbs</div>
              <strong>220g</strong>
            </div>
            <div className="macro-card">
              <div className="macro-top"><span className="macro-dot fat"></span>Fat</div>
              <strong>65g</strong>
            </div>
          </div>
          <div className="match-preview">
            <div className="match-info">
              <span>MacroMatch score</span>
              <strong>97.8%</strong>
            </div>
            <div className="progress-bar">
              <div className="progress-fill"></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="section-heading">
          <span className="section-label">HOW IT WORKS</span>
          <h2>From numbers to <span>real meals.</span></h2>
          <p>Three simple steps to turn your nutrition targets into practical food combinations.</p>
        </div>
        <div className="steps">
          <div className="step-card">
            <div className="step-number">01</div>
            <h3>Set your target</h3>
            <p>Enter your daily calories, protein, carbohydrates and fat goals.</p>
          </div>
          <div className="step-card">
            <div className="step-number">02</div>
            <h3>Find combinations</h3>
            <p>Our search algorithm explores food combinations that match your targets.</p>
          </div>
          <div className="step-card">
            <div className="step-number">03</div>
            <h3>Build your meal</h3>
            <p>Choose the closest match and save it to your personal meal collection.</p>
          </div>
        </div>
      </section>

      <section className="section features-section" id="features">
        <div className="section-heading">
          <span className="section-label">BUILT FOR REAL LIFE</span>
          <h2>Everything you need to <span>hit your macros.</span></h2>
        </div>
        <div className="features">
          <div className="feature-card feature-large">
            <div className="feature-icon">⌁</div>
            <h3>Reverse macro search</h3>
            <p>
              Start with your nutrition target instead of starting with a food. Find combinations
              that fit your numbers.
            </p>
            <div className="feature-demo">
              <span>2,200 kcal</span>
              <span>150g protein</span>
              <span>65g fat</span>
            </div>
          </div>
          <div className="feature-card">
            <div className="feature-icon">♡</div>
            <h3>Save your meals</h3>
            <p>Keep your favourite combinations available whenever you need them.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">◷</div>
            <h3>Daily tracking</h3>
            <p>Keep track of the meals you've added throughout your day.</p>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div>
          <span className="section-label">READY?</span>
          <h2>Stop guessing.<br /><span>Start matching.</span></h2>
        </div>
        <button className="btn btn-primary btn-large" onClick={() => navigate("/signup")}>
          Build my meal →
        </button>
      </section>
    </div>
  );
}