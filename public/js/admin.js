(async () => {
  await CB.init({ auth: 'admin' });
  const $ = (i) => document.getElementById(i);
  const num = (i) => Number($(i).value);
  let editId = null;

  document.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => {
    document.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b));
    ['movies', 'theatres', 'shows', 'bookings'].forEach((t) => $('t-' + t).classList.toggle('hidden', t !== b.dataset.t));
  }));
  $('tCity').innerHTML = CB.CITIES.map((c) => `<option>${c}</option>`).join('');

  async function loadStats() {
    const { data: s } = await CB.api('/admin/stats');
    $('stats').innerHTML = [['Movies', s.movies], ['Theatres', s.theatres], ['Upcoming shows', s.upcomingShows], ['Users', s.users], ['Tickets sold', s.tickets], ['Revenue', CB.inr(s.revenue)]]
      .map(([k, v]) => `<div class="stat"><b>${v}</b>${k}</div>`).join('');
  }

  /* ----- movies ----- */
  let movies = [];
  async function loadMovies() {
    movies = (await CB.api('/movies')).data;
    $('sMovie').innerHTML = movies.map((m) => `<option value="${m._id}">${CB.esc(m.title)}</option>`).join('');
    $('movieList').innerHTML = movies.map((m) => `
      <div class="line"><div><b>${CB.esc(m.title)}</b> ${m.featured ? '<span class="status confirmed">banner</span>' : ''}
        <div class="muted small">${m.status === 'coming_soon' ? 'Coming soon' : 'Now showing'} | ${m.genres.map(CB.esc).join(', ')} | ${m.languages.map(CB.esc).join(', ')} | ${CB.dur(m.durationMins)}</div></div>
        <div style="display:flex;gap:8px"><button class="btn" data-edit="${m._id}">Edit</button><button class="btn btn-danger" data-del="${m._id}">Delete</button></div></div>`).join('');
    document.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this movie, its shows and cancel their bookings?')) return;
      try { await CB.api('/movies/' + b.dataset.del, 'DELETE'); CB.toast('Movie deleted'); refresh(); } catch (e) { CB.toast(e.message, 'error'); }
    }));
    document.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => fillForm(movies.find((m) => m._id === b.dataset.edit))));
  }
  const fields = { fTitle: 'title', fDesc: 'description', fDur: 'durationMins', fCert: 'certificate', fRating: 'rating', fVotes: 'votes', fStatus: 'status', fDirector: 'director', fPoster: 'posterUrl' };
  function fillForm(m) {
    editId = m._id;
    Object.entries(fields).forEach(([id, k]) => ($(id).value = m[k] ?? ''));
    $('fGenres').value = m.genres.join(', '); $('fLangs').value = m.languages.join(', '); $('fCast').value = m.cast.join(', ');
    $('fRelease').value = m.releaseDate ? m.releaseDate.slice(0, 10) : ''; $('fFeatured').checked = !!m.featured;
    $('mfTitle').textContent = 'Editing: ' + m.title; $('cancelEdit').classList.remove('hidden');
    $('movieForm').open = true; $('movieForm').scrollIntoView({ behavior: 'smooth' });
  }
  function resetForm() {
    editId = null;
    Object.keys(fields).forEach((id) => ($(id).value = ''));
    ['fGenres', 'fLangs', 'fCast', 'fRelease'].forEach((id) => ($(id).value = ''));
    $('fCert').value = 'UA'; $('fStatus').value = 'now_showing'; $('fRating').value = 0; $('fVotes').value = 0; $('fFeatured').checked = false;
    $('mfTitle').textContent = 'Add a movie'; $('cancelEdit').classList.add('hidden');
  }
  $('cancelEdit').onclick = resetForm;
  $('saveMovie').onclick = async () => {
    const body = {
      title: $('fTitle').value, description: $('fDesc').value, genres: $('fGenres').value, languages: $('fLangs').value,
      durationMins: num('fDur'), certificate: $('fCert').value, rating: num('fRating'), votes: num('fVotes'),
      releaseDate: $('fRelease').value || undefined, status: $('fStatus').value, cast: $('fCast').value,
      director: $('fDirector').value, posterUrl: $('fPoster').value, featured: $('fFeatured').checked,
    };
    try {
      await CB.api(editId ? '/movies/' + editId : '/movies', editId ? 'PUT' : 'POST', body);
      CB.toast(editId ? 'Movie updated' : 'Movie added'); resetForm(); refresh();
    } catch (e) { CB.toast(e.message, 'error'); }
  };

  /* ----- theatres ----- */
  let theatres = [];
  async function loadTheatres() {
    theatres = (await CB.api('/theatres')).data;
    $('sTheatre').innerHTML = theatres.map((t) => `<option value="${t._id}">${CB.esc(t.name)} (${CB.esc(t.city)})</option>`).join('');
    $('theatreList').innerHTML = theatres.map((t) => `
      <div class="line"><div><b>${CB.esc(t.name)}</b><div class="muted small">${CB.esc(t.area)}, ${CB.esc(t.city)} | ${t.amenities.map(CB.esc).join(', ')}</div></div>
      <button class="btn btn-danger" data-dt="${t._id}">Delete</button></div>`).join('');
    document.querySelectorAll('[data-dt]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this theatre and all its shows?')) return;
      try { await CB.api('/theatres/' + b.dataset.dt, 'DELETE'); CB.toast('Theatre deleted'); refresh(); } catch (e) { CB.toast(e.message, 'error'); }
    }));
  }
  $('addTheatre').onclick = async () => {
    try {
      await CB.api('/theatres', 'POST', { name: $('tName').value, city: $('tCity').value, area: $('tArea').value, amenities: $('tAmen').value });
      CB.toast('Theatre added'); ['tName', 'tArea', 'tAmen'].forEach((i) => ($(i).value = '')); refresh();
    } catch (e) { CB.toast(e.message, 'error'); }
  };

  /* ----- shows ----- */
  async function loadShows() {
    const { data } = await CB.api('/shows');
    $('showList').innerHTML = `<p class="muted small" style="margin:0 0 6px">${data.length} upcoming shows${data.length > 50 ? ' (showing the first 50)' : ''}</p>` +
      data.slice(0, 50).map((s) => `
        <div class="line"><div><b>${CB.esc(s.movie ? s.movie.title : '?')}</b><div class="muted small">${CB.esc(s.theatre ? s.theatre.name + ', ' + s.theatre.city : '?')} | ${CB.dayFull(s.startsAt)} ${CB.clock(s.startsAt)} | ${CB.esc(s.format)} | ${s.bookedSeats.length}/${s.capacity} booked</div></div>
        <button class="btn btn-danger" data-ds="${s._id}">Delete</button></div>`).join('');
    document.querySelectorAll('[data-ds]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this show and cancel its bookings?')) return;
      try { await CB.api('/shows/' + b.dataset.ds, 'DELETE'); CB.toast('Show deleted'); loadShows(); loadStats(); } catch (e) { CB.toast(e.message, 'error'); }
    }));
  }
  $('addShow').onclick = async () => {
    const tiers = [['Classic', 'r1', 'p1'], ['Prime', 'r2', 'p2'], ['Recliner', 'r3', 'p3']].filter(([, r]) => num(r) > 0).map(([name, r, p]) => ({ name, rows: num(r), price: num(p) }));
    try {
      if (!$('sStart').value) throw new Error('Pick a date and time');
      await CB.api('/shows', 'POST', { movie: $('sMovie').value, theatre: $('sTheatre').value, startsAt: new Date($('sStart').value).toISOString(), language: $('sLang').value, format: $('sFormat').value, screen: $('sScreen').value, seatsPerRow: num('sPer'), tiers });
      CB.toast('Show added'); loadShows(); loadStats();
    } catch (e) { CB.toast(e.message, 'error'); }
  };

  /* ----- bookings ----- */
  async function loadBookings() {
    const { data } = await CB.api('/bookings');
    $('allBookings').innerHTML = data.length ? data.map((b) => `
      <div class="line"><div><b>${CB.esc(b.show && b.show.movie ? b.show.movie.title : 'Show removed')}</b>
        <div class="muted small">${CB.esc(b.user ? b.user.name + ' (' + b.user.email + ')' : '?')} | Seats ${b.seats.map(CB.esc).join(', ')} | ${CB.inr(b.total)}</div></div>
        <div><span class="code" style="font-size:.9rem">${CB.esc(b.reference)}</span> <span class="status ${b.status}">${b.status}</span></div></div>`).join('') : '<p class="muted">No bookings yet.</p>';
  }

  const refresh = () => { loadStats(); loadMovies(); loadTheatres(); loadShows(); loadBookings(); };
  refresh();
  CB.socket().on('admin:booking', (p) => { CB.toast(`${p.userName} booked ${p.seats.join(', ')} for ${p.movieTitle}`); loadStats(); loadBookings(); loadShows(); });
})();
