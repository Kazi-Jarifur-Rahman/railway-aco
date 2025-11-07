// frontend/src/App.jsx
import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  CircleMarker,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { movingTrainCoords } from "./utils/trainMotion";

// Recharts imports
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

// Fix Leaflet default icon paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* -------------------------
   Helper: Comparison Chart
   ------------------------- */
function ComparisonChart({ trains }) {
  if (!trains || Object.values(trains).length === 0) return null;

  const data = Object.values(trains).map((t) => ({
    name: t.name || t.id,
    Actual: t.delay ?? 0,
    Optimized: Math.max(0, (t.delay ?? 0) - 10),
  }));

  // ✅ Fixed height ResponsiveContainer to prevent 0-width/height warning
  return (
    <div
      style={{
        width: "100%",
        height: 300,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis
            label={{ value: "Minutes", angle: -90, position: "insideLeft" }}
          />
          <Tooltip />
          <Legend />
          <Bar dataKey="Actual" fill="#ef4444" name="Actual Delay" />
          <Bar dataKey="Optimized" fill="#22c55e" name="Optimized Delay" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* -------------------------
   Main App
   ------------------------- */
export default function App() {
  const [graph, setGraph] = useState(null);
  const [trains, setTrains] = useState({});
  const [optimizedPath, setOptimizedPath] = useState([]);
  const [progress, setProgress] = useState({ "12704": 0, "18045": 0 });

  // Load graph
  useEffect(() => {
    fetch("/api/graph")
      .then((r) => r.json())
      .then((data) => setGraph(data))
      .catch((err) => console.error("Graph load error:", err));
  }, []);

  // Poll train info
  useEffect(() => {
    let mounted = true;
    const trainIds = ["12704", "18045"];

    async function fetchTrains() {
      try {
        const results = await Promise.all(
          trainIds.map((id) =>
            fetch(`/api/train/${id}`).then((res) =>
              res.ok ? res.json().catch(() => null) : null
            )
          )
        );
        if (!mounted) return;
        const map = {};
        for (const t of results) if (t && t.id) map[t.id] = t;
        setTrains((prev) => ({ ...prev, ...map }));
      } catch (err) {
        console.warn("Error polling trains:", err);
      }
    }

    fetchTrains();
    const id = setInterval(fetchTrains, 5000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  // Load optimized path
  useEffect(() => {
    fetch("/api/aco")
      .then((r) => r.json())
      .then((data) => {
        if (data && data.optimizedPath) setOptimizedPath(data.optimizedPath);
      })
      .catch((err) => console.warn("ACO fetch error:", err));
  }, []);

  // Animate trains
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => ({
        "12704":
          (p["12704"] + 0.01) % (graph ? Math.max(2, routeLen(graph, "12704")) : 1),
        "18045":
          (p["18045"] + 0.008) % (graph ? Math.max(2, routeLen(graph, "18045")) : 1),
      }));
    }, 500);
    return () => clearInterval(interval);
  }, [graph]);

  // Helpers
  function routeForTrain(trainId) {
    if (!graph || !graph.stations) return [];
    return graph.stations
      .filter((s) => s.trains && s.trains.includes(trainId))
      .map((s) => s.coords);
  }
  function routeLen(graphObj, trainId) {
    if (!graphObj) return 1;
    return routeForTrain(trainId).length;
  }

  // Coordinates
  const falakCoords = routeForTrain("12704");
  const eastCoords = routeForTrain("18045");
  const falakPos = falakCoords.length
    ? movingTrainCoords(falakCoords, progress["12704"])
    : null;
  const eastPos = eastCoords.length
    ? movingTrainCoords(eastCoords, progress["18045"])
    : null;

  const center = [19, 83];
  const optimizedCoords =
    optimizedPath && optimizedPath.length
      ? optimizedPath
          .map((id) => graph?.stations.find((s) => s.id === id)?.coords)
          .filter(Boolean)
      : [];

  return (
    <div style={{ fontFamily: "Inter, system-ui, Arial, sans-serif" }}>
      <div
        style={{
          background: "#0b5cff",
          color: "white",
          padding: 10,
          textAlign: "center",
          fontWeight: 700,
        }}
      >
        🚄 Railway ACO — Hyderabad → West Bengal (Demo)
      </div>

      {/* Map Section */}
      <div style={{ position: "relative" }}>
        <MapContainer
          center={center}
          zoom={6}
          style={{ height: "70vh", width: "100vw", minHeight: 400 }}
        >
          <TileLayer
            attribution='© OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {eastCoords.length > 1 && (
            <Polyline positions={eastCoords} color="#2563eb" weight={4} dashArray="8" />
          )}
          {falakCoords.length > 1 && (
            <Polyline positions={falakCoords} color="#ef4444" weight={4} />
          )}
          {optimizedCoords.length > 1 && (
            <Polyline
              positions={optimizedCoords}
              color="#16a34a"
              weight={6}
              opacity={0.8}
            />
          )}

          {graph?.stations?.map((s) => {
            const shared = Array.isArray(s.trains) && s.trains.length > 1;
            return (
              <CircleMarker
                key={s.id}
                center={s.coords}
                radius={shared ? 7 : 5}
                pathOptions={{ color: shared ? "purple" : "#111" }}
              >
                <Popup>
                  <b>{s.name}</b> <br />({s.id})
                  <br />
                  Trains: {s.trains ? s.trains.join(", ") : "—"}
                </Popup>
              </CircleMarker>
            );
          })}

          {falakPos && (
            <Marker
              position={falakPos}
              icon={L.divIcon({
                html: "🚈",
                className: "train-falak",
                iconSize: [24, 24],
              })}
            >
              <Popup>12704 Falaknuma Express</Popup>
            </Marker>
          )}
          {eastPos && (
            <Marker
              position={eastPos}
              icon={L.divIcon({
                html: "🚄",
                className: "train-east",
                iconSize: [24, 24],
              })}
            >
              <Popup>18045 East Coast Express</Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Train timing panel */}
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            background: "rgba(255,255,255,0.95)",
            padding: "14px 18px",
            borderRadius: 12,
            fontSize: 14,
            boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            maxWidth: 300,
            zIndex: 1000,
          }}
        >
          <h4 style={{ margin: "0 0 8px 0", fontWeight: 700 }}>
            🚄 Train Timing Overview
          </h4>

          {Object.values(trains).length === 0 ? (
            <p>Loading train data...</p>
          ) : (
            Object.values(trains).map((t) => {
              const delay = t.delay ?? 0;
              const prototypeETA = new Date(Date.now() + (delay - 10) * 60000);
              const timeSaved = Math.max(0, delay - 10);
              return (
                <div key={t.id} style={{ marginBottom: 10 }}>
                  <b>{t.name}</b> ({t.id})<br />
                  Delay: {delay} min
                  <br />
                  Actual ETA: {t.actualArrival ?? "n/a"}
                  <br />
                  Prototype ETA:{" "}
                  {prototypeETA.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  <br />
                  ⏱ Time Saved: {timeSaved} min
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ACO Optimization Summary + Chart */}
      <div
        style={{
          padding: 18,
          background: "#f8fafc",
          borderTop: "1px solid #e6e6e6",
          minHeight: 400,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
        }}
      >
        <h3 style={{ textAlign: "center", margin: "0 0 14px 0" }}>
          📊 ACO Optimization Summary
        </h3>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 16,
            marginBottom: 16,
            flexWrap: "wrap",
            width: "100%",
          }}
        >
          {Object.values(trains).length > 0 ? (
            Object.values(trains).map((t) => {
              const delay = t.delay ?? 0;
              const saved = Math.max(0, delay - 10);
              return (
                <div
                  key={t.id}
                  style={{
                    background: "white",
                    padding: 12,
                    borderRadius: 10,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                    minWidth: 160,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{t.name}</div>
                  <div style={{ marginTop: 6 }}>Delay: {delay} min</div>
                  <div style={{ marginTop: 6, color: "#16a34a" }}>
                    Saved: {saved} min
                  </div>
                </div>
              );
            })
          ) : (
            <div>Loading summary...</div>
          )}
        </div>

        {/* ✅ Chart Container with Fixed Size */}
        <div
          style={{
            width: "90%",
            height: "300px",
            minHeight: "300px",
            maxWidth: "800px",
          }}
        >
          <ComparisonChart trains={trains} />
        </div>
      </div>
    </div>
  );
}
