const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: { type: String, enum: ["Todo", "In Progress", "Done"], default: "Todo" },
    dueDate: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ owner: 1, dueDate: 1 });

module.exports = mongoose.model("Task", taskSchema);
