import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const emptyForm = { client: "", name: "", description: "", budget: "", deadline: "" };

const STATUS_COLORS = {
  Active: "text-ledger",
  Completed: "text-slate",
  "On Hold": "text-gold",
};

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  function load() {
    api.get("/projects").then((res) => setProjects(res.data));
  }

  useEffect(() => {
    load();
    api.get("/clients").then((res) => setClients(res.data));
  }, []);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/projects", { ...form, budget: Number(form.budget) || 0 });
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create project.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Projects</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="bg-ink text-paper text-sm rounded px-4 py-2 hover:bg-ledger transition-colors"
        >
          {showForm ? "Cancel" : "+ New project"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="border border-ink/10 rounded-lg p-5 bg-white/50 grid sm:grid-cols-2 gap-4">
          <select required value={form.client} onChange={update("client")} className="border border-ink/15 rounded px-3 py-2 text-sm">
            <option value="">Select client…</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} {c.company ? `(${c.company})` : ""}
              </option>
            ))}
          </select>
          <input required placeholder="Project name" value={form.name} onChange={update("name")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <input type="number" min="0" placeholder="Budget ($)" value={form.budget} onChange={update("budget")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <input type="date" value={form.deadline} onChange={update("deadline")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <textarea placeholder="Description" value={form.description} onChange={update("description")} className="border border-ink/15 rounded px-3 py-2 text-sm sm:col-span-2" rows={2} />
          {error && <p className="text-rust text-sm sm:col-span-2">{error}</p>}
          <button type="submit" className="bg-ledger text-paper text-sm rounded px-4 py-2 sm:col-span-2">
            Save project
          </button>
        </form>
      )}

      <div className="border border-ink/10 rounded-lg divide-y divide-ink/10 bg-white/50">
        {projects.length === 0 && <p className="p-5 text-slate text-sm">No projects yet.</p>}
        {projects.map((p) => (
          <Link key={p._id} to={`/projects/${p._id}`} className="p-4 flex items-center justify-between hover:bg-ink/5 transition-colors">
            <div>
              <p className="font-medium">{p.name}</p>
              <p className="text-xs text-slate">{p.client?.name}</p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="tabular">${p.budget}</span>
              <span className={`stamp ${STATUS_COLORS[p.status] || "text-ink"}`}>{p.status}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
