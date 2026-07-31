import { createContext, useContext, useEffect, useRef, useState } from "react";
import api from "../api/axios";

const TimerContext = createContext(null);
const STORAGE_KEY = "ff_active_timer"; // { projectId, projectName, startTime }

/**
 * Why localStorage instead of React state alone:
 * a plain useState timer resets to zero the moment the user navigates to another
 * route, because the component tree unmounts. Persisting {projectId, startTime}
 * to localStorage means that on every page load we can recompute "elapsed" as
 * (Date.now() - startTime), so the timer looks continuous even across a full
 * page refresh or a client/project navigation. Only the *start timestamp* is
 * stored — never a running "elapsed" counter — so drift never accumulates.
 */
export function TimerProvider({ children }) {
  const [active, setActive] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [elapsedMs, setElapsedMs] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!active) {
      clearInterval(intervalRef.current);
      setElapsedMs(0);
      return;
    }
    const tick = () => setElapsedMs(Date.now() - new Date(active.startTime).getTime());
    tick();
    intervalRef.current = setInterval(tick, 1000);
    return () => clearInterval(intervalRef.current);
  }, [active]);

  function start(projectId, projectName) {
    if (active) return; // one timer at a time, matching a single freelancer's actual workflow
    const next = { projectId, projectName, startTime: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setActive(next);
  }

  async function stop(note = "") {
    if (!active) return null;
    const endTime = new Date().toISOString();
    const payload = { project: active.projectId, startTime: active.startTime, endTime, note };
    localStorage.removeItem(STORAGE_KEY);
    setActive(null);
    const res = await api.post("/timelogs/stop", payload);
    return res.data;
  }

  function discard() {
    localStorage.removeItem(STORAGE_KEY);
    setActive(null);
  }

  return (
    <TimerContext.Provider value={{ active, elapsedMs, start, stop, discard }}>{children}</TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used within TimerProvider");
  return ctx;
}

export function formatElapsed(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}
