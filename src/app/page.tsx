"use client";

import { useEffect, useMemo, useState } from "react";

type Station = {
  name: string;
  kmFromDelhi: number;
  scheduled: string;
  platform: string;
};

type Point = {
  x: number;
  y: number;
};

const TOTAL_DISTANCE_KM = 990;
const AVERAGE_SPEED_KMPH = 78;

const ROUTE_POINTS: Point[] = [
  { x: 6, y: 82 },
  { x: 18, y: 70 },
  { x: 28, y: 64 },
  { x: 38, y: 58 },
  { x: 48, y: 49 },
  { x: 57, y: 42 },
  { x: 63, y: 36 },
  { x: 70, y: 32 },
  { x: 78, y: 26 },
  { x: 86, y: 18 },
  { x: 93, y: 14 },
];

const STATIONS: Station[] = [
  { name: "Delhi Junction", kmFromDelhi: 0, scheduled: "15:20", platform: "5" },
  { name: "Ghaziabad", kmFromDelhi: 25, scheduled: "15:58", platform: "3" },
  { name: "Aligarh", kmFromDelhi: 126, scheduled: "17:05", platform: "2" },
  { name: "Tundla", kmFromDelhi: 206, scheduled: "18:10", platform: "1" },
  { name: "Kanpur Central", kmFromDelhi: 440, scheduled: "21:05", platform: "6" },
  { name: "Prayagraj Junction", kmFromDelhi: 632, scheduled: "00:55", platform: "4" },
  { name: "Buxar", kmFromDelhi: 808, scheduled: "03:10", platform: "2" },
  { name: "Ara", kmFromDelhi: 865, scheduled: "04:02", platform: "1" },
  { name: "Danapur", kmFromDelhi: 943, scheduled: "05:10", platform: "5" },
  { name: "Patna Junction", kmFromDelhi: TOTAL_DISTANCE_KM, scheduled: "05:40", platform: "3" },
];

const ROUTE_FACTS = [
  "The Delhi–Patna corridor is one of India's busiest overnight rail routes, connecting two state capitals across 990 km.",
  "Patna Junction is among the top 10 busiest stations in India, handling over 2 lakh passengers daily.",
  "Kanpur Central is a major loco shed en route and offers the famous Thaggu ke Laddu sweet shop inside the station.",
  "The route crosses the Ganga River near Ara with sweeping views at sunrise for eastbound travelers.",
  "The Magadh Express, one of the iconic trains on this corridor, has been operational for over five decades.",
];

const TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Kolkata",
});

function interpolatePath(points: Point[]): string {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}

function computePolylineLength(points: Point[]): number {
  return points.reduce((length, point, index) => {
    if (index === 0) return length;
    const prev = points[index - 1];
    const segment = Math.hypot(point.x - prev.x, point.y - prev.y);
    return length + segment;
  }, 0);
}

function getPointAlongRoute(points: Point[], progress: number): Point {
  if (points.length === 0) {
    return { x: 0, y: 0 };
  }

  const totalLength = computePolylineLength(points);
  const targetDistance = totalLength * progress;

  let traversed = 0;

  for (let i = 1; i < points.length; i += 1) {
    const start = points[i - 1];
    const end = points[i];
    const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);

    if (traversed + segmentLength >= targetDistance) {
      const remaining = targetDistance - traversed;
      const ratio = segmentLength === 0 ? 0 : remaining / segmentLength;
      return {
        x: start.x + (end.x - start.x) * ratio,
        y: start.y + (end.y - start.y) * ratio,
      };
    }

    traversed += segmentLength;
  }

  return points[points.length - 1];
}

export default function Home() {
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [progress, setProgress] = useState(0.68);
  const [zoom, setZoom] = useState(1.1);
  const [factIndex, setFactIndex] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const timeInterval = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 30_000);

    return () => window.clearInterval(timeInterval);
  }, []);

  useEffect(() => {
    const progressInterval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 0.97) return 0.97;
        const drift = 0.0015 * Math.random();
        return Math.min(prev + drift, 0.97);
      });
    }, 5000);

    return () => window.clearInterval(progressInterval);
  }, []);

  useEffect(() => {
    const factInterval = window.setInterval(() => {
      setFactIndex((prev) => (prev + 1) % ROUTE_FACTS.length);
    }, 12_000);

    return () => window.clearInterval(factInterval);
  }, []);

  const distanceCovered = Math.min(TOTAL_DISTANCE_KM * progress, TOTAL_DISTANCE_KM);
  const remainingDistance = Math.max(Math.round(TOTAL_DISTANCE_KM - distanceCovered), 0);
  const journeyCompletion = Math.min(Math.round(progress * 100), 100);

  const eta = useMemo(() => {
    const hoursRemaining = remainingDistance / AVERAGE_SPEED_KMPH;
    const etaMillis = currentTime.getTime() + hoursRemaining * 60 * 60 * 1000;
    return new Date(etaMillis);
  }, [currentTime, remainingDistance]);

  const upcomingStations = useMemo(() => {
    const ahead = STATIONS.filter((station) => station.kmFromDelhi > distanceCovered);
    return ahead.slice(0, 4);
  }, [distanceCovered]);

  const lastStation = useMemo(() => {
    const passed = STATIONS.filter((station) => station.kmFromDelhi <= distanceCovered);
    return passed[passed.length - 1] ?? STATIONS[0];
  }, [distanceCovered]);

  const pathData = useMemo(() => interpolatePath(ROUTE_POINTS), []);
  const trainCoordinates = useMemo(
    () => getPointAlongRoute(ROUTE_POINTS, progress),
    [progress]
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-8 sm:py-12">
      <header className="flex flex-col gap-3 rounded-3xl border border-white/5 bg-[color:var(--surface)]/80 p-6 backdrop-blur">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-sky-200/70">
              Train 12260 · Delhi ➝ Patna
            </p>
            <h1 className="text-3xl font-semibold text-slate-100 sm:text-4xl">
              Throughline Navigator
            </h1>
          </div>
          <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 px-4 py-2 text-right">
            <p className="text-xs uppercase tracking-wide text-sky-100/80">
              Remaining Distance
            </p>
            <p className="text-2xl font-semibold text-sky-100">
              {remainingDistance} km
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-300/90">
            Last passed: <span className="font-semibold text-slate-100">{lastStation.name}</span>
          </div>
          <div className="text-sm text-slate-300/90">
            ETA <span className="font-semibold text-[color:var(--success)]">{TIME_FORMATTER.format(eta)} IST</span>
          </div>
        </div>
        <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-800/70">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 transition-all duration-700 ease-out"
            style={{ width: `${journeyCompletion}%` }}
            aria-hidden
          />
        </div>
        <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-400">
          <span>Delhi</span>
          <span>{journeyCompletion}% complete</span>
          <span>Patna</span>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 rounded-3xl border border-white/5 bg-[color:var(--surface)]/80 p-6 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Route Map</h2>
              <p className="text-sm text-slate-400">
                Pinch or use the slider to adjust zoom. Location updates every few
                minutes.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="zoom" className="text-xs uppercase tracking-wide text-slate-400">
                Zoom
              </label>
              <input
                id="zoom"
                type="range"
                min={0.9}
                max={2}
                step={0.05}
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                className="h-1.5 w-32 cursor-pointer appearance-none rounded-full bg-slate-700"
                aria-label="Adjust map zoom"
              />
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-slate-900/70 via-slate-900/30 to-slate-800/50 p-6">
            <div
              className="mx-auto aspect-[3/2] w-full max-w-[620px] origin-center"
              style={{ transform: `scale(${zoom})`, transition: "transform 0.3s ease" }}
            >
              <svg
                viewBox="0 0 100 100"
                role="img"
                aria-label={`Map showing current position ${(journeyCompletion).toFixed(0)} percent towards Patna`}
                className="h-full w-full"
              >
                <defs>
                  <linearGradient id="routeGlow" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                    <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#4ade80" stopOpacity="0.45" />
                  </linearGradient>
                  <radialGradient id="trainPulse" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
                    <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#0d1b2a" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect
                  width="100"
                  height="100"
                  rx="12"
                  fill="#0f1e2d"
                  stroke="#1f2f3d"
                  strokeWidth="0.5"
                />
                <path
                  d={pathData}
                  fill="none"
                  stroke="url(#routeGlow)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <g transform={`translate(${trainCoordinates.x}, ${trainCoordinates.y})`}>
                  <circle r={4.8} fill="url(#trainPulse)" opacity="0.7" />
                  <circle r={2.6} fill="#e0f2fe" />
                  <text
                    y={-6.2}
                    textAnchor="middle"
                    fontSize={4}
                    fill="#f8fafc"
                    fontWeight={600}
                  >
                    Train 12260
                  </text>
                </g>
                <g className="text-[3.2px] font-medium" fill="#94a3b8">
                  <text x="5" y="92">Delhi</text>
                  <text x="87" y="12">Patna</text>
                  <text x="39" y="60">Kanpur</text>
                  <text x="68" y="35">Prayagraj</text>
                </g>
              </svg>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 text-sm text-slate-200 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4 text-center">
                <p className="text-xs uppercase tracking-wide text-slate-300/80">
                  Distance Covered
                </p>
                <p className="mt-2 text-xl font-semibold text-sky-100">
                  {Math.round(distanceCovered)} km
                </p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4 text-center">
                <p className="text-xs uppercase tracking-wide text-slate-300/80">
                  Avg. Speed
                </p>
                <p className="mt-2 text-xl font-semibold text-sky-100">
                  {AVERAGE_SPEED_KMPH} km/h
                </p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4 text-center">
                <p className="text-xs uppercase tracking-wide text-slate-300/80">
                  Current Time
                </p>
                <p className="mt-2 text-xl font-semibold text-sky-100">
                  {TIME_FORMATTER.format(currentTime)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4 text-center">
                <p className="text-xs uppercase tracking-wide text-slate-300/80">
                  Next Update
                </p>
                <p className="mt-2 text-xl font-semibold text-sky-100">~5 min</p>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <div className="rounded-3xl border border-white/5 bg-[color:var(--surface)]/80 p-6 backdrop-blur">
            <h2 className="text-lg font-semibold text-slate-100">Upcoming Stops</h2>
            <p className="text-sm text-slate-400">Arrivals listed in Indian Standard Time.</p>
            <ul className="mt-5 space-y-4 text-sm">
              {upcomingStations.map((station) => {
                const kmAway = Math.max(
                  Math.round(station.kmFromDelhi - distanceCovered),
                  0
                );
                return (
                  <li
                    key={station.name}
                    className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 px-4 py-3"
                  >
                    <div>
                      <p className="text-base font-semibold text-slate-100">
                        {station.name}
                      </p>
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Platform {station.platform} · {kmAway} km ahead
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold text-emerald-200">
                      {station.scheduled}
                    </span>
                  </li>
                );
              })}
              {upcomingStations.length === 0 && (
                <li className="rounded-2xl border border-white/5 bg-white/5 px-4 py-6 text-center text-slate-300">
                  Preparing arrival procedures for Patna Junction.
                </li>
              )}
            </ul>
          </div>

          <div className="rounded-3xl border border-white/5 bg-[color:var(--surface)]/80 p-6 backdrop-blur">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-100">Route Insight</h2>
              <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-sky-100">
                Did You Know?
              </span>
            </div>
            <p className="mt-4 text-sm text-slate-300" role="status" aria-live="polite">
              {ROUTE_FACTS[factIndex]}
            </p>
          </div>

          <div className="rounded-3xl border border-white/5 bg-[color:var(--surface)]/80 p-6 backdrop-blur">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-100">Need Assistance?</h2>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="rounded-full border border-sky-400/40 bg-sky-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-sky-100 transition hover:bg-sky-500/30"
              >
                Help Centre
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-400">
              Tap help for onboard services, emergency contacts, and assistance requests.
            </p>
          </div>
        </aside>
      </section>

      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-6 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[color:var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-100">Train Services</h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-full border border-slate-600/40 px-3 py-1 text-xs uppercase tracking-wide text-slate-300 transition hover:bg-slate-700/40"
              >
                Close
              </button>
            </div>
            <div className="mt-5 grid gap-4 text-sm text-slate-200 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Emergency
                </p>
                <p className="mt-2 text-base font-semibold text-slate-100">
                  Dial 139 or pull the alarm chain only when necessary. RPF helpline: 182.
                </p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Catering
                </p>
                <p className="mt-2 text-base font-semibold text-slate-100">
                  Order meals to your seat via IRCTC eCatering (App/Web) or call 1323.
                </p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Coach Services
                </p>
                <p className="mt-2 text-base font-semibold text-slate-100">
                  Contact the coach attendant for bedding, cleanliness, or seat queries.
                </p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Feedback & Updates
                </p>
                <p className="mt-2 text-base font-semibold text-slate-100">
                  Scan the QR posters onboard for real-time announcements and feedback.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
