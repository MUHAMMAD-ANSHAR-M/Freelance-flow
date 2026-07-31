const express = require("express");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Invoice = require("../models/Invoice");
const TimeLog = require("../models/TimeLog");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// GET /api/dashboard/summary - the three headline widgets
router.get("/summary", async (req, res) => {
  const owner = req.user.id;
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [activeProjects, pendingInvoices, upcomingDeadlines, unbilledTotal] = await Promise.all([
    Project.find({ owner, status: "Active" }).populate("client", "name").sort({ createdAt: -1 }),
    Invoice.find({ owner, status: { $in: ["Draft", "Sent", "Overdue"] } }).populate("client", "name"),
    Task.find({ owner, status: { $ne: "Done" }, dueDate: { $gte: now, $lte: in7Days } })
      .populate("project", "name")
      .sort({ dueDate: 1 }),
    TimeLog.aggregate([
      { $match: { owner: req.user._id, billed: false } },
      { $group: { _id: null, minutes: { $sum: "$durationMinutes" }, amount: { $sum: { $multiply: [{ $divide: ["$durationMinutes", 60] }, "$hourlyRateSnapshot"] } } } },
    ]),
  ]);

  res.json({
    activeProjects,
    pendingInvoices,
    upcomingDeadlines,
    unbilledWork: {
      hours: unbilledTotal[0] ? Math.round((unbilledTotal[0].minutes / 60) * 100) / 100 : 0,
      amount: unbilledTotal[0] ? Math.round(unbilledTotal[0].amount * 100) / 100 : 0,
    },
  });
});

// GET /api/dashboard/revenue - monthly revenue from Paid invoices, for the Recharts line/bar chart
router.get("/revenue", async (req, res) => {
  const revenue = await Invoice.aggregate([
    { $match: { owner: req.user._id, status: "Paid" } },
    {
      $group: {
        _id: { year: { $year: "$issuedAt" }, month: { $month: "$issuedAt" } },
        total: { $sum: "$totalAmount" },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const formatted = revenue.map((r) => ({
    month: `${r._id.year}-${String(r._id.month).padStart(2, "0")}`,
    total: Math.round(r.total * 100) / 100,
  }));

  res.json(formatted);
});

// GET /api/dashboard/outstanding - outstanding (unpaid) invoice totals, for the "Outstanding Payments" widget
router.get("/outstanding", async (req, res) => {
  const invoices = await Invoice.find({ owner: req.user.id, status: { $in: ["Sent", "Overdue"] } }).populate(
    "client",
    "name"
  );
  const total = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  res.json({ total: Math.round(total * 100) / 100, invoices });
});

module.exports = router;
