const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    defaultHourlyRate: { type: Number, required: true, min: 0, default: 0 },
    notes: { type: String, default: "" },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

clientSchema.index({ owner: 1, name: 1 });

module.exports = mongoose.model("Client", clientSchema);
