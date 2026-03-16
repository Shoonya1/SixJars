import { useState, useEffect, useRef, useCallback } from "react";

// ─── Persistent Storage Helpers ───
const STORAGE_KEY = "sixjars-data";

async function loadData() {
  try {
    const result = await window.storage.get(STORAGE_KEY);
    return result ? JSON.parse(result.value) : null;
  } catch {
    return null;
  }
}

async function saveData(data) {
  try {
    await window.storage.set(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Storage save failed:", e);
  }
}

const AUTH_KEY = "sixjars-auth";
async function loadAuth() {
  try {
    const result = await window.storage.get(AUTH_KEY);
    return result ? JSON.parse(result.value) : null;
  } catch { return null; }
}
async function saveAuth(auth) {
  try { await window.storage.set(AUTH_KEY, JSON.stringify(auth)); } catch {}
}

// ─── JAR CONFIG ───
const JARS = [
  {
    id: "necessities",
    name: "Necessities",
    short: "NEC",
    pct: 55,
    icon: "🏠",
    color: "#C9A96E",
    gradient: "linear-gradient(135deg, #C9A96E 0%, #8B6914 100%)",
    desc: "Essential living expenses — food, shelter, transport, utilities, bills.",
    tip: "If you can't survive on 55%, simplify your lifestyle first.",
  },
  {
    id: "freedom",
    name: "Financial Freedom",
    short: "FFA",
    pct: 10,
    icon: "🏆",
    color: "#4ECDC4",
    gradient: "linear-gradient(135deg, #4ECDC4 0%, #1A7A73 100%)",
    desc: "Investments only — stocks, real estate, business. Never spend this.",
    tip: "The golden goose. You only eat the eggs, never the goose.",
  },
  {
    id: "education",
    name: "Education",
    short: "EDU",
    pct: 10,
    icon: "📚",
    color: "#A78BFA",
    gradient: "linear-gradient(135deg, #A78BFA 0%, #5B21B6 100%)",
    desc: "Personal & professional development — courses, books, coaching.",
    tip: "The more you learn, the more you earn.",
  },
  {
    id: "savings",
    name: "Long-Term Savings",
    short: "LTS",
    pct: 10,
    icon: "🎯",
    color: "#60A5FA",
    gradient: "linear-gradient(135deg, #60A5FA 0%, #1E40AF 100%)",
    desc: "Future big purchases — car, vacation, home down payment, emergencies.",
    tip: "Your safety net and dream fund combined.",
  },
  {
    id: "play",
    name: "Play",
    short: "PLAY",
    pct: 10,
    icon: "🎉",
    color: "#F472B6",
    gradient: "linear-gradient(135deg, #F472B6 0%, #BE185D 100%)",
    desc: "Fun & luxury — dining, entertainment, pampering. MUST be spent monthly!",
    tip: "Blow this every month guilt-free. You deserve it.",
  },
  {
    id: "give",
    name: "Give",
    short: "GIVE",
    pct: 5,
    icon: "💝",
    color: "#FB923C",
    gradient: "linear-gradient(135deg, #FB923C 0%, #C2410C 100%)",
    desc: "Charity, donations, gifts, community contribution.",
    tip: "The secret: giving expands your capacity to receive.",
  },
];

const PRESETS = [
  { id: "default", name: "Original", icon: "📖", desc: "T. Harv Eker's proven formula", values: { necessities: 55, freedom: 10, education: 10, savings: 10, play: 10, give: 5 } },
  { id: "aggressive", name: "Aggressive Saver", icon: "🚀", desc: "Maximize investments & savings", values: { necessities: 45, freedom: 20, education: 10, savings: 15, play: 5, give: 5 } },
  { id: "growth", name: "Growth Focus", icon: "📈", desc: "Invest in yourself & markets", values: { necessities: 50, freedom: 15, education: 15, savings: 10, play: 5, give: 5 } },
  { id: "balanced", name: "Lifestyle Balance", icon: "⚖️", desc: "More room for fun & giving", values: { necessities: 50, freedom: 10, education: 10, savings: 10, play: 15, give: 5 } },
];

// ─── Currency Formatter ───
function fmt(n, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

// ─── Animated Number ───
function AnimNum({ value, currency = "INR" }) {
  const [display, setDisplay] = useState(value);
  const ref = useRef(null);
  useEffect(() => {
    const start = display;
    const end = value;
    if (start === end) return;
    const duration = 600;
    const startTime = performance.now();
    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) ref.current = requestAnimationFrame(tick);
    }
    ref.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(ref.current);
  }, [value]);
  return <span>{fmt(display, currency)}</span>;
}

// ─── Donut Chart ───
function DonutChart({ jars, balances, size = 220 }) {
  const total = Object.values(balances).reduce((a, b) => a + b, 0) || 1;
  const cx = size / 2, cy = size / 2, r = size * 0.38, sw = size * 0.09;
  let cumAngle = -90;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: "100%", maxWidth: size }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} />
      {jars.map((jar) => {
        const pct = (balances[jar.id] || 0) / total;
        const angle = pct * 360;
        const startAngle = cumAngle;
        cumAngle += angle;
        if (angle < 0.5) return null;
        const gap = 2;
        const s = ((startAngle + gap / 2) * Math.PI) / 180;
        const e = ((startAngle + angle - gap / 2) * Math.PI) / 180;
        const x1 = cx + r * Math.cos(s), y1 = cy + r * Math.sin(s);
        const x2 = cx + r * Math.cos(e), y2 = cy + r * Math.sin(e);
        const large = angle > 180 ? 1 : 0;
        return (
          <path
            key={jar.id}
            d={`M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`}
            fill="none"
            stroke={jar.color}
            strokeWidth={sw}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 6px ${jar.color}50)`,
              animation: `donutDraw 1.2s ease-out forwards`,
            }}
          />
        );
      })}
      <text x={cx} y={cy - 8} textAnchor="middle" fill="#F5F0E8" fontFamily="'Cormorant Garamond'" fontSize={size * 0.09} fontWeight="600">
        {fmt(total)}
      </text>
      <text x={cx} y={cy + 14} textAnchor="middle" fill="rgba(245,240,232,0.5)" fontFamily="'DM Sans'" fontSize={size * 0.05} letterSpacing="2">
        TOTAL
      </text>
    </svg>
  );
}

// ─── Circular Jar Gauge ───
function JarGauge({ jar, balance, target, onClick, idx }) {
  const pct = target > 0 ? Math.min((balance / target) * 100, 100) : 0;
  const r = 38, circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <button
      onClick={onClick}
      className="jar-card"
      style={{ animationDelay: `${idx * 0.08}s` }}
    >
      <div className="jar-card-glow" style={{ background: `radial-gradient(circle at 50% 0%, ${jar.color}18 0%, transparent 70%)` }} />
      <svg viewBox="0 0 96 96" className="jar-gauge">
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
        <circle
          cx="48" cy="48" r={r} fill="none"
          stroke={jar.color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 48 48)"
          style={{
            transition: "stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)",
            filter: `drop-shadow(0 0 4px ${jar.color}60)`,
          }}
        />
        <text x="48" y="44" textAnchor="middle" fill="#F5F0E8" fontFamily="'Cormorant Garamond'" fontSize="16" fontWeight="700">
          {jar.icon}
        </text>
        <text x="48" y="62" textAnchor="middle" fill={jar.color} fontFamily="'DM Sans'" fontSize="9" fontWeight="600">
          {Math.round(pct)}%
        </text>
      </svg>
      <div className="jar-card-label">{jar.short}</div>
      <div className="jar-card-amount">
        <AnimNum value={balance} />
      </div>
    </button>
  );
}

// ─── Transaction Row ───
function TxRow({ tx, idx }) {
  const jar = JARS.find((j) => j.id === tx.jar);
  return (
    <div className="tx-row" style={{ animationDelay: `${idx * 0.04}s` }}>
      <div className="tx-icon" style={{ background: jar?.gradient || "#333" }}>
        {jar?.icon || "💰"}
      </div>
      <div className="tx-info">
        <span className="tx-note">{tx.note || jar?.name}</span>
        <span className="tx-date">{new Date(tx.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
      </div>
      <div className={`tx-amount ${tx.type === "deposit" ? "positive" : "negative"}`}>
        {tx.type === "deposit" ? "+" : "−"}{fmt(Math.abs(tx.amount))}
      </div>
    </div>
  );
}

// ─── Detail Modal ───
function JarDetail({ jar, balance, target, transactions, onClose, onDeposit, onWithdraw }) {
  const [amt, setAmt] = useState("");
  const [note, setNote] = useState("");
  const pct = target > 0 ? Math.min((balance / target) * 100, 100) : 0;
  const jarTxs = transactions.filter((t) => t.jar === jar.id).slice(0, 15);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div className="modal-header" style={{ borderBottom: `2px solid ${jar.color}30` }}>
          <span className="modal-icon">{jar.icon}</span>
          <div>
            <h2 className="modal-title">{jar.name}</h2>
            <p className="modal-desc">{jar.desc}</p>
          </div>
        </div>

        <div className="modal-stats">
          <div className="modal-stat">
            <span className="stat-label">Balance</span>
            <span className="stat-value" style={{ color: jar.color }}>
              <AnimNum value={balance} />
            </span>
          </div>
          <div className="modal-stat">
            <span className="stat-label">Target ({jar.pct}%)</span>
            <span className="stat-value">{fmt(target)}</span>
          </div>
          <div className="modal-stat">
            <span className="stat-label">Fill Rate</span>
            <span className="stat-value">{pct.toFixed(1)}%</span>
          </div>
        </div>

        <div className="modal-bar-wrap">
          <div className="modal-bar-bg">
            <div className="modal-bar-fill" style={{ width: `${pct}%`, background: jar.gradient }} />
          </div>
        </div>

        <div className="modal-tip">
          <span className="tip-icon">💡</span> {jar.tip}
        </div>

        <div className="modal-form">
          <input
            type="number"
            placeholder="Amount"
            value={amt}
            onChange={(e) => setAmt(e.target.value)}
            className="modal-input"
          />
          <input
            type="text"
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="modal-input"
          />
          <div className="modal-actions">
            <button
              className="btn-action btn-deposit"
              style={{ background: jar.gradient }}
              onClick={() => { if (+amt > 0) { onDeposit(jar.id, +amt, note); setAmt(""); setNote(""); }}}
            >
              + Deposit
            </button>
            <button
              className="btn-action btn-withdraw"
              onClick={() => { if (+amt > 0 && +amt <= balance) { onWithdraw(jar.id, +amt, note); setAmt(""); setNote(""); }}}
            >
              − Withdraw
            </button>
          </div>
        </div>

        {jarTxs.length > 0 && (
          <div className="modal-txs">
            <h3 className="section-title-sm">Recent Activity</h3>
            {jarTxs.map((tx, i) => <TxRow key={tx.id} tx={tx} idx={i} />)}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Income Allocator ───
function IncomeAllocator({ onAllocate, customPcts, setCustomPcts }) {
  const [income, setIncome] = useState("");
  const [showCustom, setShowCustom] = useState(false);

  const totalPct = Object.values(customPcts).reduce((a, b) => a + b, 0);

  return (
    <div className="allocator-card">
      <h3 className="section-title">
        <span className="section-icon">💰</span> Allocate Income
      </h3>
      <div className="allocator-input-wrap">
        <span className="currency-symbol">₹</span>
        <input
          type="number"
          placeholder="Enter monthly income (after tax)"
          value={income}
          onChange={(e) => setIncome(e.target.value)}
          className="allocator-input"
        />
      </div>

      <button className="toggle-custom" onClick={() => setShowCustom(!showCustom)}>
        {showCustom ? "Hide" : "Customize"} Percentages {showCustom ? "▲" : "▼"}
      </button>

      {showCustom && (
        <div className="custom-pcts">
          {JARS.map((jar) => (
            <div key={jar.id} className="pct-row">
              <span className="pct-label">
                {jar.icon} {jar.short}
              </span>
              <input
                type="number"
                value={customPcts[jar.id]}
                onChange={(e) => setCustomPcts({ ...customPcts, [jar.id]: +e.target.value })}
                className="pct-input"
                min={0}
                max={100}
              />
              <span className="pct-sign">%</span>
            </div>
          ))}
          <div className={`pct-total ${totalPct !== 100 ? "pct-error" : ""}`}>
            Total: {totalPct}% {totalPct !== 100 && "(must be 100%)"}
          </div>
        </div>
      )}

      {+income > 0 && (
        <div className="allocation-preview">
          {JARS.map((jar) => (
            <div key={jar.id} className="alloc-row">
              <span className="alloc-jar">{jar.icon} {jar.short}</span>
              <span className="alloc-bar-wrap">
                <span className="alloc-bar" style={{ width: `${customPcts[jar.id]}%`, background: jar.gradient }} />
              </span>
              <span className="alloc-amount" style={{ color: jar.color }}>
                {fmt(Math.round((+income * customPcts[jar.id]) / 100))}
              </span>
            </div>
          ))}
        </div>
      )}

      <button
        className="btn-allocate"
        disabled={!+income || totalPct !== 100}
        onClick={() => { onAllocate(+income); setIncome(""); }}
      >
        Allocate to All Jars
      </button>
    </div>
  );
}

// ─── History Tab ───
function HistoryTab({ transactions }) {
  if (transactions.length === 0)
    return <div className="empty-state">No transactions yet. Allocate your first income to get started.</div>;

  return (
    <div className="history-list">
      {transactions.slice(0, 50).map((tx, i) => (
        <TxRow key={tx.id} tx={tx} idx={i} />
      ))}
    </div>
  );
}

// ─── Insights Tab ───
function InsightsTab({ balances, transactions, monthlyIncome }) {
  const total = Object.values(balances).reduce((a, b) => a + b, 0);
  const deposits = transactions.filter((t) => t.type === "deposit").reduce((a, t) => a + t.amount, 0);
  const withdrawals = transactions.filter((t) => t.type === "withdraw").reduce((a, t) => a + t.amount, 0);
  const months = transactions.length > 0
    ? Math.max(1, Math.ceil((Date.now() - new Date(transactions[transactions.length - 1].date).getTime()) / (30 * 24 * 60 * 60 * 1000)))
    : 1;

  return (
    <div className="insights-grid">
      <div className="insight-card">
        <div className="insight-icon">📊</div>
        <div className="insight-label">Net Worth (Jars)</div>
        <div className="insight-value gold"><AnimNum value={total} /></div>
      </div>
      <div className="insight-card">
        <div className="insight-icon">📈</div>
        <div className="insight-label">Total Deposited</div>
        <div className="insight-value positive"><AnimNum value={deposits} /></div>
      </div>
      <div className="insight-card">
        <div className="insight-icon">📉</div>
        <div className="insight-label">Total Withdrawn</div>
        <div className="insight-value negative"><AnimNum value={withdrawals} /></div>
      </div>
      <div className="insight-card">
        <div className="insight-icon">📅</div>
        <div className="insight-label">Avg Monthly Savings</div>
        <div className="insight-value"><AnimNum value={Math.round(total / months)} /></div>
      </div>
      <div className="insight-card full-width">
        <div className="insight-label" style={{ marginBottom: 12 }}>Jar Distribution</div>
        <div className="dist-bars">
          {JARS.map((jar) => {
            const pct = total > 0 ? ((balances[jar.id] || 0) / total) * 100 : 0;
            return (
              <div key={jar.id} className="dist-row">
                <span className="dist-label">{jar.icon} {jar.short}</span>
                <div className="dist-bar-bg">
                  <div className="dist-bar-fill" style={{ width: `${pct}%`, background: jar.gradient }} />
                </div>
                <span className="dist-pct" style={{ color: jar.color }}>{pct.toFixed(1)}%</span>
                <span className="dist-amt">{fmt(balances[jar.id] || 0)}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="insight-card full-width quote-card">
        <blockquote className="eker-quote">
          "The habit of managing your money is more important than the amount."
        </blockquote>
        <cite className="eker-cite">— T. Harv Eker, Secrets of the Millionaire Mind</cite>
      </div>
    </div>
  );
}

// ─── SIGN IN SCREEN ───
function SignInScreen({ onSignIn }) {
  const [view, setView] = useState("main"); // main | email
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);

  const handleEmail = () => {
    if (!email || !password) return;
    onSignIn({ method: "email", email, name: name || email.split("@")[0] });
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600;700&display=swap');
        :root { --bg-deep:#0D0B0A;--bg-card:#161311;--border:rgba(201,169,110,0.12);--gold:#C9A96E;--gold-dim:rgba(201,169,110,0.6);--cream:#F5F0E8;--cream-dim:rgba(245,240,232,0.5);--cream-faint:rgba(245,240,232,0.25);--font-display:'Cormorant Garamond',serif;--font-body:'DM Sans',sans-serif;--radius:16px;--radius-sm:10px; }
        * { margin:0;padding:0;box-sizing:border-box; }
        body,#root { background:var(--bg-deep);color:var(--cream);font-family:var(--font-body);min-height:100vh;-webkit-font-smoothing:antialiased; }
        @keyframes fadeSlideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulseGlow { 0%,100%{opacity:0.4} 50%{opacity:0.8} }
      `}</style>
      <div className="signin-screen">
        <div className="signin-glow" />
        <div className="signin-glow-2" />

      {view === "main" ? (
        <div className="signin-container">
          <div className="signin-brand">
            <div className="signin-icon-ring">
              <span className="signin-icon-jar">🏺</span>
            </div>
            <h1 className="signin-logo">6 <span>Jars</span></h1>
            <p className="signin-tagline">Wealth Management System</p>
            <p className="signin-desc">
              Take control of your finances with the proven 6-jar money management method by T. Harv Eker.
            </p>
          </div>

          <div className="signin-buttons">
            <button className="signin-btn signin-btn-google" onClick={() => onSignIn({ method: "google", name: "User", email: "user@gmail.com" })}>
              <svg className="signin-btn-icon" viewBox="0 0 24 24" width="20" height="20">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>

            <button className="signin-btn signin-btn-apple" onClick={() => onSignIn({ method: "apple", name: "User", email: "user@icloud.com" })}>
              <svg className="signin-btn-icon" viewBox="0 0 24 24" width="20" height="20" fill="white">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
              Continue with Apple
            </button>

            <button className="signin-btn signin-btn-email" onClick={() => setView("email")}>
              <span className="signin-btn-icon-text">✉</span>
              Sign in with Email
            </button>
          </div>

          <button className="signin-skip" onClick={() => onSignIn({ method: "skip", name: "Guest" })}>
            Skip for now <span className="skip-arrow">→</span>
          </button>

          <p className="signin-legal">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      ) : (
        <div className="signin-container">
          <button className="signin-back" onClick={() => setView("main")}>← Back</button>
          <div className="signin-brand" style={{ marginTop: 8 }}>
            <h1 className="signin-logo" style={{ fontSize: 28 }}>6 <span>Jars</span></h1>
            <p className="signin-tagline" style={{ marginTop: 8 }}>{isSignUp ? "Create your account" : "Sign in with Email"}</p>
          </div>

          <div className="signin-form">
            {isSignUp && (
              <input className="signin-input" type="text" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
            )}
            <input className="signin-input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="signin-input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="signin-btn signin-btn-submit" onClick={handleEmail}>
              {isSignUp ? "Create Account" : "Sign In"}
            </button>
          </div>

          <p className="signin-toggle">
            {isSignUp ? "Already have an account? " : "Don't have an account? "}
            <button className="signin-toggle-link" onClick={() => setIsSignUp(!isSignUp)}>
              {isSignUp ? "Sign in" : "Sign up"}
            </button>
          </p>
        </div>
      )}
    </div>
    </>
  );
}

// ─── SETTINGS TAB ───
function SettingsTab({ user, customPcts, setCustomPcts, onSignOut, onReset }) {
  const [activePreset, setActivePreset] = useState("custom");
  const totalPct = Object.values(customPcts).reduce((a, b) => a + b, 0);

  useEffect(() => {
    const match = PRESETS.find((p) => JARS.every((j) => p.values[j.id] === customPcts[j.id]));
    setActivePreset(match ? match.id : "custom");
  }, [customPcts]);

  const applyPreset = (preset) => {
    setCustomPcts({ ...preset.values });
  };

  return (
    <div className="settings-tab">
      {/* Profile Card */}
      <div className="settings-card profile-card">
        <div className="profile-avatar" style={{ background: user?.method === "skip" ? "rgba(255,255,255,0.08)" : "linear-gradient(135deg, var(--gold) 0%, #8B6914 100%)" }}>
          {user?.method === "skip" ? "👤" : user?.name?.charAt(0)?.toUpperCase() || "U"}
        </div>
        <div className="profile-info">
          <div className="profile-name">{user?.name || "Guest"}</div>
          <div className="profile-method">
            {user?.method === "google" && "Google Account"}
            {user?.method === "apple" && "Apple Account"}
            {user?.method === "email" && user?.email}
            {user?.method === "skip" && "Guest Mode"}
          </div>
        </div>
        {user?.method === "skip" ? (
          <div className="profile-badge badge-guest">Guest</div>
        ) : (
          <div className="profile-badge badge-pro">✓ Signed In</div>
        )}
      </div>

      {/* Allocation Presets */}
      <div className="settings-card">
        <h3 className="section-title"><span className="section-icon">⚙️</span> Jar Allocation</h3>
        <div className="preset-grid">
          {PRESETS.map((p) => (
            <button key={p.id} className={`preset-btn ${activePreset === p.id ? "preset-active" : ""}`} onClick={() => applyPreset(p)}>
              <span className="preset-icon">{p.icon}</span>
              <span className="preset-name">{p.name}</span>
              <span className="preset-desc">{p.desc}</span>
            </button>
          ))}
        </div>

        {/* Sliders */}
        <div className="slider-section">
          <div className="slider-header">
            <span>Custom Percentages</span>
            <span className={`slider-total ${totalPct !== 100 ? "pct-error" : ""}`}>{totalPct}% / 100%</span>
          </div>
          {JARS.map((jar) => (
            <div key={jar.id} className="slider-row">
              <span className="slider-label">{jar.icon} {jar.short}</span>
              <div className="slider-track-wrap">
                <input type="range" min="0" max="100" value={customPcts[jar.id]} onChange={(e) => setCustomPcts({ ...customPcts, [jar.id]: +e.target.value })}
                  className="slider-input" style={{ "--jar-color": jar.color }} />
                <div className="slider-fill" style={{ width: `${customPcts[jar.id]}%`, background: jar.gradient }} />
              </div>
              <span className="slider-value" style={{ color: jar.color }}>{customPcts[jar.id]}%</span>
            </div>
          ))}
          {totalPct !== 100 && <div className="pct-warning">⚠ Total must equal 100% (currently {totalPct}%)</div>}
        </div>
      </div>

      {/* Actions */}
      <div className="settings-actions">
        <button className="btn-settings-action btn-signout" onClick={onSignOut}>
          {user?.method === "skip" ? "Sign In / Create Account" : "Sign Out"}
        </button>
        <button className="btn-reset" onClick={onReset}>RESET ALL DATA</button>
      </div>
    </div>
  );
}

// ─── MAIN APP ───
export default function SixJarsApp() {
  const [balances, setBalances] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedJar, setSelectedJar] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [customPcts, setCustomPcts] = useState(
    Object.fromEntries(JARS.map((j) => [j.id, j.pct]))
  );

  // Load auth
  useEffect(() => {
    loadAuth().then((auth) => {
      if (auth) setUser(auth);
      setAuthLoaded(true);
    });
  }, []);

  // Load from persistent storage
  useEffect(() => {
    loadData().then((data) => {
      if (data) {
        setBalances(data.balances || {});
        setTransactions(data.transactions || []);
        setMonthlyIncome(data.monthlyIncome || 0);
        if (data.customPcts) setCustomPcts(data.customPcts);
      }
      setLoaded(true);
    });
  }, []);

  // Auto-save
  useEffect(() => {
    if (loaded) saveData({ balances, transactions, monthlyIncome, customPcts });
  }, [balances, transactions, monthlyIncome, customPcts, loaded]);

  const addTx = useCallback((jar, amount, note, type) => {
    const tx = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), jar, amount, note, type, date: new Date().toISOString() };
    setTransactions((prev) => [tx, ...prev]);
    setBalances((prev) => ({
      ...prev,
      [jar]: Math.max(0, (prev[jar] || 0) + (type === "deposit" ? amount : -amount)),
    }));
  }, []);

  const allocateIncome = useCallback((income) => {
    setMonthlyIncome(income);
    JARS.forEach((jar) => {
      const amt = Math.round((income * customPcts[jar.id]) / 100);
      addTx(jar.id, amt, `Monthly allocation (${customPcts[jar.id]}%)`, "deposit");
    });
  }, [customPcts, addTx]);

  const handleReset = () => {
    if (confirm("Reset all data? This cannot be undone.")) {
      setBalances({});
      setTransactions([]);
      setMonthlyIncome(0);
      setCustomPcts(Object.fromEntries(JARS.map((j) => [j.id, j.pct])));
    }
  };

  const handleSignIn = (authData) => {
    setUser(authData);
    saveAuth(authData);
  };

  const handleSignOut = () => {
    setUser(null);
    saveAuth(null);
  };

  if (!authLoaded) return null;
  if (!user) return <SignInScreen onSignIn={handleSignIn} />;

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: "◈" },
    { id: "allocate", label: "Allocate", icon: "⊕" },
    { id: "history", label: "History", icon: "☰" },
    { id: "insights", label: "Insights", icon: "◉" },
    { id: "settings", label: "Settings", icon: "⚙" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600;700&display=swap');

         :root {
          --bg-deep: #0D0B0A;
          --bg-card: #161311;
          --bg-card-hover: #1C1916;
          --border: rgba(201,169,110,0.12);
          --gold: #C9A96E;
          --gold-dim: rgba(201,169,110,0.6);
          --cream: #F5F0E8;
          --cream-dim: rgba(245,240,232,0.5);
          --cream-faint: rgba(245,240,232,0.25);
          --font-display: 'Cormorant Garamond', serif;
          --font-body: 'DM Sans', sans-serif;
          --radius: 16px;
          --radius-sm: 10px;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body, #root {
          background: var(--bg-deep);
          color: var(--cream);
          font-family: var(--font-body);
          min-height: 100vh;
          -webkit-font-smoothing: antialiased;
        }

        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes donutDraw {
          from { stroke-dashoffset: 999; opacity: 0; }
          to { stroke-dashoffset: 0; opacity: 1; }
        }
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes pulseGlow {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }

        .app-container {
          max-width: 520px;
          margin: 0 auto;
          padding: 0 16px 100px;
          position: relative;
          min-height: 100vh;
        }

        /* ─── HEADER ─── */
        .app-header {
          padding: 32px 0 16px;
          text-align: center;
          animation: fadeSlideUp 0.8s ease-out;
          position: relative;
        }
        .header-glow {
          position: absolute;
          top: -40px;
          left: 50%;
          transform: translateX(-50%);
          width: 300px;
          height: 120px;
          background: radial-gradient(ellipse, rgba(201,169,110,0.08) 0%, transparent 70%);
          pointer-events: none;
        }
        .app-logo {
          font-family: var(--font-display);
          font-size: 32px;
          font-weight: 700;
          color: var(--gold);
          letter-spacing: 1px;
          line-height: 1.1;
        }
        .app-logo span {
          font-weight: 400;
          color: var(--cream);
        }
        .app-subtitle {
          font-size: 11px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: var(--cream-faint);
          margin-top: 6px;
        }

        /* ─── TAB NAV ─── */
        .tab-nav {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: linear-gradient(to top, var(--bg-deep) 60%, transparent);
          padding: 12px 0 max(12px, env(safe-area-inset-bottom));
          z-index: 100;
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }
        .tab-nav-inner {
          display: flex;
          max-width: 420px;
          margin: 0 auto;
          background: var(--bg-card);
          border-radius: 20px;
          border: 1px solid var(--border);
          padding: 4px;
          gap: 2px;
        }
        .tab-btn {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          padding: 10px 4px 8px;
          border: none;
          background: transparent;
          color: var(--cream-faint);
          font-family: var(--font-body);
          font-size: 10px;
          font-weight: 500;
          letter-spacing: 0.5px;
          cursor: pointer;
          border-radius: 16px;
          transition: all 0.3s ease;
        }
        .tab-btn.active {
          background: rgba(201,169,110,0.1);
          color: var(--gold);
        }
        .tab-icon {
          font-size: 18px;
          line-height: 1;
        }

        /* ─── DONUT SECTION ─── */
        .donut-section {
          display: flex;
          justify-content: center;
          padding: 16px 0 8px;
          animation: fadeIn 1s ease-out;
        }

        /* ─── JAR GRID ─── */
        .jars-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          padding: 8px 0 20px;
        }
        .jar-card {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 16px 8px 14px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          cursor: pointer;
          transition: all 0.35s cubic-bezier(0.4,0,0.2,1);
          animation: fadeSlideUp 0.6s ease-out both;
          overflow: hidden;
          font-family: var(--font-body);
        }
        .jar-card:hover, .jar-card:active {
          border-color: rgba(201,169,110,0.3);
          transform: translateY(-2px);
          background: var(--bg-card-hover);
        }
        .jar-card-glow {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.3s;
        }
        .jar-card:hover .jar-card-glow { opacity: 1; }
        .jar-gauge { width: 72px; height: 72px; }
        .jar-card-label {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 1.5px;
          color: var(--cream-dim);
          text-transform: uppercase;
        }
        .jar-card-amount {
          font-family: var(--font-display);
          font-size: 14px;
          font-weight: 600;
          color: var(--cream);
        }

        /* ─── SECTION TITLES ─── */
        .section-title {
          font-family: var(--font-display);
          font-size: 22px;
          font-weight: 600;
          color: var(--cream);
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
        }
        .section-title-sm {
          font-family: var(--font-display);
          font-size: 17px;
          font-weight: 600;
          color: var(--cream-dim);
          margin-bottom: 12px;
        }
        .section-icon { font-size: 20px; }

        /* ─── ALLOCATOR ─── */
        .allocator-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 24px 20px;
          animation: fadeSlideUp 0.6s ease-out;
        }
        .allocator-input-wrap {
          position: relative;
          margin-bottom: 12px;
        }
        .currency-symbol {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          font-family: var(--font-display);
          font-size: 22px;
          color: var(--gold);
          font-weight: 600;
        }
        .allocator-input {
          width: 100%;
          padding: 16px 16px 16px 42px;
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          color: var(--cream);
          font-family: var(--font-display);
          font-size: 24px;
          font-weight: 600;
          outline: none;
          transition: border-color 0.3s;
        }
        .allocator-input:focus { border-color: var(--gold-dim); }
        .allocator-input::placeholder {
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 400;
          color: var(--cream-faint);
        }

        .toggle-custom {
          display: block;
          width: 100%;
          padding: 10px;
          background: transparent;
          border: 1px dashed var(--border);
          border-radius: var(--radius-sm);
          color: var(--cream-faint);
          font-family: var(--font-body);
          font-size: 12px;
          letter-spacing: 1px;
          cursor: pointer;
          margin-bottom: 12px;
          transition: all 0.3s;
        }
        .toggle-custom:hover { border-color: var(--gold-dim); color: var(--cream-dim); }

        .custom-pcts {
          background: rgba(0,0,0,0.2);
          border-radius: var(--radius-sm);
          padding: 12px;
          margin-bottom: 12px;
          animation: fadeIn 0.3s;
        }
        .pct-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }
        .pct-label {
          flex: 1;
          font-size: 13px;
          color: var(--cream-dim);
        }
        .pct-input {
          width: 56px;
          padding: 6px 8px;
          background: rgba(255,255,255,0.06);
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--cream);
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 600;
          text-align: center;
          outline: none;
        }
        .pct-input:focus { border-color: var(--gold-dim); }
        .pct-sign { color: var(--cream-faint); font-size: 13px; }
        .pct-total {
          text-align: right;
          font-size: 12px;
          color: var(--gold);
          font-weight: 600;
          padding-top: 4px;
          border-top: 1px solid var(--border);
        }
        .pct-error { color: #ef4444; }

        .allocation-preview {
          margin: 16px 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .alloc-row {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
        }
        .alloc-jar {
          width: 60px;
          font-weight: 500;
          color: var(--cream-dim);
        }
        .alloc-bar-wrap {
          flex: 1;
          height: 6px;
          background: rgba(255,255,255,0.06);
          border-radius: 3px;
          overflow: hidden;
        }
        .alloc-bar {
          height: 100%;
          border-radius: 3px;
          transition: width 0.6s cubic-bezier(0.4,0,0.2,1);
        }
        .alloc-amount {
          width: 80px;
          text-align: right;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 14px;
        }

        .btn-allocate {
          width: 100%;
          padding: 16px;
          background: linear-gradient(135deg, var(--gold) 0%, #8B6914 100%);
          border: none;
          border-radius: var(--radius-sm);
          color: var(--bg-deep);
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.3s;
          margin-top: 8px;
        }
        .btn-allocate:hover { filter: brightness(1.1); transform: translateY(-1px); }
        .btn-allocate:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          transform: none;
        }

        /* ─── TRANSACTIONS ─── */
        .tx-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid rgba(255,255,255,0.04);
          animation: fadeSlideUp 0.4s ease-out both;
        }
        .tx-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          flex-shrink: 0;
        }
        .tx-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .tx-note {
          font-size: 13px;
          font-weight: 500;
          color: var(--cream);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .tx-date { font-size: 11px; color: var(--cream-faint); }
        .tx-amount {
          font-family: var(--font-display);
          font-size: 15px;
          font-weight: 600;
          flex-shrink: 0;
        }
        .tx-amount.positive { color: #4ade80; }
        .tx-amount.negative { color: #f87171; }

        .history-list {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 8px 16px;
          animation: fadeSlideUp 0.5s ease-out;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: var(--cream-faint);
          font-size: 14px;
          animation: fadeIn 0.6s;
        }

        /* ─── INSIGHTS ─── */
        .insights-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          animation: fadeSlideUp 0.6s ease-out;
        }
        .insight-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 18px 16px;
          text-align: center;
        }
        .insight-card.full-width { grid-column: 1 / -1; text-align: left; }
        .insight-icon { font-size: 22px; margin-bottom: 6px; }
        .insight-label {
          font-size: 11px;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: var(--cream-faint);
          margin-bottom: 6px;
        }
        .insight-value {
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 700;
          color: var(--cream);
        }
        .insight-value.gold { color: var(--gold); }
        .insight-value.positive { color: #4ade80; }
        .insight-value.negative { color: #f87171; }

        .dist-bars { display: flex; flex-direction: column; gap: 10px; }
        .dist-row { display: flex; align-items: center; gap: 8px; }
        .dist-label { width: 55px; font-size: 13px; color: var(--cream-dim); }
        .dist-bar-bg {
          flex: 1;
          height: 8px;
          background: rgba(255,255,255,0.06);
          border-radius: 4px;
          overflow: hidden;
        }
        .dist-bar-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 0.8s cubic-bezier(0.4,0,0.2,1);
        }
        .dist-pct { width: 48px; text-align: right; font-size: 12px; font-weight: 600; }
        .dist-amt { width: 72px; text-align: right; font-size: 12px; color: var(--cream-faint); font-family: var(--font-display); font-weight: 600; }

        .quote-card { text-align: center; padding: 28px 24px; }
        .eker-quote {
          font-family: var(--font-display);
          font-size: 18px;
          font-style: italic;
          font-weight: 500;
          color: var(--gold);
          line-height: 1.5;
          border: none;
          margin-bottom: 8px;
        }
        .eker-cite {
          font-size: 12px;
          color: var(--cream-faint);
          font-style: normal;
        }

        /* ─── MODAL ─── */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.75);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          z-index: 200;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: fadeIn 0.2s;
        }
        .modal-content {
          width: 100%;
          max-width: 520px;
          max-height: 88vh;
          overflow-y: auto;
          background: var(--bg-deep);
          border: 1px solid var(--border);
          border-radius: 24px 24px 0 0;
          padding: 24px 20px 40px;
          animation: modalIn 0.35s cubic-bezier(0.4,0,0.2,1);
        }
        .modal-close {
          position: absolute;
          top: 16px;
          right: 20px;
          background: transparent;
          border: none;
          color: var(--cream-faint);
          font-size: 20px;
          cursor: pointer;
          padding: 4px 8px;
        }
        .modal-header {
          display: flex;
          align-items: center;
          gap: 14px;
          padding-bottom: 16px;
          margin-bottom: 16px;
          position: relative;
        }
        .modal-icon { font-size: 36px; }
        .modal-title {
          font-family: var(--font-display);
          font-size: 24px;
          font-weight: 700;
          color: var(--cream);
        }
        .modal-desc {
          font-size: 13px;
          color: var(--cream-faint);
          line-height: 1.4;
          margin-top: 2px;
        }

        .modal-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 16px;
        }
        .modal-stat {
          background: rgba(255,255,255,0.03);
          border-radius: var(--radius-sm);
          padding: 12px 10px;
          text-align: center;
        }
        .stat-label {
          display: block;
          font-size: 10px;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: var(--cream-faint);
          margin-bottom: 4px;
        }
        .stat-value {
          font-family: var(--font-display);
          font-size: 16px;
          font-weight: 700;
          color: var(--cream);
        }

        .modal-bar-wrap { margin-bottom: 16px; }
        .modal-bar-bg {
          width: 100%;
          height: 8px;
          background: rgba(255,255,255,0.06);
          border-radius: 4px;
          overflow: hidden;
        }
        .modal-bar-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 1s cubic-bezier(0.4,0,0.2,1);
        }

        .modal-tip {
          background: rgba(201,169,110,0.06);
          border: 1px solid rgba(201,169,110,0.15);
          border-radius: var(--radius-sm);
          padding: 12px 14px;
          font-size: 13px;
          color: var(--cream-dim);
          line-height: 1.5;
          margin-bottom: 20px;
        }
        .tip-icon { margin-right: 6px; }

        .modal-form {
          margin-bottom: 20px;
        }
        .modal-input {
          width: 100%;
          padding: 14px 16px;
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          color: var(--cream);
          font-family: var(--font-body);
          font-size: 15px;
          outline: none;
          margin-bottom: 8px;
          transition: border-color 0.3s;
        }
        .modal-input:focus { border-color: var(--gold-dim); }
        .modal-input::placeholder { color: var(--cream-faint); }

        .modal-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 4px;
        }
        .btn-action {
          padding: 14px;
          border: none;
          border-radius: var(--radius-sm);
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s;
          letter-spacing: 0.5px;
        }
        .btn-deposit { color: var(--bg-deep); }
        .btn-deposit:hover { filter: brightness(1.1); }
        .btn-withdraw {
          background: rgba(248,113,113,0.12);
          color: #f87171;
          border: 1px solid rgba(248,113,113,0.2);
        }
        .btn-withdraw:hover { background: rgba(248,113,113,0.2); }

        .modal-txs { margin-top: 8px; }

        /* ─── RESET ─── */
        .reset-wrap {
          text-align: center;
          padding: 30px 0 10px;
        }
        .btn-reset {
          background: transparent;
          border: 1px solid rgba(248,113,113,0.2);
          color: rgba(248,113,113,0.6);
          font-family: var(--font-body);
          font-size: 11px;
          letter-spacing: 1px;
          padding: 8px 20px;
          border-radius: 20px;
          cursor: pointer;
          transition: all 0.3s;
        }
        .btn-reset:hover { background: rgba(248,113,113,0.08); border-color: rgba(248,113,113,0.4); }

        /* ─── RESPONSIVE ─── */
        @media (max-width: 380px) {
          .jars-grid { grid-template-columns: repeat(2, 1fr); }
          .modal-stats { grid-template-columns: 1fr 1fr; }
          .modal-stats .modal-stat:last-child { grid-column: 1 / -1; }
        }

        /* Hide number input spinners */
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        input[type="number"] { -moz-appearance: textfield; }

        /* Scrollbar */
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

        /* ─── SIGN IN ─── */
        .signin-screen {
          min-height: 100vh; display: flex; align-items: center; justify-content: center;
          background: var(--bg-deep); position: relative; overflow: hidden;
          font-family: var(--font-body); color: var(--cream);
        }
        .signin-glow {
          position: absolute; top: -120px; left: 50%; transform: translateX(-50%);
          width: 400px; height: 400px; border-radius: 50%;
          background: radial-gradient(circle, rgba(201,169,110,0.12) 0%, transparent 70%);
          pointer-events: none;
        }
        .signin-glow-2 {
          position: absolute; bottom: -80px; right: -60px;
          width: 300px; height: 300px; border-radius: 50%;
          background: radial-gradient(circle, rgba(78,205,196,0.06) 0%, transparent 70%);
          pointer-events: none;
        }
        .signin-container {
          width: 100%; max-width: 380px; padding: 40px 24px;
          position: relative; z-index: 1; animation: fadeSlideUp 0.8s ease-out;
        }
        .signin-brand { text-align: center; margin-bottom: 40px; }
        .signin-icon-ring {
          width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 20px;
          background: rgba(201,169,110,0.08); border: 2px solid rgba(201,169,110,0.2);
          display: flex; align-items: center; justify-content: center;
          animation: pulseGlow 3s ease-in-out infinite;
        }
        .signin-icon-jar { font-size: 36px; }
        .signin-logo {
          font-family: var(--font-display); font-size: 36px; font-weight: 700;
          color: var(--gold); letter-spacing: 1px;
        }
        .signin-logo span { font-weight: 400; color: var(--cream); }
        .signin-tagline {
          font-size: 11px; letter-spacing: 3px; text-transform: uppercase;
          color: var(--cream-faint); margin-top: 6px;
        }
        .signin-desc {
          font-size: 14px; color: var(--cream-dim); line-height: 1.6;
          margin-top: 16px; max-width: 300px; margin-left: auto; margin-right: auto;
        }
        .signin-buttons { display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; }
        .signin-btn {
          width: 100%; padding: 14px 20px; border-radius: 12px; border: none;
          font-family: var(--font-body); font-size: 15px; font-weight: 600;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          gap: 12px; transition: all 0.3s; letter-spacing: 0.3px;
        }
        .signin-btn-google {
          background: #fff; color: #333;
        }
        .signin-btn-google:hover { background: #f5f5f5; transform: translateY(-1px); }
        .signin-btn-apple {
          background: #000; color: #fff; border: 1px solid rgba(255,255,255,0.1);
        }
        .signin-btn-apple:hover { background: #1a1a1a; transform: translateY(-1px); }
        .signin-btn-email {
          background: transparent; color: var(--gold);
          border: 1.5px solid rgba(201,169,110,0.4);
        }
        .signin-btn-email:hover { border-color: var(--gold); background: rgba(201,169,110,0.05); transform: translateY(-1px); }
        .signin-btn-icon { flex-shrink: 0; }
        .signin-btn-icon-text { font-size: 18px; flex-shrink: 0; }
        .signin-btn-submit {
          background: linear-gradient(135deg, var(--gold) 0%, #8B6914 100%);
          color: var(--bg-deep); margin-top: 8px;
        }
        .signin-btn-submit:hover { filter: brightness(1.1); transform: translateY(-1px); }
        .signin-skip {
          display: block; margin: 0 auto; background: none; border: none;
          color: var(--cream-faint); font-family: var(--font-body); font-size: 14px;
          cursor: pointer; padding: 8px 16px; transition: color 0.3s;
        }
        .signin-skip:hover { color: var(--cream); }
        .skip-arrow { transition: transform 0.3s; display: inline-block; }
        .signin-skip:hover .skip-arrow { transform: translateX(4px); }
        .signin-legal {
          text-align: center; font-size: 11px; color: var(--cream-faint);
          margin-top: 32px; line-height: 1.5;
        }
        .signin-back {
          background: none; border: none; color: var(--cream-faint);
          font-family: var(--font-body); font-size: 14px; cursor: pointer;
          padding: 0; margin-bottom: 8px; transition: color 0.3s;
        }
        .signin-back:hover { color: var(--cream); }
        .signin-form { display: flex; flex-direction: column; gap: 12px; margin: 24px 0; }
        .signin-input {
          width: 100%; padding: 14px 16px;
          background: rgba(255,255,255,0.04); border: 1px solid var(--border);
          border-radius: 10px; color: var(--cream); font-family: var(--font-body);
          font-size: 15px; outline: none; transition: border-color 0.3s;
        }
        .signin-input:focus { border-color: var(--gold-dim); }
        .signin-input::placeholder { color: var(--cream-faint); }
        .signin-toggle { text-align: center; font-size: 13px; color: var(--cream-faint); }
        .signin-toggle-link {
          background: none; border: none; color: var(--gold);
          font-family: var(--font-body); font-size: 13px; cursor: pointer;
          text-decoration: underline; padding: 0;
        }

        /* ─── SETTINGS TAB ─── */
        .settings-tab { animation: fadeSlideUp 0.5s ease-out; }
        .settings-card {
          background: var(--bg-card); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 20px; margin-bottom: 12px;
        }
        .profile-card {
          display: flex; align-items: center; gap: 14px; padding: 20px;
        }
        .profile-avatar {
          width: 48px; height: 48px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 20px; font-family: var(--font-display); font-weight: 700;
          color: var(--bg-deep); flex-shrink: 0;
        }
        .profile-info { flex: 1; min-width: 0; }
        .profile-name {
          font-family: var(--font-display); font-size: 18px; font-weight: 600;
          color: var(--cream);
        }
        .profile-method { font-size: 12px; color: var(--cream-faint); margin-top: 2px; }
        .profile-badge {
          font-size: 10px; font-weight: 600; letter-spacing: 0.5px;
          padding: 4px 10px; border-radius: 20px; flex-shrink: 0;
        }
        .badge-guest { background: rgba(255,255,255,0.06); color: var(--cream-faint); }
        .badge-pro { background: rgba(201,169,110,0.15); color: var(--gold); }

        /* ─── PRESETS ─── */
        .preset-grid {
          display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 20px;
        }
        .preset-btn {
          display: flex; flex-direction: column; align-items: center; gap: 4px;
          padding: 14px 8px; background: rgba(255,255,255,0.03);
          border: 1px solid var(--border); border-radius: var(--radius-sm);
          cursor: pointer; transition: all 0.3s; text-align: center;
          font-family: var(--font-body); color: var(--cream);
        }
        .preset-btn:hover { border-color: rgba(201,169,110,0.3); background: rgba(255,255,255,0.05); }
        .preset-active {
          border-color: var(--gold) !important;
          background: rgba(201,169,110,0.08) !important;
        }
        .preset-icon { font-size: 20px; }
        .preset-name { font-size: 12px; font-weight: 600; }
        .preset-desc { font-size: 10px; color: var(--cream-faint); line-height: 1.3; }

        /* ─── SLIDERS ─── */
        .slider-section { margin-top: 4px; }
        .slider-header {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 16px; font-size: 13px; font-weight: 500; color: var(--cream-dim);
        }
        .slider-total { font-weight: 700; color: var(--gold); }
        .slider-row {
          display: flex; align-items: center; gap: 10px; margin-bottom: 14px;
        }
        .slider-label { width: 60px; font-size: 13px; color: var(--cream-dim); flex-shrink: 0; }
        .slider-track-wrap {
          flex: 1; position: relative; height: 6px;
          background: rgba(255,255,255,0.06); border-radius: 3px;
        }
        .slider-fill {
          position: absolute; top: 0; left: 0; height: 100%; border-radius: 3px;
          pointer-events: none; transition: width 0.15s;
        }
        .slider-input {
          position: absolute; top: -8px; left: 0; width: 100%; height: 22px;
          -webkit-appearance: none; appearance: none; background: transparent;
          cursor: pointer; z-index: 2;
        }
        .slider-input::-webkit-slider-thumb {
          -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%;
          background: var(--cream); border: 3px solid var(--jar-color, var(--gold));
          box-shadow: 0 0 8px rgba(0,0,0,0.4); cursor: pointer;
        }
        .slider-input::-moz-range-thumb {
          width: 18px; height: 18px; border-radius: 50%;
          background: var(--cream); border: 3px solid var(--jar-color, var(--gold));
          box-shadow: 0 0 8px rgba(0,0,0,0.4); cursor: pointer;
        }
        .slider-value {
          width: 40px; text-align: right; font-size: 13px; font-weight: 700; flex-shrink: 0;
        }
        .pct-warning {
          text-align: center; font-size: 12px; color: #ef4444;
          padding: 8px; background: rgba(239,68,68,0.08); border-radius: 8px; margin-top: 4px;
        }

        /* ─── SETTINGS ACTIONS ─── */
        .settings-actions { display: flex; flex-direction: column; gap: 10px; align-items: center; padding-top: 8px; }
        .btn-settings-action {
          width: 100%; padding: 14px; border: 1px solid var(--border);
          border-radius: var(--radius-sm); background: transparent;
          color: var(--cream-dim); font-family: var(--font-body); font-size: 13px;
          font-weight: 600; letter-spacing: 0.5px; cursor: pointer; transition: all 0.3s;
        }
        .btn-settings-action:hover { border-color: var(--gold-dim); color: var(--cream); }
        .btn-signout { text-align: center; }
      `}</style>

      <div className="app-container">
        {/* Header */}
        <header className="app-header">
          <div className="header-glow" />
          <div className="app-logo">
            6 <span>Jars</span>
          </div>
          <div className="app-subtitle">Wealth Management System</div>
        </header>

        {/* Dashboard */}
        {activeTab === "dashboard" && (
          <>
            <div className="donut-section">
              <DonutChart jars={JARS} balances={balances} />
            </div>
            <div className="jars-grid">
              {JARS.map((jar, i) => (
                <JarGauge
                  key={jar.id}
                  jar={jar}
                  balance={balances[jar.id] || 0}
                  target={monthlyIncome > 0 ? Math.round((monthlyIncome * customPcts[jar.id]) / 100) : 0}
                  onClick={() => setSelectedJar(jar)}
                  idx={i}
                />
              ))}
            </div>

            {/* Recent Transactions */}
            {transactions.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <h3 className="section-title-sm">Recent Activity</h3>
                <div className="history-list">
                  {transactions.slice(0, 5).map((tx, i) => (
                    <TxRow key={tx.id} tx={tx} idx={i} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Allocate */}
        {activeTab === "allocate" && (
          <IncomeAllocator onAllocate={allocateIncome} customPcts={customPcts} setCustomPcts={setCustomPcts} />
        )}

        {/* History */}
        {activeTab === "history" && <HistoryTab transactions={transactions} />}

        {/* Insights */}
        {activeTab === "insights" && (
          <InsightsTab balances={balances} transactions={transactions} monthlyIncome={monthlyIncome} />
        )}

        {/* Settings */}
        {activeTab === "settings" && (
          <SettingsTab user={user} customPcts={customPcts} setCustomPcts={setCustomPcts} onSignOut={handleSignOut} onReset={handleReset} />
        )}

        {/* Bottom Nav */}
        <nav className="tab-nav">
          <div className="tab-nav-inner">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="tab-icon">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </nav>

        {/* Jar Detail Modal */}
        {selectedJar && (
          <JarDetail
            jar={selectedJar}
            balance={balances[selectedJar.id] || 0}
            target={monthlyIncome > 0 ? Math.round((monthlyIncome * customPcts[selectedJar.id]) / 100) : 0}
            transactions={transactions}
            onClose={() => setSelectedJar(null)}
            onDeposit={(id, amt, note) => addTx(id, amt, note, "deposit")}
            onWithdraw={(id, amt, note) => addTx(id, amt, note, "withdraw")}
          />
        )}
      </div>
    </>
  );
}
