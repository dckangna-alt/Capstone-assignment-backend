(async () => {
  await CB.init({ auth: 'required' });
  const id = new URLSearchParams(location.search).get('show');
  if (!id) return (location.href = '/index.html');
  const $ = (i) => document.getElementById(i);
  let show;
  try { show = (await CB.api('/shows/' + id)).data; } catch (e) { CB.toast(e.message, 'error'); return setTimeout(() => (location.href = '/index.html'), 1200); }

  $('hTitle').textContent = show.movie.title;
  $('hSub').textContent = `${show.theatre.name}, ${show.theatre.area} | ${show.screen} | ${show.format} | ${show.language} | ${CB.dayFull(show.startsAt)}, ${CB.clock(show.startsAt)}`;
  document.title = `Select seats - ${show.movie.title}`;

  const picked = new Set();
  const tierOfRow = (r) => { let upto = 0; for (const t of show.tiers) { upto += t.rows; if (r < upto) return t; } };
  const priceOf = (label) => tierOfRow(label.charCodeAt(0) - 65).price;

  function draw() {
    const map = $('map'); map.innerHTML = '';
    let row = 0;
    show.tiers.forEach((t) => {
      map.insertAdjacentHTML('beforeend', `<div class="tier-title">${CB.inr(t.price)} &middot; ${CB.esc(t.name)}</div>`);
      for (let k = 0; k < t.rows; k++, row++) {
        const letter = String.fromCharCode(65 + row);
        const r = document.createElement('div'); r.className = 'srow';
        r.innerHTML = `<span class="rl">${letter}</span>`;
        for (let n = 1; n <= show.seatsPerRow; n++) {
          const label = letter + n;
          const b = document.createElement('button');
          b.className = 'seat'; b.textContent = n; b.setAttribute('aria-label', `Seat ${label}, ${t.name}`);
          if (show.bookedSeats.includes(label)) { b.classList.add('taken'); b.disabled = true; }
          else if (picked.has(label)) b.classList.add('on');
          b.onclick = () => {
            if (!picked.has(label) && picked.size >= 8) return CB.toast('You can select up to 8 seats', 'error');
            picked.has(label) ? picked.delete(label) : picked.add(label); draw();
          };
          r.appendChild(b);
        }
        map.appendChild(r);
      }
    });
    const list = [...picked].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const total = list.reduce((s, l) => s + priceOf(l), 0);
    $('pbSeats').textContent = list.length ? `${list.length} seat${list.length > 1 ? 's' : ''}: ${list.join(', ')}` : 'Select your seats';
    $('pbSub').textContent = list.length ? 'Convenience fee is added at checkout' : 'Tap on the seats you want';
    $('pay').textContent = list.length ? `Pay ${CB.inr(total)}` : 'Proceed';
    $('pay').disabled = !list.length;
  }
  draw();

  $('pay').onclick = () => {
    sessionStorage.setItem('cb_cart', JSON.stringify({ showId: id, seats: [...picked] }));
    location.href = '/checkout.html';
  };

  // ---- real time ----
  const socket = CB.socket();
  socket.on('connect', () => socket.emit('show:watch', id));
  if (socket.connected) socket.emit('show:watch', id);
  socket.on('viewers', (p) => { if (p.showId === id) $('viewers').textContent = `${p.count} watching now`; });
  socket.on('seats:update', (p) => {
    if (p.showId !== id) return;
    show.bookedSeats = p.bookedSeats;
    const lost = [...picked].filter((s) => show.bookedSeats.includes(s));
    lost.forEach((s) => picked.delete(s));
    if (lost.length) CB.toast(`Seat ${lost.join(', ')} was just booked by someone else`, 'error');
    draw();
  });
})();
