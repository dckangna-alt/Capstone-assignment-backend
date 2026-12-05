const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
  title: { type: String, required: [true, 'Title is required'], trim: true },
  description: { type: String, trim: true, default: '' },
  genres: { type: [String], default: [] },
  languages: { type: [String], default: ['Hindi'] },
  durationMins: { type: Number, required: [true, 'Duration is required'], min: 20, max: 400 },
  certificate: { type: String, enum: ['U', 'UA', 'A'], default: 'UA' },
  rating: { type: Number, min: 0, max: 10, default: 0 },
  votes: { type: Number, min: 0, default: 0 },
  releaseDate: { type: Date, default: Date.now },
  cast: { type: [String], default: [] },
  director: { type: String, trim: true, default: '' },
  posterUrl: { type: String, trim: true, default: '' }, // optional real poster; otherwise art is generated
  status: { type: String, enum: ['now_showing', 'coming_soon'], default: 'now_showing' },
  featured: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Movie', movieSchema);
