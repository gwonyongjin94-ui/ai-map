// 나라별 AI 규제와 칩·장비 수출통제. 손으로 확인해 넣는 자료라 데이터 점검이 자동으로 고치지 않는다.
//
// form(법의 형태): 'law' 포괄 AI법 시행 중 · 'rules' 분야별 규칙이나 주법 · 'frame' 기본법만 있고 벌칙 없음 · 'none' AI 전용 법 없음
// items[].status: 'force' 시행 중 · 'soon' 날짜가 정해짐 · 'bill' 심의 중 · 'plan' 정부 제안·검토 · 'guide' 권고(강제 아님) · 'report' 보도만 있음 · 'paused' 유예 중(from = 유예가 끝나는 날)
//   open: true인 항목은 날짜가 지나도 저절로 '시행 중'이 되지 않고 '확인 필요'가 된다.
//   bill·plan·report는 확정이 아니라서 화면에서 흐리게 나온다.
// chips[]: 칩·장비 수출통제. companies(지도의 기업 id), hq(그 나라에 본사가 있는 기업 전체)로 기업 상세에,
//   places(칩을 받는 나라)로 그 나라의 규제·데이터센터 상세에 이어진다.
// next[].date: YYYY-MM-DD 또는 YYYY-MM. 지난 날짜는 화면에서 저절로 빠진다. open: true면 아직 결과가 정해지지 않은 날짜.
(() => {
  'use strict';

  // ───────── 출처 ─────────
  const EC_ACT = { title: 'AI Act (유럽연합 집행위원회, 2026-11-27 갱신)', url: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai' };
  const EC_GPAI = { title: '범용 AI 모델 제공자 지침 (유럽연합 집행위원회, 2026-11-25 갱신)', url: 'https://digital-strategy.ec.europa.eu/en/policies/guidelines-gpai-providers' };
  const EU_ART51 = { title: 'EU AI Act 제51조 (시스템 위험 기준)', short: 'AI법 제51조', url: 'https://artificialintelligenceact.eu/article/51/' };
  const EU_ART99 = { title: 'EU AI Act 제99조 (과징금)', short: 'AI법 제99조', url: 'https://artificialintelligenceact.eu/article/99/' };
  const EU_ART101 = { title: 'EU AI Act 제101조 (범용 모델 과징금)', short: 'AI법 제101조', url: 'https://artificialintelligenceact.eu/article/101/' };
  const EU_JW = { title: 'The EU Approved a High-Risk AI Delay, but Most Transparency Obligations Remain (Jones Walker, 2026-07-16)', url: 'https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html' };

  const US_FED = { title: 'Federal AI Laws in 2026 (AISigil, 2026-12-21 갱신)', url: 'https://aisigil.com/federal-ai-laws/' };
  const US_MEMO = { title: 'Trump task force says it will enforce laws to protect Americans (PBS/AP, 2026-12-22)', url: 'https://www.pbs.org/newshour/politics/facing-ai-fears-trump-task-force-says-in-new-memo-it-will-enforce-laws-to-protect-americans' };
  const US_CA = { title: 'California AI Laws (Recording Law, 2026-12-29 검토)', url: 'https://www.recordinglaw.com/us-laws/ai-laws/california-ai-laws/' };
  const US_NY = { title: 'NY Overhauls Requirements for Frontier AI Developers (Davis Wright Tremaine, 2026-04-14)', url: 'https://www.dwt.com/blogs/artificial-intelligence-law-advisor/2026/04/ny-overhauls-frontier-ai-transparency-law' };
  const US_CO = { title: 'Colorado Enacts Law Replacing Landmark AI Act (Goodwin, 2026-06-10)', url: 'https://www.goodwinlaw.com/en/insights/publications/2026/06/alerts-technology-fs-colorado-enacts-law-repealing-replacing-landmark-ai-act' };
  const ECMA_LAW = { title: 'Congress Codifies AI Chip Export Controls (Eversheds Sutherland, 2026-12-28)', url: 'https://www.legal500.com/intelligence/global/government-public-sector/congress-codifies-ai-chip-export-controls-what-the-export-controls-modernization-act-of-2026-means-for-chip-exporters-data-centers-and-their-customers' };
  const US_CO_OG = { title: 'Colorado AI Rules Take Effect January 14, 2027 (Ogletree, 2026-12-18)', url: 'https://ogletree.com/insights-resources/blog-posts/colorado-ai-rules-take-effect-january-14-2027-amid-ag-concerns/' };
  const US_CO_RL = { title: 'Colorado AI Laws (Recording Law, 2026-12-29 검토)', url: 'https://www.recordinglaw.com/us-laws/ai-laws/colorado-ai-laws/' };
  const ECMA_TEXT = { title: '법안 원문: Congressional Record H8119 (미국 의회 기록, 2026-12-21)', short: '의회 기록', url: 'https://www.govinfo.gov/content/pkg/CREC-2026-12-21/html/CREC-2026-12-21-pt1-PgH8119.htm' };
  const ECMA_HLC = { title: 'U.S. Congress passes the Export Controls Modernization Act of 2026 (Hogan Lovells Cadwalader, 2026-12-28)', url: 'https://www.hlc.com/en/publications/us-congress-passes-the-export-controls-modernization-act-of-2026' };
  const ECMA_PBS = { title: 'Trump says he won’t sign AI chips export control bill (PBS/AP, 2026-12-27)', url: 'https://www.pbs.org/newshour/politics/trump-says-he-wont-sign-ai-chips-export-control-bill-but-it-can-become-law-without-him' };
  const ECMA_ABC = { title: 'House unanimously passes chip export control package (ABC News, 2026-12-21)', url: 'https://abcnews.com/Politics/house-vote-senate-passed-chip-export-control-package/story?id=139093252' };
  const BIS_FENWICK = { title: 'BIS Announces New Export Controls on Remote Access, AI Chips (Fenwick, 2026-11-17)', url: 'https://www.fenwick.com/insights/publications/bis-announces-new-export-controls-remote-access-ai-chips' };
  const BIS_STB = { title: 'BIS Issues Rule Restricting Remote Access to Advanced AI Chips (Simpson Thacher, 2026-11-20)', url: 'https://www.stblaw.com/bis-issues-rule-restrictingremote-access-to-advanced-ai-chips/' };
  const CHIP_TRACKER = { title: 'Chip Export Controls 2026: US, Japan, Dutch & China Rules (AsiaAI.FYI, 2026-12-27 갱신)', url: 'https://asiaai.fyi/guides/chip-export-controls-tracker/' };

  const KR_FABS = { title: 'Samsung, SK Hynix Miss Year-End Deadline for China Plant Equipment Permits (BigGo Finance, 2026-12-30)', url: 'https://finance.biggo.com/news/3a11f30b-38f7-4685-bcc5-6fff02c695af' };
  const KR_FABS_KT = { title: 'Samsung, SK hynix face tougher fight to sustain China operations (Korea Times, 2026-12-22)', url: 'https://www.koreatimes.co.kr/business/tech-science/20261222/samsung-sk-hynix-face-tougher-fight-to-sustain-china-operations' };
  const KR_FABS_ET = { title: '美, 삼성·SK 中 공장 장비 반입 ‘연간 승인제’로 선회 (전자신문, 2025-12-30)', url: 'https://www.etnews.com/20251230000253' };
  const KR_FABS_CD = { title: 'U.S. chip export controls and Korea’s plants in China (ChipDecoder, 2026-12-05 확인)', url: 'https://chipdecoder.com/analysis/articles/export-controls-korea-china-fabs' };

  const CN_BRIEF = { title: 'China’s AI Regulation in 2026 (China Briefing, 2026-10-24)', url: 'https://www.china-briefing.com/news/china-ai-regulation-2026-new-laws-rules/' };
  const CN_REG = { title: 'AI Regulation in China (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/china.html' };
  const CN_ACTAI = { title: 'China AI regulation in 2026 (ActAI, 2026-10-30)', url: 'https://actaicompliance.com/guides/china-ai-regulation/' };
  const CN_DRAFT = { title: '人工智能法草案提请初次审议 (신화통신·중국 법무부 사이트, 2026-12-28)', short: '신화통신', url: 'https://legalinfo.moj.gov.cn/zhfxfzzx/fzzxyw/202612/t20261228_543518.html' };
  const CN_WT = { title: '중국 AI 전담법 초안 81개 조항 첫 심의 돌입 (위키트리, 2026-12-28)', url: 'https://www.wikitree.co.kr/articles/1187099' };
  const CN_SMM = { title: 'China Extends Suspension of Rare Earth Export Controls (상하이금속시장 SMM, 2026-11-09)', url: 'https://news.metal.com/newscontent/CNTOCBN4QTSC2L3BEOVBYILPAZVOOIHVV6INVPY-china-extends-suspension-of-rare-earth-export-controls-until-january-2027' };
  const CN_HCJ = { title: 'China’s Rare Earth Controls After November 27 (Hechuanjie, 2026-12-04 갱신)', url: 'https://hechuanjie.com/chinas-rare-earth-controls-after-november-27/' };
  const CN_H200 = { title: 'China’s customs agents told Nvidia’s H200 chips are not permitted (Reuters, 2026-01-14)', url: 'https://finance.yahoo.com/news/chinas-customs-agents-told-nvidias-065002091.html' };

  const KR_REG = { title: 'AI Regulation in South Korea (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/south-korea.html' };
  const KR_CORE = { title: 'AI 기본법이 실제로 요구하는 것 (코어닷투데이, 2026-10-03)', url: 'https://core.today/blog/ai-basic-act-d111-2026' };
  const KR_DT = { title: '경영계 이어 스타트업도…AI기본법 과태료 유예 연장 요구 (디지털투데이, 2026-12-18)', url: 'https://www.digitaltoday.co.kr/news/articleView.html?idxno=723857' };
  const KR_DD = { title: 'AI기본법, 시범·실증 규제 부담 완화 [일문일답] (디지털데일리, 2026-12-18)', url: 'https://www.ddaily.co.kr/page/view/2026121716452657699' };

  const JP_REG = { title: 'AI Regulation in Japan (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/japan.html' };
  const JP_AIBASE = { title: 'Japan Drafts Tougher AI Rules for Frontier Model Providers (AIBase, 2026-11-30)', url: 'https://news.aibase.com/flash/291306851197784662' };

  const VN_REG = { title: 'AI Regulation in Vietnam (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/vietnam.html' };
  const VN_DM = { title: 'Vietnam: The First Law on Artificial Intelligence (Duane Morris, 2026-03-03)', url: 'https://blogs.duanemorris.com/vietnam/2026/03/03/vietnam-the-first-law-on-artificial-intelligence-what-you-must-know/' };
  const KZ_EY = { title: 'Law “On Artificial Intelligence” has been adopted (EY 카자흐스탄, 2025-12-09)', url: 'https://www.ey.com/en_kz/technical/tax-alerts/2025/12/law-on-artificial-intelligence-kazakhstan' };
  const IN_REG = { title: 'AI Regulation in India (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/india.html' };
  const IN_SIGMA = { title: 'How India Regulates AI Without an AI Act (Sigma Chambers, 2026-08-16)', url: 'https://www.sigmachambers.in/post/how-india-regulates-ai-without-an-ai-act' };
  const TW_REG = { title: 'AI Regulation in Taiwan (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/taiwan.html' };
  const GB_REG = { title: 'AI Regulation in the United Kingdom (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/united-kingdom.html' };
  const GB_FACT = { title: 'Reynolds Rejects New UK AI Law (Factrail, 2026-12-06)', url: 'https://factrail.ai/news/jonathan-reynolds-uk-ai-safety-law-warning-december-2026' };
  const CA_REG = { title: 'AI Regulation in Canada (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/canada.html' };
  const CA_C36 = { title: '법안 C-36 진행 상황 (캐나다 의회 LEGISinfo)', url: 'https://www.parl.ca/legisinfo/en/bill/45-1/c-36' };
  const AU_REG = { title: 'AI Regulation in Australia (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/australia.html' };
  const AU_ACTAI = { title: 'Australia AI regulation in 2026 (ActAI, 2026-11-08)', url: 'https://actaicompliance.com/guides/australia-ai-regulation/' };
  const BR_REG = { title: 'AI Regulation in Brazil (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/brazil.html' };
  const BR_ANTI = { title: 'Marco legal da IA (PL 2338) (Antihype, 2026-12-16)', url: 'https://antihype.com.br/c/ia/pl-2338-marco-legal-ia-camara-votacao-dezembro-2026/' };
  const BR_CORREIO = { title: 'Câmara adia votação do marco legal da IA (Correio Braziliense, 2026-12)', url: 'https://www.correiobraziliense.com.br/politica/2026/12/7558117-ia-camara-adia-votacao-do-marco-legal-da-inteligencia-artificial.html' };
  const SG_REG = { title: 'AI Regulation in Singapore (AI Regulations 등록부, 2026-12 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/singapore.html' };
  const AE_REG = { title: 'AI Regulation in the UAE (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/united-arab-emirates.html' };
  const SA_REG = { title: 'AI Regulation in Saudi Arabia (AI Regulations 등록부, 2026-12-24 검토)', url: 'https://artificialintelligenceregulations.com/jurisdictions/saudi-arabia.html' };

  window.AI_RULES_AS_OF = '2026년 12월 31일';

  window.AI_RULE_FORMS = [
    { id: 'law', label: '포괄 AI법 시행 중', desc: 'AI 전체를 다루는 법이 있고 어기면 벌칙이 있어요' },
    { id: 'rules', label: '분야별 규칙·주법', desc: '한 법으로 묶지 않고 서비스·지역마다 의무를 둬요' },
    { id: 'frame', label: '기본법만, 벌칙 없음', desc: 'AI법은 있지만 기업에 직접 벌을 주지 않아요' },
    { id: 'none', label: 'AI 전용 법 없음', desc: '개인정보·소비자 보호 같은 기존 법으로 다뤄요' },
  ];

  window.AI_RULE_STATUS = {
    force: '시행 중',
    soon: '곧 시행',
    bill: '심의 중',
    plan: '제안·검토',
    guide: '권고',
    report: '보도',
    paused: '유예 중',
  };

  // iso: 지도에 칠할 나라의 ISO 3166-1 숫자 코드
  window.AI_RULES = [
    {
      id: 'EU', name: '유럽연합', form: 'law', lat: 49.8, lng: 12.5,
      members: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'],
      iso: ['040', '056', '100', '191', '196', '203', '208', '233', '246', '250', '276', '300', '348', '372', '380', '428', '440', '442', '470', '528', '616', '620', '642', '703', '705', '724', '752'],
      headline: '27개국에 한 법이 적용돼요. 금지·모델·표시 의무는 이미 시작됐고, 고위험 AI 규칙만 2027년 12월로 미뤄졌어요.',
      who: '본사가 어디든, 유럽에서 AI를 팔거나 서비스하는 회사',
      fines: { short: '매출 7%', text: '금지된 AI는 3,500만 유로와 전 세계 매출 7% 중 큰 금액. 범용 모델 의무나 표시 의무를 어기면 1,500만 유로와 3% 중 큰 금액.', sources: [EU_ART99, EU_ART101] },
      items: [
        { status: 'force', from: '2025-02-02', name: '금지된 AI', text: '사회 점수 매기기, 약점을 노린 조작 같은 용도를 금지한다. 사람 사진을 나체로 바꾸거나 아동 성착취물을 만드는 AI는 2026년 12월 2일부터 금지됐다.', sources: [EC_ACT] },
        { status: 'force', from: '2025-08-02', name: '범용 AI 모델 의무', text: 'GPT·클로드·제미나이 같은 범용 모델을 내놓는 회사가 진다. 학습 연산량이 10의 25제곱을 넘으면 위험 평가, 중대 사고 보고, 보안 의무가 더해진다. 집행위원회는 2026년 8월 2일부터 과징금을 물릴 수 있다.', sources: [EC_GPAI, EU_ART51] },
        { status: 'force', from: '2026-08-02', name: 'AI 표시 의무', text: 'AI와 대화 중이라는 사실과 AI로 만든 콘텐츠임을 알려야 한다. 그전에 나온 서비스에 준 유예도 2026년 12월 2일에 끝났다.', sources: [EC_ACT, EU_JW] },
        { status: 'soon', from: '2027-12-02', name: '고위험 AI 규칙', text: '채용, 대출, 교육, 수사 등에 쓰는 AI의 위험 관리와 사람의 감독. 원래 2026년 8월이었지만 미뤄졌다. 의료기기·기계에 들어가는 AI는 2028년 8월 2일부터다.', sources: [EC_ACT, EU_JW] },
      ],
      chips: [
        { status: 'force', from: '2024-09-07', name: '네덜란드의 노광 장비 수출 허가', text: '첨단 반도체 장비를 유럽 밖으로 보내려면 네덜란드 정부 허가를 받아야 한다. 2025년 4월에 대상을 더 넓혔다.', companies: ['asml'], supply: 'euv', sources: [CHIP_TRACKER] },
      ],
      next: [
        { date: '2027-08-02', title: '2025년 8월 전에 나온 범용 모델도 의무 적용', sources: [EC_GPAI] },
        { date: '2027-12-02', title: '고위험 AI 규칙 시작', sources: [EC_ACT] },
        { date: '2028-08-02', title: '제품에 들어가는 고위험 AI 규칙 시작', sources: [EC_ACT] },
      ],
      note: '지금까지 AI법으로 과징금을 매긴 사례는 찾지 못했어요.',
    },
    {
      id: 'KR', name: '한국', form: 'law', lat: 36.6, lng: 127.8, iso: ['410'], zoom: 6,
      headline: '2026년 1월 22일부터 AI 기본법이 시행 중이에요. 과태료는 최소 1년 미뤄 뒀고, 더 미룰지는 아직 정하지 않았어요.',
      who: '한국 이용자에게 영향을 주는 AI를 만들거나 서비스하는 회사 (해외 회사 포함)',
      fines: { short: '3천만 원', text: '과태료 최대 3천만 원. AI를 쓴다는 사실을 미리 알리지 않거나, 국내대리인을 두지 않거나, 정부의 중지·시정 명령을 따르지 않을 때다. 지금은 유예 중이고 인명 사고 같은 중대한 일은 예외다.', sources: [KR_REG, KR_CORE] },
      items: [
        { status: 'force', from: '2026-01-22', name: 'AI 기본법: 알리고 표시하기', text: '생성형 AI나 고영향 AI를 쓴다는 사실을 미리 알리고, AI로 만든 결과물에 표시해야 한다.', sources: [KR_REG, KR_CORE] },
        { status: 'force', from: '2026-01-22', name: 'AI 기본법: 고영향 AI', text: '의료, 채용, 대출, 에너지, 교통처럼 생명이나 권리에 큰 영향을 주는 AI는 위험 관리, 설명, 사람의 감독이 필요하다.', sources: [KR_CORE] },
        { status: 'force', from: '2026-01-22', name: 'AI 기본법: 초대형 모델 안전', text: '학습 연산량이 10의 26제곱 이상인 최첨단 모델은 위험을 평가하고 줄여야 한다. 매출 1조 원, AI 서비스 매출 100억 원, 하루 이용자 100만 명 같은 기준을 넘는 해외 회사는 국내대리인을 둬야 한다.', sources: [KR_CORE] },
        { status: 'plan', name: 'AI 기본법 개정', text: '병원·은행처럼 AI로 결정을 내리는 곳에도 의무를 두고, 딥페이크는 눈에 보이게 표시하고, 고성능 모델은 중대 사고를 보고하게 하는 안이다. 정부는 2027년 1분기 발의가 목표라고 했다.', sources: [KR_DD, KR_DT] },
      ],
      chips: [
        { status: 'force', from: '2026-09-01', name: 'AI 칩과 반도체 장비를 전략물자로 지정', text: '해외로 보내려면 산업통상부 허가를 받아야 한다.', companies: ['rebellions', 'furiosa'], supply: 'accel', sources: [CHIP_TRACKER] },
      ],
      next: [
        { date: '2027-01-22', title: '과태료 유예가 최소 기간(1년)을 채우는 날', text: '더 미룰지는 12월 18일까지 정해지지 않았다.', open: true, sources: [KR_DT, KR_REG] },
        { date: '2027-03-09', title: 'AI 개발에 개인정보를 쓰는 특례 시작', text: '개인정보보호위원회 승인을 받아야 한다.', sources: [KR_REG] },
      ],
    },
    {
      id: 'US', name: '미국', form: 'rules', lat: 39.5, lng: -98.5, iso: ['840'], zoom: 3.5,
      headline: '나라 전체에 적용되는 AI법은 없고 주마다 달라요. 대신 AI 칩 수출은 강하게 통제하고, 새 법이 확정되면 2027년 1월 1일부터 더 세져요.',
      who: '주법은 그 주 이용자에게 서비스하는 회사, 칩 규제는 미국 기술이 들어간 칩을 파는 회사',
      fines: { short: '300만 달러', text: '뉴욕은 처음 100만 달러, 되풀이하면 300만 달러까지. 캘리포니아는 위반마다 최대 100만 달러. 연방 차원의 AI 벌금은 없다.', sources: [US_NY, US_CA] },
      items: [
        { status: 'force', from: '2026-01-01', name: '캘리포니아 프런티어 AI법 (SB 53)', text: '학습 연산량이 10의 26제곱을 넘고 매출이 5억 달러를 넘는 회사는 안전 계획을 공개하고 중대 사고를 15일 안에 알려야 한다. 사람 목숨이 급하면 24시간 안이다.', sources: [US_CA] },
        { status: 'force', from: '2026-08-02', name: '캘리포니아 AI 투명성법 (SB 942)', text: 'AI로 만든 콘텐츠를 알아볼 수 있게 해야 한다. 큰 플랫폼의 출처 표시 의무는 2027년 1월 1일부터다.', sources: [US_CA] },
        { status: 'soon', from: '2027-01-01', name: '뉴욕 프런티어 AI법 (RAISE)', text: '캘리포니아와 같은 규모의 회사가 대상이고, 중대 사고를 72시간 안에 금융감독청의 새 부서에 알려야 한다.', sources: [US_NY] },
        { status: 'soon', from: '2027-01-01', name: '콜로라도 자동 결정법 (SB 26-189)', text: '채용, 대출, 의료, 주거를 AI로 결정하면 미리 알리고, 불리한 결정은 이유를 설명해야 한다. 주 법무장관은 기업이 준비할 시간을 주려고 처음 석 달은 단속하지 않겠다고 했다. 이 법을 두고 xAI와 연방 법무부가 낸 소송은 12월에 취하됐다.', sources: [US_CO, US_CO_OG, US_CO_RL] },
        { status: 'force', from: '2025-12-11', name: '주 AI법을 막으려는 행정명령 (14365호)', text: '법무부가 주의 AI법에 소송을 걸도록 했다. 이 명령만으로 주법이 없어지지는 않고, 이 이유로 무효가 된 주법은 10월까지 없었다. 의회도 주법을 막는 법을 통과시키지 않았다. 법무부가 끼어든 콜로라도 소송도 12월 23일에 스스로 거둬들였다.', sources: [US_FED, US_CO_RL] },
        { status: 'guide', from: '2026-12-22', name: '기존 법으로 AI 피해를 단속하라는 지침', text: '백악관 태스크포스가 각 부처에 보낸 문서다. 기업에 새 의무를 만들지는 않는다. 최첨단 모델을 출시 전에 정부가 미리 써 보는 제도도 지금은 자율이다.', sources: [US_MEMO, US_FED] },
      ],
      chips: [
        { status: 'soon', open: true, from: '2027-01-01', name: '수출통제 현대화법', text: '엔비디아 블랙웰급 이상은 중국 등에 아예 팔 수 없다. H200급은 건마다 허가를 받고, 중국행 물량은 미국 판매량의 절반을 넘을 수 없다. 이 기준은 18개월 동안 정부가 바꿀 수 없다. 대통령은 서명하지 않고 법이 되게 두겠다고 했다. 그러면 1월 1일에 법이 된다.', companies: ['nvidia', 'amd'], supply: 'accel', sources: [ECMA_TEXT, ECMA_LAW, ECMA_HLC, ECMA_PBS, ECMA_ABC] },
        { status: 'force', from: '2026-11-19', name: '동남아·브라질로 가는 AI 칩 허가제', text: '인도네시아, 말레이시아, 싱가포르, 태국, 브라질로 첨단 AI 칩을 보내려면 미국 허가가 필요하다. 미국에 본사가 있는 회사가 쓰면 매달 보고하는 조건으로 빠진다.', companies: ['nvidia', 'amd'], places: ['ID', 'MY', 'SG', 'TH', 'BR'], supply: 'accel', sources: [BIS_FENWICK, BIS_STB] },
        { status: 'force', from: '2026-11-19', name: '중국 기업에 AI 칩을 빌려주는 해외 데이터센터 허가제', text: '중국에 본사가 있는 회사에 H100 약 750개가 넘는 연산력을 빌려주는 데이터센터는 허가를 받아야 한다. 이미 빌려주고 있던 곳은 90일 안에 받아야 한다.', hq: ['CN'], supply: 'accel', sources: [BIS_STB, BIS_FENWICK] },
        { status: 'force', from: '2025-12-31', name: '한국 기업의 중국 공장, 해마다 장비 허가', text: '삼성전자 시안 공장과 SK하이닉스 우시·다롄 공장은 필요한 장비를 해마다 미국에 허가받아야 한다. 유지 보수만 되고 증설은 안 된다. 2026년 허가는 12월 31일에 끝나는데 12월 30일까지 2027년 허가가 나오지 않았다고 업계가 전했다. 허가가 없으면 1월부터 장비를 보낼 때마다 따로 승인받아야 한다. 공장이 바로 멈추지는 않는다. 수출통제 현대화법은 외국 회사가 중국에 이미 지은 공장을 새 장비 규제에서 뺐다. 두 회사 공장도 여기에 들어갈 수 있지만, 해마다 받는 허가는 그대로 필요하다.', companies: ['samsung', 'sk-hynix'], sources: [KR_FABS, KR_FABS_KT, KR_FABS_CD, KR_FABS_ET, ECMA_TEXT] },
        { status: 'soon', open: true, from: '2027-05-31', name: '동맹국 장비까지 묶는 규정', text: '네덜란드·일본 등이 미국과 같은 수준으로 막지 않으면, 그 나라 회사가 만든 핵심 장비에도 미국 규제를 적용한다. 대상에는 심자외선(DUV) 액침 노광장비가 들어간다. 외국 회사가 중국에 이미 지은 공장은 빠진다. 한 번에 한해 최대 90일 늦출 수 있다.', companies: ['asml'], supply: 'euv', sources: [ECMA_TEXT, ECMA_LAW] },
      ],
      next: [
        { date: '2026-12-31', title: '삼성전자·SK하이닉스 중국 공장의 2026년 장비 허가 만료', chip: true, open: true, text: '12월 30일까지 2027년 허가가 나오지 않았다고 업계가 전했다. 2026년 허가도 끝나기 하루 전에 나왔다.', sources: [KR_FABS, KR_FABS_KT] },
        { date: '2027-01-01', title: '수출통제 현대화법이 서명 없이 법이 되는 날', chip: true, open: true, text: '대통령이 거부하지 않으면 이날 법이 된다.', sources: [ECMA_PBS, ECMA_HLC] },
        { date: '2027-01-01', title: '뉴욕·콜로라도 AI법, 캘리포니아 플랫폼 의무 시작', sources: [US_NY, US_CO, US_CA] },
        { date: '2027-01-14', title: '콜로라도 자동 결정법의 세부 규칙 시행', sources: [US_CO_OG, US_CO_RL] },
        { date: '2027-02-17', title: '중국 기업에 AI 칩을 빌려주던 해외 데이터센터의 허가 기한', chip: true, sources: [BIS_STB, CHIP_TRACKER] },
        { date: '2027-03-02', title: '중국의 클라우드 AI 칩 이용을 막는 규칙이 나와야 하는 기한', chip: true, text: '새 법이 정한 60일을 1월 1일부터 센 날짜다.', sources: [ECMA_TEXT, ECMA_LAW, CHIP_TRACKER] },
        { date: '2027-04-01', title: '중국행을 막을 핵심 반도체 장비와 대상 공장을 정하는 기한', chip: true, text: '새 법이 정한 90일을 1월 1일부터 센 날짜다.', sources: [ECMA_TEXT, ECMA_HLC] },
        { date: '2027-04-01', title: '콜로라도 자동 결정법 단속 유예 종료', text: '주 법무장관이 단속하지 않겠다고 한 석 달을 센 날짜다.', sources: [US_CO_OG] },
        { date: '2027-05-31', title: '동맹국 장비까지 미국 규제를 넓힐지 정하는 기한', chip: true, open: true, text: '새 법이 정한 150일을 1월 1일부터 센 날짜다.', sources: [ECMA_TEXT, ECMA_LAW, CHIP_TRACKER] },
      ],
      note: '주법은 AI 모델 회사에 영향이 큰 세 주만 적었어요.',
    },
    {
      id: 'CN', name: '중국', form: 'rules', lat: 35.5, lng: 103.5, iso: ['156'],
      headline: '한 법으로 묶지는 않았지만 서비스를 열기 전에 심사와 등록부터 받아야 해요. 포괄 AI법 초안은 12월 28일 첫 심의에 들어갔어요.',
      who: '중국 안에서 일반인에게 AI를 서비스하는 회사',
      fines: { short: '1천만 위안', text: '사이버보안법을 아주 심각하게 어기면 최대 1,000만 위안. 사람처럼 대화하는 AI 규칙은 최대 20만 위안. 서비스 중단 명령도 내린다.', sources: [CN_BRIEF] },
      items: [
        { status: 'force', from: '2023-08-15', name: '생성형 AI 서비스 관리 방법', text: '여론에 영향을 줄 수 있는 공개 서비스는 열기 전에 안전 평가를 받고 등록해야 한다. 2026년 10월 말까지 1,245개가 등록했다.', sources: [CN_REG, CN_ACTAI] },
        { status: 'force', from: '2025-09-01', name: 'AI 생성물 표시', text: '눈에 보이는 표시와 파일 속에 숨긴 표시를 모두 넣어야 한다. 2026년 9월에는 표시를 빼먹은 서비스를 내리게 했다.', sources: [CN_REG, CN_ACTAI] },
        { status: 'force', from: '2026-01-01', name: '사이버보안법 개정', text: 'AI 조항을 새로 넣고 벌금을 올렸다.', sources: [CN_BRIEF] },
        { status: 'force', from: '2026-07-15', name: '사람처럼 대화하는 AI 규칙', text: '미성년자에게 가상 연인이나 가상 가족 서비스를 할 수 없다. 두 시간 이어서 쓰면 알려 주고, 의존하게 만드는 설계를 하면 안 된다.', sources: [CN_BRIEF] },
        { status: 'bill', from: '2026-12-28', name: '인공지능법 초안', text: '전국인민대표대회 상무위원회가 12월 28일부터 31일까지 첫 심의를 한다. 6장 81조이고, 위험에 따라 등급을 나눠 관리하며 ‘핵심 AI’에 특별 규정을 둔다. 보통은 회의가 끝난 뒤 전문을 공개해 30일 이상 의견을 받고, 세 번 심의한 뒤 표결한다. 전문과 통과 날짜는 아직 나오지 않았다.', sources: [CN_DRAFT, CN_WT, CN_REG] },
      ],
      chips: [
        { status: 'report', from: '2026-01', name: '엔비디아 H200 수입 막기', text: '세관이 H200은 들여올 수 없다고 통보했다고 로이터가 익명 소식통을 인용해 보도했다. 중국 정부가 공식 발표한 규칙은 아니다.', companies: ['nvidia'], supply: 'accel', sources: [CN_H200] },
        { status: 'paused', from: '2027-01-10', name: '희토류 추가 수출 규제', text: '2025년 10월에 발표하고 멈춰 둔 규제다. 유예가 1월 10일에 끝나는데, 더 늘린다는 발표는 12월 30일까지 찾지 못했다. 2025년 4월에 시작한 희토류 7종 허가제는 유예와 상관없이 계속된다.', supply: 'rare', sources: [CN_SMM, CN_HCJ, CHIP_TRACKER] },
        { status: 'paused', from: '2027-01-27', name: '갈륨·게르마늄·안티모니의 미국 수출 금지', text: '유예가 1월 27일에 끝난다. 연장하지 않으면 다시 막힌다. 미국 군에 파는 것은 유예 중에도 금지다.', supply: 'gallium', sources: [CN_HCJ, CHIP_TRACKER] },
      ],
      next: [
        { date: '2026-12-31', title: '인공지능법 초안 첫 심의가 끝나는 날', open: true, text: '보통은 회의가 끝난 뒤 초안 전문을 공개하고 의견을 받는다.', sources: [CN_WT, CN_DRAFT] },
        { date: '2027-01-10', title: '희토류 추가 규제 유예 종료', chip: true, open: true, sources: [CN_SMM, CN_HCJ] },
        { date: '2027-01-27', title: '갈륨·게르마늄 미국 수출 금지 유예 종료', chip: true, open: true, sources: [CN_HCJ, CHIP_TRACKER] },
      ],
      note: '홍콩은 법 체계가 달라서 여기에 넣지 않았어요.',
    },
    {
      id: 'JP', name: '일본', form: 'frame', lat: 36.4, lng: 138.6, iso: ['392'], zoom: 5,
      headline: 'AI 추진법은 있지만 벌칙이 없어요. 그런데 최첨단 AI 회사에는 의무를 두는 쪽으로 방향을 바꾸고 있어요.',
      who: '지금은 협력할 책임만 있고, 어겨도 벌이 없다',
      fines: { short: '없음', text: '지금 법에는 벌칙이 없다.', sources: [JP_REG] },
      items: [
        { status: 'force', from: '2025-09-01', name: 'AI 추진법', text: '연구와 활용을 밀어주는 법이다. 기업에는 정부에 협력할 책임만 둔다.', sources: [JP_REG] },
        { status: 'guide', from: '2026-07-14', name: '두 번째 AI 기본계획', text: '정부의 AI 정책 방향이다. 해마다 고친다.', sources: [JP_REG] },
        { status: 'plan', name: '최첨단 AI 회사에 의무를 두는 법 개정', text: '심각한 피해 위험을 평가하고 사고를 정부에 보고하게 하는 안이다. 1월 17일까지 의견을 받는다. 벌금이 최대 1억 엔이라는 내용은 한 매체 보도만 있다.', sources: [JP_REG, JP_AIBASE] },
      ],
      chips: [
        { status: 'force', from: '2023-07-23', name: '반도체 장비 수출 허가', text: '장비 23종을 수출하려면 허가를 받아야 한다. 2025년 5월에 첨단 반도체 관련 품목을 더했다.', supply: 'logic', sources: [CHIP_TRACKER] },
      ],
      next: [
        { date: '2027-01-17', title: 'AI법 개정 방향에 대한 의견 수렴 마감', text: '1월 무렵 방향을 정리해 발표할 계획이다.', open: true, sources: [JP_REG] },
      ],
    },
    {
      id: 'TW', name: '대만', form: 'frame', lat: 23.7, lng: 121, iso: ['158'], zoom: 7,
      headline: 'AI 기본법은 정부가 할 일을 정한 법이라 기업에 직접 의무를 주지 않아요. 대신 칩 수출 대상은 꼼꼼히 막아요.',
      who: '지금은 정부 기관만. 기업 의무는 앞으로 분야별 규칙으로 정한다',
      fines: { short: '없음', text: '기본법에는 벌칙이 없다.', sources: [TW_REG] },
      items: [
        { status: 'force', from: '2026-01-14', name: '인공지능 기본법', text: '일곱 가지 원칙을 정하고, 정부가 2년 안에 기존 법을 여기에 맞추게 했다.', sources: [TW_REG] },
        { status: 'guide', from: '2026-07-07', name: 'AI 위험 분류 틀', text: '부처들이 규칙을 만들 때 쓰는 기준이다. 기업이 직접 지켜야 하는 것은 아니다.', sources: [TW_REG] },
      ],
      chips: [
        { status: 'force', from: '2025-06-10', name: '첨단기술 수출 제한 명단', text: '화웨이와 SMIC를 포함해 601곳을 명단에 올렸고, 2026년 6월에 265곳을 더했다. 이들에게 수출하려면 허가가 필요하다.', companies: ['huawei', 'tsmc'], supply: 'logic', sources: [CHIP_TRACKER] },
        { status: 'plan', from: '2026-10-12', name: 'AI 서버와 칩 수출 통제 강화', text: '정부가 발표했고 11월에 법안을 심의했지만 아직 통과되지 않았다.', companies: ['tsmc'], supply: 'accel', sources: [CHIP_TRACKER] },
      ],
      next: [
        { date: '2028-01', title: '기존 법을 AI 기본법에 맞추는 기한', sources: [TW_REG] },
      ],
    },
    {
      id: 'VN', name: '베트남', form: 'law', lat: 16.2, lng: 107.8, iso: ['704'], zoom: 5,
      headline: '위험 등급을 나누는 포괄 AI법을 시행 중이에요. 전부터 있던 서비스는 2027년 3월까지 맞춰야 해요.',
      who: '베트남 이용자에게 AI를 제공하는 회사 (해외 회사 포함)',
      fines: { short: '아직 미정', text: 'AI법의 벌금액을 정할 시행령은 12월 24일까지 나오지 않았다. 개인정보를 다루는 AI는 따로 최대 1억 동의 벌금이 있다.', sources: [VN_REG] },
      items: [
        { status: 'force', from: '2026-03-01', name: '인공지능법', text: '위험을 세 등급으로 나누고, 중간·높은 위험은 정부에 신고해야 한다. AI로 만든 음성·사진·영상에는 표시를 넣고, 급한 중대 사고는 72시간 안에 알려야 한다.', sources: [VN_REG, VN_DM] },
        { status: 'force', from: '2026-08-15', name: '고위험 AI 목록', text: '총리가 정한 목록에 오른 AI는 출시 전에 적합성 평가를 받아야 한다.', sources: [VN_REG, VN_DM] },
      ],
      next: [
        { date: '2027-03-01', title: '2026년 3월 전에 나온 AI의 적응 기간 종료', sources: [VN_REG, VN_DM] },
        { date: '2027-09-01', title: '의료·교육·금융 AI의 적응 기간 종료', sources: [VN_REG, VN_DM] },
      ],
    },
    {
      id: 'KZ', name: '카자흐스탄', form: 'law', lat: 48, lng: 67.5, iso: ['398'], zoom: 4,
      headline: '포괄 AI법을 시행 중이에요. 금지 항목은 유럽과 비슷하지만 벌금은 훨씬 작아요.',
      who: '카자흐스탄에서 AI 시스템을 가지고 있거나 운영하는 회사',
      fines: { short: '약 1,700달러', text: '대기업 기준으로 처음 약 850달러, 1년 안에 되풀이하면 약 1,700달러.', sources: [KZ_EY] },
      items: [
        { status: 'force', from: '2026-01-18', name: '인공지능법', text: '사회 점수 매기기, 동의 없는 감정 인식, 행동을 조작하는 AI를 금지한다. AI로 만든 콘텐츠에는 표시를 넣고, AI와 대화 중임을 알려야 한다.', sources: [KZ_EY] },
      ],
      next: [],
    },
    {
      id: 'IN', name: '인도', form: 'rules', lat: 22.5, lng: 79, iso: ['356'], zoom: 4.5,
      headline: 'AI법은 없지만, AI로 만든 사진·음성·영상에 표시하는 의무는 2026년 2월부터 시행 중이에요.',
      who: '소셜미디어와 콘텐츠를 만드는 AI 서비스',
      fines: { short: '따로 없음', text: 'AI만을 위한 벌칙은 없고 정보기술법과 개인정보법으로 다룬다.', sources: [IN_REG] },
      items: [
        { status: 'force', from: '2026-02-20', name: '정보기술 규칙 개정', text: '진짜처럼 보이는 AI 사진·음성·영상에 눈에 띄는 표시를 넣어야 한다. 정부가 삭제를 명령하면 3시간 안에 내려야 한다.', sources: [IN_REG, IN_SIGMA] },
        { status: 'guide', from: '2025-11-05', name: 'AI 거버넌스 지침', text: '새 법 대신 기존 법으로 다루자는 정부 방침이다. 지키지 않아도 벌은 없다.', sources: [IN_REG, IN_SIGMA] },
        { status: 'plan', from: '2026-12-24', name: 'AI 규제 협의문', text: '정부가 새 규제 틀을 만들지 의견을 묻기 시작했다.', sources: [IN_REG] },
      ],
      next: [
        { date: '2027-01-31', title: 'AI 규제 협의문 의견 마감', open: true, sources: [IN_REG] },
        { date: '2027-05', title: '개인정보보호법의 주요 의무 시작', sources: [IN_REG, IN_SIGMA] },
      ],
    },
    {
      id: 'GB', name: '영국', form: 'none', lat: 54.6, lng: -3, iso: ['826'], zoom: 5,
      headline: 'AI 전용 법은 만들지 않겠다는 입장이에요. 대신 챗봇을 온라인안전법에 넣는 방안을 준비하고 있어요.',
      who: '기존 개인정보·온라인 안전 규제를 받는 회사',
      fines: { short: '매출 4%', text: 'AI 전용 벌칙은 없다. 개인정보를 잘못 다루면 1,750만 파운드와 전 세계 매출 4% 중 큰 금액.', sources: [GB_REG] },
      items: [
        { status: 'force', from: '2026-06-29', name: '나체 이미지를 만드는 AI 도구 금지', text: '이런 도구를 만들거나 제공하면 최대 징역 3년이다.', sources: [GB_REG] },
        { status: 'force', from: '2026-02-05', name: '자동 결정에 대한 보호', text: 'AI만으로 중요한 결정을 내리면 알리고, 사람이 다시 봐 달라고 할 수 있게 해야 한다.', sources: [GB_REG] },
        { status: 'guide', from: '2026-12-10', name: 'AI 보안연구소의 모범 사례 초안', text: '최첨단 AI 회사를 위한 자율 기준이다.', sources: [GB_REG] },
        { status: 'plan', from: '2026-12-08', name: '챗봇을 온라인안전법에 넣기', text: 'ChatGPT 같은 대화형 AI에 불법 콘텐츠를 막을 의무를 두는 안이다. 1월 26일까지 의견을 받는다.', sources: [GB_REG] },
      ],
      next: [
        { date: '2027-01-26', title: '챗봇 규제 의견 수렴 마감', open: true, sources: [GB_REG] },
      ],
      note: '12월 6일 기업통상부 장관이 최첨단 AI를 막는 새 법에 반대했다는 보도가 있어요.',
      noteSources: [GB_FACT],
    },
    {
      id: 'CA', name: '캐나다', form: 'none', lat: 56.5, lng: -106, iso: ['124'], zoom: 3,
      headline: '포괄 AI법은 2025년 1월에 무산됐어요. 개인정보법과 챗봇 안전법으로 나눠 다시 추진 중이에요.',
      who: '기존 개인정보법을 적용받는 회사',
      fines: { short: '따로 없음', text: '연방 차원의 AI 전용 벌칙은 없다.', sources: [CA_REG] },
      items: [
        { status: 'force', from: '2026-06-18', name: '선거 딥페이크 금지', text: '유권자를 속이려고 후보의 얼굴이나 목소리를 꾸며 내면 처벌한다.', sources: [CA_REG] },
        { status: 'bill', name: '개인정보·소비자 데이터 보호법 (C-36)', text: 'AI가 내린 중요한 결정을 설명받고 다시 검토해 달라고 할 권리를 넣는다. 하원 2차 독회 중이다.', sources: [CA_C36, CA_REG] },
        { status: 'bill', name: '안전한 소셜미디어법 (C-34)', text: 'AI 챗봇이 자살이나 폭력 의도를 알아채면 대화를 멈추게 한다. 하원 위원회에서 심사 중이다.', sources: [CA_REG] },
        { status: 'guide', from: '2023-09', name: '생성형 AI 자율 규약', text: '지키겠다고 서명한 회사만 따른다.', sources: [CA_REG] },
      ],
      next: [
        { date: '2027-01-25', title: '하원이 다시 열리고 법안 심의 재개', sources: [CA_REG] },
      ],
    },
    {
      id: 'AU', name: '호주', form: 'none', lat: -25.5, lng: 134, iso: ['036'],
      headline: 'AI법 없이 기존 법으로 다뤄 왔지만, 최첨단 AI 회사를 규제하는 법을 2027년에 만들겠다고 했어요.',
      who: '기존 개인정보법을 적용받는 회사 (매출 300만 호주달러 초과 등)',
      fines: { short: '따로 없음', text: 'AI 전용 벌칙은 아직 없다.', sources: [AU_REG] },
      items: [
        { status: 'force', from: '2026-12-10', name: '자동 결정 공개 의무', text: '개인정보로 사람에 대한 중요한 결정을 자동으로 내리면 개인정보 처리방침에 밝혀야 한다.', sources: [AU_REG, AU_ACTAI] },
        { status: 'force', from: '2026-03-09', name: '온라인 안전 규약', text: '동반자 챗봇과 위험이 큰 생성형 AI는 이용자 나이를 확인해야 한다.', sources: [AU_ACTAI] },
        { status: 'plan', name: '최첨단 AI 안전법', text: '최첨단 AI 회사에 안전·보안 의무를 두고 새 규제 기관을 만드는 안이다. 정부는 2027년에 법으로 만들겠다고 했다.', sources: [AU_REG] },
      ],
      next: [],
    },
    {
      id: 'BR', name: '브라질', form: 'none', lat: -10.5, lng: -52, iso: ['076'],
      headline: '위험 등급을 나누는 포괄 AI법안이 하원 표결을 앞두고 있어요. 표결은 2027년 2월로 미뤄졌어요.',
      who: '법이 통과되면 브라질에서 AI를 제공하는 회사',
      fines: { short: '심의 중', text: '상원 안은 브라질 매출의 2%, 최대 5천만 헤알. 하원 안은 전 세계 매출의 2%. 아직 정해지지 않았다.', sources: [BR_ANTI, BR_REG] },
      items: [
        { status: 'bill', from: '2024-12-10', name: '인공지능 기본법안 (PL 2338)', text: '상원은 통과했고, 하원은 2026년 12월 16일 빨리 처리하기로 했다. 사회 점수 같은 용도를 금지하고, 학습에 쓴 저작물에 대가를 치르게 한다. 하원이 내용을 고치면 상원으로 돌아간다.', sources: [BR_ANTI, BR_REG, BR_CORREIO] },
      ],
      next: [
        { date: '2027-02', title: '하원의 AI법 표결 예정', open: true, sources: [BR_CORREIO] },
      ],
    },
    {
      id: 'SG', name: '싱가포르', form: 'none', lat: 1.35, lng: 103.82, iso: ['702'], zoom: 8,
      headline: 'AI법 없이 자율 지침으로 다뤄요. 선거 딥페이크와 사적 이미지 합성만 법으로 막아요.',
      who: '금융회사는 2027년 10월부터 금융관리청의 AI 지침을 따라야 한다',
      fines: { short: '징역 2년', text: 'AI로 다른 사람의 사적인 이미지를 만들면 최대 징역 2년이나 벌금. 그 밖의 AI 벌칙은 없다.', sources: [SG_REG] },
      items: [
        { status: 'force', from: '2025-01-22', name: '선거 딥페이크 금지', text: '선거 기간에 후보를 꾸며 낸 영상이나 음성을 올릴 수 없다.', sources: [SG_REG] },
        { status: 'force', from: '2026-08-17', name: 'AI로 만든 사적 이미지 처벌', text: '동의 없이 만들면 범죄다.', sources: [SG_REG] },
        { status: 'guide', from: '2026-01-22', name: 'AI 에이전트 관리 틀', text: '스스로 일하는 AI를 쓸 때의 자율 지침이다.', sources: [SG_REG] },
      ],
      next: [
        { date: '2027-10-07', title: '금융회사 AI 위험 관리 지침 적용', sources: [SG_REG] },
      ],
    },
    {
      id: 'AE', name: '아랍에미리트', form: 'none', lat: 23.6, lng: 54.2, iso: ['784'], zoom: 6,
      headline: '나라 전체 AI법은 없어요. 두바이 금융특구와 중앙은행이 각자 규칙을 두고 있어요.',
      who: '두바이 금융특구 안의 회사, 허가받은 금융회사',
      fines: { short: '따로 없음', text: 'AI 전용 벌금표는 없다.', sources: [AE_REG] },
      items: [
        { status: 'force', from: '2023-09-01', name: '두바이 금융특구 규정 10', text: '개인정보를 다루는 자율 시스템에 적용한다. 위험이 크면 담당자를 둬야 한다.', sources: [AE_REG] },
        { status: 'guide', from: '2026-02-11', name: '중앙은행의 AI 지침', text: '허가받은 금융회사가 따르기를 기대하는 기준이다.', sources: [AE_REG] },
        { status: 'plan', from: '2026-12-08', name: '연방 기관의 AI 사용 법령', text: '정부 기관만 대상이다. 시행일은 아직 나오지 않았다.', sources: [AE_REG] },
      ],
      next: [],
    },
    {
      id: 'SA', name: '사우디아라비아', form: 'none', lat: 24, lng: 44.5, iso: ['682'], zoom: 5,
      headline: '강제력 없는 윤리 원칙으로 다뤄요. 법으로 지켜야 하는 건 개인정보보호법뿐이에요.',
      who: '개인정보를 다루는 회사',
      fines: { short: '따로 없음', text: 'AI 전용 벌칙은 없다.', sources: [SA_REG] },
      items: [
        { status: 'guide', from: '2023-09', name: 'AI 윤리 원칙', text: '데이터·AI청이 정한 기준이다. 강제는 아니지만 점검할 때 기준으로 쓴다.', sources: [SA_REG] },
        { status: 'plan', name: '책임 있는 AI 정책 초안', text: '2026년 6월에 의견 수렴을 마쳤지만 아직 채택하지 않았다.', sources: [SA_REG] },
      ],
      next: [],
    },
  ];
})();
