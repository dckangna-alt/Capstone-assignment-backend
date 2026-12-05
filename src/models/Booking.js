const mongoose = require('mongoose');
const crypto = require('crypto');

const bookingSchema = new mongoose.Schema({
  reference: { type: String, unique: true, default: () => 'CB' + crypto.randomBytes(4).toString('hex').toUpperCase() },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  show: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', required: true },
  seats: { type: [String], validate: [(v) => v.length > 0, 'Select at least one seat'] },
  seatDetails: [{ _id: false, label: String, tier: String, price: Number }],
  amount: { type: Number, required: true },        // ticket total
  fee: { type: Number, default: 0 },               // convenience fee
  total: { type: Number, required: true },         // amount + fee
  paymentMethod: { type: String, default: 'UPI' },
  status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
