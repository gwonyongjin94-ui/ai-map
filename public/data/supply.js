// AI 공급망: 원자재 → 소재·장비 → 칩 → 전력 설비 → 데이터센터 (#supply 화면과 지도의 '원자재' 표시)
//
// 원칙: 확인된 수치만 적는다. 업계 추정이나 보도끼리 어긋나는 수치는 est: true → 화면에서 흐리게 나온다.
//       비중을 모르면 share를 비워 둔다 → 계산하지 않고 '크기를 몰라요'로 나온다. 짐작으로 채우지 말 것.
//
// 단계(nodes) 칸
// stage:   AI_SUPPLY_STAGES의 id
// holders: 누가 쥐고 있나 [{ name, cc: 국가코드, company: 지도에 있는 기업 id, share: 0~1, lo·hi: 범위, est, note }]
// of:      share가 무엇 중의 비율인지 (holder마다 기준이 다르면 holder 안에 of를 따로 적는다)
// hits:    'new' 새로 짓는 몫부터 줄어듦 (이미 켜진 AI는 계속 돎) | 'now' 지금 돌아가는 것도 멈출 수 있음
// buffer:  버틸 수 있는 시간 · alt: 대신할 곳 · now: { level: 'cut' 일부 끊김 | 'tight' 빠듯함 | 'ok', text }
// sites:   지도에 찍을 대표 산지·공장 [{ name, cc, lat, lng, what }] (위치는 근사치)
//
// 연결(links) 칸
// need: 'must' 없으면 만들 수 없음 → 모자란 비율이 그대로 넘어간다 (여러 개면 가장 부족한 것이 결정)
//       'part' 일부에만 쓰이거나 양이 공개되지 않음 → '영향 있음, 크기 모름'으로만 표시
window.AI_SUPPLY_AS_OF = '2026년 12월 28일';

window.AI_SUPPLY_STAGES = [
  { id: 'raw', label: '원자재' },
  { id: 'material', label: '소재·장비' },
  { id: 'chip', label: '칩·부품' },
  { id: 'system', label: 'AI 장비·전력 설비' },
  { id: 'use', label: '데이터센터' },
];

(() => {
  const USGS_CHINA = { title: "China's critical minerals (USGS 2026 통계 정리, Meltvalue)", url: 'https://meltvalue.com/china-critical-minerals' };
  const WF6_JP = { title: 'China–Japan tungsten and the chip supply (Sinolytics)', url: 'https://sinolytics.de/global-business-news/blog/geopolitics/china-japan-tungsten-chip-supply/' };
  const WF6_KR = { title: 'China tungsten curbs disrupt WF6 supplies (Digital Today)', url: 'https://www.digitaltoday.co.kr/en/view/76112/china-tungsten-curbs-disrupt-wf6-supplies-raising-risks-for-hbm-and-ai-chip-output' };
  const HELIUM_TOMS = { title: 'Qatar helium shutdown puts chip supply chain on a two-week clock (Tom’s Hardware)', url: 'https://www.tomshardware.com/tech-industry/qatar-helium-shutdown-puts-chip-supply-chain-on-a-two-week-clock' };
  const HELIUM_FORTUNE = { title: 'Iran war, helium shortage and the AI boom (Fortune, 2026-03-21)', url: 'https://fortune.com/2026/03/21/iran-war-helium-shortage-qatar-chip-supply-chains-ai-boom/' };
  const YTTRIUM = { title: 'Rare earth shortages worsen for US aerospace, chips (Reuters, 2026-02-26)', url: 'https://www.kitco.com/news/off-the-wire/2026-02-26/rare-earth-shortages-worsen-us-aerospace-chips-despite-trade-truce' };
  const RARE_PAUSE = { title: 'China extends suspension of rare earth controls until Jan 10 (The News, 2026-11-10)', url: 'https://www.thenews.com.pk/latest/1423059-china-extends-suspension-of-new-rare-earth-controls-until-january-easing-global-supply-fears' };
  const GAGE_PAUSE = { title: 'China extends pause on US minerals ban to January 2027 (S&P Global, 2026-11-24)', url: 'https://www.spglobal.com/energy/en/news-research/latest-news/metals/112426-china-extends-pause-on-us-minerals-ban-to-january-2027' };
  const QUARTZ_TI = { title: 'Hurricane Helene disrupts the world’s most critical quartz mine (TechInsights)', url: 'https://www.techinsights.com/blog/hurricane-helene-disrupts-access-worlds-most-critical-quartz-mine' };
  const QUARTZ_KV = { title: 'Semiconductors’ reliance on North Carolina (Konvoy, 2026-07-24)', url: 'https://www.konvoy.vc/newsletters/semiconductors-reliance-on-north-carolina' };
  const INP_TOMS = { title: 'Inside the indium phosphide squeeze (Tom’s Hardware, 2026-11-26)', url: 'https://www.tomshardware.com/tech-industry/photonics/inside-the-indium-phosphide-squeeze-and-the-optical-boom-inp-remains-tightly-constrained-as-the-demand-from-ai-puts-the-entire-supply-chain-under-pressure' };
  const INP_REUTERS = { title: 'China’s control over indium phosphide exports threatens AI data centres (Reuters, 2026-06-11)', url: 'https://www.kitco.com/news/off-the-wire/2026-06-11/chinas-control-over-indium-phosphide-exports-threatens-ai-data-centre' };
  const ABF = { title: 'The state of ABF substrates in 2026 (Tom’s Hardware, 2026-09-10)', url: 'https://www.tomshardware.com/tech-industry/semiconductors/the-state-of-abf-substrates-in-data-center-silicon-in-2026-solving-the-supply-crunch-and-material-wall-beneath-every-ai-accelerator' };
  const TGLASS = { title: 'Nittobo’s Fukushima plant is tripling capacity (Tom’s Hardware, 2026-03-09)', url: 'https://www.tomshardware.com/tech-industry/shortages-of-crucial-chip-packaging-material-threatens-ai-accelerator-supply-chains-nittobos-fukushima-plant-is-tripling-capacity-but-itll-take-years-before-market' };
  const ASML_RTE = { title: 'ASML lifts 2026 forecast (Reuters/RTÉ, 2026-04-15)', url: 'https://rte.ie/news/business/2026/0415/1568288-asml-lifts-2026-forecast/' };
  const RESIST = { title: 'Japan’s materials grip strengthens in 2-nanometre era (Digital Today)', url: 'https://www.digitaltoday.co.kr/en/view/34628/japans-materials-grip-strengthens-in-2-nanometre-era' };
  const FOUNDRY = { title: 'TSMC share of foundry market hits record 74% in Q3 (Focus Taiwan, 2026-12-12)', url: 'https://focustaiwan.tw/business/202612120011' };
  const TSMC_90 = { title: 'TSMC exceeds 90% for the most advanced semiconductors (Taiwan News)', url: 'https://www.taiwannews.com.tw/en/news/6486645' };
  const COWOS_NV = { title: 'NVIDIA의 TSMC CoWoS 비중 53.4% → 45.6% (TechNews 대만, 2026-11-27)', url: 'https://finance.technews.tw/2026/11/27/nvidias-share-of-tsmcs-cowos-capacity-is-set-to-decrease/' };
  const COWOS_GAP = { title: 'TSMC CoWoS supply-demand gap narrowing from 20% to 10% (TrendForce, 2026-06-15)', url: 'https://www.trendforce.com/news/2026/06/15/news-tsmc-cowos-supply-demand-gap-reportedly-seen-narrowing-from-20-to-10-by-end-2026-as-capacity-expands' };
  const HBM = { title: 'HBM share Q3 2026 (Counterpoint, 2026-12-11)', url: 'https://counterpointresearch.com/cn/insights/hbm-share-q3-2026' };
  const MICRON = { title: 'Micron FQ1 2027 results (StorageNewsletter, 2026-12-18)', url: 'https://www.storagenewsletter.com/2026/12/18/micron-technology-fiscal-1q27-financial-results/' };
  const TURBINE_OP = { title: 'The gas turbine shortage just became AI’s biggest constraint (OilPrice, 2026-08-22)', url: 'https://oilprice.com/Energy/Energy-General/The-Gas-Turbine-Shortage-Just-Became-AIs-Biggest-Constraint.html' };
  const TURBINE_TM = { title: 'Gas turbine industry outlook (Turbomachinery, 2026-12-24)', url: 'https://www.turbomachinerymag.com/view/gas-turbine-industry-outlook-manufacturers-race-to-expand-as-ai-data-centers-drive-orders' };
  const XFMR_WM = { title: 'US ban on Chinese grid equipment to worsen transformer shortage (Wood Mackenzie, 2026-08-31)', url: 'https://www.woodmac.com/es/press-releases/us-executive-order-banning-chinese-bulk-power-equipment-set-to-worsen-critical-transformer-shortage/' };
  const XFMR_PV = { title: 'US transformer lead times extend to four years (pv magazine, 2026-05-11)', url: 'https://pv-magazine-usa.com/2026/05/11/u-s-transformer-market-faces-severe-supply-constraints-as-lead-times-extend-to-four-years/' };
  const URANIUM = { title: 'Kremlin still key for US atomic power (Bloomberg, 2026-07-30)', url: 'https://www.energyconnects.com/news/utilities/2026/july/kremlin-still-key-for-us-atomic-power-despite-looming-import-ban/' };
  const COPPER_USGS = { title: 'Copper production by country, 2025 (USGS 통계 정리, Meltvalue)', url: 'https://meltvalue.com/copper-production-by-country' };
  const COPPER_TOMS = { title: 'AI data center buildout pushes copper toward shortages (Tom’s Hardware)', url: 'https://www.tomshardware.com/tech-industry/ai-data-center-buildout-pushes-copper-toward-shortages-analysts-warn' };
  const H20 = { title: 'NVIDIA first quarter fiscal 2026 results (NVIDIA)', url: 'https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-first-quarter-fiscal-2026' };
  const ECMA_PBS = { title: 'Trump says he won’t sign AI chips export control bill (PBS/AP, 2026-12-27)', url: 'https://www.pbs.org/newshour/politics/trump-says-he-wont-sign-ai-chips-export-control-bill-but-it-can-become-law-without-him' };
  const ECMA_ABC = { title: 'Trump to let chip export control bill become law (ABC News, 2026-12-27)', url: 'https://abcnews.com/Politics/trump-sign-chip-export-control-bill-become-law/story?id=139199507' };
  const ECMA_LAW = { title: 'Congress Codifies AI Chip Export Controls (Eversheds Sutherland, 2026-12-28)', url: 'https://www.legal500.com/intelligence/global/government-public-sector/congress-codifies-ai-chip-export-controls-what-the-export-controls-modernization-act-of-2026-means-for-chip-exporters-data-centers-and-their-customers' };
  const BIS_STB = { title: 'BIS Issues Rule Restricting Remote Access to Advanced AI Chips (Simpson Thacher, 2026-11-20)', url: 'https://www.stblaw.com/bis-issues-rule-restrictingremote-access-to-advanced-ai-chips/' };
  const ABILENE = { title: 'Oracle and OpenAI scrap planned 600MW Abilene expansion (Tom’s Hardware)', url: 'https://www.tomshardware.com/tech-industry/oracle-and-openai-scrap-planned-600mw-abilene-expansion' };
  const JUPITER_TC = { title: 'Oracle sends force majeure notice on New Mexico Stargate data center (TechCrunch, 2026-09-24)', url: 'https://techcrunch.com/2026/09/24/oracle-sends-force-majeure-notice-on-its-new-mexico-stargate-data-center/' };
  const JUPITER_ABQ = { title: 'Oracle invokes force majeure on Project Jupiter (Albuquerque Journal)', url: 'https://www.abqjournal.com/business/oracle-invokes-force-majeure-on-project-jupiter-but-says-data-center-still-on-track/3127907' };

  window.AI_SUPPLY_NODES = [
    // ───── 원자재 ─────
    {
      id: 'helium', stage: 'raw', name: '헬륨', of: '세계 공급', hits: 'new',
      what: '칩을 만들 때 웨이퍼를 식히고 장비 안을 깨끗하게 하는 기체. 공기에서 쉽게 얻을 수 없어 천연가스에서 뽑는다.',
      holders: [{ name: '카타르', cc: 'QA', share: 0.33, lo: 0.3, hi: 0.33, note: '라스라판 한 곳에서 나온다' }],
      buffer: '삼성전자·SK하이닉스 재고는 넉 달에서 여섯 달치로 보도됐다.',
      alt: '미국·알제리 등 다른 산지와 재활용 설비. 삼성전자는 쓴 헬륨을 다시 쓰는 설비를 들였다고 보도됐다.',
      now: { level: 'cut', text: '2026년 2월 28일 이란의 공격으로 라스라판이 멈췄고 3월 4일 공급 불가항력이 선언됐다. 6월에 일부가 다시 돌기 시작했다는 보도가 있지만, 헬륨 생산이 얼마나 돌아왔는지는 확인하지 못했다.' },
      sites: [{ name: '라스라판', cc: 'QA', lat: 25.91, lng: 51.55, what: '세계 헬륨의 약 3분의 1' }],
      sources: [HELIUM_TOMS, HELIUM_FORTUNE],
    },
    {
      id: 'tungsten', stage: 'raw', name: '텅스텐', of: '세계 광산 생산 (2025년)', hits: 'new',
      what: '칩 속 층과 층을 잇는 배선에 쓰는 금속. 육불화텅스텐(WF6)이라는 가스로 바꿔 쓴다.',
      holders: [{ name: '중국', cc: 'CN', share: 0.788 }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '새 WF6 공급사는 칩 회사 검증에 18~24개월이 걸린다.',
      now: { level: 'cut', text: '중국이 2026년 1월부터 일본으로 가는 텅스텐을 막았다.' },
      sites: [{ name: '간저우 (장시성)', cc: 'CN', lat: 25.83, lng: 114.93, what: '중국의 대표 텅스텐 산지' }],
      sources: [USGS_CHINA, WF6_JP, { title: 'China’s tungsten controls expose a semiconductor chokepoint (Payne Institute)', url: 'https://payneinstitute.mines.edu/chinas-tungsten-controls-expose-a-semiconductor-chokepoint/' }],
    },
    {
      id: 'quartz', stage: 'raw', name: '초고순도 석영', of: '반도체용 고순도 석영', hits: 'new',
      what: '실리콘을 녹이는 도가니의 재료. 조금만 불순물이 섞여도 웨이퍼를 못 쓴다.',
      holders: [{ name: '미국 스프루스파인', cc: 'US', share: 0.8, lo: 0.7, hi: 0.9, est: true, note: '한 마을의 광산 두 곳. 비중은 70~90%로 추정마다 다르다' }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '같은 순도의 대체 산지는 알려진 곳이 없다는 평가가 있다.',
      now: { level: 'ok', text: '지금 막혔다는 보도는 찾지 못했다. 2024년 9월에는 허리케인으로 두 회사가 광산 문을 닫은 적이 있다.' },
      sites: [{ name: '스프루스파인 (노스캐롤라이나)', cc: 'US', lat: 35.91, lng: -82.06, what: '반도체용 고순도 석영 70~90% (추정)' }],
      sources: [QUARTZ_KV, QUARTZ_TI],
    },
    {
      id: 'rare', stage: 'raw', name: '희토류 (이트륨 등)', of: '세계 광산 생산 (2025년)', hits: 'new',
      what: '이트륨은 칩 장비 안쪽과 엔진·터빈 날개를 보호하는 코팅에, 다른 희토류는 모터 자석에 쓴다.',
      holders: [{ name: '중국', cc: 'CN', share: 0.69, note: '이트륨만 보면 거의 전부 중국에서 나온다' }],
      buffer: '2026년 2월 북미 코팅 회사 두 곳이 재료가 없어 잠시 생산을 멈췄다.',
      alt: '이트륨은 중국 밖 생산이 거의 없다.',
      now: { level: 'tight', text: '2025년 4월에 시작한 희토류 7종 수출 허가제는 그대로다. 10월에 더한 규제는 2027년 1월 10일까지 멈춰 있다.' },
      sites: [{ name: '바이윈어보 (내몽골)', cc: 'CN', lat: 41.78, lng: 109.97, what: '중국의 대표 희토류 광산' }],
      sources: [USGS_CHINA, YTTRIUM, RARE_PAUSE],
    },
    {
      id: 'indium', stage: 'raw', name: '인듐', of: '세계 정련 생산 (2025년)', hits: 'new',
      what: '데이터센터 서버끼리 빛으로 신호를 주고받는 레이저(인화인듐 칩)의 재료.',
      holders: [{ name: '중국', cc: 'CN', share: 0.69, lo: 0.69, hi: 0.7 }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '한국·일본 등에서도 정련하지만 양이 적다.',
      now: { level: 'tight', text: '인화인듐은 중국 정부의 수출 허가를 받아야 나갈 수 있다.' },
      sources: [USGS_CHINA, INP_REUTERS],
    },
    {
      id: 'gallium', stage: 'raw', name: '갈륨·게르마늄', of: '세계 갈륨 생산 (2025년)', hits: 'new',
      what: '갈륨은 전력 반도체와 광통신 부품에, 게르마늄은 광섬유에 쓴다. AI 칩 자체의 재료는 아니다.',
      holders: [{ name: '중국', cc: 'CN', share: 0.99, note: '갈륨 기준. 게르마늄 비중은 공식 통계가 없다' }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '알루미늄·아연을 정련할 때 함께 나와서, 중국 밖에서 늘리려면 정련소부터 필요하다.',
      now: { level: 'tight', text: '중국의 미국행 수출 금지는 2027년 1월 27일까지 멈춰 있다. 그 뒤는 정해지지 않았다.' },
      sources: [USGS_CHINA, GAGE_PAUSE],
    },
    {
      id: 'copper', stage: 'raw', name: '구리', of: '세계 광산 생산 (2025년)', hits: 'new',
      what: '변압기·전선·냉각 설비에 들어간다. 데이터센터 한 곳을 짓는 데 가장 많이 쓰는 금속 가운데 하나다.',
      holders: [
        { name: '칠레 (광산)', cc: 'CL', share: 0.23 },
        { name: '중국 (제련)', cc: 'CN', share: 0.48, of: '세계 구리 제련 (2025년)', note: '광산이 아니라 구리를 뽑아내는 제련 단계의 비중' },
      ],
      buffer: '거래소 재고가 있어 며칠 만에 멈추지는 않는다. 대신 값이 먼저 오른다.',
      alt: '여러 나라에서 나오고 재활용도 많이 한다. 일부는 알루미늄으로 바꿀 수 있다.',
      now: { level: 'tight', text: '2025년에 약 30만 4,000톤이 모자랐던 것으로 추정됐고, 2035년에는 수요의 70%만 채울 수 있다는 전망이 있다.' },
      sites: [{ name: '에스콘디다', cc: 'CL', lat: -24.27, lng: -69.07, what: '세계 최대 구리 광산' }],
      sources: [COPPER_USGS, COPPER_TOMS],
    },
    {
      id: 'uranium', stage: 'raw', name: '농축 우라늄', of: '미국 원전이 산 농축 물량 (2025년)', hits: 'now',
      what: '원전 연료. 마이크로소프트·메타·아마존·구글이 전기를 사기로 한 미국 원전에도 필요하다.',
      holders: [{ name: '러시아', cc: 'RU', share: 0.26, note: '미국이 산 물량 기준. 외국산을 모두 합치면 77%' }],
      buffer: '원전은 연료를 한 번 넣으면 보통 1년 반에서 2년을 돌린다.',
      alt: '유럽 농축 회사와 미국 안의 새 농축 시설.',
      now: { level: 'tight', text: '미국은 러시아산 수입을 법으로 막았고, 예외 허가도 2028년 1월이면 끝난다.' },
      sites: [{ name: '노보우랄스크', cc: 'RU', lat: 57.25, lng: 60.08, what: '러시아의 대표 우라늄 농축 시설' }],
      sources: [URANIUM],
    },

    // ───── 소재·장비 ─────
    {
      id: 'wf6', stage: 'material', name: '텅스텐 가스 (WF6)', of: '세계 생산', hits: 'new',
      what: '첨단 로직 칩·HBM·낸드의 배선을 채우는 가스.',
      holders: [{ name: '일본 (간토덴카·센트럴글라스)', cc: 'JP', share: 0.24, lo: 0.24, hi: 0.25 }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '한국·미국·중국 회사도 만들지만, 새 공급사 검증에 18~24개월이 걸린다.',
      now: { level: 'cut', text: '일본 두 회사가 2026년 7월 1일 생산을 멈췄다.' },
      sources: [WF6_JP, WF6_KR],
    },
    {
      id: 'wafer', stage: 'material', name: '실리콘 웨이퍼', of: '세계 생산', hits: 'new',
      what: '모든 칩의 바탕이 되는 둥근 실리콘 판.',
      holders: [{ name: '신에쓰·섬코 (일본)', cc: 'JP' }, { name: '글로벌웨이퍼스 (대만)', cc: 'TW' }, { name: '실트로닉 (독일)', cc: 'DE' }, { name: 'SK실트론 (한국)', cc: 'KR' }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '다섯 회사가 주로 나눠 만들어 한 곳이 멈춰도 일부는 옮길 수 있다. 회사별 비중은 믿을 만한 자료를 찾지 못했다.',
      now: { level: 'ok', text: '지금 막혔다는 보도는 찾지 못했다.' },
      sources: [{ title: 'Silicon wafer market leaders (Fortune Business Insights)', url: 'https://www.fortunebusinessinsights.com/markt-f-r-siliziumwafer-116434' }],
    },
    {
      id: 'euv', stage: 'material', name: 'EUV 노광장비', of: '세계 생산', hits: 'new',
      what: '첨단 칩의 회로를 그리는 기계. 한 대에 3억 달러까지 한다.',
      holders: [{ name: 'ASML', cc: 'NL', company: 'asml', share: 1, note: '만드는 곳이 이 회사뿐이다' }],
      buffer: '이미 설치된 장비는 계속 돈다. 새 공장을 늘리는 일부터 막힌다. 부품·정비까지 끊기면 기존 공장도 어려워진다.',
      alt: '없다.',
      now: { level: 'tight', text: '2026년 60대, 2027년 80대까지 만들 수 있다고 했다. 중국에는 팔지 못한다.' },
      sources: [ASML_RTE],
    },
    {
      id: 'resist', stage: 'material', name: 'EUV 감광액', of: '세계 판매 (2025년)', hits: 'new',
      what: '회로를 그릴 때 웨이퍼에 바르는 빛에 반응하는 액체.',
      holders: [{ name: '일본 (TOK·JSR·신에쓰)', cc: 'JP', share: 0.9, est: true, note: '시장조사 회사 추정' }],
      buffer: '오래 두면 변하는 재료라 많이 쌓아 두기 어렵다.',
      alt: '한국 회사들이 개발 중이지만 비중이 작다.',
      now: { level: 'ok', text: '지금 막혔다는 보도는 찾지 못했다.' },
      sources: [RESIST],
    },
    {
      id: 'tglass', stage: 'material', name: '유리섬유 천 (T-글라스)', of: '세계 공급', hits: 'new',
      what: '칩을 올리는 기판이 열에 휘지 않게 잡아 주는 얇은 유리 천.',
      holders: [{ name: '닛토보', cc: 'JP', share: 0.9, est: true, note: '약 90%로 보도됐다' }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '닛토보가 공장을 세 배로 늘리고 있지만 2027년 중반에야 나온다.',
      now: { level: 'tight', text: '2027년 전에는 부족이 풀리기 어렵다고 보도됐다.' },
      sites: [{ name: '닛토보 후쿠시마 공장', cc: 'JP', lat: 37.75, lng: 140.47, what: 'T-글라스 약 90%' }],
      sources: [TGLASS],
    },
    {
      id: 'abf', stage: 'material', name: '기판용 절연 필름 (ABF)', of: '세계 공급', hits: 'new',
      what: '칩 기판의 층 사이를 나누는 필름. 조미료로 유명한 아지노모토가 만든다.',
      holders: [{ name: '아지노모토', cc: 'JP', share: 0.95, est: true, note: '95% 이상으로 보도됐다' }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '세키스이화학이 조금 만든다. 아지노모토의 새 원료 공장은 2032년에야 돌기 시작한다.',
      now: { level: 'tight', text: '2026년 하반기 약 10%, 2027년 약 21%가 모자랄 것으로 전망됐다.' },
      sites: [{ name: '아지노모토 (가와사키)', cc: 'JP', lat: 35.53, lng: 139.72, what: 'ABF 필름 95% 이상' }],
      sources: [ABF],
    },
    {
      id: 'inp', stage: 'material', name: '인화인듐 웨이퍼', of: '세계 공급', hits: 'new',
      what: '빛을 내는 통신용 레이저 칩의 바탕. 실리콘으로는 대신할 수 없다.',
      holders: [
        { name: '스미토모전공·AXT', cc: 'JP', share: 0.8, est: true, note: '두 회사를 합친 값. AXT는 대부분 중국에서 만든다' },
        { name: 'JX금속', cc: 'JP', share: 0.1, est: true },
      ],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: '새 공장을 지어 돌리는 데 2~3년이 걸린다.',
      now: { level: 'tight', text: '6인치 웨이퍼 값이 250% 올라 5,000달러가 됐다. 레이저 회사 루멘텀은 물량이 다 팔렸다고 했다.' },
      sites: [
        { name: 'AXT 퉁메이 (베이징)', cc: 'CN', lat: 39.9, lng: 116.66, what: '인화인듐 웨이퍼, 수출 허가 필요' },
        { name: '스미토모전공 이타미', cc: 'JP', lat: 34.78, lng: 135.42, what: '인화인듐 웨이퍼' },
      ],
      sources: [INP_TOMS, INP_REUTERS],
    },

    // ───── 칩·부품 ─────
    {
      id: 'logic', stage: 'chip', name: '첨단 로직 칩', of: '세계 첨단 칩 위탁생산', hits: 'new',
      what: 'GPU·TPU의 계산을 맡는 칩. 설계는 엔비디아·구글이 해도 만드는 곳은 거의 TSMC다.',
      holders: [{ name: 'TSMC', cc: 'TW', company: 'tsmc', share: 0.9, est: true, note: '최첨단 칩 기준 90% 이상으로 보도됐다. 모든 위탁생산을 합치면 74% (2026년 3분기)' }],
      buffer: '만드는 데만 석 달 넘게 걸려서 끊기면 바로 다음 분기 물량부터 빈다.',
      alt: '삼성전자·인텔이 있지만, 설계를 새 공장에 맞춰 다시 해야 한다. 미국 애리조나 공장은 아직 일부만 돈다.',
      now: { level: 'tight', text: '2026년 3분기 위탁생산 점유율은 TSMC 74%, 삼성전자 5.4%, SMIC 5.1%다.' },
      sources: [FOUNDRY, TSMC_90],
    },
    {
      id: 'hbm', stage: 'chip', name: 'HBM 메모리', of: '세계 매출 (2026년 3분기)', hits: 'new',
      what: 'AI 칩 바로 옆에 붙는 아주 빠른 메모리.',
      holders: [
        { name: 'SK하이닉스', cc: 'KR', company: 'sk-hynix', share: 0.44 },
        { name: '삼성전자', cc: 'KR', company: 'samsung', share: 0.35 },
        { name: '마이크론', cc: 'US', company: 'micron', share: 0.21 },
      ],
      buffer: '물량이 미리 다 팔려서 여유분이 거의 없다.',
      alt: '세 회사뿐이다. 마이크론은 2027년 물량이 모두 팔렸다고 했다.',
      now: { level: 'tight', text: '세 회사 모두 만드는 대로 팔린다. 엔비디아 새 칩(베라 루빈)용 HBM4는 SK하이닉스가 60~70%를 맡을 것으로 추정된다.' },
      sources: [HBM, MICRON, { title: 'Nvidia locks in SK hynix for the AI memory race (TNW)', url: 'https://thenextweb.com/news/nvidia-locks-in-sk-hynix-for-the-ai-memory-race-as-the-chip-industrys-toughest-bottleneck-gets-its-own-multi-year-deal' }],
    },
    {
      id: 'cowos', stage: 'chip', name: '고급 패키징 (CoWoS)', of: '세계 생산', hits: 'new',
      what: 'GPU와 HBM을 한 판 위에 붙이는 공정.',
      holders: [{ name: 'TSMC', cc: 'TW', company: 'tsmc', note: '대부분을 맡지만 세계 비중을 밝힌 자료는 찾지 못했다' }],
      buffer: '주문이 밀려 있어 여유분이 없다.',
      alt: '인텔·앰코 등이 비슷한 공정을 늘리고 있다.',
      now: { level: 'tight', text: '2026년 중반 수요보다 약 20% 모자랐고, 연말에는 약 10%로 줄어들 것으로 전망됐다. 엔비디아가 2026년 물량의 53.4%를 쓴다.' },
      sources: [COWOS_NV, COWOS_GAP],
    },
    {
      id: 'substrate', stage: 'chip', name: '칩 기판', of: '세계 공급', hits: 'new',
      what: '칩과 메인보드 사이를 잇는 판. ABF 필름과 유리섬유 천으로 만든다.',
      holders: [{ name: '유니마이크론·이비덴·신코', cc: 'JP', share: 0.75, est: true, note: '세 회사를 합쳐 약 4분의 3으로 추정된다 (대만 1곳, 일본 2곳)' }],
      buffer: '공개된 재고 자료를 찾지 못했다.',
      alt: 'AT&S·난야·삼성전기 등.',
      now: { level: 'tight', text: '필름과 유리섬유 천이 모자라 함께 빠듯하다.' },
      sources: [ABF],
    },
    {
      id: 'optics', stage: 'chip', name: '광통신 부품', of: '세계 공급', hits: 'new',
      what: 'GPU 수만 개를 하나로 묶는 빛 통신 부품.',
      holders: [{ name: '루멘텀', cc: 'US' }, { name: '코히런트', cc: 'US' }],
      buffer: '루멘텀은 물량이 다 팔렸다고 했다.',
      alt: '가까운 거리는 구리선으로 이을 수 있지만 큰 묶음에는 빛 통신이 필요하다.',
      now: { level: 'tight', text: '엔비디아가 2026년 3월 두 회사에 20억 달러씩 투자해 물량을 확보했다. 회사별 비중은 확인하지 못했다.' },
      sources: [INP_TOMS, { title: 'InP shortage emerges as AI optical interconnect bottleneck (TrendForce, 2026-08-06)', url: 'https://www.trendforce.com/news/2026/08/06/news-inp-shortage-emerges-as-ai-optical-interconnect-bottleneck/' }],
    },

    // ───── AI 장비·전력 설비 ─────
    {
      id: 'accel', stage: 'system', name: 'AI 칩 (GPU·TPU)', of: 'TSMC 고급 패키징 배정 물량 (2026년)', hits: 'new',
      what: '로직 칩·HBM·기판을 붙여 완성한 AI 계산 장치.',
      holders: [
        { name: '엔비디아', cc: 'US', company: 'nvidia', share: 0.534, est: true, note: 'AI 칩 판매 비중이 아니라 패키징 물량을 얼마나 쓰는지로 본 값' },
        { name: '브로드컴 (구글 TPU 등)', cc: 'US', company: 'broadcom' },
        { name: 'AMD', cc: 'US', company: 'amd' },
      ],
      buffer: '이미 설치한 칩은 계속 돈다. 새로 살 칩부터 막힌다.',
      alt: '구글 TPU·아마존 트레이니엄·AMD로 옮길 수 있지만 프로그램을 고쳐야 한다. 같은 TSMC에서 만드는 것도 많다.',
      now: { level: 'tight', text: '미국은 중국에 엔비디아 블랙웰급 칩을 팔지 못하게 하는 법을 2027년 1월 1일부터 시행한다.' },
      sources: [COWOS_NV, ECMA_PBS],
    },
    {
      id: 'transformer', stage: 'system', name: '대형 변압기', of: '세계 공급', hits: 'new',
      what: '발전소 전기를 데이터센터가 쓸 수 있게 바꾸는 설비.',
      holders: [],
      buffer: '주문하고 받기까지 최대 4년이 걸린다.',
      alt: '한국·유럽 회사들이 증설하고 있다.',
      now: { level: 'tight', text: '2026년 미국에서 전력용 변압기는 약 15%, 변전소용은 약 8% 모자란다. 미국은 중국산 대형 전력 설비도 막았다.' },
      sources: [XFMR_WM, XFMR_PV],
    },
    {
      id: 'turbine', stage: 'system', name: '가스터빈', of: '세계 공급', hits: 'new',
      what: '전력망을 기다리지 않고 데이터센터 옆에서 직접 전기를 만드는 발전기.',
      holders: [
        { name: 'GE 버노바', cc: 'US', note: '주문 잔량과 예약 116GW' },
        { name: '지멘스에너지', cc: 'DE', note: '주문 잔량 69GW' },
        { name: '미쓰비시중공업', cc: 'JP', note: '대형 터빈 주문 잔량 35GW' },
      ],
      buffer: '지금 주문하면 2029~2031년에 받는다.',
      alt: '작은 터빈·연료전지·태양광과 배터리. 전력망 연결을 기다리는 방법도 있다.',
      now: { level: 'tight', text: '한 해 주문이 약 110GW인데 만들 수 있는 양은 60~70GW다.' },
      sites: [
        { name: 'GE 버노바 그린빌', cc: 'US', lat: 34.8, lng: -82.33, what: '대형 가스터빈 공장' },
        { name: '지멘스에너지 베를린', cc: 'DE', lat: 52.53, lng: 13.32, what: '대형 가스터빈 공장' },
        { name: '미쓰비시중공업 다카사고', cc: 'JP', lat: 34.75, lng: 134.8, what: '대형 가스터빈 공장' },
      ],
      sources: [TURBINE_OP, TURBINE_TM],
    },

    // ───── 데이터센터 ─────
    {
      id: 'newdc', stage: 'use', name: '새 AI 데이터센터', of: '새로 짓는 몫', hits: 'new', end: true,
      what: '앞으로 켜질 AI. 칩·광통신·변압기 가운데 하나라도 모자라면 그만큼 늦어진다.',
      holders: [], sources: [],
    },
    {
      id: 'nowdc', stage: 'use', name: '지금 돌아가는 AI', of: '이미 켜진 몫', hits: 'now', end: true,
      what: '이미 설치한 칩은 재료가 끊겨도 계속 돈다. 전기나 임대 계약이 끊기면 바로 멈춘다.',
      holders: [], sources: [],
    },
  ];

  window.AI_SUPPLY_LINKS = [
    { from: 'tungsten', to: 'wf6', need: 'must', why: 'WF6는 텅스텐으로 만든다' },
    { from: 'quartz', to: 'wafer', need: 'must', why: '실리콘을 녹이는 도가니 재료' },
    { from: 'indium', to: 'inp', need: 'must', why: '인화인듐의 원료' },
    { from: 'helium', to: 'logic', need: 'must', why: '웨이퍼 냉각과 장비 세정' },
    { from: 'helium', to: 'hbm', need: 'must', why: '웨이퍼 냉각과 장비 세정' },
    { from: 'rare', to: 'logic', need: 'part', why: '칩 장비 안쪽 코팅' },
    { from: 'rare', to: 'turbine', need: 'part', why: '터빈 날개 코팅' },
    { from: 'gallium', to: 'optics', need: 'part', why: '일부 광통신 부품과 광섬유' },
    { from: 'copper', to: 'transformer', need: 'must', why: '변압기 속 구리선' },
    { from: 'copper', to: 'newdc', need: 'part', why: '전선·냉각 설비' },
    { from: 'uranium', to: 'nowdc', need: 'part', why: '원전에서 전기를 사는 데이터센터' },
    { from: 'wf6', to: 'logic', need: 'must', why: '칩 속 배선' },
    { from: 'wf6', to: 'hbm', need: 'must', why: '칩 속 배선' },
    { from: 'wafer', to: 'logic', need: 'must', why: '칩의 바탕' },
    { from: 'wafer', to: 'hbm', need: 'must', why: '칩의 바탕' },
    { from: 'euv', to: 'logic', need: 'must', why: '첨단 회로를 그리는 장비' },
    { from: 'euv', to: 'hbm', need: 'part', why: '최신 D램의 일부 층' },
    { from: 'resist', to: 'logic', need: 'must', why: '회로를 그릴 때 바르는 액체' },
    { from: 'resist', to: 'hbm', need: 'part', why: '최신 D램의 일부 층' },
    { from: 'tglass', to: 'substrate', need: 'must', why: '기판의 뼈대' },
    { from: 'abf', to: 'substrate', need: 'must', why: '기판의 절연층' },
    { from: 'inp', to: 'optics', need: 'must', why: '레이저 칩의 바탕' },
    { from: 'logic', to: 'accel', need: 'must', why: '계산을 맡는 칩' },
    { from: 'hbm', to: 'accel', need: 'must', why: 'GPU 옆에 붙는 메모리' },
    { from: 'cowos', to: 'accel', need: 'must', why: '칩과 메모리를 붙이는 공정' },
    { from: 'substrate', to: 'accel', need: 'must', why: '칩을 올리는 판' },
    { from: 'accel', to: 'newdc', need: 'must', why: 'AI 계산 장치' },
    { from: 'optics', to: 'newdc', need: 'must', why: 'GPU를 묶는 통신' },
    { from: 'transformer', to: 'newdc', need: 'must', why: '전기를 받는 설비' },
    { from: 'turbine', to: 'newdc', need: 'part', why: '직접 발전하는 곳만' },
  ];

  // 실제로 막혔던 일. nodes: 관련 단계 id
  window.AI_SUPPLY_EVENTS = [
    { date: '2024-09', title: '허리케인으로 석영 광산 두 곳이 문을 닫음', text: '반도체용 고순도 석영이 나오는 미국 스프루스파인의 두 회사가 헐린이 오기 전에 광산을 닫았다. 광산에서 나가는 철도도 끊겼다.', nodes: ['quartz'], sources: [QUARTZ_KV, QUARTZ_TI] },
    { date: '2025-04', title: '미국이 엔비디아 H20의 중국 판매에 허가제 도입', text: '엔비디아는 한 분기에 45억 달러를 손실로 처리했고 25억 달러어치를 보내지 못했다. 다음 분기에도 약 80억 달러 매출이 빠진다고 했다.', nodes: ['accel'], sources: [H20] },
    { date: '2026-01', title: '중국이 일본행 텅스텐을 막음', text: '여섯 달 뒤인 7월 1일, 세계 WF6의 약 4분의 1을 만들던 일본 두 회사가 생산을 멈췄다.', nodes: ['tungsten', 'wf6'], sources: [WF6_JP, WF6_KR] },
    { date: '2026-02', title: '이트륨이 떨어져 코팅 공장이 멈춤', text: '북미 코팅 회사 두 곳이 잠시 생산을 멈췄고, 값은 1년 전의 약 69배가 됐다. 그때까지 칩 생산이 줄지는 않았다.', nodes: ['rare'], sources: [YTTRIUM] },
    { date: '2026-02', title: '이란 공격으로 카타르 헬륨 중단', text: '세계 공급의 약 3분의 1이 빠졌다. 삼성전자·SK하이닉스는 넉 달에서 여섯 달치 재고가 있다고 보도됐다.', nodes: ['helium'], sources: [HELIUM_TOMS, HELIUM_FORTUNE] },
    { date: '2026-03', title: '오라클·OpenAI, 애빌린 600MW 증설 취소', text: '증설 계획만 접었고 4.5GW짜리 본 계약은 그대로다.', nodes: ['newdc'], sources: [ABILENE] },
    { date: '2026-09', title: '오라클, 뉴멕시코 스타게이트에 불가항력 통보', text: '전기 공급이 늦어지자 2.5GW짜리 프로젝트 주피터에 계약 의무를 미룰 수 있다고 알렸다. 그날 주가는 3.5% 떨어졌다.', nodes: ['newdc'], sources: [JUPITER_TC, JUPITER_ABQ] },
  ];

  // 앞으로 막히거나 풀릴 수 있는 날짜 (정해진 것만)
  window.AI_SUPPLY_DEADLINES = [
    { date: '2027-01-01', title: '미국 수출통제 현대화법 시행', text: '엔비디아 블랙웰급 칩은 중국 판매를 금지하고, H200급은 건마다 허가하며 물량도 미국 판매량의 절반까지만 허용한다. 대통령이 서명하지 않아도 법이 된다. 중국은 보복을 경고했다.', nodes: ['accel'], rule: 'US', sources: [ECMA_PBS, ECMA_ABC, ECMA_LAW] },
    { date: '2027-02-17', title: '중국 기업에 AI 칩을 빌려주던 해외 데이터센터의 허가 기한', text: '미국 허가를 받지 못하면 동남아 등에서 미국산 AI 칩을 빌려 쓰던 중국 기업의 연산력이 줄 수 있다.', nodes: ['accel'], rule: 'US', sources: [BIS_STB] },
    { date: '2027-05-31', title: '동맹국 장비까지 미국 규제를 넓힐지 정하는 기한', text: '네덜란드·일본이 중국행 장비를 미국만큼 막지 않으면 미국 규제를 그 나라 장비에도 적용한다. 외국 회사가 중국에 이미 지은 공장은 빠진다.', nodes: ['euv', 'logic'], rule: 'US', sources: [ECMA_LAW] },
    { date: '2027-01-10', title: '중국의 희토류 추가 규제 유예 종료', text: '2025년 10월에 발표하고 멈춰 둔 규제가 다시 살아날 수 있다.', nodes: ['rare'], rule: 'CN', sources: [RARE_PAUSE] },
    { date: '2027-01-27', title: '중국의 갈륨·게르마늄 미국 수출금지 유예 종료', text: '연장하지 않으면 미국행 수출이 다시 막힌다.', nodes: ['gallium'], rule: 'CN', sources: [GAGE_PAUSE] },
    { date: '2028-01-01', title: '미국의 러시아산 우라늄 예외 허가 종료', text: '그 뒤로는 미국 원전이 러시아산 농축 우라늄을 쓸 수 없다.', nodes: ['uranium'], sources: [URANIUM] },
  ];

  // 관계 자료에 있는 계약 말고, 회사가 직접 밝힌 전체 약정 (계약 화면의 견줄 기준)
  window.AI_SUPPLY_TOTALS = {
    anthropic: { usdB: 895.4, text: '앤트로픽이 상장 서류(2026년 11월 수정본)에서 밝힌 전체 구매 약정과 임차 계약', source: { title: 'Anthropic Details Long-Term Compute Commitments in Amended IPO Filing (Unite.AI)', url: 'https://www.unite.ai/anthropic-details-long-term-compute-commitments-in-amended-ipo-filing/' } },
  };
})();
