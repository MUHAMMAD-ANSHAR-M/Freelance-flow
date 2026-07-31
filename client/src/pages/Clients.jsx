import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const emptyForm = { name: "", company: "", email: "", phone: "", defaultHourlyRate: "" };

export default function Clients() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    api.get("/clients").then((res) => setClients(res.data)).finally(() => setLoading(false));
  }

  useEffect(load, []);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/clients", { ...form, defaultHourlyRate: Number(form.defaultHourlyRate) || 0 });
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add client.");
    }
  }

  async function handleArchive(id) {
    if (!confirm("Archive this client? Their projects and invoices stay intact.")) return;
    await api.delete(`/clients/${id}`);
    load();
  }

  const atFreeLimit = user?.tier === "free" && clients.length >= 2;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Clients</h1>
          <p className="text-slate text-sm">
            {user?.tier === "free" ? `Free plan: ${clients.length}/2 clients used.` : "Unlimited clients on Pro."}
          </p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="bg-ink text-paper text-sm rounded px-4 py-2 hover:bg-ledger transition-colors"
        >
          {showForm ? "Cancel" : "+ New client"}
        </button>
      </div>

      {atFreeLimit && (
        <div className="border border-gold/40 bg-gold/10 text-sm rounded-lg p-4">
          You've reached the Free plan limit of 2 clients. Upgrade to Pro for unlimited clients and PDF invoicing.
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="border border-ink/10 rounded-lg p-5 bg-white/50 grid sm:grid-cols-2 gap-4">
          <input required placeholder="Contact name" value={form.name} onChange={update("name")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <input placeholder="Company" value={form.company} onChange={update("company")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <input type="email" placeholder="Email" value={form.email} onChange={update("email")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <input placeholder="Phone" value={form.phone} onChange={update("phone")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <input type="number" min="0" placeholder="Default hourly rate ($)" value={form.defaultHourlyRate} onChange={update("defaultHourlyRate")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          {error && <p className="text-rust text-sm sm:col-span-2">{error}</p>}
          <button type="submit" className="bg-ledger text-paper text-sm rounded px-4 py-2 sm:col-span-2">
            Save client
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-slate text-sm">Loading…</p>
      ) : (
        <div className="border border-ink/10 rounded-lg divide-y divide-ink/10 bg-white/50">
          {clients.length === 0 && <p className="p-5 text-slate text-sm">No clients yet — add your first one above.</p>}
          {clients.map((c) => (
            <div key={c._id} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-slate">{c.company || "—"} · {c.email || "no email"}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="tabular text-sm">${c.defaultHourlyRate}/hr</span>
                <button onClick={() => handleArchive(c._id)} className="text-xs text-rust hover:underline">
                  Archive
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
