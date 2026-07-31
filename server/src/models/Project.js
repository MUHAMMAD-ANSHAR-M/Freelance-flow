const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: { type: String, enum: ["Active", "Completed", "On Hold"], default: "Active" },
    budget: { type: Number, min: 0, default: 0 },
    hourlyRate: { type: Number, min: 0, default: null }, // overrides client default rate when set
    deadline: { type: Date, default: null },
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1, status: 1 });

module.exports = mongoose.model("Project", projectSchema);
