const mongoose = require("mongoose");

const timeLogSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },

    // Stopwatch-based entries store both timestamps; manual entries may only set durationMinutes.
    startTime: { type: Date, default: null },
    endTime: { type: Date, default: null },
    durationMinutes: { type: Number, required: true, min: 0 },

    source: { type: String, enum: ["timer", "manual"], default: "manual" },
    note: { type: String, default: "" },

    // Rate is snapshotted at creation time so later rate changes don't retroactively alter old logs.
    hourlyRateSnapshot: { type: Number, required: true, min: 0 },

    billed: { type: Boolean, default: false },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: "Invoice", default: null },
  },
  { timestamps: true }
);

timeLogSchema.index({ owner: 1, project: 1, billed: 1 });

// Amount this log is worth: (minutes / 60) * rate, rounded to cents.
timeLogSchema.virtual("amount").get(function amount() {
  return Math.round((this.durationMinutes / 60) * this.hourlyRateSnapshot * 100) / 100;
});
timeLogSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("TimeLog", timeLogSchema);
