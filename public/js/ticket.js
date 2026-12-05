(async () => {
  await CB.init({ auth: 'required' });
  const id = new URLSearchParams(location.search).get('id');
  if (!id) return (location.href = '/bookings.html');
  let b;
  try { b = (await CB.api('/bookings/' + id)).data; } catch (e) { CB.toast(e.message, 'error'); return setTimeout(() => (location.href = '/bookings.html'), 1200); }
  const s = b.show, m = s.movie;
  CB.remember([m]);
  document.title = `Ticket ${b.reference} - CineBuzz`;
  document.getElementById('print').onclick = () => window.print();

  document.getElementById('ticket').innerHTML = `
    <div class="main">${CB.posterImg(m)}
      <div style="flex:1">
        <h2>${CB.esc(m.title)}</h2>
        <div class="muted">${CB.esc(s.format)} | ${CB.esc(s.language)} | ${CB.esc(m.certificate)} | ${CB.dur(m.durationMins)}</div>
        <dl>
          <dt>Date</dt><dd>${CB.dayFull(s.startsAt)}, ${CB.clock(s.startsAt)}</dd>
          <dt>Theatre</dt><dd>${CB.esc(s.theatre.name)}, ${CB.esc(s.theatre.area)}</dd>
          <dt>Screen</dt><dd>${CB.esc(s.screen)}</dd>
          <dt>Seats</dt><dd>${b.seatDetails.map((d) => `${CB.esc(d.label)} (${CB.esc(d.tier)})`).join(', ')}</dd>
          <dt>Paid</dt><dd>${CB.inr(b.total)} <span class="muted small">(${CB.esc(b.paymentMethod)})</span></dd>
          <dt>Status</dt><dd><span class="status ${b.status}">${b.status}</span></dd>
        </dl>
      </div>
    </div>
    <div class="stub">${CB.qrSVG(b.reference)}<div class="muted small">Booking ID</div><div class="code">${CB.esc(b.reference)}</div><div class="muted small">Show this at the cinema</div></div>`;
})();
