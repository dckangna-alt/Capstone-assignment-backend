const Show = require('../models/Show');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const bus = require('../utils/bus');
const sendMail = require('./mailService');

const FEE_RATE = 0.05; // convenience fee on the ticket total

// "H7" -> { label, tier, price } or null if that seat does not exist in this auditorium
function describeSeat(show, label) {
  const m = /^([A-O])(\d{1,2})$/.exec(label);
  if (!m) return null;
  const row = m[1].charCodeAt(0) - 65;
  const num = Number(m[2]);
  if (row >= show.totalRows || num < 1 || num > show.seatsPerRow) return null;
  let upto = 0;
  for (const t of show.tiers) {
    upto += t.rows;
    if (row < upto) return { label, tier: t.name, price: t.price };
  }
  return null;
}

const snapshot = (s) => ({ showId: String(s._id), bookedSeats: s.bookedSeats, seatsLeft: s.capacity - s.bookedSeats.length });

async function createBooking(user, { showId, seats, paymentMethod }) {
  if (!showId || !Array.isArray(seats) || !seats.length) throw new AppError(400, 'Select a show and at least one seat');
  const wanted = [...new Set(seats.map((s) => String(s).toUpperCase()))];
  if (wanted.length > 8) throw new AppError(400, 'You can book up to 8 seats at a time');

  const show = await Show.findById(showId).populate('movie', 'title languages').populate('theatre', 'name area city');
  if (!show) throw new AppError(404, 'Show not found');
  if (show.startsAt < new Date()) throw new AppError(400, 'This show has already started');

  const details = wanted.map((l) => describeSeat(show, l));
  if (details.includes(null)) throw new AppError(400, `Seat ${wanted[details.indexOf(null)]} does not exist`);
  const amount = details.reduce((s, d) => s + d.price, 0);
  const fee = Math.round(amount * FEE_RATE);

  // Atomic claim: only succeeds if NONE of the seats is booked yet -> no double booking
  const claimed = await Show.findOneAndUpdate(
    { _id: showId, bookedSeats: { $nin: wanted } },
    { $push: { bookedSeats: { $each: wanted } } },
    { new: true }
  );
  if (!claimed) throw new AppError(409, 'Sorry, someone just booked one of those seats. Please pick others');

  let booking;
  try {
    booking = await Booking.create({
      user: user._id, show: show._id, seats: wanted, seatDetails: details,
      amount, fee, total: amount + fee, paymentMethod: paymentMethod || 'UPI',
    });
  } catch (err) {
    await Show.updateOne({ _id: showId }, { $pull: { bookedSeats: { $in: wanted } } }); // undo
    throw err;
  }

  bus.emit('seats:update', snapshot(claimed));
  bus.emit('booking:confirmed', {
    userId: String(user._id), userName: user.name, reference: booking.reference,
    movieTitle: show.movie.title, seats: wanted, bookingId: String(booking._id),
  });

  sendMail({
    to: user.email,
    subject: `Booking confirmed: ${show.movie.title} (${booking.reference})`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;border:1px solid #ddd;border-radius:12px;padding:24px">
      <h2 style="color:#f84464;margin-top:0">Your tickets are confirmed</h2>
      <h3 style="margin-bottom:4px">${show.movie.title}</h3>
      <p style="margin-top:0;color:#555">${show.format} | ${show.language}</p>
      <p><b>${show.theatre.name}</b>, ${show.theatre.area}, ${show.theatre.city}<br>${show.screen}<br>
      ${show.startsAt.toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}</p>
      <p><b>Seats:</b> ${details.map((d) => `${d.label} (${d.tier})`).join(', ')}</p>
      <p><b>Tickets:</b> Rs. ${amount} &nbsp; <b>Fee:</b> Rs. ${fee} &nbsp; <b>Total:</b> Rs. ${amount + fee}</p>
      <p style="font-size:20px;letter-spacing:2px"><b>Booking ID: ${booking.reference}</b></p></div>`,
  }).catch((e) => console.error('Mail failed:', e.message));

  return booking;
}

async function cancelBooking(user, id) {
  const booking = await Booking.findById(id).populate('show', 'startsAt');
  if (!booking) throw new AppError(404, 'Booking not found');
  if (String(booking.user) !== String(user._id) && user.role !== 'admin') throw new AppError(403, 'This booking belongs to someone else');
  if (booking.status === 'cancelled') throw new AppError(400, 'This booking is already cancelled');
  if (booking.show && booking.show.startsAt < new Date()) throw new AppError(400, 'The show has already started, cancellation is closed');

  booking.status = 'cancelled';
  await booking.save();
  const show = await Show.findByIdAndUpdate(booking.show._id || booking.show, { $pull: { bookedSeats: { $in: booking.seats } } }, { new: true });
  if (show) bus.emit('seats:update', snapshot(show));
  return booking;
}

module.exports = { createBooking, cancelBooking, describeSeat };
