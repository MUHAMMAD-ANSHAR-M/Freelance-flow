const express = require("express");
const Task = require("../models/Task");
const Project = require("../models/Project");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// GET /api/tasks?project=<id>&status=Todo
router.get("/", async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.project) filter.project = req.query.project;
  if (req.query.status) filter.status = req.query.status;

  const tasks = await Task.find(filter).populate("project", "name").sort({ dueDate: 1 });
  res.json(tasks);
});

// GET /api/tasks/upcoming?days=7 - powers the dashboard "Upcoming Deadlines" widget
router.get("/upcoming", async (req, res) => {
  const days = Number(req.query.days) || 7;
  const now = new Date();
  const cutoff = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const tasks = await Task.find({
    owner: req.user.id,
    status: { $ne: "Done" },
    dueDate: { $gte: now, $lte: cutoff },
  })
    .populate("project", "name")
    .sort({ dueDate: 1 });

  res.json(tasks);
});

// POST /api/tasks
router.post("/", async (req, res) => {
  try {
    const { project, title, description, status, dueDate } = req.body;
    if (!project || !title) return res.status(400).json({ message: "project and title are required." });

    const projectDoc = await Project.findOne({ _id: project, owner: req.user.id });
    if (!projectDoc) return res.status(404).json({ message: "Project not found for this task." });

    const task = await Task.create({ owner: req.user.id, project, title, description, status, dueDate });
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ message: "Failed to create task.", error: err.message });
  }
});

// PUT /api/tasks/:id
router.put("/:id", async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!task) return res.status(404).json({ message: "Task not found." });
  res.json(task);
});

// DELETE /api/tasks/:id
router.delete("/:id", async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
  if (!task) return res.status(404).json({ message: "Task not found." });
  res.json({ message: "Task deleted." });
});

module.exports = router;
