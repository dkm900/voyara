"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const GOLD = "#C9A45C";
const TEAL = "#0E7C7B";
const CLAY = "#C2703D";
const INK = "#0A0F1E";
const ROSE = "#B5536A";

const tooltipStyle = {
  borderRadius: 14,
  border: "1px solid rgba(10,15,30,0.1)",
  boxShadow: "0 14px 34px -18px rgba(6,9,17,0.4)",
  fontSize: 12,
  fontFamily: "inherit",
};

/** Bookings per day (last 30 days) — area chart. */
export function BookingsChart({
  data,
}: {
  data: Array<{ day: string; count: number }>;
}) {
  const rows = data.map((d) => ({
    ...d,
    label: new Date(d.day + "T00:00:00").toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    }),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="bookings" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={GOLD} stopOpacity={0.55} />
              <stop offset="100%" stopColor={GOLD} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="rgba(10,15,30,0.08)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "#8F97B3" }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={26}
          />
          <YAxis tick={{ fontSize: 10, fill: "#8F97B3" }} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Area
            type="monotone"
            dataKey="count"
            name="Bookings"
            stroke={GOLD}
            strokeWidth={2.5}
            fill="url(#bookings)"
            animationDuration={900}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Payment status split — donut. */
export function StatusChart({
  data,
}: {
  data: Array<{ status: string; count: number; amount: number }>;
}) {
  const colors: Record<string, string> = {
    SUCCESS: TEAL,
    FAILED: ROSE,
    CANCELLED: "#8F97B3",
    PENDING: CLAY,
    PENDING_ON_ARRIVAL: GOLD,
  };
  const rows = data.map((d) => ({
    name: d.status.replace(/_/g, " "),
    value: d.count,
    fill: colors[d.status] ?? INK,
  }));

  if (rows.length === 0) {
    return <div className="grid h-72 place-items-center text-sm text-ink-400">No payments yet</div>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={rows}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="90%"
            paddingAngle={4}
            animationDuration={900}
          >
            {rows.map((r) => (
              <Cell key={r.name} fill={r.fill} stroke="none" />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 11 }}
            formatter={(value) => <span style={{ color: "#1d2745" }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Package popularity — horizontal bars. */
export function PopularityChart({
  data,
}: {
  data: Array<{ name: string; bookings: number }>;
}) {
  const rows = data.map((d) => ({
    ...d,
    short: d.name.length > 22 ? d.name.slice(0, 21) + "…" : d.name,
  }));

  if (rows.length === 0) {
    return <div className="grid h-72 place-items-center text-sm text-ink-400">No bookings yet</div>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 4" stroke="rgba(10,15,30,0.08)" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 10, fill: "#8F97B3" }} tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="short"
            width={150}
            tick={{ fontSize: 10, fill: "#1d2745" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(201,164,92,0.12)" }} />
          <Bar dataKey="bookings" name="Bookings" radius={[0, 8, 8, 0]} animationDuration={900}>
            {rows.map((_, i) => (
              <Cell key={i} fill={i % 2 === 0 ? GOLD : TEAL} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
