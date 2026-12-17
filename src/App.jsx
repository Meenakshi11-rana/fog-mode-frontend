
import { useState } from "react";
import "./App.css";

const API = "https://6mgxw46z7lbmum7e4o3qayy5xy0rnsso.lambda-url.ap-southeast-2.on.aws";

function App() {
  const [form, setForm] = useState({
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
  });

  const [journey, setJourney] = useState(null);
  const [delay, setDelay] = useState(0);
  const [appliedDelay, setAppliedDelay] = useState(0);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const update = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  // NORMALIZE API RESPONSE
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

  // READ API RESPONSE
  const readResponse = async (response) => {
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        JSON.stringify(data.detail || data)
      );
    }

    return data;
  };

  // CREATE JOURNEY
  const createJourney = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");
    setJourney(null);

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
        throw new Error("Please enter valid journey dates and times.");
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
          scheduled_departure: form.second_scheduled_departure,
        },

        interchange_minutes: Number(
          form.interchange_buffer_minutes
        ),
      };

      console.log("CREATE JOURNEY PAYLOAD:", payload);

      const response = await fetch(
        `${API}/api/journeys`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const createdData = await readResponse(response);

      if (!createdData.journey_id) {
        throw new Error("Journey ID was not returned.");
      }

      // INITIAL RISK CALCULATION
      const riskResponse = await fetch(
        `${API}/api/journeys/${createdData.journey_id}/simulate-delay`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            delay_minutes: 0,
          }),
        }
      );

      const riskData = await readResponse(riskResponse);

      console.log(
        "INITIAL RISK RESPONSE:",
        JSON.stringify(riskData, null, 2)
      );

      setJourney(normalizeJourney(riskData));
      setDelay(0);
      setAppliedDelay(0);

      setMessage("Journey created and risk calculated successfully!");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // SIMULATE DELAY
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
      setError("Enter a delay between 0 and 180 minutes.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        delay_minutes: selectedDelay,
      };

      console.log("SELECTED DELAY:", selectedDelay);
      console.log("REQUEST PAYLOAD:", payload);

      const response = await fetch(
        `${API}/api/journeys/${journey.journey_id}/simulate-delay`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await readResponse(response);

      console.log(
        "SIMULATION RESPONSE:",
        JSON.stringify(data, null, 2)
      );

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

  // STATUS
  const status = journey?.risk_status || "PENDING";

  const getStatusClass = () => {
    if (status === "SAFE") return "safe";
    if (status === "WARNING") return "warning";
    if (status === "AT_RISK") return "at_risk";
    return "pending";
  };

  // TIME FORMAT
  const formatTime = (time) => {
    if (!time) return "—";

    const date = new Date(time);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="app">

      <header className="topbar">
        <div className="brand">
          <span>🌫️</span> FOG MODE
        </div>

        <span className="tagline">
          Smart Train Connection Protection
        </span>
      </header>

      <main className="container">

        <section className="hero">
          <span className="eyebrow">
            SMART RAIL JOURNEY MONITOR
          </span>

          <h1>
            Never miss your
            <br />
            <span>next connection.</span>
          </h1>

          <p>
            Monitor connection risks, simulate train delays
            and stay one step ahead of your journey.
          </p>
        </section>

        {message && (
          <div className="message">
            <span>✓ </span>
            {message}
          </div>
        )}

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        <div className="dashboard">

          {/* JOURNEY FORM */}
          <section className="panel">
            <h2>Plan your journey</h2>

            <p className="subtext">
              Enter your connecting train details.
            </p>

            <form onSubmit={createJourney}>

              <label>Passenger name</label>
              <input
                name="passenger_name"
                value={form.passenger_name}
                onChange={update}
                required
                placeholder="Your name"
              />

              <div className="section-label">
                FIRST TRAIN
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

              <label>Source station</label>
              <input
                name="source_station"
                value={form.source_station}
                onChange={update}
                required
                placeholder="New Delhi"
              />

              <label>Interchange station</label>
              <input
                name="interchange_station"
                value={form.interchange_station}
                onChange={update}
                required
                placeholder="Agra Cantt"
              />

              <label>Scheduled arrival at interchange</label>

              <input
                type="datetime-local"
                name="first_scheduled_arrival"
                value={form.first_scheduled_arrival}
                onChange={update}
                required
              />

              <div className="section-label">
                CONNECTING TRAIN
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

              <label>Destination station</label>
              <input
                name="destination_station"
                value={form.destination_station}
                onChange={update}
                required
                placeholder="Bhopal"
              />

              <label>Connecting train departure</label>

              <input
                type="datetime-local"
                name="second_scheduled_departure"
                value={form.second_scheduled_departure}
                onChange={update}
                required
              />

              <label>Interchange buffer (minutes)</label>

              <input
                type="number"
                min="0"
                name="interchange_buffer_minutes"
                value={form.interchange_buffer_minutes}
                onChange={update}
                required
              />

              <button
                className="primary"
                type="submit"
                disabled={loading}
              >
                {loading ? "Creating..." : "Create journey →"}
              </button>

            </form>
          </section>

          {/* RIGHT COLUMN */}
          <section className="right-column">

            {/* CONNECTION STATUS */}
            <div className="panel status-panel">

              <div className="panel-heading">
                <div>
                  <h2>Connection status</h2>

                  <p className="subtext">
                    Your journey risk assessment
                  </p>
                </div>

                <span className={`status ${getStatusClass()}`}>
                  {status.replace("_", " ")}
                </span>
              </div>

              {journey ? (
                <>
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

                    <div className="metric">
                      <span>Applied delay</span>
                      <strong>{appliedDelay} min</strong>
                    </div>

                  </div>

                  <p className="risk-message">
                    {journey.risk_message ||
                      "Journey created. Simulate a delay to assess connection risk."}
                  </p>

                  {journey.alternative_service && (
                    <p className="subtext">
                      {journey.alternative_service}
                    </p>
                  )}

                  <div className="journey-info">
                    <p>
                      <strong>First train:</strong>{" "}
                      {journey.first_train?.train_name ||
                        form.first_train_name}
                    </p>

                    <p>
                      <strong>Connecting train:</strong>{" "}
                      {journey.second_train?.train_name ||
                        form.second_train_name}
                    </p>
                  </div>
                </>
              ) : (
                <div className="empty">
                  <span>🚆</span>
                  <p>
                    Your connection analysis will appear here
                    after you create a journey.
                  </p>
                </div>
              )}

            </div>

            {/* DELAY SIMULATOR */}
            <div className="panel">

              <h2>Delay simulator</h2>

              <p className="subtext">
                Test how a delay affects your connection.
              </p>

              <label>
                Simulated delay: {delay} minutes
              </label>

              <input
                type="range"
                min="0"
                max="180"
                step="1"
                value={delay}
                onChange={(e) =>
                  setDelay(Number(e.target.value))
                }
                disabled={!journey || loading}
              />

              <label>Enter delay manually (minutes)</label>

              <input
                type="number"
                min="0"
                max="180"
                step="1"
                value={delay}
                onChange={(e) =>
                  setDelay(
                    e.target.value === ""
                      ? 0
                      : Number(e.target.value)
                  )
                }
                disabled={!journey || loading}
              />

              <div className="range-labels">
                <span>0 min</span>
                <span>180 min</span>
              </div>

              <p className="subtext">
                Last applied delay: {appliedDelay} minutes
              </p>

              <button
                className="secondary"
                disabled={!journey || loading}
                onClick={simulateDelay}
                type="button"
              >
                {loading ? "Simulating..." : "Simulate delay →"}
              </button>

            </div>

            <div className="disclaimer">
              <strong>Demo mode</strong>

              <p>
                Train information and delays are simulated.
                Always verify actual train schedules with
                the official railway service.
              </p>
            </div>

          </section>
        </div>
      </main>

      <footer>
        FOG MODE · SMARTER CONNECTIONS · SAFER JOURNEYS
      </footer>

    </div>
  );
}

export default App;
