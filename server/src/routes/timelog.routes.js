const express = require("express");
const TimeLog = require("../models/TimeLog");
const Project = require("../models/Project");
const Client = require("../models/Client");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

/** Resolves the effective hourly rate: project override, falling back to the client's default. */
async function resolveRate(project) {
  if (project.hourlyRate != null) return project.hourlyRate;
  const client = await Client.findById(project.client);
  return client ? client.defaultHourlyRate : 0;
}

// GET /api/timelogs?project=<id>&billed=false
router.get("/", async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.project) filter.project = req.query.project;
  if (req.query.billed !== undefined) filter.billed = req.query.billed === "true";

  const logs = await TimeLog.find(filter).populate("project", "name").sort({ createdAt: -1 });
  res.json(logs);
});

// POST /api/timelogs/manual - manual hour entry
router.post("/manual", async (req, res) => {
  try {
    const { project, durationMinutes, note, task } = req.body;
    if (!project || !durationMinutes) {
      return res.status(400).json({ message: "project and durationMinutes are required." });
    }

    const projectDoc = await Project.findOne({ _id: project, owner: req.user.id });
    if (!projectDoc) return res.status(404).json({ message: "Project not found." });

    const rate = await resolveRate(projectDoc);
    const log = await TimeLog.create({
      owner: req.user.id,
      project,
      task: task || null,
      durationMinutes,
      note,
      source: "manual",
      hourlyRateSnapshot: rate,
    });
    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ message: "Failed to log time.", error: err.message });
  }
});

// POST /api/timelogs/stop - stopwatch entry: client sends the start/end timestamps it tracked locally
router.post("/stop", async (req, res) => {
  try {
    const { project, task, startTime, endTime, note } = req.body;
    if (!project || !startTime || !endTime) {
      return res.status(400).json({ message: "project, startTime, and endTime are required." });
    }

    const projectDoc = await Project.findOne({ _id: project, owner: req.user.id });
    if (!projectDoc) return res.status(404).json({ message: "Project not found." });

    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationMinutes = Math.max(0, Math.round((end - start) / 60000));

    const rate = await resolveRate(projectDoc);
    const log = await TimeLog.create({
      owner: req.user.id,
      project,
      task: task || null,
      startTime: start,
      endTime: end,
      durationMinutes,
      note,
      source: "timer",
      hourlyRateSnapshot: rate,
    });
    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ message: "Failed to save timer log.", error: err.message });
  }
});

// DELETE /api/timelogs/:id - only unbilled logs can be removed
router.delete("/:id", async (req, res) => {
  const log = await TimeLog.findOne({ _id: req.params.id, owner: req.user.id });
  if (!log) return res.status(404).json({ message: "Time log not found." });
  if (log.billed) return res.status(409).json({ message: "Cannot delete a log that's already been invoiced." });

  await log.deleteOne();
  res.json({ message: "Time log deleted." });
});

module.exports = router;
