(async () => {
  await CB.init({ auth: 'required' });
  const $ = (i) => document.getElementById(i);
  let all = [], tab = 'upcoming';
  const now = () => new Date();
  const group = {
    upcoming: (b) => b.status === 'confirmed' && b.show && new Date(b.show.startsAt) > now(),
    past: (b) => b.status === 'confirmed' && (!b.show || new Date(b.show.startsAt) <= now()),
    cancelled: (b) => b.status === 'cancelled',
  };

  function draw() {
    $('bTabs').innerHTML = Object.keys(group).map((k) => `<button class="chip ${tab === k ? 'on' : ''}" data-t="${k}">${CB.cap(k)} (${all.filter(group[k]).length})</button>`).join('');
    $('bTabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; draw(); } };
    const list = all.filter(group[tab]);
    if (!list.length) { $('bList').innerHTML = `<div class="panel muted">Nothing here yet. <a href="/index.html" style="color:var(--red2)">Find a movie</a></div>`; return; }
    CB.remember(list.map((b) => b.show && b.show.movie).filter(Boolean));
    $('bList').innerHTML = list.map((b) => {
      const s = b.show, m = s && s.movie;
      return `<div class="bk">
        ${m ? CB.posterImg(m) : '<div></div>'}
        <div><h3>${CB.esc(m ? m.title : 'Show removed')}</h3>
          <div class="muted small">${s ? `${CB.dayFull(s.startsAt)}, ${CB.clock(s.startsAt)} | ${CB.esc(s.theatre.name)}` : ''}</div>
          <div style="margin-top:6px">Seats <b>${b.seats.map(CB.esc).join(', ')}</b> | ${CB.inr(b.total)}</div>
          <div class="small" style="margin-top:6px"><span class="status ${b.status}">${b.status}</span> &nbsp; <span class="code" style="font-size:.9rem">${CB.esc(b.reference)}</span></div></div>
        <div style="display:flex;flex-direction:column;gap:8px"><a class="btn" href="/ticket.html?id=${b._id}">View ticket</a>
          ${tab === 'upcoming' ? `<button class="btn btn-danger" data-c="${b._id}">Cancel</button>` : ''}</div></div>`;
    }).join('');
    $('bList').querySelectorAll('[data-c]').forEach((btn) => (btn.onclick = async () => {
      if (!confirm('Cancel this booking? Your seats will be released.')) return;
      try { await CB.api(`/bookings/${btn.dataset.c}/cancel`, 'PATCH'); CB.toast('Booking cancelled'); load(); } catch (e) { CB.toast(e.message, 'error'); }
    }));
  }
  async function load() { all = (await CB.api('/bookings/mine')).data; draw(); }
  load();

  // live notification when a booking is confirmed from another tab
  CB.socket().on('booking:confirmed', (p) => { CB.toast(`Booked ${p.seats.join(', ')} for ${p.movieTitle}`); load(); });
})();
