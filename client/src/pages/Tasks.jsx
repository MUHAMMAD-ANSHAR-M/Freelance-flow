import { useEffect, useState } from "react";
import api from "../api/axios";

const emptyForm = { project: "", title: "", dueDate: "" };

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  function load() {
    api.get("/tasks").then((res) => setTasks(res.data));
  }

  useEffect(() => {
    load();
    api.get("/projects").then((res) => setProjects(res.data));
  }, []);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await api.post("/tasks", form);
    setForm(emptyForm);
    setShowForm(false);
    load();
  }

  async function toggleStatus(task) {
    const next = task.status === "Done" ? "Todo" : task.status === "Todo" ? "In Progress" : "Done";
    await api.put(`/tasks/${task._id}`, { status: next });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Tasks</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="bg-ink text-paper text-sm rounded px-4 py-2 hover:bg-ledger transition-colors"
        >
          {showForm ? "Cancel" : "+ New task"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="border border-ink/10 rounded-lg p-5 bg-white/50 grid sm:grid-cols-3 gap-4">
          <select required value={form.project} onChange={update("project")} className="border border-ink/15 rounded px-3 py-2 text-sm">
            <option value="">Select project…</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
          <input required placeholder="Task title" value={form.title} onChange={update("title")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <input type="date" value={form.dueDate} onChange={update("dueDate")} className="border border-ink/15 rounded px-3 py-2 text-sm" />
          <button type="submit" className="bg-ledger text-paper text-sm rounded px-4 py-2 sm:col-span-3">
            Save task
          </button>
        </form>
      )}

      <div className="border border-ink/10 rounded-lg divide-y divide-ink/10 bg-white/50">
        {tasks.length === 0 && <p className="p-5 text-slate text-sm">No tasks yet.</p>}
        {tasks.map((t) => (
          <div key={t._id} className="p-4 flex items-center justify-between">
            <div>
              <p className="font-medium">{t.title}</p>
              <p className="text-xs text-slate">
                {t.project?.name} {t.dueDate ? `· due ${new Date(t.dueDate).toLocaleDateString()}` : ""}
              </p>
            </div>
            <button onClick={() => toggleStatus(t)} className="stamp text-xs">
              {t.status}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
