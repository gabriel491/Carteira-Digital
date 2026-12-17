const mongoose = require("mongoose");

module.exports = mongoose.model("Income", new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  category: { type: String, required: true },
  value: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  recurrence: { type: String, enum: ["none", "monthly", "yearly"], default: "none" },
  status: { type: String, enum: ["received", "pending"], default: "received" },
  occurrences: [{ month: { type: String, match: /^\d{4}-\d{2}$/ }, status: { type: String, enum: ["received", "pending"] }, receivedAt: Date }],
}, { timestamps: true }));
