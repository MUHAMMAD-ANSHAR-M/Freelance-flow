const express = require("express");
const PDFDocument = require("pdfkit");
const Invoice = require("../models/Invoice");
const TimeLog = require("../models/TimeLog");
const Client = require("../models/Client");
const requireAuth = require("../middleware/auth");
const { requirePro } = require("../middleware/tierLimit");

const router = express.Router();
router.use(requireAuth);

// GET /api/invoices
router.get("/", async (req, res) => {
  const invoices = await Invoice.find({ owner: req.user.id }).populate("client", "name company").sort({ issuedAt: -1 });
  res.json(invoices);
});

// GET /api/invoices/preview?client=<id>&start=<iso>&end=<iso>
// Shows what an invoice would total, without creating or billing anything yet.
router.get("/preview", async (req, res) => {
  const { client, start, end } = req.query;
  if (!client || !start || !end) {
    return res.status(400).json({ message: "client, start, and end query params are required." });
  }

  const logs = await TimeLog.find({
    owner: req.user.id,
    billed: false,
    createdAt: { $gte: new Date(start), $lte: new Date(end) },
  }).populate({ path: "project", match: { client }, select: "name client" });

  const relevant = logs.filter((log) => log.project); // drop logs whose project didn't match this client
  const totalMinutes = relevant.reduce((sum, l) => sum + l.durationMinutes, 0);
  const totalAmount = relevant.reduce((sum, l) => sum + (l.durationMinutes / 60) * l.hourlyRateSnapshot, 0);

  res.json({
    logCount: relevant.length,
    totalHours: Math.round((totalMinutes / 60) * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100,
    logs: relevant,
  });
});

// POST /api/invoices - Select Client -> Date Range -> fetch unbilled logs -> calculate total -> create draft
router.post("/", async (req, res) => {
  try {
    const { client, start, end, dueInDays } = req.body;
    if (!client || !start || !end) {
      return res.status(400).json({ message: "client, start, and end are required." });
    }

    const clientDoc = await Client.findOne({ _id: client, owner: req.user.id });
    if (!clientDoc) return res.status(404).json({ message: "Client not found." });

    const logs = await TimeLog.find({
      owner: req.user.id,
      billed: false,
      createdAt: { $gte: new Date(start), $lte: new Date(end) },
    }).populate({ path: "project", match: { client }, select: "name client" });

    const relevant = logs.filter((l) => l.project);
    if (relevant.length === 0) {
      return res.status(400).json({ message: "No unbilled time logs found for this client in that range." });
    }

    const lineItems = relevant.map((log) => ({
      timeLog: log._id,
      description: `${log.project.name}${log.note ? " — " + log.note : ""}`,
      minutes: log.durationMinutes,
      rate: log.hourlyRateSnapshot,
      amount: Math.round((log.durationMinutes / 60) * log.hourlyRateSnapshot * 100) / 100,
    }));
    const totalAmount = Math.round(lineItems.reduce((sum, li) => sum + li.amount, 0) * 100) / 100;

    const invoiceNumber = `INV-${Date.now().toString().slice(-8)}`;
    const dueAt = new Date(Date.now() + (dueInDays || 14) * 24 * 60 * 60 * 1000);

    const invoice = await Invoice.create({
      owner: req.user.id,
      client,
      invoiceNumber,
      rangeStart: start,
      rangeEnd: end,
      lineItems,
      totalAmount,
      dueAt,
    });

    // Mark all included logs as billed and link them to this invoice.
    await TimeLog.updateMany(
      { _id: { $in: relevant.map((l) => l._id) } },
      { billed: true, invoice: invoice._id }
    );

    res.status(201).json(invoice);
  } catch (err) {
    res.status(500).json({ message: "Failed to create invoice.", error: err.message });
  }
});

// PUT /api/invoices/:id/status - move Draft -> Sent -> Paid, etc.
router.put("/:id/status", async (req, res) => {
  const { status } = req.body;
  const invoice = await Invoice.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    { status },
    { new: true }
  );
  if (!invoice) return res.status(404).json({ message: "Invoice not found." });
  res.json(invoice);
});

// GET /api/invoices/:id/pdf - Pro-tier only: streams a generated PDF invoice
router.get("/:id/pdf", requirePro, async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.user.id }).populate("client");
  if (!invoice) return res.status(404).json({ message: "Invoice not found." });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=${invoice.invoiceNumber}.pdf`);

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  doc.pipe(res);

  doc.fontSize(20).text("Invoice", { align: "right" });
  doc.fontSize(10).fillColor("#555").text(invoice.invoiceNumber, { align: "right" });
  doc.moveDown(2);

  doc.fillColor("#000").fontSize(12).text(`Bill to: ${invoice.client.name}`);
  if (invoice.client.company) doc.text(invoice.client.company);
  if (invoice.client.email) doc.text(invoice.client.email);
  doc.moveDown();
  doc.text(`Issued: ${invoice.issuedAt.toDateString()}`);
  doc.text(`Due: ${invoice.dueAt ? invoice.dueAt.toDateString() : "—"}`);
  doc.moveDown(1.5);

  doc.font("Helvetica-Bold");
  doc.text("Description", 50, doc.y, { continued: true, width: 260 });
  doc.text("Hours", 310, doc.y, { continued: true, width: 70 });
  doc.text("Rate", 380, doc.y, { continued: true, width: 70 });
  doc.text("Amount", 450);
  doc.font("Helvetica");
  doc.moveDown(0.5);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);

  invoice.lineItems.forEach((item) => {
    const y = doc.y;
    doc.text(item.description, 50, y, { width: 260 });
    doc.text((item.minutes / 60).toFixed(2), 310, y, { width: 70 });
    doc.text(`$${item.rate.toFixed(2)}`, 380, y, { width: 70 });
    doc.text(`$${item.amount.toFixed(2)}`, 450, y);
    doc.moveDown(0.5);
  });

  doc.moveDown(1);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);
  doc.font("Helvetica-Bold").text(`Total: $${invoice.totalAmount.toFixed(2)}`, { align: "right" });

  doc.end();
});

module.exports = router;
