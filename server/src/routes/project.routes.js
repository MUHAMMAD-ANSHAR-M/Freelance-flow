const express = require("express");
const Project = require("../models/Project");
const Client = require("../models/Client");
const Task = require("../models/Task");
const TimeLog = require("../models/TimeLog");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// GET /api/projects?status=Active
router.get("/", async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const projects = await Project.find(filter).populate("client", "name company").sort({ createdAt: -1 });
  res.json(projects);
});

// GET /api/projects/:id (includes burn-rate calculation: logged hours * rate vs budget)
router.get("/:id", async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user.id }).populate(
    "client",
    "name company defaultHourlyRate"
  );
  if (!project) return res.status(404).json({ message: "Project not found." });

  const logs = await TimeLog.find({ project: project._id, owner: req.user.id });
  const totalMinutes = logs.reduce((sum, log) => sum + log.durationMinutes, 0);
  const spent = logs.reduce((sum, log) => sum + (log.durationMinutes / 60) * log.hourlyRateSnapshot, 0);

  res.json({
    ...project.toObject(),
    burnRate: {
      totalHours: Math.round((totalMinutes / 60) * 100) / 100,
      spent: Math.round(spent * 100) / 100,
      budget: project.budget,
      percentOfBudget: project.budget > 0 ? Math.round((spent / project.budget) * 1000) / 10 : null,
    },
  });
});

// POST /api/projects
router.post("/", async (req, res) => {
  try {
    const { client, name, description, status, budget, hourlyRate, deadline } = req.body;
    if (!client || !name) return res.status(400).json({ message: "client and name are required." });

    const clientDoc = await Client.findOne({ _id: client, owner: req.user.id });
    if (!clientDoc) return res.status(404).json({ message: "Client not found for this project." });

    const project = await Project.create({
      owner: req.user.id,
      client,
      name,
      description,
      status,
      budget,
      hourlyRate,
      deadline,
    });
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ message: "Failed to create project.", error: err.message });
  }
});

// PUT /api/projects/:id
router.put("/:id", async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!project) return res.status(404).json({ message: "Project not found." });
  res.json(project);
});

// DELETE /api/projects/:id
router.delete("/:id", async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
  if (!project) return res.status(404).json({ message: "Project not found." });
  await Task.deleteMany({ project: project._id, owner: req.user.id });
  res.json({ message: "Project and its tasks deleted." });
});

module.exports = router;
