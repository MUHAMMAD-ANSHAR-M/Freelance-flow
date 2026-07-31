/**
 * Loads a demo account with realistic sample data so the app isn't empty on first run.
 * Usage: npm run seed   (make sure .env is configured first)
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const User = require("../src/models/User");
const Client = require("../src/models/Client");
const Project = require("../src/models/Project");
const Task = require("../src/models/Task");
const TimeLog = require("../src/models/TimeLog");
const Invoice = require("../src/models/Invoice");

async function run() {
  await connectDB();

  console.log("[seed] wiping demo account data...");
  const existingDemo = await User.findOne({ email: "demo@freelanceflow.dev" });
  if (existingDemo) {
    await Promise.all([
      Client.deleteMany({ owner: existingDemo._id }),
      Project.deleteMany({ owner: existingDemo._id }),
      Task.deleteMany({ owner: existingDemo._id }),
      TimeLog.deleteMany({ owner: existingDemo._id }),
      Invoice.deleteMany({ owner: existingDemo._id }),
      User.deleteOne({ _id: existingDemo._id }),
    ]);
  }

  const user = await User.create({
    name: "Demo Freelancer",
    email: "demo@freelanceflow.dev",
    password: "password123",
    tier: "pro",
  });
  console.log(`[seed] created demo user: ${user.email} / password123`);

  const acme = await Client.create({
    owner: user._id,
    name: "Jordan Lee",
    company: "Acme Robotics",
    email: "jordan@acmerobotics.example",
    defaultHourlyRate: 85,
  });

  const nova = await Client.create({
    owner: user._id,
    name: "Priya Nair",
    company: "Nova Studio",
    email: "priya@novastudio.example",
    defaultHourlyRate: 65,
  });

  const website = await Project.create({
    owner: user._id,
    client: acme._id,
    name: "Marketing Site Rebuild",
    description: "Rebuild the public marketing site in React with a new CMS.",
    status: "Active",
    budget: 8000,
    deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
  });

  const brandKit = await Project.create({
    owner: user._id,
    client: nova._id,
    name: "Brand Identity Kit",
    description: "Logo, colors, type system, and brand guidelines.",
    status: "Active",
    budget: 3000,
    hourlyRate: 70,
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
  });

  const legacyApp = await Project.create({
    owner: user._id,
    client: acme._id,
    name: "Internal Tools Cleanup",
    description: "Pay down tech debt on the internal dashboard.",
    status: "Completed",
    budget: 2000,
  });

  await Task.create([
    { owner: user._id, project: website._id, title: "Wireframe homepage", status: "Done", dueDate: new Date(Date.now() - 3 * 86400000) },
    { owner: user._id, project: website._id, title: "Build CMS integration", status: "In Progress", dueDate: new Date(Date.now() + 2 * 86400000) },
    { owner: user._id, project: website._id, title: "QA pass on mobile", status: "Todo", dueDate: new Date(Date.now() + 6 * 86400000) },
    { owner: user._id, project: brandKit._id, title: "Deliver logo concepts", status: "In Progress", dueDate: new Date(Date.now() + 1 * 86400000) },
    { owner: user._id, project: brandKit._id, title: "Finalize color palette", status: "Todo", dueDate: new Date(Date.now() + 4 * 86400000) },
  ]);

  await TimeLog.create([
    { owner: user._id, project: website._id, durationMinutes: 240, source: "manual", note: "CMS integration work", hourlyRateSnapshot: 85 },
    { owner: user._id, project: website._id, durationMinutes: 90, source: "timer", startTime: new Date(Date.now() - 86400000), endTime: new Date(Date.now() - 86400000 + 90 * 60000), hourlyRateSnapshot: 85 },
    { owner: user._id, project: brandKit._id, durationMinutes: 180, source: "manual", note: "Logo concepts", hourlyRateSnapshot: 70 },
  ]);

  // A previously-paid invoice so the revenue chart has something to show.
  await Invoice.create({
    owner: user._id,
    client: acme._id,
    invoiceNumber: "INV-DEMO001",
    rangeStart: new Date(Date.now() - 45 * 86400000),
    rangeEnd: new Date(Date.now() - 31 * 86400000),
    lineItems: [{ description: "Internal Tools Cleanup", minutes: 600, rate: 85, amount: 850 }],
    totalAmount: 850,
    status: "Paid",
    issuedAt: new Date(Date.now() - 30 * 86400000),
  });

  console.log("[seed] sample data loaded successfully.");
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("[seed] failed:", err);
  process.exit(1);
});
