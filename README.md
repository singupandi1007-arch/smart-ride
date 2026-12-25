# 🏍️ SmartRide – Smart Bike Maintenance & Monitoring Application

A full-stack application built with **React (Vite)**, **React Native (Expo)**, **Node.js + Express.js**, and **MySQL** that helps motorcycle owners monitor maintenance using **GPS** and **manual inputs**, without installing any external hardware sensors on the bike.

---

## 📁 Project Structure

```
SmartRide/
├── database/
│   └── schema.sql          # MySQL 8.0+ schema (8 tables)
├── server/                 # Node.js + Express REST API
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── routes/             # auth, bikes, rides, oil, tyre, temperature, notifications
│   ├── utils/              # Haversine GPS filtering & notification helpers
│   ├── scripts/initDb.js
│   ├── app.js
│   └── server.js
├── web/                    # React + Vite web application
│   ├── index.html
│   ├── vite.config.js      # Proxies /api to http://localhost:5001
│   └── src/
│       ├── components/     # Layout
│       ├── context/        # AuthContext.jsx
│       ├── services/       # api.js, notifications.js
│       └── pages/          # Login, Register, Dashboard, StartRide, AddBike, etc.
└── mobile/                 # React Native + Expo mobile app (12 screens)
    ├── App.js
    └── src/
        ├── context/AuthContext.js
        ├── services/       # api.js, notifications.js
        ├── theme/colors.js
        └── screens/        # Splash, Login, Register, AddBike, Dashboard, StartRide, etc.
```

---

## 🚀 Setup Instructions

### 1. Database (MySQL)
1. Update `server/.env` with your MySQL credentials (`DB_PASSWORD`).
2. Initialize the database and all 8 tables:
   ```bash
   cd server
   node scripts/initDb.js
   ```

### 2. Backend Server
```bash
cd server
npm install
npm run dev
```
The API will run at `http://localhost:5001/api`.

### 3. Web App (React + Vite)
```bash
cd web
npm install
npm run dev
```
The web app will run at `http://localhost:5173` and automatically proxy `/api` requests to `http://localhost:5001`.

### 4. Mobile App (Expo)
```bash
cd mobile
npm install
npx expo start
```
> **Note:** On a physical device, update `API_BASE_URL` in `mobile/src/services/api.js` to your computer's LAN IP (e.g., `http://192.168.1.10:5001/api`).

---

## 🛰️ GPS Distance & Filtering Logic (`server/utils/gps.js`)
- **Haversine Formula** computes great-circle distance between consecutive coordinates.
- **Accuracy Validation:** Rejects GPS points with accuracy worse than `35m`.
- **Minimum Movement / Drift Filtering:** Ignores movements under `8m` to prevent stationary GPS drift.
- **Duplicate Coordinate Filtering:** Ignores identical/near-identical coordinates.
- **Maximum Plausible Speed:** Rejects GPS jumps exceeding `180 km/h`.
- **Note:** GPS tracking requires foreground location permissions and may be affected by poor satellite reception (tunnels, dense urban canyons).
