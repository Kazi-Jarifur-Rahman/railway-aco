# Railway ACO Real-Time Demo (Hyderabad -> Kolkata)

This repository contains a minimal prototype:

- `server/` : Express backend that serves the static graph and proxies live train data (RapidAPI). If no RapidAPI key is provided, the server returns mock train positions for development.
- `frontend/` : Vite + React frontend that renders a Leaflet map, runs a simple in-browser ACO simulation, animates pheromone trails, and overlays live train positions.

## Quick start

### 1) Backend
```bash
cd server
npm install
# (optionally) create a .env with RAPIDAPI_KEY=your_key_here
npm start
```

Server listens on port 4000 by default.

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```

Vite dev server starts (by default on port 5173). To avoid CORS, in development set the frontend dev server proxy to `http://localhost:4000` in your Vite config or run both on same host and use fetch('/api/graph').

### Notes
- The RapidAPI train-running provider used in `server/index.js` is an example. If you sign up for a different provider, update the `url` and `x-rapidapi-host` accordingly.
- The ACO algorithm used in the frontend is a simplified model for demonstration. For production, move heavy compute to Web Workers or server and refine ETA calculations with official schedules.
