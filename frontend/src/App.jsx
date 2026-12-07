import { useEffect, useState } from "react";

const API_BASE = "/api";

const TEST_ACCOUNTS = [
  { role: "Passenger", email: "maria@trikego.test", password: "password" },
  { role: "Driver", email: "pedro@trikego.test", password: "password" },
  { role: "Dispatcher", email: "dispatcher@trikego.test", password: "password" },
];

const STATUS_BADGE_STYLES = {
  pending: { bg: "#fff7e0", color: "#8a5a00", border: "#f5d061" },
  accepted: { bg: "#e6f5fc", color: "#0263ab", border: "#9cd8f2" },
  arriving: { bg: "#e3f2fd", color: "#0369a1", border: "#7dd3fc" },
  on_trip: { bg: "#e0f2fe", color: "#034b81", border: "#38bdf8" },
  completed: { bg: "#e6f7ed", color: "#136f3a", border: "#86efac" },
  cancelled: { bg: "#fdecec", color: "#991b1b", border: "#fca5a5" },
  rejected: { bg: "#f3f4f6", color: "#374151", border: "#d1d5db" },
  reassigned: { bg: "#f3e8ff", color: "#6b21a8", border: "#d8b4fe" },
};

const SCENE_BG_DATA_URL = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%230b3c5d'/%3E%3Cstop offset='55%25' stop-color='%2310aee5'/%3E%3Cstop offset='100%25' stop-color='%2389d8f8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='900' fill='url(%23sky)'/%3E%3Ccircle cx='1240' cy='190' r='110' fill='%23ffffff' fill-opacity='0.14'/%3E%3Cpath d='M0 640 Q420 540 860 630 T1600 590 L1600 900 L0 900 Z' fill='%230c4a6e' fill-opacity='0.55'/%3E%3Cpath d='M0 710 Q480 630 960 720 T1600 680 L1600 900 L0 900 Z' fill='%23082f49' fill-opacity='0.78'/%3E%3Cg fill='%23062033' fill-opacity='0.72'%3E%3Crect x='90' y='440' width='70' height='270' rx='6'/%3E%3Crect x='175' y='380' width='90' height='330' rx='6'/%3E%3Crect x='280' y='470' width='65' height='240' rx='6'/%3E%3Crect x='1190' y='420' width='85' height='280' rx='6'/%3E%3Crect x='1290' y='360' width='105' height='340' rx='6'/%3E%3Crect x='1410' y='460' width='75' height='240' rx='6'/%3E%3C/g%3E%3Cpath d='M0 785 L1600 785' stroke='%23ffffff' stroke-opacity='0.28' stroke-width='4' stroke-dasharray='26 18'/%3E%3C/svg%3E")`;

const styles = {
  viewport: {
    minHeight: "100vh",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    backgroundImage: SCENE_BG_DATA_URL,
    backgroundSize: "cover",
    backgroundPosition: "center",
    color: "#0f2942",
    fontFamily: "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif",
  },
  navbar: {
    width: "100%",
    boxSizing: "border-box",
    padding: "1rem 2.25rem",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "1rem",
    flexWrap: "wrap",
    background: "rgba(8, 35, 58, 0.42)",
    backdropFilter: "blur(10px)",
    borderBottom: "1px solid rgba(255, 255, 255, 0.16)",
    color: "#ffffff",
  },
  brandWrap: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  brandMark: {
    width: "38px",
    height: "38px",
    borderRadius: "10px",
    background: "linear-gradient(135deg, #10aee5, #0390f9)",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
    fontSize: "1.05rem",
    color: "#ffffff",
    boxShadow: "0 4px 12px rgba(3, 144, 249, 0.35)",
  },
  navActions: {
    display: "flex",
    alignItems: "center",
    gap: "0.65rem",
    flexWrap: "wrap",
  },
  navPillBtn: {
    background: "transparent",
    color: "#ffffff",
    border: "1px solid rgba(255, 255, 255, 0.38)",
    borderRadius: "8px",
    padding: "0.48rem 0.95rem",
    fontSize: "0.88rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  navActiveBtn: {
    background: "#10aee5",
    color: "#ffffff",
    border: "1px solid #5cd0f8",
    borderRadius: "8px",
    padding: "0.48rem 0.95rem",
    fontSize: "0.88rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  mainCenter: {
    flex: 1,
    width: "100%",
    boxSizing: "border-box",
    padding: "2rem 2.25rem 3rem",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  authStage: {
    width: "100%",
    maxWidth: "980px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
    gap: "1.5rem",
    alignItems: "stretch",
  },
  glassCard: {
    background: "rgba(255, 255, 255, 0.86)",
    backdropFilter: "blur(16px)",
    WebkitBackdropFilter: "blur(16px)",
    borderRadius: "14px",
    border: "1px solid rgba(255, 255, 255, 0.65)",
    padding: "1.6rem",
    boxShadow: "0 16px 40px rgba(6, 32, 51, 0.24)",
  },
  scrollableCard: {
    maxHeight: "420px",
    overflowY: "auto",
    paddingRight: "0.4rem",
  },
  dashboardWrap: {
    width: "100%",
    maxWidth: "1200px",
  },
  dashboardGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
    gap: "1.35rem",
    alignItems: "start",
  },
  sectionTitle: {
    margin: "0 0 0.9rem",
    fontSize: "1.15rem",
    fontWeight: 800,
    color: "#0f2942",
  },
  formGrid: {
    display: "grid",
    gap: "0.8rem",
  },
  inlineForm: {
    display: "flex",
    gap: "0.65rem",
    flexWrap: "wrap",
    alignItems: "center",
  },
  input: {
    flex: "1 1 160px",
    padding: "0.68rem 0.85rem",
    borderRadius: "8px",
    border: "1px solid #bfd3e3",
    fontSize: "0.94rem",
    background: "rgba(255, 255, 255, 0.92)",
    color: "#0f2942",
    outline: "none",
  },
  primaryBtn: {
    background: "#10aee5",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    padding: "0.68rem 1.15rem",
    fontSize: "0.9rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryBtn: {
    background: "rgba(255, 255, 255, 0.85)",
    color: "#0277bd",
    border: "1.5px solid #10aee5",
    borderRadius: "8px",
    padding: "0.52rem 0.9rem",
    fontSize: "0.85rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  dangerBtn: {
    background: "#fff5f5",
    color: "#b91c1c",
    border: "1px solid #fca5a5",
    borderRadius: "8px",
    padding: "0.42rem 0.78rem",
    fontSize: "0.82rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  actionBtn: {
    background: "#0390f9",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    padding: "0.45rem 0.8rem",
    fontSize: "0.82rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  list: {
    listStyle: "none",
    padding: 0,
    margin: 0,
    display: "grid",
    gap: "0.65rem",
  },
  listItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.65rem",
    padding: "0.78rem 0.95rem",
    background: "rgba(255, 255, 255, 0.72)",
    border: "1px solid rgba(15, 41, 66, 0.1)",
    borderRadius: "10px",
    fontSize: "0.9rem",
  },
};

function StatusBadge({ status }) {
  const palette = STATUS_BADGE_STYLES[status] || {
    bg: "#eef2f6",
    color: "#334155",
    border: "#cbd5e1",
  };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "0.2rem 0.58rem",
        borderRadius: "999px",
        fontSize: "0.74rem",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.04em",
        background: palette.bg,
        color: palette.color,
        border: `1px solid ${palette.border}`,
      }}
    >
      {status}
    </span>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("passenger");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Shared & role data
  const [rides, setRides] = useState([]);
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [pendingApplications, setPendingApplications] = useState([]);
  const [usersList, setUsersList] = useState([]);

  // Passenger form state
  const [pickupLat, setPickupLat] = useState("8.4542000");
  const [pickupLng, setPickupLng] = useState("124.6319000");

  // Dispatcher driver-registration form state
  const [driverUserId, setDriverUserId] = useState("3");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [tricyclePlate, setTricyclePlate] = useState("");
  const [allowRolePromotion, setAllowRolePromotion] = useState(false);

  const selectedUser = usersList.find((u) => String(u.id) === String(driverUserId));
  const isProtectedSelectedUser =
    Number(driverUserId) === 1 || (selectedUser && selectedUser.role === "dispatcher");
  const needsRolePromotion = Boolean(
    selectedUser && selectedUser.role !== "driver" && !isProtectedSelectedUser
  );

  const latestRide = rides[0];
  const hasActiveRide = latestRide
    ? ["pending", "accepted", "arriving", "on_trip"].includes(latestRide.status)
    : false;

  async function apiRequest(endpoint, options = {}) {
    setError("");
    const res = await fetch(`${API_BASE}/${endpoint}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.message || `Request failed (${res.status})`);
    }
    return data;
  }

  async function loadRoleData(currentUser = user) {
    if (!currentUser) return;
    try {
      const ridesData = await apiRequest("rides.php");
      setRides(Array.isArray(ridesData) ? ridesData : ridesData.rides || []);

      if (currentUser.role === "driver" || currentUser.role === "dispatcher") {
        const tripsData = await apiRequest("trips.php");
        setTrips(Array.isArray(tripsData) ? tripsData : tripsData.trips || []);
      }

      if (currentUser.role === "dispatcher") {
        const driversData = await apiRequest("drivers.php?include_applications=1");
        if (Array.isArray(driversData)) {
          setDrivers(driversData);
          setPendingApplications([]);
          setUsersList([]);
        } else {
          setDrivers(driversData.drivers || []);
          setPendingApplications(driversData.pending_applications || []);
          setUsersList(driversData.users || []);
        }
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const me = await apiRequest("auth.php");
        if (me && (me.user || me.role)) {
          const loggedInUser = me.user || me;
          setUser(loggedInUser);
          await loadRoleData(loggedInUser);
        }
      } catch {
        // Not logged in yet
      }
    })();
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setNotice("");
    try {
      const res = await apiRequest("auth.php", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const loggedInUser = res.user || res;
      setUser(loggedInUser);
      setEmail("");
      setPassword("");
      setNotice(`Logged in as ${loggedInUser.full_name || loggedInUser.email} (${loggedInUser.role})`);
      await loadRoleData(loggedInUser);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setNotice("");
    try {
      const res = await apiRequest("auth.php", {
        method: "POST",
        body: JSON.stringify({
          action: "register",
          full_name: fullName,
          email,
          password,
          role,
        }),
      });

      if (res.user || res.role) {
        const loggedInUser = res.user || res;
        setUser(loggedInUser);
        setFullName("");
        setEmail("");
        setPassword("");
        setNotice(`Registered and logged in as ${loggedInUser.full_name || loggedInUser.email} (${loggedInUser.role})`);
        await loadRoleData(loggedInUser);
      } else {
        setFullName("");
        setEmail("");
        setPassword("");
        setAuthMode("login");
        setNotice("Account registered. You can now log in.");
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLogout() {
    setNotice("");
    try {
      await apiRequest("auth.php", { method: "DELETE" });
    } catch {
      // Ignore
    }
    setUser(null);
    setRides([]);
    setTrips([]);
    setDrivers([]);
    setPendingApplications([]);
    setUsersList([]);
  }

  // Passenger: Book ride
  async function handleBookRide(e) {
    e.preventDefault();
    setNotice("");
    try {
      await apiRequest("rides.php", {
        method: "POST",
        body: JSON.stringify({
          pickup_lat: Number(pickupLat),
          pickup_lng: Number(pickupLng),
        }),
      });
      setNotice("Ride request submitted.");
      await loadRoleData();
    } catch (err) {
      setError(err.message);
    }
  }

  // Passenger: Cancel ride
  async function handleCancelRide(rideId) {
    setNotice("");
    try {
      await apiRequest("rides.php", {
        method: "PUT",
        body: JSON.stringify({ id: rideId, status: "cancelled" }),
      });
      setNotice(`Ride #${rideId} cancelled.`);
      await loadRoleData();
    } catch (err) {
      setError(err.message);
    }
  }

  // Driver: Accept ride
  async function handleAcceptRide(rideId) {
    setNotice("");
    try {
      await apiRequest("trips.php", {
        method: "POST",
        body: JSON.stringify({ ride_id: rideId }),
      });
      setNotice(`Accepted ride #${rideId}.`);
      await loadRoleData();
    } catch (err) {
      setError(err.message);
    }
  }

  // Driver / Dispatcher: Update trip status
  async function handleTripStatus(tripId, status) {
    setNotice("");
    try {
      await apiRequest("trips.php", {
        method: "PUT",
        body: JSON.stringify({ trip_id: tripId, status }),
      });
      setNotice(`Trip #${tripId} marked as ${status}.`);
      await loadRoleData();
    } catch (err) {
      setError(err.message);
    }
  }

  // Dispatcher: Register / verify driver
  async function handleRegisterDriver(e) {
    e.preventDefault();
    setNotice("");
    try {
      await apiRequest("drivers.php", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(driverUserId),
          license_number: licenseNumber,
          tricycle_plate: tricyclePlate,
          allow_role_promotion: needsRolePromotion ? allowRolePromotion : false,
        }),
      });
      setLicenseNumber("");
      setTricyclePlate("");
      setAllowRolePromotion(false);
      setNotice("Driver verified and registered.");
      await loadRoleData();
    } catch (err) {
      setError(err.message);
    }
  }

  // Dispatcher: Reject pending driver application
  async function handleRejectApplication(applicationId) {
    setNotice("");
    try {
      await apiRequest("drivers.php", {
        method: "PUT",
        body: JSON.stringify({
          action: "reject_application",
          application_id: applicationId,
        }),
      });
      setNotice(`Application #${applicationId} rejected.`);
      await loadRoleData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={styles.viewport}>
      <nav style={styles.navbar}>
        <div style={styles.brandWrap}>
          <div style={styles.brandMark}>TG</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: "1.1rem", letterSpacing: "-0.01em" }}>
              TrikeGo Dispatch
            </div>
            <div style={{ fontSize: "0.78rem", opacity: 0.85 }}>
              Street Tricycle Booking &amp; Live Dispatch
            </div>
          </div>
        </div>

        {!user ? (
          <div style={styles.navActions}>
            <button
              type="button"
              onClick={() => {
                setError("");
                setAuthMode("login");
              }}
              style={authMode === "login" ? styles.navActiveBtn : styles.navPillBtn}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setError("");
                setAuthMode("register");
              }}
              style={authMode === "register" ? styles.navActiveBtn : styles.navPillBtn}
            >
              Register
            </button>
          </div>
        ) : (
          <div style={styles.navActions}>
            <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>
              {user.full_name || user.email} ({user.role})
            </span>
            <button type="button" onClick={handleLogout} style={styles.navPillBtn}>
              Log Out
            </button>
          </div>
        )}
      </nav>

      <main style={styles.mainCenter}>
        <div style={{ width: "100%", maxWidth: user ? "1200px" : "980px" }}>
          {error && (
            <div
              style={{
                background: "rgba(254, 226, 226, 0.94)",
                border: "1px solid #f87171",
                color: "#991b1b",
                padding: "0.8rem 1rem",
                borderRadius: "10px",
                marginBottom: "1rem",
                fontSize: "0.92rem",
              }}
            >
              <strong>Error:</strong> {error}
            </div>
          )}

          {notice && (
            <div
              style={{
                background: "rgba(220, 252, 231, 0.94)",
                border: "1px solid #4ade80",
                color: "#14532d",
                padding: "0.8rem 1rem",
                borderRadius: "10px",
                marginBottom: "1rem",
                fontSize: "0.92rem",
              }}
            >
              {notice}
            </div>
          )}
        </div>

        {!user ? (
          <div style={styles.authStage}>
            <div style={styles.glassCard}>
              {authMode === "login" ? (
                <div>
                  <h2 style={styles.sectionTitle}>Login</h2>
                  <form onSubmit={handleLogin} style={styles.formGrid}>
                    <input
                      type="email"
                      placeholder="Email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      style={styles.input}
                    />
                    <input
                      type="password"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      style={styles.input}
                    />
                    <button type="submit" style={styles.primaryBtn}>
                      Log In
                    </button>
                  </form>
                  <p style={{ margin: "0.9rem 0 0", fontSize: "0.86rem", color: "#334e68" }}>
                    Don&apos;t have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setAuthMode("register");
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: "#0277bd",
                        fontWeight: 700,
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                    >
                      Register
                    </button>
                  </p>
                </div>
              ) : (
                <div>
                  <h2 style={styles.sectionTitle}>Register</h2>
                  <form onSubmit={handleRegister} style={styles.formGrid}>
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      style={styles.input}
                    />
                    <input
                      type="email"
                      placeholder="Email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      style={styles.input}
                    />
                    <input
                      type="password"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      style={styles.input}
                    />
                    <select value={role} onChange={(e) => setRole(e.target.value)} style={styles.input}>
                      <option value="passenger">Passenger</option>
                      <option value="driver">Driver</option>
                    </select>
                    <button type="submit" style={styles.primaryBtn}>
                      Create Account
                    </button>
                  </form>
                  <p style={{ margin: "0.9rem 0 0", fontSize: "0.86rem", color: "#334e68" }}>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setAuthMode("login");
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: "#0277bd",
                        fontWeight: 700,
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                    >
                      Login
                    </button>
                  </p>
                </div>
              )}
            </div>

            <div style={styles.glassCard}>
              <h3 style={styles.sectionTitle}>Quick Demo Accounts</h3>
              <p style={{ margin: "0 0 0.85rem", fontSize: "0.86rem", color: "#334e68" }}>
                Autofill test users (password: <code>password</code>):
              </p>
              <ul style={styles.list}>
                {TEST_ACCOUNTS.map((acc) => (
                  <li key={acc.email} style={styles.listItem}>
                    <div>
                      <strong>{acc.role}</strong>
                      <div style={{ fontSize: "0.82rem", color: "#486581" }}>{acc.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setEmail(acc.email);
                        setPassword(acc.password);
                      }}
                      style={styles.secondaryBtn}
                    >
                      Use {acc.role}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div style={styles.dashboardWrap}>
            {user.role === "passenger" && (
              <div style={styles.dashboardGrid}>
                <div style={styles.glassCard}>
                  <h2 style={styles.sectionTitle}>Request a Tricycle</h2>
                  {hasActiveRide ? (
                    <div
                      style={{
                        background: "rgba(224, 242, 254, 0.9)",
                        border: "1px solid #7dd3fc",
                        color: "#034b81",
                        padding: "0.85rem 1rem",
                        borderRadius: "8px",
                        fontSize: "0.9rem",
                      }}
                    >
                      You already have an active ride request. You can book another once your current ride is{" "}
                      <strong>completed</strong>, <strong>cancelled</strong>, or <strong>rejected</strong>.
                    </div>
                  ) : (
                    <form onSubmit={handleBookRide} style={styles.inlineForm}>
                      <input
                        type="text"
                        placeholder="Pickup Latitude"
                        value={pickupLat}
                        onChange={(e) => setPickupLat(e.target.value)}
                        required
                        style={styles.input}
                      />
                      <input
                        type="text"
                        placeholder="Pickup Longitude"
                        value={pickupLng}
                        onChange={(e) => setPickupLng(e.target.value)}
                        required
                        style={styles.input}
                      />
                      <button type="submit" style={styles.primaryBtn}>
                        Request Trike
                      </button>
                    </form>
                  )}
                </div>

                <div style={styles.glassCard}>
                  <h3 style={styles.sectionTitle}>Rides</h3>
                  {rides.length === 0 ? (
                    <p style={{ margin: 0, color: "#486581", fontSize: "0.9rem" }}>No ride requests yet.</p>
                  ) : (
                    <ul style={styles.list}>
                      {rides.map((r) => (
                        <li key={r.id} style={styles.listItem}>
                          <div>
                            <strong>Ride #{r.id}</strong>{" "}
                            <span style={{ color: "#486581" }}>
                              ({r.pickup_lat}, {r.pickup_lng})
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                            <StatusBadge status={r.status} />
                            {r.status === "pending" && (
                              <button
                                type="button"
                                onClick={() => handleCancelRide(r.id)}
                                style={styles.dangerBtn}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {user.role === "driver" && (
              <div style={styles.dashboardGrid}>
                <div style={styles.glassCard}>
                  <h2 style={styles.sectionTitle}>Trips</h2>
                  {trips.length === 0 ? (
                    <p style={{ margin: 0, color: "#486581", fontSize: "0.9rem" }}>No trips assigned yet.</p>
                  ) : (
                    <ul style={styles.list}>
                      {trips.map((t) => (
                        <li key={t.id} style={styles.listItem}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                            <strong>Trip #{t.id}</strong>
                            <span style={{ color: "#486581" }}>(Ride #{t.ride_id})</span>
                            <StatusBadge status={t.status} />
                          </div>
                          {!["completed", "cancelled"].includes(t.status) && (
                            <div style={{ display: "inline-flex", gap: "0.45rem", flexWrap: "wrap" }}>
                              {t.status === "accepted" && (
                                <button
                                  type="button"
                                  onClick={() => handleTripStatus(t.id, "arriving")}
                                  style={styles.secondaryBtn}
                                >
                                  Arriving
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleTripStatus(t.id, "on_trip")}
                                style={styles.actionBtn}
                              >
                                On Trip
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTripStatus(t.id, "completed")}
                                style={styles.primaryBtn}
                              >
                                Complete
                              </button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div style={styles.glassCard}>
                  <h3 style={styles.sectionTitle}>Available / Ride Requests</h3>
                  {rides.length === 0 ? (
                    <p style={{ margin: 0, color: "#486581", fontSize: "0.9rem" }}>No ride requests available.</p>
                  ) : (
                    <ul style={styles.list}>
                      {rides.map((r) => (
                        <li key={r.id} style={styles.listItem}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                            <strong>Ride #{r.id}</strong>
                            <span style={{ color: "#486581" }}>
                              ({r.pickup_lat}, {r.pickup_lng})
                            </span>
                            <StatusBadge status={r.status} />
                          </div>
                          {r.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => handleAcceptRide(r.id)}
                              style={styles.primaryBtn}
                            >
                              Accept Ride
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {user.role === "dispatcher" && (
              <div style={styles.dashboardGrid}>
                <div style={styles.glassCard}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.5rem",
                      marginBottom: "0.9rem",
                    }}
                  >
                    <h2 style={{ ...styles.sectionTitle, margin: 0 }}>Pending Driver Verifications</h2>
                    <StatusBadge status={pendingApplications.length > 0 ? "pending" : "completed"} />
                  </div>

                  {pendingApplications.length === 0 ? (
                    <p style={{ margin: 0, color: "#486581", fontSize: "0.9rem" }}>
                      No pending driver verifications.
                    </p>
                  ) : (
                    <ul style={styles.list}>
                      {pendingApplications.map((app) => (
                        <li key={app.application_id} style={styles.listItem}>
                          <div>
                            <strong>{app.full_name}</strong>{" "}
                            <span style={{ color: "#486581" }}>(User #{app.user_id})</span>
                            <div style={{ fontSize: "0.82rem", color: "#486581" }}>
                              {app.email}
                              {app.phone ? ` • ${app.phone}` : ""}
                            </div>
                          </div>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                            <StatusBadge status={app.status} />
                            <button
                              type="button"
                              onClick={() => {
                                setDriverUserId(String(app.user_id));
                                setAllowRolePromotion(false);
                                setNotice(
                                  `Selected User #${app.user_id} (${app.full_name})—enter license & plate to approve.`
                                );
                              }}
                              style={styles.actionBtn}
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectApplication(app.application_id)}
                              style={styles.dangerBtn}
                            >
                              Reject
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div style={styles.glassCard}>
                  <h2 style={styles.sectionTitle}>Register Driver</h2>
                  <form onSubmit={handleRegisterDriver} style={styles.formGrid}>
                    <div style={styles.inlineForm}>
                      <input
                        type="number"
                        placeholder="User ID"
                        value={driverUserId}
                        onChange={(e) => {
                          setDriverUserId(e.target.value);
                          setAllowRolePromotion(false);
                        }}
                        required
                        style={{ ...styles.input, flex: "0 1 110px" }}
                      />
                      <input
                        type="text"
                        placeholder="License Number"
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                        required
                        style={styles.input}
                      />
                      <input
                        type="text"
                        placeholder="Tricycle Plate"
                        value={tricyclePlate}
                        onChange={(e) => setTricyclePlate(e.target.value)}
                        required
                        style={styles.input}
                      />
                      <button type="submit" style={styles.primaryBtn}>
                        Register Driver
                      </button>
                    </div>

                    <div
                      style={{
                        padding: "0.55rem 0.75rem",
                        borderRadius: "8px",
                        background: "rgba(241, 245, 249, 0.9)",
                        border: "1px solid #cbd5e1",
                        fontSize: "0.84rem",
                        color: "#334155",
                      }}
                    >
                      {selectedUser ? (
                        <div>
                          Selected: <strong>#{selectedUser.id} {selectedUser.full_name}</strong> — Role:{" "}
                          <strong>{selectedUser.role}</strong>
                          {selectedUser.is_driver ? " (Already a driver)" : ""}
                        </div>
                      ) : (
                        <div>No user matches User ID #{driverUserId || "?"}.</div>
                      )}

                      {isProtectedSelectedUser && selectedUser && selectedUser.role !== "driver" && (
                        <div style={{ marginTop: "0.45rem", color: "#991b1b", fontWeight: 600 }}>
                          User #{selectedUser.id} ({selectedUser.role}) is protected—its role cannot be changed.
                        </div>
                      )}

                      {needsRolePromotion && (
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.45rem",
                            marginTop: "0.45rem",
                            color: "#991b1b",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={allowRolePromotion}
                            onChange={(e) => setAllowRolePromotion(e.target.checked)}
                          />
                          Promote {selectedUser.role} account to &ldquo;driver&rdquo;
                        </label>
                      )}
                    </div>
                  </form>
                </div>

                <div style={{ ...styles.glassCard, ...styles.scrollableCard }}>
                  <h3 style={styles.sectionTitle}>Registered Users Reference (Click to Select ID)</h3>
                  {usersList.length === 0 ? (
                    <p style={{ margin: 0, color: "#486581", fontSize: "0.9rem" }}>No users loaded.</p>
                  ) : (
                    <ul style={styles.list}>
                      {usersList.map((u) => {
                        const isSelected = String(u.id) === String(driverUserId);
                        const isProtected = Number(u.id) === 1 || u.role === "dispatcher";
                        return (
                          <li
                            key={u.id}
                            onClick={() => {
                              setDriverUserId(String(u.id));
                              setAllowRolePromotion(false);
                            }}
                            style={{
                              ...styles.listItem,
                              cursor: "pointer",
                              border: isSelected
                                ? "1.5px solid #0390f9"
                                : "1px solid rgba(15, 41, 66, 0.1)",
                              background: isSelected
                                ? "rgba(224, 242, 254, 0.9)"
                                : "rgba(255, 255, 255, 0.72)",
                            }}
                          >
                            <div>
                              <strong>#{u.id}</strong> — <strong>{u.full_name}</strong>{" "}
                              <span style={{ color: "#486581", fontSize: "0.82rem" }}>({u.email})</span>
                            </div>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                              <StatusBadge status={u.role} />
                              {isProtected && (
                                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#991b1b" }}>
                                  Protected
                                </span>
                              )}
                              {u.is_driver ? (
                                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#136f3a" }}>
                                  Driver
                                </span>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div style={styles.glassCard}>
                  <h3 style={styles.sectionTitle}>Drivers</h3>
                  <ul style={styles.list}>
                    {drivers.map((d) => (
                      <li key={d.id} style={styles.listItem}>
                        <span>
                          <strong>Driver #{d.id}</strong> (User #{d.user_id}) — Plate:{" "}
                          <strong>{d.tricycle_plate}</strong>
                        </span>
                        <span style={{ color: "#486581" }}>License: {d.license_number}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={styles.glassCard}>
                  <h3 style={styles.sectionTitle}>Trips</h3>
                  <ul style={styles.list}>
                    {trips.map((t) => (
                      <li key={t.id} style={styles.listItem}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                          <strong>Trip #{t.id}</strong>
                          <span style={{ color: "#486581" }}>
                            (Ride #{t.ride_id}, Driver #{t.driver_id})
                          </span>
                          <StatusBadge status={t.status} />
                        </div>
                        {user.role === "dispatcher" && ["accepted", "arriving"].includes(t.status) && (
                          <button
                            type="button"
                            onClick={() => handleTripStatus(t.id, "cancelled")}
                            style={styles.dangerBtn}
                          >
                            Cancel Trip
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={styles.glassCard}>
                  <h3 style={styles.sectionTitle}>Rides</h3>
                  <ul style={styles.list}>
                    {rides.map((r) => (
                      <li key={r.id} style={styles.listItem}>
                        <strong>Ride #{r.id}</strong>
                        <StatusBadge status={r.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}