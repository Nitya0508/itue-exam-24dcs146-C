# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 · Advanced Web Development Frameworks (Set A)  
**Stack:** React (Vite) + Express.js + MongoDB (Mongoose) + `jsonwebtoken` + `bcrypt` + `node-cache` + Node.js `EventEmitter`

---

## Folder Structure

```text
├── backend/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFoundHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   ├── parcelRoutes.js
│   │   └── userRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminPanel.jsx
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

---

## Setup & Run Instructions

### 1. MongoDB Setup
1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017`) or obtain a MongoDB Atlas connection string.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`.
3. Seed initial hubs (4 hubs, including 1 non-operational hub) and demo accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   Seeded demo accounts (for quick testing):
   - **Customer:** `customer@swiftparcel.in` / `password123`
   - **Agent:** `agent@swiftparcel.in` / `password123`
   - **Admin:** `admin@swiftparcel.in` / `password123`

### 2. Backend (`node server.js` or `npm start`)
```bash
cd backend
npm install
npm start
# or: node server.js
```
The Express API runs on `http://localhost:5000` (or `PORT` in `backend/.env`).

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open the Vite URL (default `http://localhost:5173`).

---

## Richardson Maturity Model (Task 3)

This API reaches **Level 2** of the Richardson Maturity Model because it organizes endpoints around distinct resource URIs (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) with meaningful status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not embed HATEOAS hypermedia links to advertise state transitions.

---

## Bundle Size & Lazy Loading Evidence (Task 2)

`AgentPanel` is loaded via `React.lazy(() => import('./pages/AgentPanel'))` inside `<Suspense>`, splitting agent tools out of the initial customer bundle:

| Build Variant | Main JS Bundle (`index-*.js`) | Lazy Chunk (`AgentPanel-*.js`) |
| --- | --- | --- |
| Before lazy loading (static import) | *Run build before lazy-loading to record* | — |
| After lazy loading (`React.lazy`) | **195.79 kB** (gzip: **62.15 kB**) | **4.54 kB** (gzip: **1.85 kB**) |

---

## Hub Cache Timing Measurements (Task 5b)

`GET /api/v1/hubs` uses `node-cache` (60s TTL, key `hubs:all`) and sets `X-Cache: MISS` or `X-Cache: HIT`. Calling `PATCH /api/v1/hubs/:id` invalidates the key.

Record your 3 `MISS` and 3 `HIT` response times from Postman after starting the server with MongoDB:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | _TBD_ | _TBD_ |
| 2 | _TBD_ | _TBD_ |
| 3 | _TBD_ | _TBD_ |
| **Average** | _TBD_ | _TBD_ |

**Interpretation:** Cache hits avoid the MongoDB query and document serialization round-trip by serving the serialized hub array directly from RAM, yielding consistently lower response latency.

---

## Scaling Analysis (Task 5d)

Running 3 backend instances behind a load balancer breaks both `node-cache` and the in-process `EventEmitter` because each instance keeps an isolated private memory space. Hub invalidation (`PATCH /api/v1/hubs/:id`) on instance A will leave stale hub data in the `node-cache` of instances B and C, while an in-process `EventEmitter` loses queued notification work if that single Node process crashes or restarts. To keep the API stateless and horizontally scalable, replace `node-cache` with a shared external cache such as **Redis**, and replace the in-process `EventEmitter` with a durable message broker or job queue such as **BullMQ (Redis)**, **RabbitMQ**, or **Kafka**.
