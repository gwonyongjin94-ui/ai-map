// Supply chain (#supply): what AI is made of, and what happens when one piece is cut off.
// Three questions, one page:
//   material — a raw material / part / machine stops → how much of each later stage can go missing
//   contract — a compute deal is cut → what share of the buyer's known deals disappears
//   site     — a data center, plant or utility stops → what share of each company's compute goes dark
// Every percentage is computed here from data/supply.js, relations.js, datacenters.js and power.js.
// Rules: the scarcest must-have input decides; stock and substitutes are not subtracted, so the
// result is a ceiling and labelled so; an unknown share is shown as unknown, never filled in.
// Loaded before app.js; uses window.AIMap only at call time.
(() => {
  'use strict';

  const NODES = window.AI_SUPPLY_NODES || [];
  const LINKS = window.AI_SUPPLY_LINKS || [];
  const STAGES = window.AI_SUPPLY_STAGES || [];
  const EVENTS = window.AI_SUPPLY_EVENTS || [];
  const DEADLINES = window.AI_SUPPLY_DEADLINES || [];
  const TOTALS = window.AI_SUPPLY_TOTALS || {};
  const DCS = window.AI_DATACENTERS || [];
  const PLANTS = window.AI_POWER_PLANTS || [];
  const POWER_COS = window.AI_POWER_COMPANIES || [];
  const nodeById = new Map(NODES.map((n) => [n.id, n]));
  const dcById = new Map(DCS.map((d) => [d.id, d]));
  const CUTS = [0.25, 0.5, 0.75, 1];
  const NOW_LABEL = { cut: '일부 끊김', tight: '빠듯함', ok: '문제 보도 없음' };
  const MODES = { material: '원자재·부품', contract: '기업 계약', site: '데이터센터·전력' };

  const PRESETS = [
    { label: '대만 TSMC가 멈추면', go: { mode: 'material', node: 'logic', holder: 0 } },
    { label: '중국이 텅스텐을 막으면', go: { mode: 'material', node: 'tungsten', holder: 0 } },
    { label: '카타르 헬륨이 끊기면', go: { mode: 'material', node: 'helium', holder: 0 } },
    { label: 'SK하이닉스 HBM이 끊기면', go: { mode: 'material', node: 'hbm', holder: 0 } },
    { label: 'OpenAI–오라클 계약이 끊기면', go: { mode: 'contract', buyer: 'openai', cut: ['oracle'] } },
    { label: 'SpaceX가 앤트로픽 계약을 끊으면', go: { mode: 'contract', buyer: 'anthropic', cut: ['spacex-xai'] } },
    { label: '애빌린 데이터센터가 멈추면', go: { mode: 'site', site: 'dc:openai-stargate-abilene' } },
  ];

  const state = {
    mode: 'material',
    node: 'helium',
    holder: 0, // index in holders, or 'all'
    cut: 1,
    buyer: 'openai',
    cutDeals: new Set(),
    site: null, // 'dc:<id>' | 'plant:<id>' | 'co:<id>'
    siteKind: 'dc',
    showAllSites: false,
    query: '',
  };

  let A = null; // window.AIMap
  let els = null;
  let resizeObs = null;

  // ───────── Numbers ─────────
  const pct = (x) => {
    const v = x * 100;
    return `${v > 0 && v < 1 ? '1 미만' : Math.round(v)}%`;
  };
  const fmtUsd = (b) => {
    // Korean units: 10억 달러 = 1B, 1조 = 1000B.
    const eok = Math.round(b * 10);
    if (eok >= 10000) {
      const rest = eok % 10000;
      return `${Math.floor(eok / 10000)}조${rest ? ` ${rest.toLocaleString('ko-KR')}억` : ''} 달러`;
    }
    return `${eok.toLocaleString('ko-KR')}억 달러`;
  };
  const fmtMW = (mw) => (mw >= 1000 ? `${(mw / 1000).toFixed(1)}GW` : `${Math.round(mw)}MW`);
  const fmtGW = (gw) => (gw < 1 ? `${Math.round(gw * 1000)}MW` : `${gw}GW`);
  const josa = (word, withFinal, without) => {
    const code = String(word).charCodeAt(String(word).length - 1);
    return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 ? withFinal : without;
  };
  const fmtDay = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return `${y}년 ${m}월${d ? ` ${d}일` : ''}`;
  };

  // ───────── Material scenario ─────────
  // Loss at every later stage when `loss` (0–1, or null = unknown) of `startId` disappears.
  // must: the scarcest required input decides (max). part: affected, size unknown.
  function propagate(startId, loss) {
    const out = new Map([[startId, { loss, part: false, via: null }]]);
    // Stages only ever feed later stages, so walking the nodes in stage order settles each once.
    const order = STAGES.flatMap((s) => NODES.filter((n) => n.stage === s.id));
    // Within a stage a link may still go sideways; repeat until nothing changes (bounded).
    for (let pass = 0; pass < STAGES.length; pass++) {
      let changed = false;
      for (const n of order) {
        if (n.id === startId) continue;
        let best = null;
        for (const l of LINKS) {
          if (l.to !== n.id) continue;
          const up = out.get(l.from);
          if (!up) continue;
          const cand = l.need === 'must' && !up.part ? { loss: up.loss, part: false, via: l } : { loss: null, part: true, via: l };
          if (!best || rank(cand) > rank(best)) best = cand;
        }
        const prev = out.get(n.id);
        if (best && (!prev || rank(best) > rank(prev))) {
          out.set(n.id, best);
          changed = true;
        }
      }
      if (!changed) break;
    }
    return out;
  }
  // known loss > unknown size of a must-have > partial use
  const rank = (r) => (r.part ? 0 : r.loss == null ? 1 : 2 + r.loss);

  function currentLoss() {
    const n = nodeById.get(state.node);
    if (state.holder === 'all' || !n.holders.length) return state.cut;
    const h = n.holders[state.holder];
    return h && h.share != null ? h.share * state.cut : null;
  }

  // Who the holder supplies directly, from the relation data.
  function customersOf(companyId) {
    return (window.AI_RELATIONS || []).filter((r) => r.type === 'supply' && r.from === companyId && A.byId.has(r.to));
  }

  // ───────── Contract scenario ─────────
  const dealKey = (r) => `${r.from}|${r.type}`;
  const deals = () => (window.AI_RELATIONS || []).filter((r) => (r.usdB || r.gw) && A.byId.has(r.from) && A.byId.has(r.to));
  const dealsOf = (buyer) => deals().filter((r) => r.to === buyer).sort((a, b) => (b.usdB || 0) - (a.usdB || 0) || (b.gw || 0) - (a.gw || 0));
  function buyers() {
    const sum = new Map();
    for (const r of deals()) sum.set(r.to, (sum.get(r.to) || 0) + (r.usdB || 0));
    return [...sum].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }

  // ───────── Site scenario ─────────
  const companiesOfDc = (d) => [...new Set([d.ownerConf === 'confident' ? d.owner : null, ...(d.users || [])])].filter((id) => id && A.byId.has(id));
  const likelyOfDc = (d) => {
    const sure = new Set(companiesOfDc(d));
    return [...new Set([d.owner, ...(d.usersLikely || [])])].filter((id) => id && !sure.has(id) && A.byId.has(id));
  };
  let trackedCache = null;
  // Company → its confirmed sites that are running now, and their total power.
  function tracked() {
    if (trackedCache) return trackedCache;
    trackedCache = new Map();
    for (const d of DCS) {
      if (!d.nowMW) continue;
      for (const id of companiesOfDc(d)) {
        const t = trackedCache.get(id) || { mw: 0, sites: [] };
        t.mw += d.nowMW;
        t.sites.push(d);
        trackedCache.set(id, t);
      }
    }
    for (const t of trackedCache.values()) t.sites.sort((a, b) => b.nowMW - a.nowMW);
    return trackedCache;
  }
  // Running power of the sites a company probably uses but hasn't confirmed.
  const likelyMW = (id) => DCS.reduce((s, d) => s + (d.nowMW && likelyOfDc(d).includes(id) ? d.nowMW : 0), 0);
  const dcsOfUtility = (c) => {
    const names = c.epochNames || [];
    return DCS.filter((d) => d.energy && d.energy.split(', ').some((e) => names.includes(e)));
  };
  function sitesOfKind(kind) {
    if (kind === 'dc') return DCS.filter((d) => d.nowMW).map((d) => ({ key: `dc:${d.id}`, name: d.nameKo || d.name, alt: d.name, meta: d.place, mw: d.nowMW, companies: companiesOfDc(d) }));
    if (kind === 'plant') return PLANTS.map((p) => ({ key: `plant:${p.id}`, name: p.nameKo || p.name, alt: p.name, meta: p.place, mw: p.mw || 0, companies: p.buyers.filter((id) => A.byId.has(id)) }));
    return POWER_COS.map((c) => {
      const list = dcsOfUtility(c).filter((d) => d.nowMW);
      return { key: `co:${c.id}`, name: c.nameKo || c.name, alt: c.name, meta: `${c.kind} · 데이터센터 ${list.length}곳`, mw: list.reduce((s, d) => s + d.nowMW, 0), companies: [...new Set(list.flatMap(companiesOfDc))] };
    }).filter((s) => s.mw);
  }

  // ───────── Small pieces ─────────
  const flag = (cc) => (cc ? String.fromCodePoint(...[...cc].map((ch) => 0x1f1a5 + ch.charCodeAt(0))) : '');
  const sourcesHTML = (list) => (list.length ? `<ul class="dc-sources">${list.map((s) => `<li><a href="${A.esc(s.url)}" target="_blank" rel="noopener noreferrer">${A.esc(s.title)} ↗</a></li>`).join('')}</ul>` : '');
  const companyBtn = (id, sub = '') => {
    const c = A.byId.get(id);
    return `<button type="button" class="dc-company" data-open="${A.esc(id)}">${A.logoHTML(c)}<span><strong>${A.esc(A.shortName(c))}</strong>${sub ? `<span class="dc-company__role">${sub}</span>` : ''}</span></button>`;
  };
  const shareHTML = (h) => {
    if (h.share == null) return '<span class="sp-share is-none">비중 모름</span>';
    const text = h.lo != null && h.hi != null ? `${Math.round(h.lo * 100)}~${Math.round(h.hi * 100)}%` : `${+(h.share * 100).toFixed(1)}%`;
    return `<span class="sp-share${h.est ? ' is-est' : ''}"${h.est ? ' title="공식 통계가 아니라 업계 추정·보도 값이에요"' : ''}>${text}${h.est ? '<span class="dc-basis dc-basis--est">추정</span>' : ''}</span>`;
  };
  const lossBar = (loss, est) => `<span class="sp-bar${est ? ' is-est' : ''}" aria-hidden="true"><span style="width:${loss == null ? 0 : Math.max(1, loss * 100).toFixed(1)}%"></span></span>`;
  const headline = (big, small, formula) => `
    <div class="sp-headline">
      <div class="sp-headline__big">${big}</div>
      <div class="sp-headline__small">${small}</div>
      ${formula ? `<div class="sp-headline__formula">${formula}</div>` : ''}
    </div>`;

  // ───────── Shell ─────────
  function renderShell() {
    els.root.innerHTML = `
      <div class="board__inner">
        <header class="board__header">
          <h1 class="board__title">AI 공급망 — 막히면 어떻게 될까</h1>
          <p class="board__sub">원자재부터 데이터센터까지 이어 보고, 한 곳을 막으면 어디까지 영향이 가는지 계산해요 · ${A.esc(window.AI_SUPPLY_AS_OF || '')} 기준</p>
        </header>
        <div class="chips sp-presets" role="group" aria-label="바로 보기">
          ${PRESETS.map((p, i) => `<button type="button" class="chip" data-preset="${i}">${A.esc(p.label)}</button>`).join('')}
        </div>
        <div class="segmented segmented--full sp-modes" role="group" aria-label="무엇이 막히나요" data-ref="modes">
          ${Object.entries(MODES).map(([k, v]) => `<button type="button" data-mode="${k}">${v}</button>`).join('')}
        </div>
        <div class="sp-layout">
          <section class="card sp-main" data-ref="main"></section>
          <aside class="card sp-side" data-ref="side" aria-live="polite"></aside>
        </div>
        <section class="card" data-ref="deadlines"></section>
        <section class="card" data-ref="events"></section>
        <section class="card" data-ref="table"></section>
        <section class="card">
          <h2 class="card__title">계산 방법</h2>
          <ul class="sp-notes">
            <li><b>막힌 비율</b>은 '그곳이 세계 공급에서 차지하는 비중 × 막힌 정도'예요. 헬륨의 33%를 쥔 카타르가 절반만 막히면 약 17%가 사라져요.</li>
            <li>꼭 필요한 재료는 <b>가장 모자란 것 하나가 전체를 정해요.</b> 메모리가 44% 모자라면 다른 부품이 넉넉해도 AI 칩은 최대 44% 덜 나와요.</li>
            <li>재고를 쓰거나 다른 곳에서 사 오는 효과는 빼지 않았어요. 그래서 모든 숫자는 <b>실제 피해가 아니라 최대치</b>예요.</li>
            <li>재료와 칩이 막히면 <b>앞으로 지을 데이터센터</b>가 늦어져요. 이미 켜진 AI는 계속 돌아요. 전기나 임대 계약이 끊기면 지금 쓰는 AI가 바로 줄어요.</li>
            <li>계약 비중은 <b>금액이 알려진 계약끼리만</b> 견줬어요. 데이터센터 비중은 이 지도에 있는 곳 중 지금 켜진 전력만 셌어요. 회사 전체 규모와는 달라요.</li>
            <li>흐린 숫자는 업계 추정이나 보도 값이에요. 비중을 모르는 곳은 숫자를 만들지 않고 '크기 모름'으로 적었어요.</li>
          </ul>
        </section>
      </div>`;
    for (const el of els.root.querySelectorAll('[data-ref]')) els[el.dataset.ref] = el;
    renderDeadlines();
    renderEvents();
    renderTable();
  }

  // ───────── Material: flow map ─────────
  function renderFlow() {
    els.main.innerHTML = `
      <div class="card__head">
        <div>
          <h2 class="card__title">AI가 만들어지는 길</h2>
          <p class="card__desc">하나를 누르면 그것이 막혔을 때 뒤로 번지는 길이 표시돼요</p>
        </div>
        <div class="sp-legend">
          <span><i class="sp-key sp-key--start"></i>막힌 곳</span>
          <span><i class="sp-key sp-key--hit"></i>줄어드는 곳</span>
          <span><i class="sp-key sp-key--part"></i>영향 있음, 크기 모름</span>
        </div>
      </div>
      <div class="sp-flow" data-flow>
        <svg class="sp-lines" aria-hidden="true"></svg>
        ${STAGES.map((s) => `
          <div class="sp-col">
            <h3 class="sp-col__title">${A.esc(s.label)}</h3>
            <div class="sp-col__nodes">
            ${NODES.filter((n) => n.stage === s.id).map((n) => `
              <button type="button" class="sp-node" data-node="${n.id}">
                <span class="sp-node__name">${n.now && n.now.level !== 'ok' ? `<i class="sp-dot sp-dot--${n.now.level}" title="지금: ${NOW_LABEL[n.now.level]}"></i>` : ''}${A.esc(n.name)}</span>
                <span class="sp-node__meta" data-meta></span>
              </button>`).join('')}
            </div>
          </div>`).join('')}
      </div>
      <p class="dm-more sp-flow__foot"><i class="sp-dot sp-dot--cut"></i>지금 일부 끊김 <i class="sp-dot sp-dot--tight"></i>지금 빠듯함 · 이름 아래는 가장 많이 쥔 곳의 비중이고, '약'은 추정이에요</p>`;
    syncFlow();
  }

  function topHolder(n) {
    return n.holders.filter((h) => h.share != null).sort((a, b) => b.share - a.share)[0] || null;
  }

  function syncFlow() {
    const hit = propagate(state.node, currentLoss());
    const q = state.query;
    for (const btn of els.main.querySelectorAll('[data-node]')) {
      const n = nodeById.get(btn.dataset.node);
      const r = hit.get(n.id);
      const start = n.id === state.node;
      btn.classList.toggle('is-start', start);
      btn.classList.toggle('is-hit', Boolean(r) && !start && !r.part && r.loss != null);
      btn.classList.toggle('is-part', Boolean(r) && !start && (r.part || r.loss == null));
      btn.classList.toggle('is-dim', !r || (Boolean(q) && !matches(n, q)));
      btn.setAttribute('aria-pressed', String(start));
      const top = topHolder(n);
      const meta = btn.querySelector('[data-meta]');
      if (r && !r.part && r.loss != null) meta.textContent = `${start ? '' : '최대 '}−${pct(r.loss)}`;
      else if (r) meta.textContent = start ? '크기 모름' : '영향 있음';
      else meta.textContent = top ? `${top.name} ${top.est ? '약 ' : ''}${Math.round(top.share * 100)}%` : '';
      btn.disabled = Boolean(n.end);
    }
    drawLines(hit);
  }

  const matches = (n, q) => [n.name, ...n.holders.map((h) => h.name)].some((t) => t.toLowerCase().includes(q));

  function drawLines(hit) {
    const flow = els.main.querySelector('[data-flow]');
    const svg = flow && flow.querySelector('.sp-lines');
    if (!svg) return;
    const box = flow.getBoundingClientRect();
    const pos = (id) => {
      const el = flow.querySelector(`[data-node="${id}"]`);
      const r = el.getBoundingClientRect();
      return { l: r.left - box.left + flow.scrollLeft, r: r.right - box.left + flow.scrollLeft, y: r.top - box.top + r.height / 2 };
    };
    // Stacked layout (phone): the columns sit under each other, so lines would only add noise.
    const first = pos(NODES[0].id);
    const last = pos('newdc');
    if (last.l <= first.r) {
      svg.innerHTML = '';
      return;
    }
    svg.setAttribute('width', flow.scrollWidth);
    svg.setAttribute('height', flow.scrollHeight);
    const active = (l) => hit.has(l.from) && hit.has(l.to);
    const paths = [...LINKS].sort((a, b) => Number(active(a)) - Number(active(b))).map((l) => {
      const a = pos(l.from);
      const b = pos(l.to);
      const mid = (a.r + b.l) / 2;
      const d = a.r < b.l ? `M${a.r},${a.y}C${mid},${a.y} ${mid},${b.y} ${b.l},${b.y}` : `M${a.r},${a.y}C${a.r + 24},${a.y} ${b.r + 24},${b.y} ${b.r},${b.y}`;
      const from = hit.get(l.from);
      const known = active(l) && l.need === 'must' && !from.part && from.loss != null;
      return `<path d="${d}" class="${active(l) ? (known ? 'is-hit' : 'is-part') : ''}"/>`;
    });
    svg.innerHTML = paths.join('');
  }

  // ───────── Material: result ─────────
  function renderMaterialSide() {
    const esc = A.esc;
    const n = nodeById.get(state.node);
    const loss = currentLoss();
    const hit = propagate(n.id, loss);
    const h = state.holder === 'all' ? null : n.holders[state.holder];
    const est = Boolean(h && h.est);
    const down = [...hit].filter(([id]) => id !== n.id).map(([id, r]) => ({ n: nodeById.get(id), r }))
      .sort((a, b) => STAGES.findIndex((s) => s.id === a.n.stage) - STAGES.findIndex((s) => s.id === b.n.stage) || rank(b.r) - rank(a.r));
    const who = h ? h.name : '세계 전체';
    const companies = n.holders.filter((x) => x.company && A.byId.has(x.company));
    const customers = h && h.company ? customersOf(h.company) : [];
    const events = EVENTS.filter((e) => e.nodes.includes(n.id));
    const dates = DEADLINES.filter((e) => e.nodes.includes(n.id));
    els.side.innerHTML = `
      <h2 class="sp-side__title">${esc(n.name)}${josa(n.name.replace(/\s*\(.*\)$/, ''), '이', '가')} 막히면</h2>
      <p class="sp-side__what">${esc(n.what)}</p>
      <div class="sp-control">
        <span class="sp-control__label">어디가 막히나요</span>
        <div class="chips">
          ${n.holders.map((x, i) => `<button type="button" class="chip" data-holder="${i}" aria-pressed="${state.holder === i}">${flag(x.cc)} ${esc(x.name)} ${shareHTML(x)}</button>`).join('')}
          <button type="button" class="chip" data-holder="all" aria-pressed="${state.holder === 'all' || !n.holders.length}">전 세계</button>
        </div>
        ${h && h.note ? `<p class="dm-more">${esc(h.note)}</p>` : ''}
      </div>
      <div class="sp-control">
        <span class="sp-control__label">얼마나 막히나요</span>
        <div class="segmented segmented--full" role="group" aria-label="막힌 정도">
          ${CUTS.map((c) => `<button type="button" data-cut="${c}" aria-pressed="${state.cut === c}">${c === 1 ? '전부' : pct(c)}</button>`).join('')}
        </div>
      </div>
      ${loss == null
        ? headline('크기를 몰라요', `${esc(who)}의 비중을 밝힌 자료가 없어서 계산하지 않았어요.`)
        : headline(`<span class="${est ? 'is-est' : ''}">최대 −${pct(loss)}</span>`, `${esc((h && h.of) || n.of)}에서 사라지는 몫`, h ? `${esc(h.name)} ${+(h.share * 100).toFixed(1)}%${est ? ' (추정)' : ''} × 막힌 정도 ${pct(state.cut)}` : '')}
      <section class="section">
        <h3 class="section__title">뒤로 번지는 영향</h3>
        ${down.length ? `<ul class="sp-impact">${down.map(({ n: d, r }) => `
          <li>
            <span class="sp-impact__name">${esc(d.name)}</span>
            <span class="sp-impact__val${r.part || r.loss == null ? ' is-unknown' : est ? ' is-est' : ''}">${r.part || r.loss == null ? '영향 있음 · 크기 모름' : `최대 −${pct(r.loss)}`}</span>
            ${r.part || r.loss == null ? '' : lossBar(r.loss, est)}
            <span class="sp-impact__why">${esc(nodeById.get(r.via.from).name)} → ${esc(r.via.why)}</span>
          </li>`).join('')}</ul>` : '<p class="dm-more">이 화면에 더 이어진 단계가 없어요.</p>'}
        <p class="sp-when">${n.hits === 'now' ? '오래 막히면 지금 돌아가는 AI에도 영향이 갈 수 있어요.' : '이미 켜진 AI는 계속 돌아요. 새로 짓는 데이터센터가 늦어지는 피해예요.'}</p>
      </section>
      ${customers.length ? `
        <section class="section">
          <h3 class="section__title">${esc(h.name)}에서 바로 사는 기업</h3>
          <div class="dc-companies">${customers.map((r) => companyBtn(r.to, esc(r.label))).join('')}</div>
        </section>` : companies.length ? `
        <section class="section">
          <h3 class="section__title">만드는 기업</h3>
          <div class="dc-companies">${companies.map((x) => companyBtn(x.company)).join('')}</div>
        </section>` : ''}
      <section class="section">
        <dl class="sp-facts">
          ${n.now ? `<dt>지금 <span class="sp-now sp-now--${n.now.level}">${NOW_LABEL[n.now.level]}</span></dt><dd>${esc(n.now.text)}</dd>` : ''}
          ${n.buffer ? `<dt>버틸 수 있는 시간</dt><dd>${esc(n.buffer)}</dd>` : ''}
          ${n.alt ? `<dt>대신할 곳</dt><dd>${esc(n.alt)}</dd>` : ''}
          ${events.map((e) => `<dt>실제로 있었던 일 · ${fmtDay(e.date)}</dt><dd>${esc(e.title)}. ${esc(e.text)}</dd>`).join('')}
          ${dates.map((e) => `<dt>앞으로 볼 날짜 · ${fmtDay(e.date)}</dt><dd>${esc(e.title)}. ${esc(e.text)}</dd>`).join('')}
        </dl>
      </section>
      ${n.sources.length ? `<section class="section"><h3 class="section__title">근거 자료 · ${n.sources.length}</h3>${sourcesHTML(n.sources)}</section>` : ''}`;
  }

  // ───────── Contract ─────────
  function renderDeals() {
    const esc = A.esc;
    const list = dealsOf(state.buyer);
    const max = Math.max(...list.map((r) => r.usdB || 0), 1);
    const name = A.shortName(A.byId.get(state.buyer));
    const q = state.query;
    els.main.innerHTML = `
      <div class="card__head">
        <div>
          <h2 class="card__title">누구의 계약을 볼까요</h2>
          <p class="card__desc">컴퓨팅·칩을 사기로 한 계약 중 금액이나 전력이 알려진 것만 모았어요</p>
        </div>
      </div>
      <div class="chips" role="group" aria-label="사는 기업">
        ${buyers().map((id) => `<button type="button" class="chip" data-buyer="${esc(id)}" aria-pressed="${state.buyer === id}">${esc(A.shortName(A.byId.get(id)))}<span class="chip__count">${dealsOf(id).length}</span></button>`).join('')}
      </div>
      <h3 class="sp-subtitle">${esc(name)}의 계약 — 끊을 계약을 누르세요</h3>
      <ul class="sp-deals">
        ${list.map((r) => {
          const cut = state.cutDeals.has(dealKey(r));
          const c = A.byId.get(r.from);
          const dim = q && ![c.name, c.nameKo].some((t) => t.toLowerCase().includes(q));
          return `
            <li>
              <button type="button" class="sp-deal${cut ? ' is-cut' : ''}${dim ? ' is-dim' : ''}" data-deal="${esc(dealKey(r))}" aria-pressed="${cut}">
                ${A.logoHTML(c)}
                <span class="sp-deal__name">${esc(A.shortName(c))}<span class="sp-deal__type">${r.type === 'cloud' ? '클라우드' : '칩·장비'}</span></span>
                <span class="sp-deal__amt">${r.usdB ? `${r.upTo ? '최대 ' : ''}${fmtUsd(r.usdB)}` : '금액 비공개'}${r.gw ? ` · ${r.upTo && !r.usdB ? '최대 ' : ''}${fmtGW(r.gw)}` : ''}</span>
                <span class="sp-deal__track" aria-hidden="true"><span class="${r.usdB ? '' : 'is-none'}" style="width:${r.usdB ? Math.max(1.5, (r.usdB / max) * 100).toFixed(1) : 100}%"></span></span>
                <span class="sp-deal__state">${cut ? '끊김' : '끊어 보기'}</span>
              </button>
            </li>`;
        }).join('')}
      </ul>
      <p class="dm-more">막대는 계약 금액이에요. 금액이 공개되지 않은 계약은 빗금으로 표시하고 비중 계산에서 뺐어요.</p>`;
  }

  const RUNS = { now: '지금 쓰는 컴퓨팅이에요', later: '앞으로 들어올 몫이에요', both: '지금 쓰는 몫과 앞으로 들어올 몫이 섞여 있어요' };

  function renderDealSide() {
    const esc = A.esc;
    const list = dealsOf(state.buyer);
    const buyer = A.byId.get(state.buyer);
    const name = A.shortName(buyer);
    const cut = list.filter((r) => state.cutDeals.has(dealKey(r)));
    const total = list.reduce((s, r) => s + (r.usdB || 0), 0);
    const lost = cut.reduce((s, r) => s + (r.usdB || 0), 0);
    const hidden = cut.filter((r) => !r.usdB);
    const all = TOTALS[state.buyer];
    if (!cut.length) {
      els.side.innerHTML = `
        <h2 class="sp-side__title">${esc(name)}의 계약이 끊기면</h2>
        <p class="sp-side__what">왼쪽에서 계약을 하나 이상 눌러 보세요. 금액이 알려진 계약 ${list.filter((r) => r.usdB).length}건을 합치면 ${fmtUsd(total)}예요.</p>
        ${all ? `<p class="dm-more">${esc(all.text)}은 약 ${fmtUsd(all.usdB)}예요. <a href="${esc(all.source.url)}" target="_blank" rel="noopener noreferrer">출처 ↗</a></p>` : ''}`;
      return;
    }
    // With one known contract the share is always 100%, which says nothing about the buyer: show the amount.
    const only = list.filter((r) => r.usdB).length === 1;
    const big = !lost ? '금액 비공개' : only ? `−${fmtUsd(lost)}` : `−${pct(lost / total)}`;
    const gw = cut.filter((r) => r.gw);
    els.side.innerHTML = `
      <h2 class="sp-side__title">${esc(name)} ↔ ${esc(cut.map((r) => A.shortName(A.byId.get(r.from))).join('·'))} 계약이 끊기면</h2>
      ${headline(big, lost ? (only ? `금액이 알려진 ${esc(name)} 계약이 이것 하나뿐이라 비중은 따지지 않았어요` : `금액이 알려진 ${esc(name)} 계약 ${fmtUsd(total)} 가운데 ${fmtUsd(lost)}`) : '금액이 공개되지 않아 비중을 계산할 수 없어요',
        all && lost ? `회사가 밝힌 전체 약정 약 ${fmtUsd(all.usdB)}와 견주면 약 ${pct(lost / all.usdB)}` : '')}
      ${gw.length ? `<p class="sp-gw">계약에 적힌 전력: ${gw.map((r) => `${esc(A.shortName(A.byId.get(r.from)))} ${r.upTo ? '최대 ' : ''}${fmtGW(r.gw)}`).join(' · ')}</p>` : ''}
      ${hidden.length && lost ? `<p class="dm-more">${esc(hidden.map((r) => A.shortName(A.byId.get(r.from))).join('·'))} 계약은 금액이 비공개라 비중에 들어가지 않았어요.</p>` : ''}
      ${cut.map((r) => {
        const seller = A.shortName(A.byId.get(r.from));
        const srcs = [r.source, ...(r.more || [])].filter(Boolean);
        return `
        <section class="section">
          <h3 class="section__title">${esc(seller)} · ${esc(r.label)}</h3>
          <dl class="sp-facts">
            <dt>사는 쪽 (${esc(name)})</dt><dd>${RUNS[r.runs] || ''}. ${esc(r.detail)}</dd>
            <dt>파는 쪽 (${esc(seller)})</dt><dd>${r.seller ? `이 계약이 ${r.seller.est ? '최대 ' : ''}<b class="${r.seller.est ? 'sp-share is-est' : ''}">${pct(r.seller.share)}</b>를 차지해요. ${esc(r.seller.what)}${r.seller.est ? '. 회사가 밝힌 값이 아니라 직접 나눈 값이에요.' : ' 기준이에요.'}` : '이 고객에게 얼마나 기대는지는 공개되지 않았어요.'}</dd>
            ${r.term ? `<dt>기간</dt><dd>${esc(r.term)}</dd>` : ''}
            <dt>끊을 수 있나요</dt><dd>${r.cancel ? esc(r.cancel) : '해지 조건은 공개되지 않았어요.'}</dd>
          </dl>
          ${sourcesHTML(srcs)}
        </section>`;
      }).join('')}
      <div class="dc-companies">${companyBtn(state.buyer, '사는 쪽')}${cut.map((r) => companyBtn(r.from, '파는 쪽')).join('')}</div>`;
  }

  // ───────── Site ─────────
  function renderSites() {
    const esc = A.esc;
    const q = state.query;
    const all = sitesOfKind(state.siteKind).filter((s) => !q || [s.name, s.alt, s.meta].some((t) => (t || '').toLowerCase().includes(q))).sort((a, b) => b.mw - a.mw);
    const list = state.showAllSites || q ? all : all.slice(0, 12);
    const max = Math.max(...all.map((s) => s.mw), 1);
    const conc = [...tracked()].filter(([, t]) => t.sites.length > 1).map(([id, t]) => ({ id, t, share: t.sites[0].nowMW / t.mw })).sort((a, b) => b.share - a.share).slice(0, 8);
    const kinds = { dc: '데이터센터', plant: '발전소', co: '전력 회사' };
    els.main.innerHTML = `
      <div class="card__head">
        <div>
          <h2 class="card__title">무엇이 멈추나요</h2>
          <p class="card__desc">${state.siteKind === 'plant' ? '숫자는 발전 규모예요' : '숫자는 지금 켜진 데이터센터 전력이에요 (대부분 위성 사진으로 추정)'}</p>
        </div>
        <div class="segmented" role="group" aria-label="종류">
          ${Object.entries(kinds).map(([k, v]) => `<button type="button" data-kind="${k}" aria-pressed="${state.siteKind === k}">${v}</button>`).join('')}
        </div>
      </div>
      <ul class="sp-deals sp-sites">
        ${list.map((s) => `
          <li>
            <button type="button" class="sp-deal sp-site${state.site === s.key ? ' is-cut' : ''}" data-site="${esc(s.key)}" aria-pressed="${state.site === s.key}">
              <span class="sp-deal__name">${esc(s.name)}<span class="sp-deal__type">${esc(s.meta)}</span></span>
              <span class="sp-site__who">${s.companies.slice(0, 4).map((id) => A.logoHTML(A.byId.get(id))).join('')}</span>
              <span class="sp-deal__amt">${s.mw ? fmtMW(s.mw) : '비공개'}</span>
              <span class="sp-deal__track" aria-hidden="true"><span style="width:${Math.max(1, (s.mw / max) * 100).toFixed(1)}%"></span></span>
            </button>
          </li>`).join('') || '<li><p class="empty">조건에 맞는 곳이 없어요.</p></li>'}
      </ul>
      ${all.length > list.length ? `<button type="button" class="link-btn" data-more>나머지 ${all.length - list.length}곳 더 보기</button>` : ''}
      ${state.siteKind === 'dc' && conc.length ? `
        <h3 class="sp-subtitle">한 곳에 가장 많이 몰린 기업</h3>
        <ul class="sp-conc">${conc.map(({ id, t, share }) => `
          <li><button type="button" data-site="dc:${esc(t.sites[0].id)}">
            ${A.logoHTML(A.byId.get(id))}<span class="sp-conc__name">${esc(A.shortName(A.byId.get(id)))}</span>
            <span class="sp-conc__site">${esc(t.sites[0].nameKo || t.sites[0].name)}</span>
            <b>${pct(share)}</b>
          </button></li>`).join('')}</ul>
        <p class="dm-more">지금 켜진 데이터센터가 두 곳 이상 확인된 기업만 견줬어요.</p>` : ''}`;
  }

  // Companies hit when these data centers stop: share of each one's tracked running power.
  function siteImpact(dcs) {
    const lost = new Map();
    for (const d of dcs) for (const id of companiesOfDc(d)) lost.set(id, (lost.get(id) || 0) + (d.nowMW || 0));
    return [...lost].filter(([, mw]) => mw).map(([id, mw]) => {
      const { mw: total } = tracked().get(id);
      const likely = likelyMW(id);
      // Every confirmed site is in the outage: "100%" would only say how little is confirmed.
      return { id, mw, total, share: mw / total, onlyHere: mw >= total, wide: likely ? mw / (total + likely) : null };
    }).sort((a, b) => Number(a.onlyHere) - Number(b.onlyHere) || b.share - a.share || b.mw - a.mw);
  }

  function renderSiteSide() {
    const esc = A.esc;
    if (!state.site) {
      els.side.innerHTML = '<h2 class="sp-side__title">한 곳이 멈추면</h2><p class="sp-side__what">왼쪽에서 데이터센터나 발전소를 눌러 보세요. 어느 기업의 AI가 얼마나 멈추는지 계산해요.</p>';
      return;
    }
    const [kind, id] = state.site.split(':');
    const plant = kind === 'plant' ? PLANTS.find((p) => p.id === id) : null;
    const util = kind === 'co' ? POWER_COS.find((c) => c.id === id) : null;
    const dcs = plant ? plant.datacenters.map((x) => dcById.get(x)).filter(Boolean) : util ? dcsOfUtility(util) : [dcById.get(id)].filter(Boolean);
    const thing = plant || util || dcs[0];
    if (!thing) return;
    const name = thing.nameKo || thing.name;
    const mw = dcs.reduce((s, d) => s + (d.nowMW || 0), 0);
    const impact = siteImpact(dcs);
    const likely = [...new Set(dcs.flatMap(likelyOfDc))].filter((x) => !impact.some((i) => i.id === x));
    const planned = dcs.reduce((s, d) => s + Math.max(0, (d.maxMW || 0) - (d.nowMW || 0)), 0);
    const gridOnly = plant && !dcs.length;
    const plantsHere = kind === 'dc' ? PLANTS.filter((p) => p.datacenters.includes(id)) : [];
    const mapHash = plant ? `#plant/${plant.id}` : util ? `#power/${util.id}` : `#dc/${id}`;
    const sources = plant ? plant.sources : util ? [] : thing.sources || [];
    els.side.innerHTML = `
      <h2 class="sp-side__title">${esc(name)}${josa(name.replace(/\s*\(.*\)$/, ''), '이', '가')} 멈추면</h2>
      ${gridOnly
        ? `${headline('바로 꺼지는 곳은 없어요', '특정 데이터센터에 잇지 않고 전력망으로 보내는 전기예요.')}
           <p class="sp-when">전력망의 다른 발전소가 채워 줘서 데이터센터는 계속 돌아요. 대신 전기를 사기로 한 기업은 다른 전기를 더 비싸게 사야 할 수 있어요.</p>
           ${plant.buyers.length ? `<section class="section"><h3 class="section__title">전기를 사기로 한 기업</h3><div class="dc-companies">${plant.buyers.filter((x) => A.byId.has(x)).map((x) => companyBtn(x)).join('')}</div></section>` : ''}`
        : `${headline(mw ? `<span class="is-est">약 ${fmtMW(mw)}</span>` : '아직 켜지지 않았어요', mw ? `지금 켜진 데이터센터 전력이 멈춰요${dcs.length > 1 ? ` (${dcs.length}곳)` : ''}` : '지금 멈출 몫은 없고, 앞으로 켜질 몫이 늦어져요.', planned ? `앞으로 늘릴 예정이던 약 ${fmtMW(planned)}도 함께 늦어질 수 있어요` : '')}
          ${impact.length ? `
            <section class="section">
              <h3 class="section__title">기업별로 멈추는 몫</h3>
              <ul class="sp-impact">${impact.map((i) => `
                <li>
                  <span class="sp-impact__name">${esc(A.shortName(A.byId.get(i.id)))}</span>
                  ${i.onlyHere
                    ? `<span class="sp-impact__val is-unknown">${i.wide ? `약 −${pct(i.wide)}` : '비율 모름'}</span>
                       ${i.wide ? lossBar(i.wide, true) : ''}
                       <span class="sp-impact__why">켜진 것이 확인된 곳은 여기뿐이에요 (${fmtMW(i.mw)}). ${i.wide ? '쓰는 것으로 보이는 곳까지 넣어 견준 비율이에요.' : '다른 곳을 쓰는지 확인되지 않아 비율을 내지 않았어요.'}</span>`
                    : `<span class="sp-impact__val is-est">−${pct(i.share)}</span>
                       ${lossBar(i.share, true)}
                       <span class="sp-impact__why">이 지도에서 확인된 켜진 전력 ${fmtMW(i.total)} 가운데 ${fmtMW(i.mw)}</span>`}
                </li>`).join('')}</ul>
              ${likely.length ? `<p class="dm-more">쓰는 것으로 보이지만 확인되지 않은 기업: ${esc(likely.map((x) => A.shortName(A.byId.get(x))).join(', '))} (계산에서 뺐어요)</p>` : ''}
            </section>` : likely.length ? `<p class="dm-more">쓰는 것으로 보이지만 확인되지 않은 기업: ${esc(likely.map((x) => A.shortName(A.byId.get(x))).join(', '))}</p>` : ''}
          <p class="sp-when">${kind === 'dc' ? '데이터센터가 멈추면 지금 쓰는 AI가 바로 줄어요. 다른 곳에 남는 자리가 있으면 일부는 옮길 수 있어요.' : '예비 전원이나 전력망의 다른 전기로 버틸 수 있어서 실제로는 이보다 작을 수 있어요. 예비 전원 규모는 대부분 공개되지 않아요.'}</p>
          ${kind !== 'dc' && dcs.length ? `<section class="section"><h3 class="section__title">전기를 받는 데이터센터 · ${dcs.length}</h3><ul class="sp-list">${dcs.map((d) => `<li><button type="button" class="pw-link" data-site="dc:${esc(d.id)}">${esc(d.nameKo || d.name)}</button> <span>${d.nowMW ? fmtMW(d.nowMW) : '가동 전'}</span></li>`).join('')}</ul></section>` : ''}
          ${kind === 'dc' && (thing.energy || plantsHere.length) ? `<section class="section"><h3 class="section__title">이곳이 기대는 전기</h3><p class="dm-more">${plantsHere.length ? `전용 발전소: ${plantsHere.map((p) => `<button type="button" class="pw-link" data-site="plant:${esc(p.id)}">${esc(p.nameKo || p.name)}</button>`).join(', ')}` : ''}${plantsHere.length && thing.energy ? '<br>' : ''}${thing.energy ? `전력 회사: ${esc(thing.energy)}` : ''}</p></section>` : ''}`}
      <p><a class="link-btn" href="${mapHash}">지도에서 보기 →</a></p>
      ${sources.length ? `<section class="section"><h3 class="section__title">근거 자료 · ${sources.length}</h3>${sourcesHTML(sources)}</section>` : ''}`;
  }

  // ───────── Lists below ─────────
  const eventItem = (e) => `
    <li>
      <span class="sp-event__date">${fmtDay(e.date)}</span>
      <div>
        <strong>${A.esc(e.title)}</strong>
        <p>${A.esc(e.text)}</p>
        <p class="sp-event__links">${e.nodes.filter((id) => !nodeById.get(id).end).map((id) => `<button type="button" class="pw-link" data-jump="${id}">${A.esc(nodeById.get(id).name)} 보기</button>`).join('')}${e.rule ? `<a class="pw-link" href="#rule/${e.rule}">${e.rule === 'US' ? '미국' : '중국'} 규제 보기</a>` : ''}${e.sources.map((s) => `<a href="${A.esc(s.url)}" target="_blank" rel="noopener noreferrer">${A.esc(s.title)} ↗</a>`).join('')}</p>
      </div>
    </li>`;

  function renderDeadlines() {
    const today = new Date().toISOString().slice(0, 10);
    const list = DEADLINES.filter((e) => e.date >= today).sort((a, b) => (a.date < b.date ? -1 : 1));
    els.deadlines.hidden = !list.length;
    els.deadlines.innerHTML = `
      <h2 class="card__title">앞으로 상황이 바뀔 수 있는 날짜</h2>
      <p class="card__desc">법이나 정부 발표로 날짜가 정해진 것만 적었어요</p>
      <ul class="sp-events">${list.map(eventItem).join('')}</ul>`;
  }

  function renderEvents() {
    els.events.innerHTML = `
      <h2 class="card__title">실제로 막혔던 일</h2>
      <p class="card__desc">계산값과 견줘 볼 수 있는 실제 사례예요</p>
      <ul class="sp-events">${[...EVENTS].sort((a, b) => (a.date < b.date ? 1 : -1)).map(eventItem).join('')}</ul>`;
  }

  function renderTable() {
    const rows = NODES.filter((n) => !n.end).map((n) => ({ n, top: topHolder(n) })).sort((a, b) => (b.top ? b.top.share : -1) - (a.top ? a.top.share : -1));
    els.table.innerHTML = `
      <h2 class="card__title">한 곳에 가장 많이 몰린 순서</h2>
      <p class="card__desc">비중이 클수록 그곳이 막혔을 때 피할 길이 적어요</p>
      <div class="table-wrap"><table class="board-table sp-table">
        <thead><tr><th>재료·부품</th><th>가장 많이 쥔 곳</th><th class="num">비중</th><th>지금</th></tr></thead>
        <tbody>${rows.map(({ n, top }) => `
          <tr>
            <td><button type="button" class="pw-link" data-jump="${n.id}">${A.esc(n.name)}</button></td>
            <td>${top ? `${flag(top.cc)} ${A.esc(top.name)}` : '<span class="muted-link">자료 없음</span>'}</td>
            <td class="num">${top ? shareHTML(top) : '–'}</td>
            <td>${n.now ? `<span class="sp-now sp-now--${n.now.level}">${NOW_LABEL[n.now.level]}</span>` : ''}</td>
          </tr>`).join('')}</tbody>
      </table></div>`;
  }

  // ───────── Render & events ─────────
  function render() {
    for (const b of els.modes.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
    if (state.mode === 'material') {
      renderFlow();
      renderMaterialSide();
    } else if (state.mode === 'contract') {
      renderDeals();
      renderDealSide();
    } else {
      renderSites();
      renderSiteSide();
    }
  }

  function selectNode(id) {
    const n = nodeById.get(id);
    if (!n || n.end) return;
    state.mode = 'material';
    state.node = id;
    // Start from the largest holder with a known share.
    const top = topHolder(n);
    state.holder = top ? n.holders.indexOf(top) : 'all';
  }

  function selectBuyer(id, sellers = []) {
    state.mode = 'contract';
    state.buyer = id;
    state.cutDeals = new Set(dealsOf(id).filter((r) => sellers.includes(r.from)).map(dealKey));
  }

  function selectSite(key) {
    state.mode = 'site';
    state.site = key;
    state.siteKind = key.split(':')[0];
  }

  function apply(go) {
    if (go.mode === 'material') {
      selectNode(go.node);
      if (go.holder != null) state.holder = go.holder;
      state.cut = 1;
    } else if (go.mode === 'contract') selectBuyer(go.buyer, go.cut);
    else selectSite(go.site);
    render();
  }

  // On a narrow screen the result sits below the list: bring it into view after a choice.
  function revealSide() {
    if (els.side.getBoundingClientRect().top > innerHeight * 0.75) els.side.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // The list is redrawn after a choice; put keyboard focus back on the same row.
  function refocus(attr, value) {
    const el = [...els.main.querySelectorAll(`[data-${attr}]`)].find((b) => b.dataset[attr] === value);
    if (el) el.focus({ preventScroll: true });
  }

  function bind() {
    els.root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-preset], [data-mode], [data-node], [data-holder], [data-cut], [data-buyer], [data-deal], [data-site], [data-kind], [data-jump], [data-open], [data-more]');
      if (!t) return;
      const d = t.dataset;
      if (d.open) return void A.openCompany(d.open);
      if (d.preset) {
        apply(PRESETS[Number(d.preset)].go);
        els.modes.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (d.mode) {
        state.mode = d.mode;
        render();
      } else if (d.jump) {
        selectNode(d.jump);
        render();
        els.modes.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (d.node) {
        selectNode(d.node);
        syncFlow();
        renderMaterialSide();
        revealSide();
      } else if (d.holder) {
        state.holder = d.holder === 'all' ? 'all' : Number(d.holder);
        syncFlow();
        renderMaterialSide();
      } else if (d.cut) {
        state.cut = Number(d.cut);
        syncFlow();
        renderMaterialSide();
      } else if (d.buyer) {
        selectBuyer(d.buyer);
        render();
      } else if (d.deal) {
        if (!state.cutDeals.delete(d.deal)) state.cutDeals.add(d.deal);
        render();
        refocus('deal', d.deal);
        if (state.cutDeals.size) revealSide();
      } else if (d.site) {
        selectSite(d.site);
        render();
        refocus('site', d.site);
        revealSide();
      } else if (d.kind) {
        state.siteKind = d.kind;
        state.showAllSites = false;
        render();
      } else if (d.more != null) {
        state.showAllSites = true;
        renderSites();
      }
    });
    resizeObs = new ResizeObserver(() => {
      if (!els.root.hidden && state.mode === 'material') drawLines(propagate(state.node, currentLoss()));
    });
    resizeObs.observe(els.main);
  }

  // ───────── Public API (used by app.js) ─────────
  window.AIMapSupply = {
    show() {
      if (!els) {
        A = window.AIMap;
        els = { root: document.getElementById('supply') };
        renderShell();
        bind();
      }
      els.root.hidden = false;
      render();
    },
    hide() {
      if (els) els.root.hidden = true;
    },
    // From links elsewhere: #supply/node/<id>, #supply/deal/<company>, #supply/dc|plant|co/<id>.
    focus(kind, id) {
      if (kind === 'node' && nodeById.has(id)) selectNode(id);
      else if (kind === 'deal' && dealsOf(id).length) selectBuyer(id, [dealsOf(id)[0].from]);
      else if (['dc', 'plant', 'co'].includes(kind)) selectSite(`${kind}:${id}`);
      render();
      els.root.scrollTop = 0;
    },
    hasDeals: (id) => (window.AI_RELATIONS || []).some((r) => r.to === id && (r.usdB || r.gw)),
    setQuery(q) {
      state.query = q;
      if (!els || els.root.hidden) return;
      if (state.mode === 'material') syncFlow();
      else if (state.mode === 'contract') renderDeals();
      else renderSites();
    },
  };
})();
