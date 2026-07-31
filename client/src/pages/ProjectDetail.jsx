import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import { useTimer, formatElapsed } from "../context/TimerContext";

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [logs, setLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [manualMinutes, setManualMinutes] = useState("");
  const [manualNote, setManualNote] = useState("");
  const { active, elapsedMs, start, stop } = useTimer();

  function load() {
    api.get(`/projects/${id}`).then((res) => setProject(res.data));
    api.get(`/timelogs?project=${id}`).then((res) => setLogs(res.data));
    api.get(`/tasks?project=${id}`).then((res) => setTasks(res.data));
  }

  useEffect(load, [id]);

  const isTimingThisProject = active?.projectId === id;

  async function handleManualSubmit(e) {
    e.preventDefault();
    if (!manualMinutes) return;
    await api.post("/timelogs/manual", { project: id, durationMinutes: Number(manualMinutes), note: manualNote });
    setManualMinutes("");
    setManualNote("");
    load();
  }

  async function handleStopTimer() {
    await stop();
    load();
  }

  if (!project) return <p className="text-slate">Loading project…</p>;

  const percent = project.burnRate.percentOfBudget;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-slate uppercase tracking-wide">{project.client?.name}</p>
        <h1 className="font-display text-2xl font-semibold">{project.name}</h1>
        <p className="text-slate text-sm mt-1">{project.description}</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        <div className="border border-ink/10 rounded-lg p-5 bg-white/50">
          <p className="text-xs text-slate mb-1">Hours logged</p>
          <p className="tabular text-2xl font-semibold">{project.burnRate.totalHours}</p>
        </div>
        <div className="border border-ink/10 rounded-lg p-5 bg-white/50">
          <p className="text-xs text-slate mb-1">Spent vs. budget</p>
          <p className="tabular text-2xl font-semibold">
            ${project.burnRate.spent} <span className="text-sm text-slate">/ ${project.budget}</span>
          </p>
          {percent !== null && (
            <div className="w-full h-1.5 bg-ink/10 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full ${percent > 100 ? "bg-rust" : percent > 80 ? "bg-gold" : "bg-ledger"}`}
                style={{ width: `${Math.min(percent, 100)}%` }}
              />
            </div>
          )}
        </div>
        <div className="border border-ink/10 rounded-lg p-5 bg-white/50">
          <p className="text-xs text-slate mb-2">Stopwatch</p>
          {isTimingThisProject ? (
            <div className="flex items-center justify-between">
              <span className="tabular text-2xl font-semibold text-ledger">{formatElapsed(elapsedMs)}</span>
              <button onClick={handleStopTimer} className="bg-rust text-paper text-sm rounded px-3 py-1.5">
                Stop
              </button>
            </div>
          ) : active ? (
            <p className="text-xs text-slate">Timer running on another project — stop it from the navbar first.</p>
          ) : (
            <button
              onClick={() => start(id, project.name)}
              className="bg-ink text-paper text-sm rounded px-3 py-1.5 hover:bg-ledger transition-colors"
            >
              Start timer
            </button>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="border border-ink/10 rounded-lg p-5 bg-white/50">
          <h2 className="font-display text-lg mb-3">Log time manually</h2>
          <form onSubmit={handleManualSubmit} className="space-y-3">
            <input
              type="number"
              min="1"
              placeholder="Minutes worked"
              value={manualMinutes}
              onChange={(e) => setManualMinutes(e.target.value)}
              className="w-full border border-ink/15 rounded px-3 py-2 text-sm"
            />
            <input
              placeholder="Note (optional)"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              className="w-full border border-ink/15 rounded px-3 py-2 text-sm"
            />
            <button type="submit" className="bg-ledger text-paper text-sm rounded px-4 py-2">
              Add entry
            </button>
          </form>

          <div className="mt-5 divide-y divide-ink/10">
            {logs.map((log) => (
              <div key={log._id} className="py-2 ledger-line text-sm">
                <span>{(log.durationMinutes / 60).toFixed(2)}h {log.note ? `— ${log.note}` : ""}</span>
                <span className="leader" />
                <span className="tabular text-xs">{log.billed ? "billed" : `$${log.amount.toFixed(2)}`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-ink/10 rounded-lg p-5 bg-white/50">
          <h2 className="font-display text-lg mb-3">Tasks</h2>
          {tasks.length === 0 && <p className="text-slate text-sm">No tasks yet for this project.</p>}
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li key={t._id} className="ledger-line text-sm">
                <span>{t.title}</span>
                <span className="leader" />
                <span className="stamp text-xs">{t.status}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
