const mongoose = require("mongoose");

const participantSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  payments: [{
    month: { type: String, required: true },
    paid: { type: Boolean, default: false },
    paidAt: Date,
  }],
});

const sharedPlanSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  pricePerPerson: { type: Number, required: true, min: 0.01 },
  dueDay: { type: Number, required: true, min: 1, max: 31 },
  participants: { type: [participantSchema], validate: (list) => list.length > 0 },
}, { timestamps: true });

module.exports = mongoose.model("SharedPlan", sharedPlanSchema);
