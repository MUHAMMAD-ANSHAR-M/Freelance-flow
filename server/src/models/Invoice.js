const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    invoiceNumber: { type: String, required: true },
    rangeStart: { type: Date, required: true },
    rangeEnd: { type: Date, required: true },
    lineItems: [
      {
        timeLog: { type: mongoose.Schema.Types.ObjectId, ref: "TimeLog" },
        description: String,
        minutes: Number,
        rate: Number,
        amount: Number,
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["Draft", "Sent", "Paid", "Overdue"], default: "Draft" },
    issuedAt: { type: Date, default: Date.now },
    dueAt: { type: Date, default: null },
  },
  { timestamps: true }
);

invoiceSchema.index({ owner: 1, status: 1 });

module.exports = mongoose.model("Invoice", invoiceSchema);
