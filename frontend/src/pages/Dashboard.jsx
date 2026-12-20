
import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend, ResponsiveContainer
} from "recharts";
import { api } from "../api";
import { prettyName, percent } from "../utils/format";

const COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed", "#0891b2"];

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [distribution, setDistribution] = useState([]);
  const [trends, setTrends] = useState([]);

  useEffect(() => {
    async function load() {
      const [a, b, c] = await Promise.all([
        api("/api/v1/analytics/overview"),
        api("/api/v1/analytics/defect-distribution"),
        api("/api/v1/analytics/trends"),
      ]);
      if (a.ok) setOverview(await a.json());
      if (b.ok) setDistribution(await b.json());
      if (c.ok) setTrends(await c.json());
    }
    load();
  }, []);

  if (!overview) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600"></div>
        <p className="font-medium text-slate-500">Loading analytics...</p>
      </div>
    </div>
  );

  if (overview.total === 0) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-600">
          ✦
        </div>
        <h2 className="text-xl font-bold text-slate-900">No inspections yet</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Start analyzing industrial images to see your inspection analytics here.
        </p>
      </div>
    </div>
  );

  const chartData = distribution.map((d) => ({
    ...d,
    name: prettyName(d.defect)
  }));

  const pieData = chartData.filter((d) => d.count > 0);

  const statCards = [
    {
      title: "Total Inspections",
      value: overview.total,
      icon: "▦",
      color: "from-blue-500 to-indigo-600",
      shadow: "shadow-blue-500/20"
    },
    {
      title: "Needs Manual Review",
      value: overview.needs_review,
      icon: "⚠",
      color: "from-amber-400 to-orange-500",
      shadow: "shadow-amber-500/20"
    },
    {
      title: "Average Confidence",
      value: percent(overview.average_confidence),
      icon: "◉",
      color: "from-emerald-400 to-teal-600",
      shadow: "shadow-emerald-500/20"
    },
    {
      title: "Most Common Defect",
      value: prettyName(overview.most_common_defect),
      icon: "✦",
      color: "from-violet-500 to-purple-600",
      shadow: "shadow-violet-500/20"
    }
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Overview / Analytics
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Monitor your AI-powered industrial quality inspections.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
          Analytics Active
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.title}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div className={`absolute -right-8 -top-8 h-28 w-28 rounded-full bg-linear-to-br ${card.color} opacity-[0.07] transition-transform duration-500 group-hover:scale-150`}></div>

            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{card.title}</p>
                <p className="mt-4 wrap-break-word text-3xl font-extrabold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>

              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${card.color} text-xl text-white shadow-lg ${card.shadow}`}>
                {card.icon}
              </div>
            </div>

            <div className="relative mt-5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full w-2/3 rounded-full bg-linear-to-r ${card.color} transition-all duration-700 group-hover:w-full`}></div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Pie chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">Defect Distribution</h2>
            <p className="mt-1 text-sm text-slate-500">Breakdown of detected defect categories</p>
          </div>

          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={90}
                  innerRadius={48}
                  paddingAngle={3}
                  label={(d) => d.name}
                >
                  {pieData.map((d, i) => (
                    <Cell key={d.defect} fill={COLORS[i % COLORS.length]} stroke="white" strokeWidth={3} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">Count Per Defect</h2>
            <p className="mt-1 text-sm text-slate-500">Number of inspections by defect type</p>
          </div>

          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Trend chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">Inspection Trends</h2>
          <p className="mt-1 text-sm text-slate-500">Daily inspection activity over time</p>
        </div>

        <div style={{ height: 260 }}>
          <ResponsiveContainer>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#64748b" }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: "#2563eb" }} activeDot={{ r: 7 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-5 py-4">
        <p className="text-xs leading-6 text-blue-800">
          <span className="font-bold">Analytics Note:</span> These figures describe the images uploaded to this app. They are not real factory defect rates.
        </p>
      </div>

    </div>
  );
}
