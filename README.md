# AIoT-Powered Smart Campus Digital Twin with Intelligent Resource Management

A full-stack real-time smart campus monitoring platform connecting physical **ESP32-based IoT hardware** with an interactive **Three.js 3D miniature campus**, **Chart.js live analytics**, and a **Node.js/Express backend proxy**.

---

## Hardware Status

### Active (Existing ESP32 Firmware — Unmodified)
- **ESP32 Microcontroller** on OPPO mobile hotspot (`http://10.30.92.159/data`)
- **2× IR Sensors** — student entry/exit counting (`students`, `classroom`)
- **DHT11 Sensor** — temperature (`temperature` °C) and humidity (`humidity` %)
- **HC-SR04 Ultrasonic Sensor** — water storage tank level (`waterLevel` %, `waterStatus`)
- **Automatic LED Lighting** — occupancy-based relay/LED state (`light`)

### Unavailable / Planned Expansion
- **INA219 Energy Monitoring Sensor** — displayed honestly as `Sensor Not Connected` (zero fake data).
- **Air Quality Sensor** — displayed honestly as `Sensor Not Connected` (zero fake data).
- **Classroom 2 (Block B) ESP32 Node** — displayed honestly as `Sensor Not Connected` in both the dashboard and 3D Digital Twin.

---

## Architecture & Project Structure

```text
Smart-Campus-Digital-Twin/
├── frontend/               # React 18 + Vite + Three.js + Chart.js dashboard
│   ├── src/
│   │   ├── api/            # Local Express backend API client
│   │   ├── components/     # Campus3D (Three.js), Sidebar, MetricCard, SensorCharts
│   │   ├── hooks/          # useSensorData (2s polling, stale/offline tracking)
│   │   ├── pages/          # Overview, 3D Twin, Classroom, Water, Energy, Analytics, AI, Settings
│   │   └── utils/          # Timestamp, status & CSV export helpers
│   └── vite.config.js      # Dev server proxy (/api -> http://localhost:5000)
├── backend/                # Node.js + Express backend proxy & ESP32 poller
│   └── src/
│       ├── config.js       # .env loader, IP validation & runtime override persistence
│       ├── server.js       # REST API endpoints & CORS protection
│       └── services/       # esp32Poller, databaseService (stub), mlService (stub), aiAssistantService (stub)
├── firmware/               # Read-only reference docs for existing ESP32 /data JSON contract
├── database/               # Planned MySQL schema (schema.sql) for next phase
├── machine-learning/       # Planned Python, Pandas & Scikit-learn model stubs
├── ai-assistant/           # Planned Gemini API campus assistant documentation
├── assets/                 # Space for campus screenshots, diagrams & 3D assets
├── .env.example            # Configuration template
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 18` (verified with `v24.12.0`)
- **npm** `>= 9` (verified with `11.6.2`)
- Laptop and ESP32 connected to the same hotspot/LAN (default: `10.30.92.159`)

---

## Configuration

Copy `.env.example` to `backend/.env` if you want to customize environment defaults:

```powershell
Copy-Item .env.example backend\.env
```

Key environment variables:
- `PORT=5000` — Express backend port
- `ESP32_IP=10.30.92.159` — ESP32 IP address (also changeable live in the **Settings** page)
- `ESP32_ENDPOINT_PATH=/data` — existing ESP32 JSON route
- `ESP32_POLL_INTERVAL_MS=2000` — polling cadence (2 seconds)
- `ESP32_TIMEOUT_MS=4500` — HTTP request timeout (accommodates mobile hotspot latency)
- `ESP32_STALE_AFTER_MS=10000` — age threshold before readings are flagged as **Stale**
- `LOW_WATER_THRESHOLD=20` — low-water warning banner & red 3D water tank threshold (%)
- `GEMINI_API_KEY=` — **future backend-only secret** (never exposed to `frontend/`)

---

## Running Locally

Open **two terminals** inside `Smart-Campus-Digital-Twin/`:

### Terminal 1 — Start Backend (Port 5000)

```powershell
cd backend
npm install   # already installed
npm run dev   # or: npm start
```

Backend endpoints:
- `GET /api/health` — backend health check
- `GET /api/sensors/latest` — latest validated ESP32 reading, connection state, alerts & unavailable sensors
- `GET /api/sensors/history` — in-memory ring buffer of actual incoming readings (permanent MySQL storage not yet enabled)
- `GET /api/sensors/status` — connection & alert summary
- `POST /api/sensors/poll-now` — trigger an immediate poll
- `GET /api/config` | `PUT /api/config` | `POST /api/config/reset` — manage ESP32 IP & polling settings
- `POST /api/config/test` — test reachability to a candidate ESP32 IP before saving
- `GET /api/modules/status` — status of future MySQL, Python ML & Gemini AI modules

### Terminal 2 — Start Frontend (Port 5173)

```powershell
cd frontend
npm install   # already installed
npm run dev
```

Open **http://localhost:5173** in your browser. Vite proxies all `/api/*` requests to `http://localhost:5000`, avoiding browser CORS issues.

### Production Build Check

```powershell
cd frontend
npm run build
```

---

## Features

- **Light Glassmorphic Dashboard** — white & soft-blue palette, responsive collapsible sidebar, live connection pill, and relative + clock last-updated timestamp.
- **Interactive 3D Digital Twin (Three.js)** — two classroom buildings with doors, windows, desks, chairs, whiteboards, ceiling LED panels, landscaping, pathways, and an elevated translucent water storage tank.
  - Physical `light: "ON"` illuminates Classroom 1's virtual ceiling panels and interior lights.
  - Physical `students` count updates Classroom 1 occupancy strip and visible miniature student indicators.
  - Physical `waterLevel` smoothly animates the water tank volume (turns coral-red when `<= 20%`).
  - Camera presets (`Overview`, `Classroom 1`, `Classroom 2`, `Water Tank`), **Roof Cutaway** toggle, mouse orbit/zoom/pan, and clickable inspector cards.
- **Real-Time Charts (Chart.js)** — Student Occupancy, Temperature, Humidity, and Water Level using actual incoming ESP32 readings held in memory, with **CSV export** and clear MySQL pending notice.
- **Honest Failure Handling** — displays `Connected`, `Stale Data`, `Disconnected`, or `Backend Offline` with exact timestamps and errors. Missing hardware readings are **never** replaced with fake live data.
- **Future Integration Stubs** — modular sections and code stubs ready for MySQL (`database/`), Python ML (`machine-learning/`), and Gemini AI (`ai-assistant/`).

---

## Verification Notes

During development on this machine:
1. **Direct ESP32 hardware test (`http://10.21.75.159/data`)**: Initially succeeded with **HTTP 200** and returned real sensor JSON:
   ```json
   {"students":0,"classroom":"EMPTY","temperature":30.2,"humidity":55.0,"light":"OFF","waterLevel":96.6,"waterStatus":"FULL"}
   ```
2. **Backend API smoke test**: Verified `/api/health`, `/api/sensors/latest`, `/api/sensors/history`, `/api/config`, and `/api/modules/status` all responded cleanly. During that test window, the ESP32 stopped responding to both Node and ICMP ping (`Request timed out`), confirming the backend properly reports `status: "disconnected"`, `data: null`, and empty history without generating fake readings. Reconnect the ESP32 to the OPPO hotspot (or update its current DHCP IP in **Settings**) to resume live streaming.
3. **Frontend production build**: `npm run build` completed cleanly with code-split bundles (`three`, `charts`, `index`).
