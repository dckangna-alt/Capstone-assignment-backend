const mongoose = require('mongoose');

const theatreSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Theatre name is required'], trim: true },
  city: { type: String, required: [true, 'City is required'], trim: true },
  area: { type: String, trim: true, default: '' },
  amenities: { type: [String], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('Theatre', theatreSchema);
