(async () => {
  await CB.init({ auth: 'required' });
  const cart = JSON.parse(sessionStorage.getItem('cb_cart') || 'null');
  if (!cart || !cart.seats.length) return (location.href = '/index.html');
  const $ = (i) => document.getElementById(i);

  let show;
  try { show = (await CB.api('/shows/' + cart.showId)).data; } catch (e) { CB.toast(e.message, 'error'); return setTimeout(() => (location.href = '/index.html'), 1200); }
  CB.remember([show.movie]);

  const tierOf = (label) => { let upto = 0; const r = label.charCodeAt(0) - 65; for (const t of show.tiers) { upto += t.rows; if (r < upto) return t; } };
  const byTier = {};
  cart.seats.forEach((l) => { const t = tierOf(l); (byTier[t.name] ||= { price: t.price, seats: [] }).seats.push(l); });
  const amount = Object.values(byTier).reduce((s, t) => s + t.price * t.seats.length, 0);
  const fee = Math.round(amount * 0.05), total = amount + fee;

  $('mini').innerHTML = `${CB.posterImg(show.movie)}<div><h3 style="margin-bottom:6px">${CB.esc(show.movie.title)}</h3>
    <div class="muted small">${CB.esc(show.format)} | ${CB.esc(show.language)}</div>
    <p style="margin:10px 0 2px"><b>${CB.esc(show.theatre.name)}</b></p><div class="muted small">${CB.esc(show.theatre.area)} | ${CB.esc(show.screen)}</div>
    <p style="margin:10px 0 2px"><b>${CB.dayFull(show.startsAt)}, ${CB.clock(show.startsAt)}</b></p><div class="muted small">Seats: ${cart.seats.join(', ')}</div></div>`;
  $('lines').innerHTML = Object.entries(byTier).map(([name, t]) => `<div class="sumrow"><span>${CB.esc(name)} x ${t.seats.length}</span><span>${CB.inr(t.price * t.seats.length)}</span></div>`).join('') +
    `<div class="sumrow"><span class="muted">Convenience fee</span><span>${CB.inr(fee)}</span></div><div class="sumrow total"><span>Amount payable</span><span>${CB.inr(total)}</span></div>`;
  $('confirm').textContent = `Pay ${CB.inr(total)}`;

  $('confirm').onclick = async () => {
    $('err').textContent = ''; $('confirm').disabled = true; $('confirm').textContent = 'Processing...';
    try {
      const pm = document.querySelector('input[name="pm"]:checked').value;
      const { data } = await CB.api('/bookings', 'POST', { showId: cart.showId, seats: cart.seats, paymentMethod: pm });
      sessionStorage.removeItem('cb_cart');
      location.href = '/ticket.html?id=' + data._id;
    } catch (e) {
      $('err').textContent = e.message;
      $('confirm').disabled = false; $('confirm').textContent = `Pay ${CB.inr(total)}`;
      if (e.status === 409) setTimeout(() => (location.href = '/seats.html?show=' + cart.showId), 1800);
    }
  };
})();
