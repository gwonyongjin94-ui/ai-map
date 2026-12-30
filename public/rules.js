// AI rules by country: the map layer (countries coloured by what kind of law they have, plus a flag pin
// each), the sidebar tab (coming dates and the country list), the country panel, and the "규제" part of
// the company and data center panels. Chip and equipment export controls sit next to the AI laws because
// they decide who can get the chips; each links to the supply page.
// Country outlines (Natural Earth, public domain) are fetched from a CDN the first time the layer opens;
// if that fails the flag pins still work.
// Loaded before app.js, which calls init() with the map and the panel helpers it owns.
(() => {
  'use strict';

  const RULES = window.AI_RULES || [];
  const FORMS = window.AI_RULE_FORMS || [];
  const STATUS = window.AI_RULE_STATUS || {};
  const SHAPES_SRC = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json';
  const TOPOJSON_SRC = 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js';
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M8 20h8M5 7h14M5 7l-3 6.5a3.2 3.2 0 0 0 6 0zM19 7l-3 6.5a3.2 3.2 0 0 0 6 0z" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Not settled yet, so shown faint like every other estimate or report on the site.
  const UNSETTLED = new Set(['bill', 'plan', 'report', 'check']);
  const DATES_SHOWN = 5;

  const byRuleId = new Map(RULES.map((r) => [r.id, r]));
  const formOf = (r) => FORMS.find((f) => f.id === r.form);
  // Which entry covers a country code (EU members share one); undefined when we don't cover it.
  const ruleFor = (cc) => byRuleId.get(cc) || RULES.find((r) => r.members && r.members.includes(cc));

  const state = { visible: false, query: '', selected: null };
  let ctx = null;
  let layer = null; // flag pins + country shapes
  let shapes = null; // L.geoJSON once loaded
  let shapesRequested = false;
  let toggleBtn = null;
  const markers = new Map();

  // ───────── Dates and status ─────────
  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const isPast = (date) => date < today().slice(0, date.length);

  function fmtDay(date) {
    const [y, m, d] = date.split('-').map(Number);
    return d ? `${y}년 ${m}월 ${d}일` : `${y}년 ${m}월`;
  }

  function daysLeft(date) {
    if (date.length < 10) return '';
    const n = Math.round((new Date(`${date}T00:00:00`) - new Date(`${today()}T00:00:00`)) / 86400000);
    return n === 0 ? '오늘' : n === 1 ? '내일' : n <= 60 ? `${n}일 뒤` : '';
  }

  // A fixed start date turns into 'force' by itself; a date that depends on a decision becomes 'check'.
  function statusOf(item) {
    const reached = item.from && item.from <= today();
    if (item.status === 'paused') return reached ? 'check' : 'paused';
    if (item.status === 'soon' && reached) return item.open ? 'check' : 'force';
    return item.status;
  }

  function statusHTML(item) {
    const id = statusOf(item);
    const label = id === 'check' ? '확인 필요' : id === 'soon' && item.open ? '조건부' : STATUS[id];
    return `<span class="rl-status rl-status--${id}">${label}</span>`;
  }

  function whenText(item) {
    if (!item.from) return '';
    const id = statusOf(item);
    const day = fmtDay(item.from);
    if (id === 'force') return `${day}부터`;
    if (id === 'soon') return item.open ? `${day}까지 결정` : `${day} 시행`;
    if (id === 'paused') return `${day}까지 유예`;
    return day;
  }

  const upcoming = (list) => list
    .flatMap((r) => r.next.map((n) => ({ ...n, r })))
    .filter((n) => !isPast(n.date))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  // ───────── Map layer ─────────
  const matches = (r) => !state.query || [r.name, r.id, r.headline, ...r.items.map((i) => i.name), ...(r.chips || []).map((i) => i.name)].some((t) => t.toLowerCase().includes(state.query));

  const pinHTML = (r) => `<span class="rl-pin rl-${r.form}${state.selected === r.id ? ' is-selected' : ''}">${ctx.flag(r.id)}</span>`;

  const tooltipHTML = (r) => `<strong>${ctx.esc(r.name)}</strong> · ${ctx.esc(formOf(r).label)}`;

  function buildLayer() {
    ctx.map.createPane('rules').style.zIndex = 250; // over the base tiles, under the place names
    layer = L.layerGroup();
    for (const r of RULES) {
      const m = L.marker([r.lat, r.lng], { icon: pinIcon(r), title: r.name, alt: `${r.name} AI 규제`, riseOnHover: true });
      m.bindTooltip(tooltipHTML(r), { direction: 'top', offset: [0, -14], className: 'dc-tooltip' });
      m.on('click', () => open(r.id));
      markers.set(r.id, m);
    }
    syncLayer();
  }

  function pinIcon(r) {
    return L.divIcon({ className: 'pin-icon', html: pinHTML(r), iconSize: [34, 26], iconAnchor: [17, 13] });
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`불러오지 못했어요: ${src}`));
      document.head.append(s);
    });
  }

  async function loadShapes() {
    if (shapesRequested) return;
    shapesRequested = true;
    try {
      const [res] = await Promise.all([fetch(SHAPES_SRC), window.topojson ? null : loadScript(TOPOJSON_SRC)]);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const world = await res.json();
      const byIso = new Map(RULES.flatMap((r) => r.iso.map((iso) => [iso, r])));
      const features = window.topojson.feature(world, world.objects.countries).features.filter((f) => byIso.has(f.id));
      shapes = L.geoJSON(features, {
        pane: 'rules',
        style: (f) => ({ className: `rl-area rl-${byIso.get(f.id).form}`, weight: 1 }),
        onEachFeature: (f, l) => {
          const r = byIso.get(f.id);
          l.rule = r;
          l.bindTooltip(tooltipHTML(r), { sticky: true, className: 'dc-tooltip' });
          l.on('click', () => open(r.id));
        },
      });
      syncLayer();
    } catch (err) {
      shapesRequested = false; // try again the next time the layer opens
      console.warn('나라 경계를 불러오지 못해 국기만 표시해요.', err);
    }
  }

  function syncLayer() {
    if (!layer) return;
    layer.clearLayers();
    if (shapes) {
      layer.addLayer(shapes);
      shapes.eachLayer((l) => {
        const el = l.getElement && l.getElement();
        if (!el) return;
        el.classList.toggle('is-faded', !matches(l.rule));
        el.classList.toggle('is-selected', l.rule.id === state.selected);
      });
    }
    for (const r of RULES) if (matches(r)) layer.addLayer(markers.get(r.id));
    if (state.visible && !ctx.map.hasLayer(layer)) {
      layer.addTo(ctx.map);
      if (shapes) syncLayer(); // the paths only exist once they are on the map
    }
    if (!state.visible && ctx.map.hasLayer(layer)) ctx.map.removeLayer(layer);
  }

  function addToggleControl() {
    const Toggle = L.Control.extend({
      options: { position: 'topleft' },
      onAdd() {
        const btn = L.DomUtil.create('button', 'dc-toggle rl-toggle');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', 'false');
        btn.innerHTML = `${ICON}<span>규제</span>`;
        btn.title = '나라별 AI 규제를 지도에 색으로 표시';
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
    if (on) loadShapes();
    if (toggleBtn) toggleBtn.setAttribute('aria-pressed', String(on));
    syncLayer();
    const box = ctx.pane.querySelector('[data-rl-visible]');
    if (box) box.checked = on;
  }

  // ───────── Sidebar pane ─────────
  function dateItem(n, { withCountry = true } = {}) {
    const esc = ctx.esc;
    const left = daysLeft(n.date);
    return `
      <span class="rl-date__day">${fmtDay(n.date)}${left ? ` <b>${left}</b>` : ''}</span>
      <span class="rl-date__title">${withCountry ? `<span class="rl-flag">${ctx.flag(n.r.id)}</span>` : ''}${esc(n.title)}${n.open ? ' <span class="rl-open">결과 미정</span>' : ''}</span>
      ${n.text && !withCountry ? `<span class="rl-date__text">${esc(n.text)}</span>` : ''}`;
  }

  function renderPane() {
    const esc = ctx.esc;
    const list = RULES.filter(matches);
    const dates = upcoming(list);
    const row = (n) => `<li><button type="button" class="rl-date" data-rule="${n.r.id}">${dateItem(n)}</button></li>`;
    const item = (r) => `
      <li>
        <button type="button" class="dc-item" data-rule="${r.id}" aria-current="${state.selected === r.id}">
          <span class="rl-flag">${ctx.flag(r.id)}</span>
          <span class="dc-item__body">
            <span class="dc-item__name">${esc(r.name)}</span>
            <span class="dc-item__meta">${esc(countText(r))}</span>
          </span>
          <span class="dc-item__mw"><strong>${esc(r.fines.short)}</strong><span>최대 벌칙</span></span>
        </button>
      </li>`;
    const groups = FORMS.map((f) => ({ f, items: list.filter((r) => r.form === f.id) })).filter((g) => g.items.length);
    ctx.pane.innerHTML = `
      <div class="dc-head">
        <div class="briefing-head__title">나라별 AI 규제</div>
        <div class="briefing-head__meta">${RULES.length}곳 · ${esc(window.AI_RULES_AS_OF || '')} 기준</div>
        <div class="dc-head__row">
          <a class="link-btn" href="#supply">칩·원자재가 막히면 →</a>
          <label class="switch"><input type="checkbox" data-rl-visible${state.visible ? ' checked' : ''}><span class="switch__track" aria-hidden="true"></span>지도에 표시</label>
        </div>
      </div>
      <div class="pw-scroll">
        ${dates.length ? `
          <h3 class="pw-section">다가오는 날짜</h3>
          <ul class="rl-dates">${dates.slice(0, DATES_SHOWN).map(row).join('')}</ul>
          ${dates.length > DATES_SHOWN ? `<details class="rl-more"><summary>뒤에 ${dates.length - DATES_SHOWN}개 더 보기</summary><ul class="rl-dates">${dates.slice(DATES_SHOWN).map(row).join('')}</ul></details>` : ''}` : ''}
        ${groups.map((g) => `
          <h3 class="pw-section rl-group"><span class="rl-swatch rl-${g.f.id}" aria-hidden="true"></span>${esc(g.f.label)}</h3>
          <p class="rl-group__desc">${esc(g.f.desc)}</p>
          <ul class="dc-list pw-list">${g.items.map(item).join('')}</ul>`).join('') || '<p class="empty">조건에 맞는 나라가 없어요.</p>'}
      </div>
      <p class="sidebar__foot">색은 법의 종류예요. 얼마나 엄한지를 뜻하지는 않아요. 색이 없는 나라는 아직 정리하지 않았어요.</p>`;
  }

  function countText(r) {
    const all = [...r.items, ...(r.chips || [])];
    const n = (ids) => all.filter((i) => ids.includes(statusOf(i))).length;
    const parts = [[['force'], '시행 중'], [['soon'], '곧 시행'], [['bill', 'plan'], '추진 중']].map(([ids, label]) => [n(ids), label]);
    return parts.filter(([c]) => c).map(([c, label]) => `${label} ${c}`).join(' · ') || '권고만 있음';
  }

  // ───────── Country panel ─────────
  // Next to a rule: just who said it ("Goodwin"), taken from the "(publisher, date)" that ends each
  // title. The full titles are listed at the bottom of the panel.
  const publisher = (s) => s.short || (s.title.match(/\(([^(),]+)[^()]*\)$/) || [])[1] || s.title;
  const sourceLinks = (sources) => `<span class="rl-src">근거 ${sources.map((s) => `<a href="${ctx.esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${ctx.esc(s.title)}">${ctx.esc(publisher(s))} ↗</a>`).join(' · ')}</span>`;

  function itemHTML(item, key) {
    const esc = ctx.esc;
    const companies = (item.companies || []).filter((id) => ctx.byId.has(id));
    const node = item.supply && (window.AI_SUPPLY_NODES || []).find((n) => n.id === item.supply);
    return `
      <li class="rl-item${UNSETTLED.has(statusOf(item)) ? ' is-unsettled' : ''}" data-item="${key}">
        <div class="rl-item__head">${statusHTML(item)}<span class="rl-item__when">${whenText(item)}</span></div>
        <strong class="rl-item__name">${esc(item.name)}</strong>
        <p>${esc(item.text)}</p>
        ${companies.length || item.hq ? `<div class="rl-chips">${companies.map((id) => `<button type="button" class="company-chip" data-company="${esc(id)}">${ctx.logoHTML(ctx.byId.get(id))}<span>${esc(ctx.shortName(ctx.byId.get(id)))}</span></button>`).join('')}${item.hq ? `<span class="rl-hq">${item.hq.map((cc) => `${ctx.flag(cc)} ${esc(byRuleId.get(cc).name)}`).join(', ')}에 본사가 있는 회사</span>` : ''}</div>` : ''}
        <div class="rl-links">${node ? `<a class="rl-supply" href="#supply/node/${esc(node.id)}">${esc(node.name)} 공급이 막히면? →</a>` : ''}${sourceLinks(item.sources)}</div>
      </li>`;
  }

  // Chip rules of other countries that name this one as a destination (e.g. US licences for Singapore).
  const rulesAimedAt = (cc) => RULES.flatMap((r) => (r.chips || []).map((item, i) => ({ r, item, key: `chips-${i}` }))).filter((x) => x.item.places && x.item.places.includes(cc));

  const ruleRow = ({ r, item, key }, role) => `
    <button type="button" class="dc-company${item && UNSETTLED.has(statusOf(item)) ? ' is-likely' : ''}" data-rule="${r.id}" data-rule-item="${key || ''}">
      <span class="rl-flag rl-flag--big">${ctx.flag(r.id)}</span>
      <span><strong>${ctx.esc(item ? item.name : r.name)}</strong><span class="dc-company__role">${role}</span></span>
    </button>`;

  function panelHTML(r) {
    const esc = ctx.esc;
    const f = formOf(r);
    const dates = upcoming([r]);
    const here = [...ctx.byId.values()].filter((c) => ruleFor(c.country) === r);
    const aimed = rulesAimedAt(r.id);
    const sources = [...new Map([r.fines, ...r.items, ...(r.chips || []), ...r.next, { sources: r.noteSources || [] }].flatMap((x) => x.sources).map((s) => [s.url, s])).values()];
    return `
      <button type="button" class="icon-btn detail__close" data-action="close" aria-label="닫기"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      <div class="detail__scroll">
        <div class="detail__head">
          <span class="rl-badge rl-${r.form}">${ctx.flag(r.id)}</span>
          <div>
            <h2 class="detail__title">${esc(r.name)}</h2>
            <div class="detail__subtitle">AI 규제</div>
            <div class="pill-row"><span class="pill pill--neutral"><span class="rl-swatch rl-${r.form}" aria-hidden="true"></span>${esc(f.label)}</span></div>
          </div>
        </div>
        <p class="detail__summary">${esc(r.headline)}</p>
        ${r.note ? `<p class="rl-note">${esc(r.note)}${r.noteSources ? ` ${sourceLinks(r.noteSources)}` : ''}</p>` : ''}
        <section class="section">
          <dl class="sp-facts">
            <dt>누가 걸리나</dt><dd>${esc(r.who)}</dd>
            <dt>어기면</dt><dd>${esc(r.fines.text)}<br>${sourceLinks(r.fines.sources)}</dd>
          </dl>
        </section>
        ${dates.length ? `<section class="section"><h3 class="section__title">다가오는 날짜</h3><ul class="rl-dates rl-dates--panel">${dates.map((n) => `<li>${dateItem(n, { withCountry: false })}</li>`).join('')}</ul></section>` : ''}
        <section class="section">
          <h3 class="section__title">AI를 만들고 쓰는 규칙 · ${r.items.length}</h3>
          <ul class="rl-items">${r.items.map((i, k) => itemHTML(i, `items-${k}`)).join('')}</ul>
        </section>
        ${r.chips || aimed.length ? `
          <section class="section">
            <h3 class="section__title">칩·장비 수출통제${r.chips ? ` · ${r.chips.length}` : ''}</h3>
            ${r.chips ? `<ul class="rl-items">${r.chips.map((i, k) => itemHTML(i, `chips-${k}`)).join('')}</ul>` : ''}
            ${aimed.map((x) => ruleRow(x, `${ctx.esc(x.r.name)}의 규제가 이 나라에 적용돼요`)).join('')}
          </section>` : ''}
        ${here.length ? `
          <section class="section">
            <h3 class="section__title">여기에 본사가 있는 기업 · ${here.length}</h3>
            <div class="rl-chips">${here.map((c) => `<button type="button" class="company-chip" data-company="${esc(c.id)}">${ctx.logoHTML(c)}<span>${esc(ctx.shortName(c))}</span></button>`).join('')}</div>
          </section>` : ''}
        <section class="section">
          <h3 class="section__title">근거 자료 · ${sources.length}</h3>
          <ul class="dc-sources">${sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></li>`).join('')}</ul>
        </section>
        <p class="detail__foot">정리 기준 ${esc(window.AI_RULES_AS_OF || '')} · 큰 흐름만 정리한 참고 자료예요. 실제로 적용할 때는 법 원문을 확인하세요.</p>
      </div>`;
  }

  function markSelected(id) {
    const prev = state.selected;
    state.selected = id;
    for (const x of [prev, id]) if (x && markers.has(x)) markers.get(x).setIcon(pinIcon(byRuleId.get(x)));
    syncLayer();
    renderPane();
  }

  function open(id, itemKey) {
    const r = byRuleId.get(id);
    if (!r) return;
    if (!state.visible) setVisible(true);
    window.AIMapDatacenters.deselect();
    window.AIMapPower.deselect();
    ctx.clearOverlay();
    ctx.showPanel(panelHTML(r), 'detail--dc detail--rule');
    markSelected(id);
    ctx.flyTo([r.lat, r.lng], r.zoom || 4);
    const el = itemKey && document.querySelector(`.detail--rule [data-item="${itemKey}"]`);
    if (el) {
      el.classList.add('is-target');
      el.scrollIntoView({ block: 'center' });
    }
  }

  // ───────── Parts of the other panels ─────────
  function companySectionHTML(c) {
    const home = ruleFor(c.country);
    const rows = [];
    if (home) rows.push(ruleRow({ r: home }, `본사가 있는 곳 · ${ctx.esc(formOf(home).label)}`));
    const eu = byRuleId.get('EU');
    if (eu && home !== eu && (window.AI_MODELS || []).some((m) => m.company === c.id)) {
      rows.push(ruleRow({ r: eu, item: eu.items[1], key: 'items-1' }, '유럽에 범용 모델을 내놓으면 적용돼요'));
    }
    for (const r of RULES) {
      (r.chips || []).forEach((item, i) => {
        const named = (item.companies || []).includes(c.id);
        if (!named && !(item.hq || []).includes(c.country)) return;
        rows.push(ruleRow({ r, item, key: `chips-${i}` }, [ctx.esc(r.name), statusHTML(item), whenText(item)].filter(Boolean).join(' · ')));
      });
    }
    if (!rows.length) return '';
    return `<section class="section"><h3 class="section__title">걸려 있는 규제 · ${rows.length}</h3><div class="dc-companies">${rows.join('')}</div></section>`;
  }

  function dcSectionHTML(d) {
    const rows = rulesAimedAt(d.country).map((x) => ruleRow(x, '새 칩을 들여올 때 미국 허가가 필요할 수 있어요'));
    return rows.length ? `<section class="section"><h3 class="section__title">걸려 있는 규제</h3><div class="dc-companies">${rows.join('')}</div></section>` : '';
  }

  // ───────── Public API (used by app.js) ─────────
  window.AIMapRules = {
    init(context) {
      ctx = context;
      buildLayer();
      addToggleControl();
      renderPane();
      ctx.pane.addEventListener('click', (e) => {
        const t = e.target.closest('[data-rule]');
        if (t) open(t.dataset.rule);
      });
      ctx.pane.addEventListener('change', (e) => {
        if (e.target.matches('[data-rl-visible]')) setVisible(e.target.checked);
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
    companySectionHTML,
    dcSectionHTML,
    deselect() {
      if (state.selected) markSelected(null);
    },
  };
})();
