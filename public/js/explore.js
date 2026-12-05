(async () => {
  await CB.init();
  const p = new URLSearchParams(location.search);
  const st = { status: p.get('status') || 'now_showing', lang: p.get('lang') || '', genre: p.get('genre') || '', q: p.get('q') || '' };
  const LANGS = ['Hindi', 'English', 'Tamil', 'Telugu', 'Punjabi'];
  const GENRES = ['action', 'comedy', 'drama', 'thriller', 'sci-fi', 'animation', 'romance', 'horror'];
  const $ = (id) => document.getElementById(id);

  const chips = (id, items, key, all) => {
    $(id).innerHTML = [[all, '']].concat(items.map((i) => (Array.isArray(i) ? i : [i, i]))).map(([label, val]) => `<button class="chip ${st[key] === val ? 'on' : ''}" data-v="${val}">${CB.esc(label)}</button>`).join('');
    $(id).onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; st[key] = b.dataset.v; draw(); load(); };
  };
  function draw() {
    chips('fStatus', [['Now showing', 'now_showing'], ['Coming soon', 'coming_soon']], 'status', 'All');
    chips('fLang', LANGS, 'lang', 'Any language');
    chips('fGenre', GENRES, 'genre', 'Any genre');
    $('mTitle').textContent = st.q ? `Results for "${st.q}"` : st.status === 'coming_soon' ? 'Coming soon' : 'Movies in cinemas';
  }
  async function load() {
    const q = new URLSearchParams();
    Object.entries(st).forEach(([k, v]) => v && q.set(k, v));
    history.replaceState({}, '', '/movies.html?' + q);
    const { data } = await CB.api('/movies?' + q);
    CB.remember(data);
    $('mCount').textContent = `${data.length} movie${data.length === 1 ? '' : 's'}`;
    $('grid').innerHTML = data.length ? data.map(CB.card).join('') : '<p class="muted">No movies match these filters.</p>';
  }
  document.getElementById('navQ').value = st.q;
  draw(); load();
})();
