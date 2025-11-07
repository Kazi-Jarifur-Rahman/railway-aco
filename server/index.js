// server/index.js
import express from "express";
import fs from "fs";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { runACO } from "./aco.js";

const app = express();
app.use(cors());
const PORT = process.env.PORT || 5000;

// 🧩 Setup for serving frontend later
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ---------------------------
   1. API: Graph Data
--------------------------- */
app.get("/api/graph", (req, res) => {
  fs.readFile("./data/graph.json", "utf8", (err, data) => {
    if (err) {
      console.error("Error reading graph.json:", err);
      return res.status(500).json({ error: "Failed to read graph data" });
    }
    res.json(JSON.parse(data));
  });
});

/* ---------------------------
   2. API: Train Data (Mock)
--------------------------- */
app.get("/api/train/:id", (req, res) => {
  const { id } = req.params;

  const mockData = {
    "12704": {
      id: "12704",
      name: "Falaknuma Express",
      lat: 17.6868, // near Vizag
      lng: 83.2185,
      delay: 15,
      scheduledArrival: "09:00",
      actualArrival: "09:15",
    },
    "18045": {
      id: "18045",
      name: "East Coast Express",
      lat: 19.8, // near Bhubaneswar
      lng: 85.8,
      delay: 5,
      scheduledArrival: "09:00",
      actualArrival: "09:05",
    },
  };

  const train = mockData[id];
  if (train) res.json(train);
  else res.status(404).json({ error: "Train not found" });
});

/* ---------------------------
   3. API: ACO Optimizer
--------------------------- */
app.get("/api/aco", (req, res) => {
  const start = "HYD";
  const end = "HWH";
  const path = runACO(start, end);
  if (!path) return res.status(500).json({ error: "No route found" });
  res.json({ optimizedPath: path });
});

/* ---------------------------
   4. Serve Frontend Build (for hosting)
--------------------------- */
const frontendPath = path.join(__dirname, "../frontend/dist"); // or "../frontend/build" if CRA
app.use(express.static(frontendPath));

// Any unknown route → serve React index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

/* ---------------------------
   5. Start Server
--------------------------- */
app.listen(PORT, () =>
  console.log(`🚆 Server running at http://localhost:${PORT}`)
);
