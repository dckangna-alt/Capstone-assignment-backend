(async () => {
  await CB.init();
  const movieId = new URLSearchParams(location.search).get('movie');
  if (!movieId) return (location.href = '/index.html');
  const $ = (id) => document.getElementById(id);
  let movie;
  try { movie = (await CB.api('/movies/' + movieId)).data; } catch (e) { CB.toast(e.message, 'error'); return setTimeout(() => (location.href = '/index.html'), 1200); }
  document.title = `${movie.title} - Showtimes`;
  $('sTitle').textContent = movie.title;
  $('sTags').innerHTML = `<span class="tag">${CB.esc(movie.certificate)}</span>` + movie.genres.map((g) => `<span class="tag">${CB.cap(g)}</span>`).join('') + `<span class="tag">${CB.city()}</span>`;

  // next 7 days, built in the visitor's own timezone
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); d.setHours(0, 0, 0, 0); return d; });
  let dayIdx = 0, format = '', lang = '', shows = [];

  const drawDates = () => {
    $('dates').innerHTML = days.map((d, i) => `<button class="date ${i === dayIdx ? 'on' : ''}" data-i="${i}"><span>${d.toLocaleDateString('en-IN', { weekday: 'short' })}</span><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-IN', { month: 'short' })}</span></button>`).join('');
    $('dates').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { dayIdx = +b.dataset.i; format = lang = ''; drawDates(); load(); } };
  };
  const level = (left, cap) => (left === 0 ? 'sold' : left / cap < 0.15 ? 'low' : left / cap < 0.5 ? 'mid' : '');

  function draw() {
    const fmts = [...new Set(shows.map((s) => s.format))], langs = [...new Set(shows.map((s) => s.language))];
    $('sFilters').innerHTML = [['format', fmts, format], ['lang', langs, lang]].map(([k, list, cur]) =>
      list.length > 1 ? `<button class="chip ${cur === '' ? 'on' : ''}" data-k="${k}" data-v="">All ${k === 'format' ? 'formats' : 'languages'}</button>` + list.map((v) => `<button class="chip ${cur === v ? 'on' : ''}" data-k="${k}" data-v="${CB.esc(v)}">${CB.esc(v)}</button>`).join('') : '').join('');
    $('sFilters').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'format') format = b.dataset.v; else lang = b.dataset.v; draw(); };

    const list = shows.filter((s) => (!format || s.format === format) && (!lang || s.language === lang));
    if (!list.length) { $('theatres').innerHTML = `<div class="panel muted">No shows in ${CB.esc(CB.city())} on this day. Try another date or change the city at the top.</div>`; return; }
    const byTheatre = {};
    list.forEach((s) => (byTheatre[s.theatre._id] ||= { t: s.theatre, shows: [] }).shows.push(s));
    $('theatres').innerHTML = Object.values(byTheatre).map(({ t, shows: ss }) => `
      <div class="tcard">
        <div><h3>${CB.esc(t.name)}</h3><div class="muted small">${CB.esc(t.area)}, ${CB.esc(t.city)}</div><div class="amen">${(t.amenities || []).map((a) => `<span>${CB.esc(a)}</span>`).join('')}</div></div>
        <div class="times">${ss.map((s) => `
          <a class="tpill ${level(s.seatsLeft, s.capacity)}" id="s-${s._id}" data-cap="${s.capacity}" href="/seats.html?show=${s._id}" title="${s.tiers.map((x) => `${x.name} Rs. ${x.price}`).join('  |  ')}">
            ${CB.clock(s.startsAt)}<small>${CB.esc(s.format)} &middot; ${CB.esc(s.language)}</small></a>`).join('')}</div>
      </div>`).join('');
  }

  async function load() {
    const from = days[dayIdx], to = new Date(from); to.setHours(23, 59, 59, 999);
    const q = new URLSearchParams({ movie: movieId, city: CB.city(), from: from.toISOString(), to: to.toISOString() });
    shows = (await CB.api('/shows?' + q)).data;
    draw();
  }
  drawDates(); await load();

  // live: showtime colours change the moment seats are booked or cancelled
  CB.socket().on('show:left', (p) => {
    const el = document.getElementById('s-' + p.showId);
    if (!el) return;
    const s = shows.find((x) => x._id === p.showId); if (s) s.seatsLeft = p.seatsLeft;
    const lv = level(p.seatsLeft, +el.dataset.cap);
    el.classList.remove('mid', 'low', 'sold'); if (lv) el.classList.add(lv);
  });
})();
