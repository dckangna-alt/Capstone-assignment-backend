// CineBuzz shared code: API client, login state, top bar, toasts, poster artwork, ticket code
const CB = (() => {
  const CITIES = ['Delhi', 'Mumbai', 'Bengaluru'];
  const LOGIN_FIRST = false; // true = visitors must see the login page before anything else
  const TOKEN = 'cb_token', CITY = 'cb_city';

  const token = () => localStorage.getItem(TOKEN);
  const city = () => localStorage.getItem(CITY) || CITIES[0];
  const stall = () => new Promise(() => {});

  /* ---------- formatting ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = (n) => 'Rs. ' + Number(n).toLocaleString('en-IN');
  const clock = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase();
  const dayFull = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const dateLong = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const dur = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;
  const votes = (v) => (v >= 1000 ? (v / 1000).toFixed(1).replace('.0', '') + 'K' : String(v));
  const cap = (s) => String(s).replace(/\b\w/g, (c) => c.toUpperCase());

  /* ---------- API ---------- */
  async function api(path, method = 'GET', body) {
    const res = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token() ? { Authorization: 'Bearer ' + token() } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) { const e = new Error(data.message || 'Something went wrong'); e.status = res.status; throw e; }
    return data;
  }

  function toast(msg, type = '') {
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + type; t.textContent = msg; box.appendChild(t);
    setTimeout(() => t.remove(), 5000);
  }

  let sock;
  const socket = () => (sock ||= io({ auth: { token: token() } }));

  /* ---------- poster artwork (SVG generated from the movie, so every film looks unique) ---------- */
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const PAL = {
    'action': [['#ff5f2e', '#1a0a1f'], ['#ffb100', '#2a0d0d']], 'sci-fi': [['#12c2e9', '#0a0a35'], ['#8a5cff', '#05051c']],
    'drama': [['#f6b36a', '#2a1a48'], ['#ee8a7a', '#14264d']], 'comedy': [['#ffd84a', '#d93a5c'], ['#4be08a', '#1b3a73']],
    'thriller': [['#4f86b8', '#07101f'], ['#c8203d', '#090912']], 'animation': [['#b79bf2', '#f7a8d4'], ['#5ff2b0', '#2a3a9e']],
    'romance': [['#ff8fa3', '#561a46'], ['#f7b6e0', '#3b2272']], 'horror': [['#4a4a4a', '#000000'], ['#6a0f0f', '#040404']],
    'music': [['#ff7eb3', '#2a1060'], ['#7afcff', '#2a0f5a']],
  };
  const stars = (r, n, maxY = 300) => Array.from({ length: n }, () => `<circle cx="${(r() * 300).toFixed(1)}" cy="${(r() * maxY).toFixed(1)}" r="${(0.5 + r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`).join('');
  const mountains = (r, base, color, op, amp) => { let d = `M0 450 L0 ${base}`; for (let x = 0; x <= 300; x += 30) d += ` L${x + 15} ${(base - r() * amp).toFixed(0)} L${x + 30} ${(base - r() * amp * 0.3).toFixed(0)}`; return `<path d="${d} L300 450 Z" fill="${color}" opacity="${op}"/>`; };
  const heart = (x, y, s, c, op) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -8 C-18 -32 -52 -4 0 34 C52 -4 18 -32 0 -8Z" fill="${c}" opacity="${op}"/>`;
  const branch = (r, x, y, len, ang, depth) => {
    if (depth === 0 || len < 6) return '';
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#000" stroke-width="${depth * 1.3}" stroke-linecap="round"/>` +
      branch(r, x2, y2, len * (0.68 + r() * 0.1), ang - 0.35 - r() * 0.4, depth - 1) + branch(r, x2, y2, len * (0.68 + r() * 0.1), ang + 0.35 + r() * 0.4, depth - 1);
  };

  const MOTIFS = {
    'sci-fi': (r) => stars(r, 70) + `<defs><radialGradient id="pl" cx="35%" cy="30%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#7aa8ff"/><stop offset="1" stop-color="#1a1060"/></radialGradient></defs>
      <circle cx="200" cy="150" r="72" fill="url(#pl)"/><ellipse cx="200" cy="150" rx="118" ry="22" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" transform="rotate(-18 200 150)"/><circle cx="82" cy="238" r="16" fill="#ffd9a0" opacity=".9"/>`,
    'action': (r) => Array.from({ length: 14 }, (_, i) => `<polygon points="${-40 + i * 26},0 ${-14 + i * 26},0 ${160 + i * 26},330 ${134 + i * 26},330" fill="#fff" opacity="${(0.04 + r() * 0.12).toFixed(2)}"/>`).join('') +
      `<circle cx="150" cy="185" r="92" fill="#fff" opacity=".13"/><circle cx="150" cy="185" r="58" fill="#ffd25a" opacity=".85"/><polygon points="40,330 260,330 300,450 0,450" fill="#000" opacity=".55"/>` +
      Array.from({ length: 5 }, (_, i) => `<rect x="146" y="${345 + i * 22}" width="8" height="${10 + i * 3}" fill="#ffd25a" opacity=".85"/>`).join(''),
    'drama': (r) => `<circle cx="${100 + r() * 100}" cy="150" r="64" fill="#fff" opacity=".85"/><circle cx="150" cy="150" r="104" fill="#fff" opacity=".08"/>` +
      mountains(r, 300, '#000', 0.28, 90) + mountains(r, 340, '#000', 0.45, 70) + mountains(r, 380, '#000', 0.7, 50) +
      Array.from({ length: 4 }, () => { const x = 40 + r() * 220, y = 70 + r() * 90; return `<path d="M${x} ${y} q6 -7 12 0 q6 -7 12 0" stroke="#000" stroke-width="1.6" fill="none" opacity=".6"/>`; }).join(''),
    'comedy': (r) => `<circle cx="150" cy="170" r="70" fill="#fff" opacity=".9"/>` + Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<line x1="${150 + Math.cos(a) * 84}" y1="${170 + Math.sin(a) * 84}" x2="${150 + Math.cos(a) * 118}" y2="${170 + Math.sin(a) * 118}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`; }).join('') +
      `<circle cx="128" cy="158" r="7" fill="#222"/><circle cx="172" cy="158" r="7" fill="#222"/><path d="M122 190 Q150 218 178 190" stroke="#222" stroke-width="6" fill="none" stroke-linecap="round"/>` +
      Array.from({ length: 34 }, () => `<rect x="${(r() * 290).toFixed(0)}" y="${(r() * 330).toFixed(0)}" width="${5 + r() * 7}" height="${5 + r() * 7}" fill="${['#fff', '#ff5f6d', '#4be08a', '#2d9cff', '#ffd84a'][Math.floor(r() * 5)]}" opacity=".8" transform="rotate(${(r() * 90).toFixed(0)} 150 200)"/>`).join(''),
    'thriller': (r) => stars(r, 30, 200) + `<circle cx="210" cy="110" r="46" fill="#e8eefc" opacity=".9"/><circle cx="224" cy="102" r="40" fill="#07101f" opacity=".25"/>` +
      (() => { let x = -6, out = ''; while (x < 300) { const w = 20 + r() * 20, h = 50 + r() * 150; out += `<rect x="${x.toFixed(0)}" y="${(360 - h).toFixed(0)}" width="${(w - 2).toFixed(0)}" height="${h.toFixed(0)}" fill="#000" opacity=".62"/>`; for (let k = 0; k < 6; k++) if (r() > 0.55) out += `<rect x="${(x + 3 + r() * (w - 9)).toFixed(0)}" y="${(360 - h + 8 + r() * (h - 16)).toFixed(0)}" width="3" height="4" fill="#ffd25a" opacity=".85"/>`; x += w; } return out; })(),
    'animation': (r) => Array.from({ length: 22 }, () => `<circle cx="${(r() * 300).toFixed(0)}" cy="${(r() * 330).toFixed(0)}" r="${(8 + r() * 34).toFixed(0)}" fill="${['#fff', '#ffe27a', '#8ef2ff', '#ffa8d8'][Math.floor(r() * 4)]}" opacity="${(0.15 + r() * 0.35).toFixed(2)}"/>`).join('') +
      `<circle cx="150" cy="170" r="62" fill="#fff" opacity=".92"/><circle cx="130" cy="160" r="9" fill="#2a3a9e"/><circle cx="170" cy="160" r="9" fill="#2a3a9e"/><circle cx="133" cy="157" r="3" fill="#fff"/><circle cx="173" cy="157" r="3" fill="#fff"/><path d="M128 190 Q150 210 172 190" stroke="#2a3a9e" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    'romance': (r) => `<circle cx="150" cy="190" r="80" fill="#fff" opacity=".22"/><circle cx="150" cy="190" r="52" fill="#fff" opacity=".5"/>` + heart(150, 190, 2.1, '#fff', 0.92) +
      Array.from({ length: 14 }, () => heart(r() * 300, r() * 330, 0.25 + r() * 0.5, '#fff', 0.2 + r() * 0.4)).join(''),
    'horror': (r) => stars(r, 22, 200) + `<circle cx="150" cy="140" r="78" fill="#e9e2cf"/><circle cx="124" cy="120" r="14" fill="#cfc7b0"/><circle cx="170" cy="162" r="10" fill="#cfc7b0"/><circle cx="168" cy="108" r="6" fill="#cfc7b0"/>` +
      branch(r, 60, 450, 90, -Math.PI / 2 - 0.1, 6) + branch(r, 250, 450, 80, -Math.PI / 2 + 0.15, 6) + `<rect x="0" y="360" width="300" height="90" fill="#000" opacity=".55"/>`,
    'music': (r) => `<circle cx="150" cy="170" r="70" fill="#fff" opacity=".18"/>` + Array.from({ length: 9 }, (_, i) => `<rect x="${40 + i * 24}" y="${230 - (20 + r() * 110)}" width="14" height="${20 + r() * 110}" rx="7" fill="#fff" opacity="${(0.5 + r() * 0.5).toFixed(2)}" transform="translate(0 0)"/>`).join(''),
  };

  function posterSVG(m) {
    const seed = hash(m.title), r = rng(seed);
    const genre = (m.genres && m.genres[0]) || 'drama';
    const opts = PAL[genre] || PAL.drama;
    const [c1, c2] = opts[seed % opts.length];
    const motif = (MOTIFS[genre] || MOTIFS.drama)(r);

    // wrap the title into short lines for the big poster lettering
    const words = String(m.title).toUpperCase().split(' '), lines = [];
    words.forEach((w) => { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= 11) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); });
    const longest = Math.max(...lines.map((l) => l.length));
    const size = Math.min(lines.length === 1 ? 58 : lines.length === 2 ? 50 : 40, 250 / (longest * 0.56));
    const lastY = 386, gap = size * 0.98;
    const text = lines.map((l, i) => `<text x="150" y="${(lastY - (lines.length - 1 - i) * gap).toFixed(0)}" text-anchor="middle" font-family="'Bebas Neue','Anton',Impact,sans-serif" font-size="${size.toFixed(0)}" fill="#fff" letter-spacing="2">${esc(l)}</text>`).join('');
    const tag = `${esc((m.languages && m.languages[0]) || '').toUpperCase()}  |  ${esc(m.certificate || 'UA')}  |  ${esc(genre.toUpperCase())}`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
      <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".88"/></linearGradient></defs>
      <rect width="300" height="450" fill="url(#bg)"/>${motif}<rect width="300" height="450" fill="url(#vg)"/>${text}
      <rect x="110" y="${lastY + 14}" width="80" height="2" fill="#fff" opacity=".7"/>
      <text x="150" y="${lastY + 36}" text-anchor="middle" font-family="Arial,sans-serif" font-size="9.5" letter-spacing="2.4" fill="#fff" opacity=".85">${tag}</text></svg>`;
  }

  const cache = {};
  const remember = (list) => { list.forEach((m) => (cache[m._id] = m)); return list; };
  const artURI = (m) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(posterSVG(m));
  const posterSrc = (m) => m.posterUrl || artURI(m);
  const posterImg = (m, cls = '') => m.posterUrl
    ? `<img class="${cls}" src="${esc(m.posterUrl)}" alt="${esc(m.title)} poster" data-mid="${m._id}" onerror="CB.fallback(this)">`
    : `<img class="${cls}" src="${artURI(m)}" alt="${esc(m.title)} poster">`;
  const fallback = (img) => { img.onerror = null; const m = cache[img.dataset.mid]; if (m) img.src = artURI(m); };

  // a look-alike QR block (demo only), different for every booking reference
  function qrSVG(text) {
    const N = 25, r = rng(hash(text)), cells = [];
    const finder = (ox, oy) => { for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (x === 0 || y === 0 || x === 6 || y === 6 || (x > 1 && x < 5 && y > 1 && y < 5)) cells.push([ox + x, oy + y]); };
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inFinder(x, y) && r() > 0.52) cells.push([x, y]);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${N + 2} ${N + 2}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#fff"/>${cells.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#111"/>`).join('')}</svg>`;
  }

  /* ---------- top bar ---------- */
  function renderBar(user) {
    const path = location.pathname.split('/').pop() || 'index.html';
    const on = (p, q = '') => (path === p && (q ? location.search.includes(q) : !location.search.includes('coming_soon')) ? 'on' : '');
    const here = encodeURIComponent(location.pathname + location.search);
    const host = document.getElementById('top');
    host.className = 'top';
    host.innerHTML = `
      <div class="wrap bar">
        <a class="brand" href="/index.html">cine<span>buzz</span></a>
        <form class="search" id="navSearch"><input id="navQ" placeholder="Search for movies" aria-label="Search for movies" autocomplete="off"></form>
        <div class="right">
          <select id="citySel" aria-label="City">${CITIES.map((c) => `<option ${c === city() ? 'selected' : ''}>${c}</option>`).join('')}</select>
          ${user ? `<details class="menu"><summary><span class="avatar">${esc(user.name[0].toUpperCase())}</span><span>${esc(user.name.split(' ')[0])}</span></summary>
              <div class="drop"><a href="/bookings.html">My bookings</a><a href="/profile.html">Profile</a>${user.role === 'admin' ? '<a href="/admin.html">Admin panel</a>' : ''}<button id="signout">Sign out</button></div></details>`
            : `<a class="btn btn-red" href="/login.html?next=${here}">Sign in</a>`}
        </div>
      </div>
      <div class="wrap sub"><a class="${on('index.html')}" href="/index.html">Home</a><a class="${on('movies.html')}" href="/movies.html">Movies</a>
        <a class="${on('movies.html', 'coming_soon')}" href="/movies.html?status=coming_soon">Coming soon</a>${user ? '<a href="/bookings.html">My bookings</a>' : ''}</div>`;
    document.getElementById('citySel').onchange = (e) => { localStorage.setItem(CITY, e.target.value); location.reload(); };
    document.getElementById('navSearch').onsubmit = (e) => { e.preventDefault(); const q = document.getElementById('navQ').value.trim(); if (q) location.href = '/movies.html?q=' + encodeURIComponent(q); };
    if (user) document.getElementById('signout').onclick = logout;
    document.addEventListener('click', (e) => { const d = document.querySelector('.menu'); if (d && !d.contains(e.target)) d.removeAttribute('open'); });
  }

  function logout() { localStorage.removeItem(TOKEN); location.href = '/login.html'; }
  const toLogin = () => location.replace('/login.html?next=' + encodeURIComponent(location.pathname + location.search));

  // Every page calls this first. auth: 'optional' | 'required' | 'admin'
  async function init({ auth = 'optional' } = {}) {
    let user = null;
    if (token()) {
      try { user = (await api('/auth/me')).user; } catch { localStorage.removeItem(TOKEN); }
    }
    if (user && !localStorage.getItem(CITY) && CITIES.includes(user.city)) localStorage.setItem(CITY, user.city);
    if (!user && (auth !== 'optional' || LOGIN_FIRST)) { toLogin(); return stall(); }
    if (auth === 'admin' && user.role !== 'admin') { location.replace('/index.html'); return stall(); }
    renderBar(user);
    return user;
  }

  const card = (m) => `<a class="pcard" href="/movie.html?id=${m._id}"><div class="pimg">${posterImg(m)}${m.status === 'coming_soon'
    ? `<div class="soon">Releasing ${dateLong(m.releaseDate)}</div>`
    : `<div class="rate"><span><span class="star">&#9733;</span> ${Number(m.rating).toFixed(1)}/10</span><small>${votes(m.votes)} Votes</small></div>`}</div>
    <h3>${esc(m.title)}</h3><p>${m.genres.map(esc).join(' / ')}</p></a>`;

  return { CITIES, TOKEN, token, city, esc, inr, clock, dayFull, dateLong, dur, votes, cap, api, toast, socket, remember, posterImg, posterSrc, artURI, fallback, qrSVG, card, init, logout };
})();
