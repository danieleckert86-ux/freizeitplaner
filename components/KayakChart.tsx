'use client';
import {useState} from 'react';
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import type {HistoryData} from '../lib/kayak';
// Diagram structure and interactions reused from the original Eiskanal dashboard.
export default function KayakChart({ kind, history, loading }: { kind: "flow" | "temp"; history: HistoryData | null; loading: boolean }) {
  const [range, setRange] = useState<"month" | "year">("month");
  const metric = history?.history[kind];
  const data = metric?.[range] ?? [];
  const color = kind === "flow" ? "#56765b" : "#c0774d";
  const monthTicks = range === "year" ? data.reduce<string[]>((ticks, point) => {
    if (!point.date) return ticks;
    const monthYear = point.date.slice(3, 10);
    const previous = ticks.at(-1)?.slice(3, 10);
    if (monthYear !== previous) ticks.push(point.date);
    return ticks;
  }, []) : undefined;
  const formatTick = (date: string) => {
    if (range === "month") return date?.slice(0, 6) ?? "";
    const initials = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
    return initials[Number(date?.slice(3, 5)) - 1] ?? "";
  };
  return <section className="kayak-card kayak-chart"><div className="kayak-card-title"><div><span className="eyebrow">VERLAUF</span><h2>{kind === "flow" ? "Abfluss" : "Wassertemperatur"}</h2></div><div className="kayak-range" role="group" aria-label={`${kind === "flow" ? "Abfluss" : "Wassertemperatur"} Zeitraum`}><button type="button" aria-pressed={range === "month"} className={range === "month" ? "active" : ""} onClick={() => setRange("month")}>1 Monat</button><button type="button" aria-pressed={range === "year"} className={range === "year" ? "active" : ""} onClick={() => setRange("year")}>12 Monate</button></div></div><div className="kayak-chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 14, right: 8, left: -24, bottom: 0 }}><defs><linearGradient id={`kayak-grad-${kind}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={.35}/><stop offset="1" stopColor={color} stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#e4e8dc" vertical={false}/><XAxis dataKey="date" ticks={monthTicks} tickFormatter={formatTick} stroke="#7b866f" tickLine={false} axisLine={false} interval={range === "year" ? 0 : 5}/><YAxis stroke="#7b866f" tickLine={false} axisLine={false}/><Tooltip labelFormatter={(date) => String(date)} contentStyle={{ background: "#fffefa", border: "1px solid #dfe5da", color: "#283e34", borderRadius: 12 }} formatter={(v) => [`${Number(v).toFixed(1)} ${kind === "flow" ? "m³/s" : "°C"}`, range === "year" ? "Wochenmittel" : "Wert"]}/><Area type="monotone" dataKey="value" stroke={color} strokeWidth={3} fill={`url(#kayak-grad-${kind})`} dot={false}/></AreaChart></ResponsiveContainer></div><p className="kayak-note">{loading ? "Verlaufsdaten werden geladen …" : data.length ? `${range === "year" ? "12 Monate · Wochenmittel" : "1 Monat"} · Reale Messwerte · LfU Bayern` : "Für diesen Zeitraum sind keine Messwerte verfügbar."}</p></section>;
}


