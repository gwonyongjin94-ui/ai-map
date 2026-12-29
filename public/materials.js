// Raw materials and key production sites on the map (triangle pins), from the same data as the
// supply chain page. Each site's panel says what it makes, how much of the world depends on it and
// what is going on now, and links to the supply page's "what if it stops" view.
// Materials that come from many places in one country (gallium, indium…) have no pin, only a row.
// Loaded before app.js, which calls init() with the map and the panel helpers it owns.
(() => {
  'use strict';

  const NODES = (window.AI_SUPPLY_NODES || []).filter((n) => !n.end);
  const STAGES = window.AI_SUPPLY_STAGES || [];
  const SITES = NODES.flatMap((n) => (n.sites || []).map((s, i) => ({ ...s, id: `${n.id}-${i}`, node: n })));
  const LEVEL = { cut: '일부 끊김', tight: '빠듯함', ok: '문제 보도 없음' };
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 21 19H3z"/></svg>';

  const state = { visible: false, query: '', selected: null }; // selected: node id
  let ctx = null;
  let layer = null;
  let toggleBtn = null;
  const markers = new Map();

  const pinHTML = (size, extra = '') => `<span class="mt-pin${extra}" style="--size:${size}px">${ICON}</span>`;
  const topHolder = (n) => n.holders.filter((h) => h.share != null).sort((a, b) => b.share - a.share)[0] || null;
  const matches = (n) => !state.query || [n.name, ...n.holders.map((h) => h.name), ...(n.sites || []).map((s) => s.name)].some((t) => t.toLowerCase().includes(state.query));
  const shareText = (h) => (h.lo != null && h.hi != null ? `${Math.round(h.lo * 100)}~${Math.round(h.hi * 100)}%` : `${+(h.share * 100).toFixed(1)}%`);

  // ───────── Map layer ─────────
  function buildLayer() {
    layer = L.layerGroup();
    for (const s of SITES) {
      const m = L.marker([s.lat, s.lng], {
        icon: L.divIcon({ className: 'pin-icon', html: pinHTML(26), iconSize: [26, 26], iconAnchor: [13, 13] }),
        title: s.name,
        alt: s.name,
        riseOnHover: true,
      });
      m.bindTooltip(`<strong>${ctx.esc(s.node.name)}</strong> · ${ctx.esc(s.name)}<br>${ctx.esc(s.what)}`, { direction: 'top', offset: [0, -13], className: 'dc-tooltip' });
      m.on('click', () => open(s.node.id));
      markers.set(s.id, m);
    }
    syncLayer();
  }

  function syncLayer() {
    if (!layer) return;
    layer.clearLayers();
    for (const s of SITES) if (matches(s.node)) layer.addLayer(markers.get(s.id));
    if (state.visible && !ctx.map.hasLayer(layer)) layer.addTo(ctx.map);
    if (!state.visible && ctx.map.hasLayer(layer)) ctx.map.removeLayer(layer);
  }

  function addToggleControl() {
    const Toggle = L.Control.extend({
      options: { position: 'topleft' },
      onAdd() {
        const btn = L.DomUtil.create('button', 'dc-toggle mt-toggle');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', 'false');
        btn.innerHTML = `${ICON}<span>원자재</span>`;
        btn.title = 'AI에 필요한 원자재·부품 산지를 지도에 표시';
        L.DomEvent.disableClickPropagation(btn);
        L.DomEvent.on(btn, 'click', () => setVisible(!state.visible));
        toggleBtn = btn;
        return btn;
      },
    });
    new Toggle().addTo(ctx.map);
  }

  function setVisible(on) {
    state.visible = on;
    if (toggleBtn) toggleBtn.setAttribute('aria-pressed', String(on));
    syncLayer();
    const box = ctx.pane.querySelector('[data-mt-visible]');
    if (box) box.checked = on;
  }

  // ───────── Sidebar pane ─────────
  function renderPane() {
    const esc = ctx.esc;
    const item = (n) => {
      const top = topHolder(n);
      return `
        <li>
          <button type="button" class="dc-item" data-material="${esc(n.id)}" aria-current="${state.selected === n.id}">
            ${pinHTML(22, n.sites ? '' : ' is-none')}
            <span class="dc-item__body">
              <span class="dc-item__name">${esc(n.name)}</span>
              <span class="dc-item__meta">${top ? `${top.cc ? `${ctx.flag(top.cc)} ` : ''}${esc(top.name)}` : '비중 자료 없음'}</span>
            </span>
            <span class="dc-item__mw">${top ? `<strong class="${top.est ? 'is-est' : ''}">${shareText(top)}</strong>` : ''}<span>${n.now ? LEVEL[n.now.level] : ''}</span></span>
          </button>
        </li>`;
    };
    const groups = STAGES.map((s) => ({ s, list: NODES.filter((n) => n.stage === s.id && matches(n)) })).filter((g) => g.list.length);
    ctx.pane.innerHTML = `
      <div class="dc-head">
        <div class="briefing-head__title">AI에 필요한 원자재·부품</div>
        <div class="briefing-head__meta">${NODES.length}가지 · 가장 많이 쥔 곳의 비중</div>
        <div class="dc-head__row">
          <a class="link-btn" href="#supply">막히면 어떻게 되나 →</a>
          <label class="switch"><input type="checkbox" data-mt-visible${state.visible ? ' checked' : ''}><span class="switch__track" aria-hidden="true"></span>지도에 표시</label>
        </div>
      </div>
      <div class="pw-scroll">
        ${groups.map((g) => `<h3 class="pw-section">${esc(g.s.label)}</h3><ul class="dc-list pw-list">${g.list.map(item).join('')}</ul>`).join('') || '<p class="empty">조건에 맞는 원자재가 없어요.</p>'}
      </div>
      <p class="sidebar__foot">지도의 세모는 대표 산지·공장 ${SITES.length}곳이고 위치는 근사치예요. 흐린 숫자는 추정이에요.</p>`;
  }

  function panelHTML(n) {
    const esc = ctx.esc;
    return `
      <button type="button" class="icon-btn detail__close" data-action="close" aria-label="닫기"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      <div class="detail__scroll">
        <div class="detail__head">
          ${pinHTML(52)}
          <div>
            <h2 class="detail__title">${esc(n.name)}</h2>
            <div class="detail__subtitle">${esc(STAGES.find((s) => s.id === n.stage).label)}</div>
            ${n.now ? `<div class="pill-row"><span class="sp-now sp-now--${n.now.level}">${LEVEL[n.now.level]}</span></div>` : ''}
          </div>
        </div>
        <p class="detail__summary">${esc(n.what)}</p>
        <p><a class="link-btn" href="#supply/node/${esc(n.id)}">막히면 어디까지 번지나 →</a></p>
        ${n.holders.length ? `
          <section class="section">
            <h3 class="section__title">누가 쥐고 있나 · ${esc(n.of)}</h3>
            <ul class="mt-holders">${n.holders.map((h) => `
              <li><span>${h.cc ? `${ctx.flag(h.cc)} ` : ''}${esc(h.name)}</span><b class="${h.est ? 'is-est' : ''}">${h.share == null ? '비중 모름' : `${shareText(h)}${h.est ? ' 추정' : ''}`}</b>${h.note ? `<span class="mt-holders__note">${esc(h.note)}</span>` : ''}</li>`).join('')}</ul>
          </section>` : ''}
        <section class="section">
          <dl class="sp-facts">
            ${n.now ? `<dt>지금</dt><dd>${esc(n.now.text)}</dd>` : ''}
            ${n.buffer ? `<dt>버틸 수 있는 시간</dt><dd>${esc(n.buffer)}</dd>` : ''}
            ${n.alt ? `<dt>대신할 곳</dt><dd>${esc(n.alt)}</dd>` : ''}
            ${n.sites ? `<dt>지도에 표시한 곳</dt><dd>${n.sites.map((s) => `${esc(s.name)} — ${esc(s.what)}`).join('<br>')}</dd>` : '<dt>지도 표시</dt><dd>한 곳으로 찍을 수 있는 대표 산지가 없어 지도에는 표시하지 않았어요.</dd>'}
          </dl>
        </section>
        <section class="section">
          <h3 class="section__title">근거 자료 · ${n.sources.length}</h3>
          <ul class="dc-sources">${n.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></li>`).join('')}</ul>
        </section>
        <p class="detail__foot">정리 기준 ${esc(window.AI_SUPPLY_AS_OF || '')} · 위치는 근사치예요.</p>
      </div>`;
  }

  function open(id) {
    const n = NODES.find((x) => x.id === id);
    if (!n) return;
    if (!state.visible) setVisible(true);
    window.AIMapDatacenters.deselect();
    window.AIMapPower.deselect();
    ctx.clearOverlay();
    ctx.showPanel(panelHTML(n), 'detail--dc detail--material');
    state.selected = id;
    renderPane();
    if (n.sites && n.sites.length === 1) ctx.map.flyTo([n.sites[0].lat, n.sites[0].lng], Math.max(ctx.map.getZoom(), 4), { duration: 0.8 });
    else if (n.sites) ctx.map.flyToBounds(L.latLngBounds(n.sites.map((s) => [s.lat, s.lng])).pad(0.4), { duration: 0.8, maxZoom: 5 });
  }

  // ───────── Public API (used by app.js) ─────────
  window.AIMapMaterials = {
    init(context) {
      ctx = context;
      buildLayer();
      addToggleControl();
      renderPane();
      ctx.pane.addEventListener('click', (e) => {
        const t = e.target.closest('[data-material]');
        if (t) open(t.dataset.material);
      });
      ctx.pane.addEventListener('change', (e) => {
        if (e.target.matches('[data-mt-visible]')) setVisible(e.target.checked);
      });
    },
    setVisible,
    setQuery(q) {
      state.query = q;
      if (!ctx) return;
      syncLayer();
      renderPane();
    },
    open,
    deselect() {
      if (!state.selected) return;
      state.selected = null;
      renderPane();
    },
  };
})();
