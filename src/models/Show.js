const mongoose = require('mongoose');

// One screening. Rows are lettered from A (front, nearest the screen) to the back.
// "tiers" split the rows into price classes in order, e.g. Classic 3 rows, Prime 4 rows, Recliner 2 rows.
const tierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rows: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
}, { _id: false });

const showSchema = new mongoose.Schema({
  movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: [true, 'Choose a movie'] },
  theatre: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre', required: [true, 'Choose a theatre'] },
  screen: { type: String, default: 'Audi 1' },
  format: { type: String, default: '2D' },
  language: { type: String, required: [true, 'Language is required'] },
  startsAt: { type: Date, required: [true, 'Show time is required'] },
  seatsPerRow: { type: Number, required: [true, 'Seats per row is required'], min: 1, max: 20 },
  tiers: {
    type: [tierSchema],
    validate: [(t) => t.length > 0 && t.reduce((s, x) => s + x.rows, 0) <= 15, 'Add 1 to 15 rows in total across the price tiers'],
  },
  bookedSeats: { type: [String], default: [] },
}, { timestamps: true, toJSON: { virtuals: true } });

showSchema.virtual('totalRows').get(function () { return this.tiers.reduce((s, t) => s + t.rows, 0); });
showSchema.virtual('capacity').get(function () { return this.totalRows * this.seatsPerRow; });
showSchema.virtual('seatsLeft').get(function () { return this.capacity - this.bookedSeats.length; });

module.exports = mongoose.model('Show', showSchema);
