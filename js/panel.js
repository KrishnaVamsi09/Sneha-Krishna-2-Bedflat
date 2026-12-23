/**
 * panel.js — the glass control panel: tabs, and one expandable card per room that
 * gathers everything about that room (decor, options, furniture list, size check).
 *
 * It only builds the markup and handles opening / closing. The controls themselves
 * are wired by the modules that own them: [data-tv], [data-bed]... and the furniture
 * lists by js/arrange.js, decor switches by js/styler.js.
 */
const STORE = 'flat3d.panel.v1';
const ORDER = ['lounge', 'kitchen', 'bed1', 'bed2', 'bath', 'ensuite', 'hall', 'storage'];
const ICONS = {
  lounge: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 13.5a2 2 0 0 1 4 0V15h10v-1.5a2 2 0 0 1 4 0V18H3zM6 18v2M18 18v2"/>',
  kitchen: '<path d="M5 10h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.5 12.5H5M19 12.5h2.5M9 7V5M12 7V4M15 7V5"/>',
  bed1: '<path d="M3 19v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 16.5h18M5 11V7.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V11M9 11V9h6v2"/>',
  bed2: '<path d="M4 5h16v10H4zM12 15v4M8 19h8"/>',
  bath: '<path d="M3 12h18v1.5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0M7.5 18.5 7 21M16.5 18.5l.5 2.5"/>',
  ensuite: '<path d="M5 21V7a3 3 0 0 1 6 0v1M7.5 11a3.5 3.5 0 0 1 7 0zM8.5 14v1M11 14v1M13.5 14v1M8.5 18v1M11 18v1M13.5 18v1"/>',
  hall: '<path d="M7 20V4h10v16M4 20h16M14 12.2v.1"/>',
  storage: '<path d="m4 8 8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
};
/** Options that belong to one room: [label, data attribute, group label, [value, text, tooltip]...]. */
const OPTIONS = {
  lounge: [
    ['TV size', 'tv', 'TV size', ['55', '55″', '55-inch TV (122 × 69 cm)'], ['65', '65″', '65-inch TV (144 × 81 cm)']],
  ],
  bed1: [
    ['Bed storage', 'bed', 'Ottoman bed storage', ['closed', 'Closed', 'Close ottoman bed'], ['open', 'Open', 'Lift ottoman bed to view 151 × 201 × 27 cm storage']],
    ['Bedside lamps', 'lamps', 'Bedroom 1 bedside lamps', ['off', 'Off', 'Remove both bedside lamps'], ['on', 'On', 'Show both bedside lamps']],
  ],
  bed2: [
    ['Gym bench', 'bench', 'Bedroom 2 gym bench', ['folded', 'Folded', 'Folded upright against the wall (78 × 43 × 24 cm)'], ['open', 'Open', 'Bench set up for training (114 × 43 × 44 cm)']],
    ['Wardrobe', 'ward', 'Bedroom 2 sliding wardrobe doors', ['closed', 'Closed', 'Close sliding wardrobe doors'], ['open', 'Open', 'Slide doors open to view inside']],
    ['Whiteboard', 'board', 'Bedroom 2 whiteboard size', ['120', '120 cm', '120 × 90 cm board (126 × 54 × 181 cm stand)'], ['180', '180 cm', '180 × 90 cm board (186 × 54 × 188 cm stand)']],
    ['Wing chair', 'chair-col', 'Bedroom 2 wing chair and footstool colour', ['black', 'Black', 'Black fabric'], ['red', 'Red', 'Red fabric'], ['grey', 'Grey', 'Grey fabric']],
  ],
};
const svg = (inner, cls) => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const times = (s) => s.replace(' m x ', ' × ').replace(' x ', ' × ');

/** showSizes: room dimensions, areas and size warnings (off for visitors).
    remember: keep the open tab for next time (off in the viewer preview, which should open as it does for a new visitor). */
export function createPanel({ plan, onRoom, onHover, showSizes = true, remember = true }) {
  const $ = (s) => document.querySelector(s);
  const list = $('#roomList');
  const rooms = [...plan.rooms].sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99));

  // ----------------------------------------------------------- room cards
  const optionRow = ([label, attr, group, ...choices]) => `
    <div class="row-control"><span>${label}</span>
      <div class="seg" role="group" aria-label="${group}">${choices.map(([v, text, tip]) => `<button data-${attr}="${v}" title="${tip}">${text}</button>`).join('')}</div>
    </div>`;
  /** The agent's size next to the model's, in the same order, when they differ by more than 10 cm. */
  function sizeNote(r) {
    if (!showSizes) return '';
    const c = (r.met.match(/[\d.]+/g) || []).map(Number).map((v) => r.checks.find((x) => Math.abs(x.stated - v) < 1e-6)).filter(Boolean);
    if (c.length < 2 || !c.some((x) => Math.abs(x.model - x.stated) > 0.1)) return '';
    return `<p class="size-note">The agent says ${times(r.met)}. This model works out at ${c[0].model.toFixed(2)} × ${c[1].model.toFixed(2)} m, so measure it at a viewing.</p>`;
  }
  const cards = {};
  for (const r of rooms) {
    const li = document.createElement('li');
    const note = sizeNote(r);
    li.className = 'room-card';
    li.dataset.room = r.id;
    li.innerHTML = `
      <button class="room-row" type="button" title="Go to ${r.name}">
        <span class="room-ico" style="--tint:${r.plan}">${svg(ICONS[r.id] ?? ICONS.storage, 'ico')}</span>
        <span class="room-main"><b>${r.name}</b>${r.met && showSizes ? `<small>${times(r.met)}${note ? ' <i>· check size</i>' : ''}</small>` : ''}</span>
        ${showSizes ? `<span class="room-area">${r.area.toFixed(1)} m²</span>` : ''}
        ${svg('<path d="m9 6 6 6-6 6"/>', 'ico chev')}
      </button>
      <div class="room-body" id="room-${r.id}"><div class="room-inner">
        <div data-decor-room="${r.id}"></div>
        ${(OPTIONS[r.id] ?? []).map(optionRow).join('')}
        <details class="pieces"><summary><span>Furniture</span><span class="count"></span>${svg('<path d="m9 6 6 6-6 6"/>', 'ico chev')}</summary>
          <ul class="furn-list" data-furn-room="${r.id}"></ul></details>
        ${note}
      </div></div>`;
    li.querySelector('.room-row').addEventListener('click', () => {
      if (li.classList.contains('open')) open(null);
      else onRoom(r.id); // flies there, which opens the card
    });
    // Tint the room's floor while pointing at its row, but not once it's open: the true colours matter while choosing
    const row = li.querySelector('.room-row');
    row.addEventListener('pointerenter', () => { if (!li.classList.contains('open')) onHover(r.id); });
    row.addEventListener('pointerleave', () => onHover(null));
    row.addEventListener('click', () => onHover(null));
    list.appendChild(li);
    cards[r.id] = li;
  }

  /** Open one room's card (closing the others); null closes them all. */
  function open(id) {
    for (const [key, li] of Object.entries(cards)) {
      const on = key === id && !li.classList.contains('empty');
      li.classList.toggle('open', on);
      const row = li.querySelector('.room-row');
      if (li.classList.contains('empty')) row.removeAttribute('aria-expanded'); else row.setAttribute('aria-expanded', on);
    }
    if (cards[id]) setTimeout(() => cards[id].scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 260);
  }
  /** Mark the room being looked at. */
  function current(id) {
    for (const [key, li] of Object.entries(cards)) li.classList.toggle('current', key === id);
  }

  // Furniture counts, and rooms with nothing to set (their rows just fly there), follow the lists as they change
  function sync() {
    for (const li of Object.values(cards)) {
      const items = [...li.querySelectorAll('.furn-list li')], shown = items.filter((i) => i.querySelector('input')?.checked).length;
      const text = shown === items.length ? `${shown}` : `${shown} of ${items.length} shown`; // overlaps are marked on the pieces
      const count = li.querySelector('.count');
      if (count.textContent !== text) count.textContent = text;
      li.querySelector('.pieces').hidden = !items.length;
      const empty = !items.length && !li.querySelector('.toggle, .row-control, .size-note');
      li.classList.toggle('empty', empty);
      const row = li.querySelector('.room-row');
      if (empty) { li.classList.remove('open'); row.removeAttribute('aria-expanded'); } else {
        row.setAttribute('aria-expanded', li.classList.contains('open'));
        row.setAttribute('aria-controls', `room-${li.dataset.room}`);
      }
    }
  }
  new MutationObserver(sync).observe(list, { childList: true, subtree: true });
  sync();

  // ----------------------------------------------------------------- tabs
  const tabs = [...document.querySelectorAll('#panelTabs [role="tab"]')];
  function showTab(name) {
    const tab = tabs.find((t) => t.dataset.tab === name) ?? tabs[0];
    for (const t of tabs) {
      const on = t === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $(`#tab-${t.dataset.tab}`).hidden = !on;
    }
    $('#panelScroll').scrollTop = 0;
    if (remember) try { localStorage.setItem(STORE, tab.dataset.tab); } catch { /* private mode */ }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showTab(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      e.stopPropagation(); // not the camera's arrow keys
      const next = tabs[(i + step + tabs.length) % tabs.length];
      showTab(next.dataset.tab);
      next.focus();
    });
  });
  let saved = null;
  if (remember) try { saved = localStorage.getItem(STORE); } catch { /* private mode */ }
  showTab(saved ?? 'rooms');

  return { open, current, showTab };
}
