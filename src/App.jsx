
import { useState, useEffect } from "react";
import "./App.css";
import "./ThemePicker.css";

// ==========================================
// THEME ENGINE - 8 THEMES
// ==========================================

const THEME_DATA = [
  ["Midnight", true, ["#152033", "#0B1220", "#0F1829"], "#EAF1FB", "#42C7DF", "#9D7BFF", "#A7C7E7", "#0B1220"],
  ["Daylight", false, ["#FFFFFF", "#F2F5FA", "#E4EAF4"], "#16202F", "#22B8CF", "#8295D8", "#64748B", "#16202F"],
  ["Dark", true, ["#1D232A", "#191E24", "#15191E"], "#F1F5F9", "#6366F1", "#EC2F94", "#12C9B0", "#171A21"],
  ["Emerald", false, ["#FFFFFF", "#F3F4F6", "#E5E7EB"], "#333C4D", "#66CC8A", "#377CFB", "#F68067", "#333C4D"],
  ["Synthwave", true, ["#1A103D", "#140C33", "#0E0826"], "#F9F7FD", "#F55FBF", "#5CCBF5", "#FF9C1A", "#3A22B8"],
  ["Nord", false, ["#ECEFF4", "#E5E9F0", "#D8DEE9"], "#2E3440", "#5E81AC", "#81A1C1", "#88C0D0", "#4C566A"],
  ["Sunset", true, ["#121C22", "#0E171E", "#091319"], "#E2E8F0", "#FF865B", "#FD6F9C", "#B387FA", "#1B262C"],
  ["Luxury", true, ["#09090B", "#171618", "#2E2D2F"], "#DCA54C", "#FFFFFF", "#152747", "#513448", "#331800"],
];

const DEFAULT_THEME = "Midnight";

const THEMES = THEME_DATA.map(
  ([name, dark, base, text, primary, secondary, accent, neutral]) => ({
    name,
    dark,
    bg: base[1],
    card: base[0],
    sidebar: base[2],
    text,
    primary,
    secondary,
    accent,
    neutral,
    tile: dark ? base[1] : base[2],
    border: dark ? "#ffffff25" : "#00000020",
    muted: dark ? "#A0AEC0" : "#64748B",
    swatches: [primary, secondary, accent, neutral],
  })
);

function getTheme(name) {
  return THEMES.find((theme) => theme.name === name) || THEMES[0];
}

// ==========================================
// THEME PICKER
// ==========================================

function ThemePicker({ currentTheme, onSelect, onClose }) {
  const [filter, setFilter] = useState("All");

  const filteredThemes = THEMES.filter((theme) => {
    if (filter === "Light") return !theme.dark;
    if (filter === "Dark") return theme.dark;
    return true;
  });

  const surpriseMe = () => {
    const choices = THEMES.filter(
      (theme) => theme.name !== currentTheme
    );
    const selected =
      choices[Math.floor(Math.random() * choices.length)];
    onSelect(selected.name);
  };

  return (
    <div className="theme-overlay" onClick={onClose}>
      <div
        className="theme-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="theme-header">
          <div>
            <h2>Choose your theme</h2>
            <p>Personalize your Fog Mode dashboard.</p>
          </div>
          <button
            className="theme-close"
            onClick={onClose}
            aria-label="Close themes"
          >
            ×
          </button>
        </div>

        <div className="theme-toolbar">
          <div className="theme-filters">
            {["All", "Light", "Dark"].map((item) => (
              <button
                key={item}
                className={filter === item ? "filter-active" : ""}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <button className="surprise-btn" onClick={surpriseMe}>
            ✨ Surprise me
          </button>
        </div>

        <div className="theme-grid">
          {filteredThemes.map((theme) => (
            <button
              key={theme.name}
              className={`theme-option ${
                currentTheme === theme.name ? "theme-selected" : ""
              }`}
              onClick={() => onSelect(theme.name)}
            >
              <div className="theme-swatches">
                {theme.swatches.map((color, index) => (
                  <span
                    key={index}
                    style={{ background: color }}
                  />
                ))}
              </div>
              <span className="theme-name">{theme.name}</span>
              {currentTheme === theme.name && (
                <span className="theme-check">✓</span>
              )}
            </button>
          ))}
        </div>

        <div className="theme-preview">
          <div className="preview-heading">
            <strong>Live preview</strong>
            <span>
              {currentTheme} ·{" "}
              {getTheme(currentTheme).dark ? "Dark" : "Light"}
            </span>
          </div>

          <div
            className="preview-dashboard"
            style={{
              background: getTheme(currentTheme).bg,
              color: getTheme(currentTheme).text,
            }}
          >
            <div className="preview-card">
              <strong>🌫 FOG MODE</strong>
              <p>Smart rail connection protection</p>
              <span
                style={{
                  background: getTheme(currentTheme).primary,
                }}
              >
                Dashboard
              </span>
            </div>

            <div className="preview-card">
              <strong>Connection status</strong>
              <p>Predicted arrival: 10:52 PM</p>
              <small>Transfer slack: 15 minutes</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// API CONFIGURATION
// ==========================================

const API = "http://127.0.0.1:8000";

const initialForm = {
  passenger_name: "",
  first_train_number: "",
  first_train_name: "",
  source_station: "",
  interchange_station: "",
  second_train_number: "",
  second_train_name: "",
  destination_station: "",
  first_scheduled_arrival: "",
  second_scheduled_departure: "",
  interchange_buffer_minutes: 10,
};

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  // ------------------------------------------
  // AUTHENTICATION STATE
  // ------------------------------------------

  const [token, setToken] = useState(
    () => localStorage.getItem("fog-mode-token") || ""
  );

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("fog-mode-user") || "null"
      );
    } catch {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState("");

  // ------------------------------------------
  // APPLICATION STATE
  // ------------------------------------------

  const [activeView, setActiveView] = useState("dashboard");

  const [journey, setJourney] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [delay, setDelay] = useState(0);
  const [appliedDelay, setAppliedDelay] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ------------------------------------------
  // THEME STATE
  // ------------------------------------------

  const [themeName, setThemeName] = useState(() => {
    try {
      return (
        localStorage.getItem("fog-mode-theme") || DEFAULT_THEME
      );
    } catch {
      return DEFAULT_THEME;
    }
  });

  const [showThemePicker, setShowThemePicker] = useState(false);
  const theme = getTheme(themeName);

  useEffect(() => {
    try {
      localStorage.setItem("fog-mode-theme", themeName);
    } catch {
      // Continue if browser storage is unavailable.
    }
  }, [themeName]);

  // ------------------------------------------
  // AUTHENTICATION HEADERS
  // ------------------------------------------

  const authHeaders = (extraHeaders = {}) => ({
    ...extraHeaders,
    Authorization: `Bearer ${token}`,
  });

  // ------------------------------------------
  // VERIFY SAVED SESSION
  // ------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const verifySession = async () => {
      if (!token) {
        setCurrentUser(null);
        setAuthChecking(false);
        return;
      }

      try {
        const response = await fetch(`${API}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Session expired");
        }

        const data = await response.json();

        if (cancelled) return;

        setCurrentUser(data.user);
        localStorage.setItem(
          "fog-mode-user",
          JSON.stringify(data.user)
        );
      } catch {
        if (cancelled) return;

        localStorage.removeItem("fog-mode-token");
        localStorage.removeItem("fog-mode-user");
        setToken("");
        setCurrentUser(null);
      } finally {
        if (!cancelled) {
          setAuthChecking(false);
        }
      }
    };

    verifySession();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // ------------------------------------------
  // SET DEFAULT PASSENGER NAME
  // ------------------------------------------

  useEffect(() => {
    if (!currentUser?.name) return;

    setForm((previous) => ({
      ...previous,
      passenger_name:
        previous.passenger_name || currentUser.name,
    }));
  }, [currentUser]);

  // ------------------------------------------
  // HEARTBEAT
  // ------------------------------------------

  useEffect(() => {
    if (!journey?.journey_id || !token) return;

    const sendHeartbeat = () => {
      if (document.visibilityState !== "visible") return;

      fetch(
        `${API}/api/journeys/${journey.journey_id}/heartbeat`,
        {
          method: "POST",
          headers: authHeaders(),
        }
      ).catch((err) => {
        console.error("Heartbeat failed:", err);
      });
    };

    sendHeartbeat();

    const interval = setInterval(
      sendHeartbeat,
      2 * 60 * 1000
    );

    document.addEventListener(
      "visibilitychange",
      sendHeartbeat
    );

    return () => {
      clearInterval(interval);
      document.removeEventListener(
        "visibilitychange",
        sendHeartbeat
      );
    };
  }, [journey?.journey_id, token]);

  // ------------------------------------------
  // SAVE LOGIN SESSION
  // ------------------------------------------

  const saveSession = (data) => {
    localStorage.setItem(
      "fog-mode-token",
      data.access_token
    );

    localStorage.setItem(
      "fog-mode-user",
      JSON.stringify(data.user)
    );

    setToken(data.access_token);
    setCurrentUser(data.user);
    setAuthError("");
    setAuthPassword("");
  };

  // ------------------------------------------
  // LOGIN AND REGISTRATION
  // ------------------------------------------

  const handleAuth = async (e) => {
    e.preventDefault();

    setAuthLoading(true);
    setAuthError("");

    try {
      const endpoint =
        authMode === "register"
          ? "/api/auth/register"
          : "/api/auth/login";

      const payload =
        authMode === "register"
          ? {
              name: authName.trim(),
              email: authEmail.trim(),
              password: authPassword,
            }
          : {
              email: authEmail.trim(),
              password: authPassword,
            };

      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Authentication failed."
        );
      }

      saveSession(data);
    } catch (err) {
      setAuthError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // ------------------------------------------
  // LOGOUT
  // ------------------------------------------

  const logout = () => {
    localStorage.removeItem("fog-mode-token");
    localStorage.removeItem("fog-mode-user");

    setToken("");
    setCurrentUser(null);
    setJourney(null);
    setForm(initialForm);
    setDelay(0);
    setAppliedDelay(0);
    setActiveView("dashboard");
    setError("");
    setMessage("");
    setAuthError("");
    setAuthPassword("");
    setAuthName("");
    setAuthEmail("");
  };

  // ------------------------------------------
  // FORM HELPERS
  // ------------------------------------------

  const update = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const normalizeJourney = (data) => ({
    ...data,
    first_train: data.first_train || {},
    second_train: data.second_train || {},
    risk_status: data.risk_status || "PENDING",
    predicted_arrival:
      data.predicted_arrival ||
      data.first_train?.predicted_arrival ||
      data.first_train?.scheduled_arrival ||
      null,
    transfer_slack_minutes:
      data.transfer_slack_minutes ??
      data.transfer_slack ??
      null,
  });

  const readResponse = async (response) => {
    const data = await response.json();

    if (!response.ok) {
      const detail = data.detail || data;
      throw new Error(
        typeof detail === "string"
          ? detail
          : JSON.stringify(detail)
      );
    }

    return data;
  };

  // ==========================================
  // CREATE JOURNEY
  // ==========================================

  const createJourney = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const arrival = new Date(
        form.first_scheduled_arrival
      );

      const departure = new Date(
        form.second_scheduled_departure
      );

      if (
        !Number.isFinite(arrival.getTime()) ||
        !Number.isFinite(departure.getTime())
      ) {
        throw new Error(
          "Please enter valid journey dates and times."
        );
      }

      if (departure <= arrival) {
        throw new Error(
          "Connecting train departure must be later than first train arrival."
        );
      }

      const payload = {
        passenger_name: form.passenger_name,
        first_train: {
          train_number: form.first_train_number,
          train_name: form.first_train_name,
          from_station: form.source_station,
          interchange_station: form.interchange_station,
          scheduled_arrival: form.first_scheduled_arrival,
          delay_minutes: 0,
        },
        second_train: {
          train_number: form.second_train_number,
          train_name: form.second_train_name,
          from_station: form.interchange_station,
          to_station: form.destination_station,
          scheduled_departure:
            form.second_scheduled_departure,
        },
        interchange_minutes: Number(
          form.interchange_buffer_minutes
        ),
      };

      const response = await fetch(
        `${API}/api/journeys`,
        {
          method: "POST",
          headers: authHeaders({
            "Content-Type": "application/json",
            Accept: "application/json",
          }),
          body: JSON.stringify(payload),
        }
      );

      const createdData = await readResponse(response);

      if (!createdData.journey_id) {
        throw new Error("Journey ID was not returned.");
      }

      const riskResponse = await fetch(
        `${API}/api/journeys/${createdData.journey_id}/simulate-delay`,
        {
          method: "POST",
          headers: authHeaders({
            "Content-Type": "application/json",
            Accept: "application/json",
          }),
          body: JSON.stringify({
            delay_minutes: 0,
          }),
        }
      );

      const riskData = await readResponse(riskResponse);

      setJourney(normalizeJourney(riskData));
      setDelay(0);
      setAppliedDelay(0);
      setMessage(
        "Your journey has been created successfully!"
      );
      setActiveView("journey");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // DELAY SIMULATION
  // ==========================================

  const simulateDelay = async () => {
    if (!journey?.journey_id) {
      setError("Please create a journey first.");
      return;
    }

    const selectedDelay = Number(delay);

    if (
      !Number.isInteger(selectedDelay) ||
      selectedDelay < 0 ||
      selectedDelay > 180
    ) {
      setError(
        "Enter a delay between 0 and 180 minutes."
      );
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/api/journeys/${journey.journey_id}/simulate-delay`,
        {
          method: "POST",
          headers: authHeaders({
            "Content-Type": "application/json",
            Accept: "application/json",
          }),
          body: JSON.stringify({
            delay_minutes: selectedDelay,
          }),
        }
      );

      const data = await readResponse(response);

      setJourney(normalizeJourney(data));
      setAppliedDelay(selectedDelay);

      setMessage(
        `Simulation completed: ${data.risk_status}, ${data.transfer_slack_minutes} minutes slack.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // DISPLAY HELPERS
  // ==========================================

  const status = journey?.risk_status || "PENDING";

  const statusClass = () => {
    if (status === "SAFE") return "safe";
    if (status === "WARNING") return "warning";
    if (status === "AT_RISK") return "at_risk";
    return "pending";
  };

  const formatTime = (time) => {
    if (!time) return "—";

    const date = new Date(time);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (time) => {
    if (!time) return "Not available";

    const date = new Date(time);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleDateString([], {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const navItems = [
    { id: "dashboard", icon: "◫", label: "Dashboard" },
    { id: "create", icon: "＋", label: "Create journey" },
    { id: "journey", icon: "▤", label: "Journey details" },
    { id: "simulator", icon: "⌁", label: "Delay simulator" },
  ];

  const pageTitle = {
    dashboard: "Dashboard",
    create: "Plan your journey",
    journey: "Journey confirmation",
    simulator: "Delay simulator",
  };

  // ==========================================
  // DASHBOARD
  // ==========================================

  const renderDashboard = () => (
    <>
      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="eyebrow">
            WINTER TRAVEL INTELLIGENCE
          </span>
          <h1>
            Stay ahead of
            <br />
            <span>the unexpected.</span>
          </h1>
          <p>
            Monitor your train connections, understand delay risks
            and travel with greater confidence.
          </p>
          <button
            className="primary-btn"
            onClick={() => setActiveView("create")}
          >
            ＋ Plan a journey
          </button>
        </div>

        <div className="welcome-visual">
          <div className="visual-caption">
            <span>SMART CONNECTION PROTECTION</span>
            <strong>Every connection matters.</strong>
          </div>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <span className="eyebrow">
            YOUR TRAVEL OVERVIEW
          </span>
          <h2>Journey overview</h2>
        </div>
        <span className="live-indicator">
          <i /> SYSTEM READY
        </span>
      </div>

      <div className="overview-grid">
        <div className="overview-card">
          <span className="overview-icon">🚆</span>
          <span className="muted">Active journey</span>
          <strong>{journey ? "01" : "00"}</strong>
          <small>
            {journey ? "Journey created" : "No journey yet"}
          </small>
        </div>

        <div className="overview-card">
          <span className="overview-icon">◉</span>
          <span className="muted">Connection status</span>
          <strong className="status-word">
            {journey
              ? status.replace("_", " ")
              : "Pending"}
          </strong>
          <small>Based on latest assessment</small>
        </div>

        <div className="overview-card">
          <span className="overview-icon">◷</span>
          <span className="muted">Applied delay</span>
          <strong>
            {journey ? `${appliedDelay}m` : "—"}
          </strong>
          <small>Simulated delay</small>
        </div>
      </div>

      <div className="section-heading">
        <div>
          <span className="eyebrow">QUICK ACCESS</span>
          <h2>Manage your journey</h2>
        </div>
      </div>

      <div className="quick-grid">
        <button
          className="quick-card"
          onClick={() => setActiveView("create")}
        >
          <span className="quick-icon">＋</span>
          <strong>Create a journey</strong>
          <small>Enter your connecting train details.</small>
          <span className="quick-arrow">→</span>
        </button>

        <button
          className="quick-card"
          onClick={() => setActiveView("journey")}
          disabled={!journey}
        >
          <span className="quick-icon">▤</span>
          <strong>Journey details</strong>
          <small>View your journey and risk assessment.</small>
          <span className="quick-arrow">→</span>
        </button>

        <button
          className="quick-card"
          onClick={() => setActiveView("simulator")}
          disabled={!journey}
        >
          <span className="quick-icon">⌁</span>
          <strong>Delay simulator</strong>
          <small>Test different delay scenarios.</small>
          <span className="quick-arrow">→</span>
        </button>
      </div>

      {journey && (
        <div className="panel journey-preview">
          <div className="section-heading compact">
            <div>
              <span className="eyebrow">LATEST JOURNEY</span>
              <h2>Your connection</h2>
            </div>
            <span className={`status ${statusClass()}`}>
              {status.replace("_", " ")}
            </span>
          </div>

          <div className="route-line">
            <div>
              <span className="route-dot" />
              <small>FROM</small>
              <strong>{form.source_station}</strong>
            </div>
            <div className="route-track">
              <span>🚆</span>
            </div>
            <div>
              <span className="route-dot destination" />
              <small>TO</small>
              <strong>{form.destination_station}</strong>
            </div>
          </div>

          <button
            className="outline-btn"
            onClick={() => setActiveView("journey")}
          >
            View journey details →
          </button>
        </div>
      )}
    </>
  );

  // ==========================================
  // CREATE JOURNEY PAGE
  // ==========================================

  const renderCreate = () => (
    <div className="form-layout">
      <div className="page-intro">
        <span className="eyebrow">NEW TRAVEL PLAN</span>
        <h1>
          Let's plan your <span>journey.</span>
        </h1>
        <p>
          Add your train details and we'll assess your connecting
          train risk.
        </p>
      </div>

      <form
        className="panel journey-form"
        onSubmit={createJourney}
      >
        <div className="form-section-title">
          <span className="form-icon">01</span>
          <div>
            <h3>Passenger information</h3>
            <p>Who is travelling?</p>
          </div>
        </div>

        <label>Passenger name</label>
        <input
          name="passenger_name"
          value={form.passenger_name}
          onChange={update}
          required
          placeholder="Enter passenger name"
        />

        <div className="form-divider" />

        <div className="form-section-title">
          <span className="form-icon">02</span>
          <div>
            <h3>First train</h3>
            <p>Your incoming train details</p>
          </div>
        </div>

        <div className="two">
          <div>
            <label>Train number</label>
            <input
              name="first_train_number"
              value={form.first_train_number}
              onChange={update}
              required
              placeholder="FM101"
            />
          </div>
          <div>
            <label>Train name</label>
            <input
              name="first_train_name"
              value={form.first_train_name}
              onChange={update}
              required
              placeholder="Fog Express"
            />
          </div>
        </div>

        <div className="two">
          <div>
            <label>Source station</label>
            <input
              name="source_station"
              value={form.source_station}
              onChange={update}
              required
              placeholder="New Delhi"
            />
          </div>
          <div>
            <label>Interchange station</label>
            <input
              name="interchange_station"
              value={form.interchange_station}
              onChange={update}
              required
              placeholder="Agra Cantt"
            />
          </div>
        </div>

        <label>Scheduled arrival at interchange</label>
        <input
          type="datetime-local"
          name="first_scheduled_arrival"
          value={form.first_scheduled_arrival}
          onChange={update}
          required
        />

        <div className="form-divider" />

        <div className="form-section-title">
          <span className="form-icon">03</span>
          <div>
            <h3>Connecting train</h3>
            <p>Your onward train details</p>
          </div>
        </div>

        <div className="two">
          <div>
            <label>Train number</label>
            <input
              name="second_train_number"
              value={form.second_train_number}
              onChange={update}
              required
              placeholder="FM202"
            />
          </div>
          <div>
            <label>Train name</label>
            <input
              name="second_train_name"
              value={form.second_train_name}
              onChange={update}
              required
              placeholder="Connection Express"
            />
          </div>
        </div>

        <div className="two">
          <div>
            <label>Destination station</label>
            <input
              name="destination_station"
              value={form.destination_station}
              onChange={update}
              required
              placeholder="Bhopal"
            />
          </div>
          <div>
            <label>Connecting train departure</label>
            <input
              type="datetime-local"
              name="second_scheduled_departure"
              value={form.second_scheduled_departure}
              onChange={update}
              required
            />
          </div>
        </div>

        <label>Interchange buffer (minutes)</label>
        <input
          type="number"
          min="0"
          name="interchange_buffer_minutes"
          value={form.interchange_buffer_minutes}
          onChange={update}
          required
        />

        <div className="form-note">
          <span>ⓘ</span>
          Your connection risk will be calculated after journey creation.
        </div>

        <button
          className="primary-btn full-btn"
          type="submit"
          disabled={loading}
        >
          {loading
            ? "Creating your journey..."
            : "Create journey →"}
        </button>
      </form>
    </div>
  );

  // ==========================================
  // JOURNEY CONFIRMATION PAGE
  // ==========================================

  const renderJourney = () => (
    <div className="content-page">
      <div className="page-intro">
        <span className="eyebrow">JOURNEY CONFIRMATION</span>
        <h1>
          Your journey is <span>ready.</span>
        </h1>
        <p>
          Review your travel information and connection assessment.
        </p>
      </div>

      {!journey ? (
        <div className="panel empty-state">
          <span>🚆</span>
          <h2>No journey created yet</h2>
          <p>Create a journey to see your confirmation here.</p>
          <button
            className="primary-btn"
            onClick={() => setActiveView("create")}
          >
            Create journey →
          </button>
        </div>
      ) : (
        <>
          <div className="confirmation-banner">
            <div>
              <span className="eyebrow">
                JOURNEY SUCCESSFULLY CREATED
              </span>
              <h2>
                You're all set, {form.passenger_name}!
              </h2>
              <p>Your journey details have been submitted.</p>
            </div>
            <span className="confirmation-icon">✓</span>
          </div>

          <div className="panel">
            <div className="section-heading compact">
              <div>
                <span className="eyebrow">YOUR ROUTE</span>
                <h2>Travel itinerary</h2>
              </div>
              <span className={`status ${statusClass()}`}>
                {status.replace("_", " ")}
              </span>
            </div>

            <div className="route-line large-route">
              <div>
                <span className="route-dot" />
                <small>START</small>
                <strong>{form.source_station}</strong>
                <small>{form.first_train_name}</small>
              </div>

              <div className="route-track">
                <span>🚆</span>
              </div>

              <div>
                <span className="route-dot destination" />
                <small>DESTINATION</small>
                <strong>{form.destination_station}</strong>
                <small>{form.second_train_name}</small>
              </div>
            </div>
          </div>

          <div className="overview-grid">
            <div className="overview-card">
              <span className="muted">Predicted arrival</span>
              <strong>
                {formatTime(journey.predicted_arrival)}
              </strong>
              <small>
                {formatDate(journey.predicted_arrival)}
              </small>
            </div>

            <div className="overview-card">
              <span className="muted">Transfer slack</span>
              <strong>
                {journey.transfer_slack_minutes ?? "—"} min
              </strong>
              <small>Available connection time</small>
            </div>

            <div className="overview-card">
              <span className="muted">Applied delay</span>
              <strong>{appliedDelay} min</strong>
              <small>Current simulation</small>
            </div>
          </div>

          <div className="panel details-panel">
            <h2>Train information</h2>

            <div className="detail-row">
              <span>First train</span>
              <strong>
                {form.first_train_number} · {form.first_train_name}
              </strong>
            </div>

            <div className="detail-row">
              <span>Arrival station</span>
              <strong>{form.interchange_station}</strong>
            </div>

            <div className="detail-row">
              <span>Connecting train</span>
              <strong>
                {form.second_train_number} · {form.second_train_name}
              </strong>
            </div>

            <div className="detail-row">
              <span>Interchange buffer</span>
              <strong>
                {form.interchange_buffer_minutes} minutes
              </strong>
            </div>

            <p className="risk-message">
              {journey.risk_message ||
                "Your connection assessment is available."}
            </p>

            {journey.alternative_service && (
              <p className="subtext">
                {journey.alternative_service}
              </p>
            )}
          </div>

          <button
            className="primary-btn"
            onClick={() => setActiveView("simulator")}
          >
            Test a train delay →
          </button>
        </>
      )}
    </div>
  );

  // ==========================================
  // DELAY SIMULATOR PAGE
  // ==========================================

  const renderSimulator = () => (
    <div className="content-page">
      <div className="page-intro">
        <span className="eyebrow">SCENARIO ANALYSIS</span>
        <h1>
          What if your train <span>gets delayed?</span>
        </h1>
        <p>
          Explore different delay scenarios and understand their impact
          on your next connection.
        </p>
      </div>

      {!journey ? (
        <div className="panel empty-state">
          <span>⌁</span>
          <h2>Create a journey first</h2>
          <p>The delay simulator needs a journey to assess.</p>
          <button
            className="primary-btn"
            onClick={() => setActiveView("create")}
          >
            Create journey →
          </button>
        </div>
      ) : (
        <div className="simulator-layout">
          <div className="panel simulator-panel">
            <span className="eyebrow">
              DELAY CONTROL CENTRE
            </span>
            <h2>Run a delay simulation</h2>
            <p className="subtext">
              Select a delay between 0 and 180 minutes.
            </p>

            <div className="delay-display">
              <strong>{delay}</strong>
              <span>MINUTES</span>
            </div>

            <input
              className="delay-range"
              type="range"
              min="0"
              max="180"
              step="1"
              value={delay}
              onChange={(e) =>
                setDelay(Number(e.target.value))
              }
              disabled={loading}
            />

            <div className="range-labels">
              <span>0 min</span>
              <span>90 min</span>
              <span>180 min</span>
            </div>

            <label>Enter delay manually</label>

            <div className="manual-delay">
              <input
                type="number"
                min="0"
                max="180"
                value={delay}
                onChange={(e) =>
                  setDelay(
                    e.target.value === ""
                      ? 0
                      : Number(e.target.value)
                  )
                }
                disabled={loading}
              />
              <span>minutes</span>
            </div>

            <div className="preset-row">
              {[0, 15, 30, 45, 60, 90].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`preset-btn ${
                    delay === value ? "selected" : ""
                  }`}
                  onClick={() => setDelay(value)}
                  disabled={loading}
                >
                  {value}m
                </button>
              ))}
            </div>

            <button
              className="primary-btn full-btn"
              onClick={simulateDelay}
              disabled={loading}
            >
              {loading
                ? "Calculating risk..."
                : "Run simulation →"}
            </button>

            <p className="last-delay">
              Last applied delay:{" "}
              <strong>{appliedDelay} minutes</strong>
            </p>
          </div>

          <div className="panel result-panel">
            <span className="eyebrow">
              LIVE RISK ASSESSMENT
            </span>
            <h2>Connection status</h2>

            <div className={`risk-result ${statusClass()}`}>
              <span className="risk-symbol">
                {status === "SAFE"
                  ? "✓"
                  : status === "AT_RISK"
                    ? "!"
                    : "◉"}
              </span>
              <strong>{status.replace("_", " ")}</strong>
              <small>Current assessment</small>
            </div>

            <div className="metric-grid">
              <div className="metric">
                <span>Predicted arrival</span>
                <strong>
                  {formatTime(journey.predicted_arrival)}
                </strong>
              </div>

              <div className="metric">
                <span>Transfer slack</span>
                <strong>
                  {journey.transfer_slack_minutes ?? "—"} min
                </strong>
              </div>
            </div>

            <p className="risk-message">
              {journey.risk_message ||
                "Run a simulation to update your connection assessment."}
            </p>

            {journey.alternative_service && (
              <p className="subtext">
                {journey.alternative_service}
              </p>
            )}

            <div className="simulation-note">
              <strong>How it works</strong>
              <p>
                The selected delay is sent to the backend, which
                recalculates the predicted arrival and connection risk.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ==========================================
  // AUTHENTICATION SCREEN
  // ==========================================

  if (authChecking) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <h2>FOG MODE</h2>
          <p>Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!token || !currentUser) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="auth-brand">🌫️</div>
          <h1>FOG MODE</h1>
          <p className="auth-subtitle">
            SMART RAIL PROTECTION
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={
                authMode === "login" ? "selected" : ""
              }
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
              }}
            >
              Login
            </button>

            <button
              type="button"
              className={
                authMode === "register" ? "selected" : ""
              }
              onClick={() => {
                setAuthMode("register");
                setAuthError("");
              }}
            >
              Register
            </button>
          </div>

          <h2>
            {authMode === "login"
              ? "Welcome back"
              : "Create your account"}
          </h2>

          <p className="auth-description">
            {authMode === "login"
              ? "Log in to protect your railway connections."
              : "Create your personal Fog Mode account."}
          </p>

          <form onSubmit={handleAuth}>
            {authMode === "register" && (
              <label>
                Full name
                <input
                  type="text"
                  value={authName}
                  onChange={(e) =>
                    setAuthName(e.target.value)
                  }
                  placeholder="Enter your name"
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                value={authEmail}
                onChange={(e) =>
                  setAuthEmail(e.target.value)
                }
                placeholder="Enter your email"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={authPassword}
                onChange={(e) =>
                  setAuthPassword(e.target.value)
                }
                placeholder="Enter your password"
                autoComplete={
                  authMode === "login"
                    ? "current-password"
                    : "new-password"
                }
                minLength={
                  authMode === "register" ? 8 : 1
                }
                maxLength={128}
                required
              />
            </label>

            {authError && (
              <div className="auth-error">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={authLoading}
            >
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                  ? "Login to Fog Mode"
                  : "Create Account"}
            </button>
          </form>

          <p className="auth-switch">
            {authMode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() => {
                setAuthMode(
                  authMode === "login"
                    ? "register"
                    : "login"
                );
                setAuthError("");
              }}
            >
              {authMode === "login"
                ? "Register"
                : "Login"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN LAYOUT
  // ==========================================

  return (
    <div
      className="app-shell"
      style={{
        "--bg": theme.bg,
        "--card": theme.card,
        "--sidebar": theme.sidebar,
        "--text": theme.text,
        "--muted": theme.muted,
        "--primary": theme.primary,
        "--secondary": theme.secondary,
        "--accent": theme.accent,
        "--border": theme.border,
        "--tile": theme.tile,
      }}
    >
      {showThemePicker && (
        <ThemePicker
          currentTheme={themeName}
          onSelect={setThemeName}
          onClose={() => setShowThemePicker(false)}
        />
      )}

      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-symbol">🌫</div>
          <div>
            <strong>FOG MODE</strong>
            <small>SMART RAIL PROTECTION</small>
          </div>
        </div>

        <div className="nav-caption">WORKSPACE</div>

        <nav className="side-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${
                activeView === item.id ? "active" : ""
              }`}
              onClick={() => {
                setActiveView(item.id);
                setError("");
                setMessage("");
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {activeView === item.id && (
                <span className="nav-active-dot" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="cloud-status">
            <span className="cloud-dot" />
            <div>
              <strong>Cloud connected</strong>
              <small>Backend API configured</small>
            </div>
          </div>
          <div className="sidebar-footer">
            FOG MODE · WINTER 2026
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <span className="breadcrumb">WORKSPACE / </span>
            <strong>{pageTitle[activeView]}</strong>
          </div>

          <div className="topbar-right">
            <button
              className="theme-open-btn"
              onClick={() => setShowThemePicker(true)}
            >
              Themes
            </button>

            <span className="live-indicator">
              <i /> SYSTEM ONLINE
            </span>

            <div className="user-account">
              <div className="user-info">
                <strong>
                  {currentUser?.name || "User"}
                </strong>
                <small>{currentUser?.email}</small>
              </div>

              <button
                className="logout-btn"
                onClick={logout}
                title="Log out"
              >
                ↪ Logout
              </button>
            </div>
          </div>
        </header>

        <main className="main-content">
          {message && (
            <div className="message">
              ✓ {message}
            </div>
          )}

          {error && (
            <div className="error-message">
              ⚠ {error}
            </div>
          )}

          {activeView === "dashboard" && renderDashboard()}
          {activeView === "create" && renderCreate()}
          {activeView === "journey" && renderJourney()}
          {activeView === "simulator" && renderSimulator()}

          <footer className="page-footer">
            <span>FOG MODE</span>
            <span>
              SMARTER CONNECTIONS · SAFER JOURNEYS
            </span>
            <span>DEMO ENVIRONMENT</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
