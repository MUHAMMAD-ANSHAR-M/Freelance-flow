const express = require("express");
const Client = require("../models/Client");
const Project = require("../models/Project");
const requireAuth = require("../middleware/auth");
const { enforceClientLimit } = require("../middleware/tierLimit");

const router = express.Router();
router.use(requireAuth); // every route below requires a logged-in user

// GET /api/clients
router.get("/", async (req, res) => {
  const clients = await Client.find({ owner: req.user.id, archived: false }).sort({ name: 1 });
  res.json(clients);
});

// GET /api/clients/:id
router.get("/:id", async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, owner: req.user.id });
  if (!client) return res.status(404).json({ message: "Client not found." });
  res.json(client);
});

// POST /api/clients
router.post("/", enforceClientLimit, async (req, res) => {
  try {
    const { name, company, email, phone, defaultHourlyRate, notes } = req.body;
    if (!name) return res.status(400).json({ message: "name is required." });

    const client = await Client.create({
      owner: req.user.id,
      name,
      company,
      email,
      phone,
      defaultHourlyRate: defaultHourlyRate ?? 0,
      notes,
    });
    res.status(201).json(client);
  } catch (err) {
    res.status(500).json({ message: "Failed to create client.", error: err.message });
  }
});

// PUT /api/clients/:id
router.put("/:id", async (req, res) => {
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!client) return res.status(404).json({ message: "Client not found." });
  res.json(client);
});

// DELETE /api/clients/:id (soft delete so historical projects/invoices stay intact)
router.delete("/:id", async (req, res) => {
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    { archived: true },
    { new: true }
  );
  if (!client) return res.status(404).json({ message: "Client not found." });
  res.json({ message: "Client archived.", client });
});

// GET /api/clients/:id/projects - convenience endpoint for the client detail view
router.get("/:id/projects", async (req, res) => {
  const projects = await Project.find({ client: req.params.id, owner: req.user.id }).sort({ createdAt: -1 });
  res.json(projects);
});

module.exports = router;
