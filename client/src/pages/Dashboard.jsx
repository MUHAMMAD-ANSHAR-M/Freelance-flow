import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api from "../api/axios";

const ACCENT_CLASSES = {
  ink: "text-ink",
  ledger: "text-ledger",
  gold: "text-gold",
  rust: "text-rust",
};

function Card({ title, children, accent = "ink" }) {
  return (
    <div className="border border-ink/10 rounded-lg p-5 bg-white/50">
      <h2 className={`font-display text-lg mb-3 ${ACCENT_CLASSES[accent]}`}>{title}</h2>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/dashboard/summary"), api.get("/dashboard/revenue")])
      .then(([s, r]) => {
        setSummary(s.data);
        setRevenue(r.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate">Loading dashboard…</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Dashboard</h1>
        <p className="text-slate text-sm">Everything you're owed, everything that's due.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <Card title="Active Projects" accent="ledger">
          {summary.activeProjects.length === 0 && <p className="text-slate text-sm">No active projects yet.</p>}
          <ul className="space-y-2">
            {summary.activeProjects.slice(0, 5).map((p) => (
              <li key={p._id} className="ledger-line text-sm">
                <Link to={`/projects/${p._id}`} className="hover:text-ledger">
                  {p.name}
                </Link>
                <span className="leader" />
                <span className="text-slate text-xs">{p.client?.name}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Pending Invoices" accent="gold">
          {summary.pendingInvoices.length === 0 && <p className="text-slate text-sm">Nothing outstanding. Nice.</p>}
          <ul className="space-y-2">
            {summary.pendingInvoices.slice(0, 5).map((inv) => (
              <li key={inv._id} className="ledger-line text-sm">
                <span>{inv.invoiceNumber}</span>
                <span className="leader" />
                <span className="tabular text-xs">${inv.totalAmount.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate mt-3">
            Unbilled work so far:{" "}
            <span className="tabular font-medium text-ink">${summary.unbilledWork.amount.toFixed(2)}</span>
          </p>
        </Card>

        <Card title="Upcoming Deadlines" accent="rust">
          {summary.upcomingDeadlines.length === 0 && (
            <p className="text-slate text-sm">Nothing due in the next 7 days.</p>
          )}
          <ul className="space-y-2">
            {summary.upcomingDeadlines.slice(0, 5).map((t) => (
              <li key={t._id} className="ledger-line text-sm">
                <span>{t.title}</span>
                <span className="leader" />
                <span className="text-xs text-slate">{new Date(t.dueDate).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Monthly Revenue">
        {revenue.length === 0 ? (
          <p className="text-slate text-sm">No paid invoices yet — revenue will chart here once you get paid.</p>
        ) : (
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e0d5" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#6B7686" }} />
                <YAxis tick={{ fontSize: 12, fill: "#6B7686" }} />
                <Tooltip formatter={(v) => [`$${v}`, "Revenue"]} />
                <Line type="monotone" dataKey="total" stroke="#2F6F4E" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
