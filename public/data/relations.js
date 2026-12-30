// AI 기업 사이의 관계 — 정리 기준: 2026년 12월, 공개 보도 기반.
//
// from → to 방향의 의미는 type마다 다르다 (AI_RELATION_TYPES 참고).
// label:  한 줄 요약 (관계도·목록에 표시)
// detail: 한두 문장 설명
// since:  시작 시점 'YYYY' 또는 'YYYY-MM' (모르면 생략)
// source: 확인한 기사 { title, url } (없으면 화면에서 관련 뉴스 검색 링크를 대신 보여 준다)
//
// 공급망 화면(#supply)의 '계약이 끊기면' 계산에 쓰는 칸 (컴퓨팅·칩 계약에만, 확인된 것만 적는다):
// usdB:   계약 금액 (10억 달러) · gw: 계약 전력 (GW). 둘 중 하나라도 있으면 공급망 화면의 계약 목록에 나온다
// upTo:   true면 '최대 …'인 계약 (다 쓴다고 정해지지 않음)
// term:   기간 한 줄 · cancel: 누가 어떤 때 끊을 수 있는지 한 줄 (모르면 생략 → '공개 안 됨')
// runs:   'now' 지금 쓰고 있음 | 'later' 앞으로 들어올 몫 | 'both'
// seller: 파는 쪽이 이 고객에게 기대는 정도 { share: 0~1, what: 무엇 중의 비율인지, est: 직접 나눈 값이면 true }
// more:   source 말고 더 확인한 자료 [{ title, url }]
window.AI_RELATIONS_AS_OF = '2026년 12월';

// 순서가 곧 색 순서다 (styles.css의 --series-1…6, 색각 이상 검증을 거친 고정 순서).
window.AI_RELATION_TYPES = {
  invest: { label: '투자', out: '투자한 곳', in: '투자받은 곳', directed: true },
  supply: { label: '반도체·장비 공급', out: '공급하는 곳', in: '공급받는 곳', directed: true },
  cloud: { label: '클라우드·컴퓨팅', out: '컴퓨팅을 제공하는 곳', in: '컴퓨팅을 쓰는 곳', directed: true },
  partner: { label: '제휴', out: '제휴', in: '제휴', directed: false },
  alumni: { label: '출신·분사', out: '이곳 출신이 세운 곳', in: '창업자 출신', directed: true },
  own: { label: '인수·자회사', out: '자회사', in: '모회사', directed: true },
};

const OPENAI_ROUND_2026 = {
  title: 'Nvidia와 OpenAI의 1,000억 달러 딜 무산, 이를 대신한 2026년 라운드 (Investing.com)',
  url: 'https://www.investing.com/analysis/nvidia-and-openais-100-billion-deal-is-dead-what-replaced-it-matters-more-200680620',
};
const STARGATE_KOREA = {
  title: 'Samsung, SK Hynix join OpenAI’s Stargate with HBM supply pacts (KED Global)',
  url: 'https://www.kedglobal.com/artificial-intelligence/newsView/ked202510010013',
};
const TML_SEED = {
  title: "Thinking Machines Lab $2B seed: Nvidia, AMD, Cisco… (Techmeme/Reuters)",
  url: 'https://www.techmeme.com/250715/p18',
};

const OPENAI_FILINGS = {
  title: 'Only Two of Eight Suppliers Disclosed Their Revenue From OpenAI — 공급사 공시 정리 (StockTitan)',
  url: 'https://www.stocktitan.net/articles/openai-suppliers-nvidia-amd-broadcom-contracts-december-2026',
};
const ANTHROPIC_S1A = {
  title: 'Anthropic Details Long-Term Compute Commitments in Amended IPO Filing (Unite.AI)',
  url: 'https://www.unite.ai/anthropic-details-long-term-compute-commitments-in-amended-ipo-filing/',
};
const ANTHROPIC_S1 = {
  title: "Anthropic's landmark IPO filing shows 12-fold revenue jump, $518B compute bill (InvestmentNews)",
  url: 'https://investmentnews.com/equities/anthropics-landmark-ipo-filing-shows-12-fold-revenue-jump-518b-compute-bill/268391',
};
const COMPUTE_DEALS_2026 = {
  title: 'The 10 Biggest AI Compute Deals of 2026 (Analytics India Magazine)',
  url: 'https://analyticsindiamag.com/global-tech/the-10-biggest-ai-compute-deals-of-2026',
};

// AI 서버를 빌려주는 회사들 (2026년 12월 30일 확인)
const NEBIUS_Q1 = { title: 'Nebius 2026년 1분기 주주 서한 (미국 증권거래위원회 공시)', url: 'https://www.sec.gov/Archives/edgar/data/0001513845/000110465926059872/tm2614392d1_ex99-2.htm' };
const NEBIUS_Q3 = { title: 'Nebius Q3 2026: Revenue, ARR and Targets (StockTitan)', url: 'https://www.stocktitan.net/articles/nebius-q3-2026-earnings-revenue-arr-targets' };
const NEBIUS_META = { title: 'Nebius jumps after company inks $27 billion infrastructure deal with Meta (CNBC)', url: 'https://www.cnbc.com/2026/03/16/meta-nebius-ai-infrastructure.html' };
const NSCALE_S1A = { title: 'Nscale 상장 서류 수정본 S-1/A (미국 증권거래위원회, 2026-11-12)', url: 'https://www.sec.gov/Archives/edgar/data/0002110365/000119312526458722/ck0002110365-20261112.htm' };
const NSCALE_DELAY = { title: 'Nscale Postpones IPO to 2027 (BigGo Finance, 2026-12-03)', url: 'https://finance.biggo.com/news/fec040f4-9e26-4e13-b94b-d2622b2f4caa' };
const CRUSOE_F = { title: 'Crusoe Announces Series F Funding (Crusoe 공식)', url: 'https://www.crusoe.ai/resources/newsroom/crusoe-announces-series-f-funding' };
const CRUSOE_MS = { title: 'Crusoe Announces New 900 MW AI Factory Campus in Abilene (Crusoe 보도자료)', url: 'https://lite.aol.com/tech/story/0022/20260327/9679604.htm' };
const LAMBDA_VC = { title: 'Lambda IPO Status: 앤트로픽 상장 서류 인용 (Value Add VC)', url: 'https://valueaddvc.com/blog/lambda-ipo-2027-valuation' };
const IREN_NVIDIA = { title: 'NVIDIA and IREN Announce Strategic Partnership (NVIDIA 공식)', url: 'https://nvidianews.nvidia.com/news/nvidia-and-iren-announce-strategic-partnership-to-accelerate-deployment-of-up-to-5-gigawatts-of-ai-infrastructure' };
const IREN_MS = { title: 'Microsoft enters approximately $9.7B deal with IREN (AP/Yahoo)', url: 'https://finance.yahoo.com/news/microsoft-enters-approximately-9-7b-122940396.html' };
const IREN_Q1 = { title: 'IREN Reports Q1 FY27 Results (미국 증권거래위원회 공시)', url: 'https://www.sec.gov/Archives/edgar/data/0001878848/000187884826000065/irenreportsq1-fy27result.htm' };

// 로봇·자율주행과 AI 서비스 회사들 (2026년 12월 30일 확인)
const TESLA_10Q = { title: 'Tesla 2026년 3분기 보고서 10-Q (미국 증권거래위원회)', url: 'https://www.sec.gov/Archives/edgar/data/0001318605/000162828026066775/tsla-20260930.htm' };
const TESLA_Q4 = { title: 'Tesla 2025년 4분기 실적 자료 (미국 증권거래위원회)', url: 'https://www.sec.gov/Archives/edgar/data/1318605/000162828026003837/exhibit991.htm' };
const TESLA_SAMSUNG = { title: 'Tesla signs $16.5B chip manufacturing contract with Samsung (SiliconANGLE)', url: 'https://siliconangle.com/2025/07/28/tesla-signs-16-5b-chip-manufacturing-contract-samsung/' };
const WAYVE_D = { title: 'Wayve·우버 런던 로보택시와 시리즈 D 투자자 (The Cap Table)', url: 'https://thecaptable.co.uk/article/wayve-and-uber-launch-london-s-first-robotaxi-service-six-months-after-a-1-5bn-series-d-at-8-6bn' };
const FIGURE_C = { title: 'Figure Series C (Figure 공식)', url: 'https://www.figure.ai/news/series-c' };
const PI_WIKI = { title: 'Physical Intelligence 투자 이력 (위키백과 영문)', url: 'https://en.wikipedia.org/wiki/Physical_Intelligence_Inc.' };
const UNITREE_VA = { title: 'Unitree Robotics 투자·상장 정리 (Venture Atlas)', url: 'https://www.ventureatlas.org/company/unitree-robotics' };
const LOVABLE_B = { title: 'Lovable Series B (Lovable 공식)', url: 'https://lovable.dev/blog/series-b' };
const REPLIT_TC = { title: 'Replit 회사 정리 (Techcandor, 2026-12-17)', url: 'https://techcandor.com/company/replit' };
const SIERRA_E = { title: 'Bret Taylor\'s Sierra raises nearly $1B (CNBC)', url: 'https://www.cnbc.com/2026/05/04/bret-taylor-sierra-fundraise-openai.html' };
const RUNWAY_E = { title: 'Runway raises $315M at $5.3B valuation (TechCrunch)', url: 'https://techcrunch.com/2026/02/10/ai-video-startup-runway-raises-315m-at-5-3b-valuation-eyes-more-capable-world-models/' };
const RUNWAY_WIKI = { title: 'Runway 투자 이력 (위키백과 영문)', url: 'https://en.wikipedia.org/wiki/Runway_(company)' };

window.AI_RELATIONS = [
  // ───────── 투자 (투자자 → 투자받은 기업) ─────────
  { from: 'microsoft', to: 'openai', type: 'invest', label: '주요 주주 (약 24%)', since: '2019', detail: '2019년부터 130억 달러 이상을 투자했다. 2025년 10월 구조 개편 때 약 27%였던 지분은 이후 투자 라운드를 거쳐 2026년 9월 말 약 24%다(전환 기준).', source: OPENAI_FILINGS },
  { from: 'softbank', to: 'openai', type: 'invest', label: '400억 + 300억 달러 투자', since: '2025', detail: '2025년 400억 달러 라운드를 주도했고, 2026년 1,220억 달러 라운드에 300억 달러를 더 넣었다.', source: OPENAI_ROUND_2026 },
  { from: 'amazon', to: 'openai', type: 'invest', label: '최대 500억 달러 투자', since: '2026-02', detail: '2026년 2월 OpenAI의 1,100억 달러(최종 1,220억 달러) 라운드에 최대 500억 달러를 넣기로 했다.', source: OPENAI_ROUND_2026 },
  { from: 'nvidia', to: 'openai', type: 'invest', label: '300억 달러 투자', since: '2026-02', detail: '2025년에 밝힌 최대 1,000억 달러 투자 구상은 무산됐고, 대신 2026년 라운드에 300억 달러를 투자했다.', source: OPENAI_ROUND_2026 },
  { from: 'openai', to: 'cursor', type: 'invest', label: '초기 투자', since: '2023', detail: 'OpenAI 스타트업 펀드가 2023년 Anysphere(커서)의 시드 투자를 주도했다.' },
  { from: 'amazon', to: 'anthropic', type: 'invest', label: '80억 달러 투자', since: '2023', detail: '2023~2024년 총 80억 달러를 투자한 주요 주주다.' },
  { from: 'alphabet', to: 'anthropic', type: 'invest', label: '30억 달러 이상 투자', since: '2023', detail: '2023년부터 여러 차례 투자한 주요 주주다.' },
  { from: 'microsoft', to: 'anthropic', type: 'invest', label: '최대 50억 달러 투자', since: '2025-11', detail: '2025년 11월 엔비디아와 함께 투자를 발표했다.' },
  { from: 'nvidia', to: 'anthropic', type: 'invest', label: '최대 100억 달러 투자', since: '2025-11', detail: '2025년 11월 투자를 발표하고 Claude를 엔비디아 시스템에 맞춰 최적화하기로 했다.' },
  { from: 'salesforce', to: 'anthropic', type: 'invest', label: '투자', since: '2023', detail: 'Salesforce Ventures가 2023년 투자했다.' },
  { from: 'tsmc', to: 'anthropic', type: 'invest', label: '5억 달러 투자 (약 0.03%)', since: '2026-11', detail: '2026년 11월 앤트로픽 상장 때 공모가(주당 83달러)로 약 602만 주를 샀다. 단순 지분 투자라고 밝혔다.', source: { title: 'TSMC acquires 0.03% stake in Anthropic for US$500 million (Focus Taiwan)', url: 'https://focustaiwan.tw/business/202611190023' } },
  { from: 'meta', to: 'scale-ai', type: 'invest', label: '지분 49% (143억 달러)', since: '2025-06', detail: '2025년 6월 143억 달러에 지분 49%를 사들였다.' },
  { from: 'asml', to: 'mistral', type: 'invest', label: '주요 주주 (약 11%)', since: '2025-09', detail: '2025년 9월 시리즈 C를 13억 유로로 주도했고, 2026년 9월 시리즈 D에도 4억 유로를 넣어 약 11% 지분을 유지했다.', source: { title: 'ASML maintains stake in Mistral with 400 million (Techzine)', url: 'https://www.techzine.eu/news/applications/144205/asml-maintains-stake-in-mistral-with-400-million/' } },
  { from: 'samsung', to: 'mistral', type: 'invest', label: '시리즈 D 주도', since: '2026-09', detail: '2026년 9월 30억 유로 규모 시리즈 D를 이끌었다. 삼성전자가 넣은 금액은 공개되지 않았다.', source: { title: 'Mistral raises €3B as sovereign AI becomes big business (TechCrunch)', url: 'https://techcrunch.com/2026/09/08/mistral-raises-e3b-as-sovereign-ai-becomes-big-business/' } },
  { from: 'nvidia', to: 'mistral', type: 'invest', label: '투자', since: '2024', detail: '여러 투자 라운드에 참여했다.' },
  { from: 'microsoft', to: 'mistral', type: 'invest', label: '1,500만 유로 투자', since: '2024-02', detail: '2024년 소규모 지분 투자와 함께 Azure에서 Mistral 모델을 제공하는 제휴를 맺었다.' },
  { from: 'alibaba', to: 'moonshot', type: 'invest', label: '주요 주주', since: '2024', detail: '2024년 대규모 투자로 주요 주주가 됐다.' },
  { from: 'tencent', to: 'moonshot', type: 'invest', label: '투자', since: '2024', detail: '2024년 투자 라운드에 참여했다.' },
  { from: 'alibaba', to: 'zhipu', type: 'invest', label: '투자', since: '2023', detail: '상장 전 투자 라운드에 참여했다.' },
  { from: 'tencent', to: 'deepseek', type: 'invest', label: '투자 (첫 외부 라운드)', since: '2026', detail: '2026년 딥시크가 처음 받은 외부 투자(약 500억 위안)에 참여했다.', source: { title: 'DeepSeek Reaches $52 Billion Valuation in Round Backed by Tencent, CATL (Caixin Global)', url: 'https://www.caixinglobal.com/2026-07-17/deepseek-reaches-52-billion-valuation-in-round-backed-by-tencent-catl-102465358.html' } },
  { from: 'tencent', to: 'zhipu', type: 'invest', label: '투자', since: '2023', detail: '상장 전 투자 라운드에 참여했다.' },
  { from: 'alibaba', to: 'minimax', type: 'invest', label: '투자', since: '2024', detail: '2024년 6억 달러 투자 라운드를 주도했다.' },
  { from: 'tencent', to: 'minimax', type: 'invest', label: '투자', since: '2023', detail: '초기 투자사다.' },
  { from: 'nvidia', to: 'coreweave', type: 'invest', label: '지분 투자', since: '2023', detail: '지분을 보유한 주요 주주이고, 쓰이지 않은 클라우드 용량을 사 주는 계약도 맺었다.' },
  { from: 'nvidia', to: 'nebius', type: 'invest', label: '20억 달러 투자', since: '2026-03', detail: '2026년 3월 20억 달러를 투자했다. 네비우스가 1분기에 모은 63억 달러에 들어 있다.', source: NEBIUS_Q1 },
  { from: 'nvidia', to: 'nscale', type: 'invest', label: '전환사채 10억 달러', since: '2026-09', detail: '2026년 9월 33억 6,000만 달러 전환사채 가운데 10억 달러를 맡기로 했다. 상장하면 의결권 없는 주식으로 바뀐다.', source: NSCALE_S1A },
  { from: 'nvidia', to: 'crusoe', type: 'invest', label: '투자', since: '2026-09', detail: '2026년 9월 39억 달러 시리즈 F의 투자자로 이름을 올렸다. 엔비디아 몫은 공개되지 않았다.', source: CRUSOE_F },
  { from: 'nvidia', to: 'lambda', type: 'invest', label: '투자', since: '2025-02', detail: '2025년 2월 시리즈 D에 참여했다. 람다에 판 GPU 약 1만 8,000개를 4년간 15억 달러에 다시 빌려 쓰기로 했다는 보도도 있다.', source: LAMBDA_VC },
  { from: 'nvidia', to: 'iren', type: 'invest', label: '최대 21억 달러를 투자할 권리', since: '2026-05', detail: '2026년 5월, 5년 안에 IREN 주식 3,000만 주를 주당 70달러에 살 수 있는 권리를 받았다. 아직 투자한 것은 아니다. 최대 5GW 규모 AI 인프라도 함께 짓기로 했다.', source: IREN_NVIDIA },
  { from: 'nvidia', to: 'perplexity', type: 'invest', label: '투자', since: '2024', detail: '여러 투자 라운드에 참여했다.' },
  { from: 'softbank', to: 'perplexity', type: 'invest', label: '투자', since: '2024', detail: '비전펀드 2를 통해 투자했다.' },
  { from: 'nvidia', to: 'cohere', type: 'invest', label: '투자', since: '2023', detail: '2023년 투자 라운드에 참여했다.' },
  { from: 'oracle', to: 'cohere', type: 'invest', label: '투자·제휴', since: '2023', detail: '2023년 투자했고, 오라클 클라우드(OCI)에서 Cohere 모델을 제공한다.' },
  { from: 'salesforce', to: 'cohere', type: 'invest', label: '투자', since: '2023', detail: 'Salesforce Ventures가 투자했다.' },
  { from: 'nvidia', to: 'sakana', type: 'invest', label: '투자', since: '2024', detail: '2024년 투자하고 일본 AI 연구에서 협력한다.' },
  { from: 'nvidia', to: 'databricks', type: 'invest', label: '투자', since: '2023', detail: '2023년부터 투자 라운드에 참여했다.' },
  { from: 'nvidia', to: 'spacex-xai', type: 'invest', label: '투자 (xAI 시절)', since: '2024', detail: 'SpaceX에 합병되기 전 xAI의 투자 라운드에 참여했다.' },
  { from: 'alphabet', to: 'ssi', type: 'invest', label: '투자·TPU 공급', since: '2025-04', detail: '2025년 4월 투자했고, SSI는 연구에 구글 TPU를 쓴다.' },
  { from: 'nvidia', to: 'ssi', type: 'invest', label: '투자·장기 파트너십', since: '2025-04', detail: '2025년 4월 투자 라운드에 참여했고, 2026년 7월 장기 파트너십을 맺으며 추가로 투자했다 (금액 비공개).', source: { title: "Ilya Sutskever's Safe Superintelligence partners with Nvidia (TechCrunch)", url: 'https://techcrunch.com/2026/07/27/ilya-sutskevers-safe-superintelligence-partners-with-nvidia-to-scale-its-ai-research/' } },
  { from: 'nvidia', to: 'thinking-machines', type: 'invest', label: '투자', since: '2025-07', detail: '2025년 20억 달러 시드 라운드에 참여했다.', source: TML_SEED },
  { from: 'amd', to: 'thinking-machines', type: 'invest', label: '투자', since: '2025-07', detail: 'AMD 벤처스가 2025년 시드 라운드에 참여했다.', source: TML_SEED },
  { from: 'microsoft', to: 'g42', type: 'invest', label: '15억 달러 투자', since: '2024-04', detail: '2024년 지분 투자와 함께 Azure 기반 협력을 맺었다.' },
  { from: 'samsung', to: 'rebellions', type: 'invest', label: '투자', since: '2025', detail: '삼성벤처투자가 2025년 시리즈 C에 참여했다.', source: { title: '리벨리온, Arm 전략적 투자 3400억 조달 (이데일리)', url: 'https://www.edaily.co.kr/News/Read?mediaCodeNo=257&newsId=02961846642305368' } },
  { from: 'arm', to: 'rebellions', type: 'invest', label: '전략적 투자', since: '2025', detail: '2025년 시리즈 C에 전략적 투자자로 참여했다. Arm의 첫 아시아·태평양 스타트업 투자다.', source: { title: '리벨리온, Arm 전략적 투자 3400억 조달 (이데일리)', url: 'https://www.edaily.co.kr/News/Read?mediaCodeNo=257&newsId=02961846642305368' } },
  { from: 'salesforce', to: 'hugging-face', type: 'invest', label: '투자 (시리즈 D 주도)', since: '2023-08', detail: 'Salesforce Ventures가 2023년 시리즈 D를 주도했다.' },
  { from: 'alphabet', to: 'hugging-face', type: 'invest', label: '투자', since: '2023-08', detail: '2023년 시리즈 D에 참여했다.' },
  { from: 'amazon', to: 'hugging-face', type: 'invest', label: '투자', since: '2023-08', detail: '2023년 시리즈 D에 참여했다.' },
  { from: 'nvidia', to: 'hugging-face', type: 'invest', label: '투자 · 인수 추진 중', since: '2023-08', detail: '2023년 시리즈 D에 참여했다. 2026년 9월 129억 달러에 인수하기로 합의했지만 미국·EU 경쟁 당국이 살펴보고 있어 아직 끝나지 않았다 (2027년 상반기 완료 예상).', source: { title: 'Nvidia confirms it will buy Hugging Face for $12.9 billion (TechCrunch)', url: 'https://techcrunch.com/2026/09/03/nvidia-confirms-it-will-buy-hugging-face-for-12-9-billion/' } },
  { from: 'g42', to: 'cerebras', type: 'invest', label: '투자·최대 고객', since: '2023', detail: '지분을 보유했고, 슈퍼컴퓨터 Condor Galaxy를 함께 만든 최대 고객이다.' },
  { from: 'tesla', to: 'spacex-xai', type: 'invest', label: '20억 달러 투자', since: '2026-01', detail: '2026년 1월 xAI에 약 20억 달러를 넣기로 했고, SpaceX와 xAI가 합치면서 SpaceX 주식으로 바뀌었다. 2026년 9월 말 가치는 28억 6,500만 달러다. 두 회사 모두 일론 머스크가 이끈다.', source: TESLA_10Q },
  { from: 'nvidia', to: 'figure', type: 'invest', label: '투자', since: '2024-02', detail: '2024년 시리즈 B에 이어 2025년 9월 시리즈 C에도 참여했다. 금액은 공개되지 않았다.', source: FIGURE_C },
  { from: 'microsoft', to: 'figure', type: 'invest', label: '투자', since: '2024-02', detail: '2024년 2월 6억 7,500만 달러 시리즈 B에 참여했다. 2025년 시리즈 C 투자자 명단에는 없다.', source: { title: 'Figure AI 투자·제휴 이력 (LeadWave)', url: 'https://getleadwave.io/dossier/figure-ai' } },
  { from: 'openai', to: 'figure', type: 'invest', label: '투자 (협력은 끝남)', since: '2024-02', detail: 'OpenAI 스타트업 펀드가 2024년 2월 시리즈 B에 참여하고 로봇용 모델을 함께 만들었지만, 2025년 2월 협력을 끝냈다.', source: { title: 'Figure AI 투자·제휴 이력 (LeadWave)', url: 'https://getleadwave.io/dossier/figure-ai' } },
  { from: 'salesforce', to: 'figure', type: 'invest', label: '투자', since: '2025-09', detail: '2025년 9월 시리즈 C에 참여했다.', source: FIGURE_C },
  { from: 'alphabet', to: 'physical-intelligence', type: 'invest', label: '투자 주도', since: '2025-11', detail: '알파벳의 투자사 CapitalG가 2025년 11월 6억 달러 투자를 이끌었다.', source: PI_WIKI },
  { from: 'openai', to: 'physical-intelligence', type: 'invest', label: '투자', since: '2024-11', detail: '2024년 11월 4억 달러 투자에 참여했다.', source: PI_WIKI },
  { from: 'softbank', to: 'wayve', type: 'invest', label: '투자 주도', since: '2026-02', detail: '2026년 2월 12억 달러 시리즈 D를 소프트뱅크 비전펀드 2가 다른 투자사 두 곳과 함께 이끌었다.', source: WAYVE_D },
  { from: 'nvidia', to: 'wayve', type: 'invest', label: '투자', since: '2026-02', detail: '2026년 2월 시리즈 D에 참여했다. 금액은 공개되지 않았다.', source: WAYVE_D },
  { from: 'microsoft', to: 'wayve', type: 'invest', label: '투자', since: '2026-02', detail: '2026년 2월 시리즈 D에 참여했다. 금액은 공개되지 않았다.', source: WAYVE_D },
  { from: 'tencent', to: 'unitree', type: 'invest', label: '투자', since: '2025-06', detail: '2025년 6월 시리즈 C에 참여했고, 2026년 8월 상장 때도 주식을 배정받았다.', source: UNITREE_VA },
  { from: 'alibaba', to: 'unitree', type: 'invest', label: '투자', since: '2025-06', detail: '2025년 6월 시리즈 C에 참여했다.', source: UNITREE_VA },
  { from: 'openai', to: 'harvey', type: 'invest', label: '첫 투자자', since: '2022-11', detail: 'OpenAI 스타트업 펀드가 2022년 첫 투자를 이끌었고, 2024년 7월 시리즈 C에도 참여했다.', source: { title: 'Harvey 투자 이력 (위키백과 영문)', url: 'https://en.wikipedia.org/wiki/Harvey_(software)' } },
  { from: 'alphabet', to: 'sierra', type: 'invest', label: '투자 주도', since: '2026-05', detail: '알파벳의 투자사 GV가 2026년 5월 9억 5,000만 달러 투자를 함께 이끌었고, 11월 라운드에도 참여했다.', source: SIERRA_E },
  { from: 'alphabet', to: 'lovable', type: 'invest', label: '투자 주도', since: '2025-12', detail: '알파벳의 투자사 CapitalG가 2025년 12월 3억 3,000만 달러 투자를 함께 이끌었다.', source: LOVABLE_B },
  { from: 'nvidia', to: 'lovable', type: 'invest', label: '투자', since: '2025-12', detail: '엔비디아의 투자사 NVentures가 2025년 12월 시리즈 B에 참여했다.', source: LOVABLE_B },
  { from: 'salesforce', to: 'lovable', type: 'invest', label: '투자', since: '2025-12', detail: '세일즈포스 벤처스가 2025년 12월 시리즈 B에 참여했다.', source: LOVABLE_B },
  { from: 'databricks', to: 'lovable', type: 'invest', label: '투자', since: '2025-12', detail: '데이터브릭스 벤처스가 2025년 12월 시리즈 B에 참여했다.', source: LOVABLE_B },
  { from: 'databricks', to: 'replit', type: 'invest', label: '투자', since: '2026-03', detail: '데이터브릭스 벤처스가 2026년 3월 시리즈 D에 참여했다.', source: { title: 'Replit raises $400M (Replit 공식)', url: 'https://replit.com/blog/replit-raises-400-million-dollars' } },
  { from: 'alphabet', to: 'replit', type: 'invest', label: '투자·클라우드', since: '2025-09', detail: '구글의 AI 퓨처스 펀드가 2025년 9월 시리즈 C에 참여했다. 레플릿으로 만든 앱은 구글 클라우드에서 돌아간다.', source: REPLIT_TC },
  { from: 'nvidia', to: 'suno', type: 'invest', label: '투자', since: '2025-11', detail: '엔비디아의 투자사 NVentures가 2025년 11월 2억 5,000만 달러 투자에 참여했다.', source: { title: 'Nvidia backs $250M funding round for Suno (SiliconANGLE)', url: 'https://siliconangle.com/2025/11/19/nvidia-backs-250m-funding-round-ai-music-startup-suno/' } },
  { from: 'nvidia', to: 'runway', type: 'invest', label: '투자', since: '2023-06', detail: '2023년 시리즈 C에 이어 2026년 2월 3억 1,500만 달러 투자에도 참여했다.', source: RUNWAY_E },
  { from: 'amd', to: 'runway', type: 'invest', label: '투자', since: '2026-02', detail: 'AMD 벤처스가 2026년 2월 시리즈 E에 참여했다.', source: RUNWAY_E },
  { from: 'alphabet', to: 'runway', type: 'invest', label: '투자', since: '2023-06', detail: '2023년 6월 1억 4,100만 달러 투자에 구글이 참여했다.', source: RUNWAY_WIKI },
  { from: 'salesforce', to: 'runway', type: 'invest', label: '투자', since: '2023-06', detail: '2023년 6월 1억 4,100만 달러 투자에 참여했다.', source: RUNWAY_WIKI },

  // ───────── 인수·자회사 (모회사 → 자회사) ─────────
  { from: 'alphabet', to: 'google-deepmind', type: 'own', label: '자회사 (2014년 인수)', since: '2014', detail: '2014년 딥마인드를 인수했고, 2023년 구글 브레인과 합쳐 구글 딥마인드가 됐다.' },
  { from: 'softbank', to: 'arm', type: 'own', label: '모회사 (약 90%)', since: '2016', detail: '2016년 320억 달러에 인수했고, 2023년 재상장 뒤에도 약 90%를 보유한다.' },
  { from: 'spacex-xai', to: 'cursor', type: 'own', label: '자회사 (2026년 인수)', since: '2026-06', detail: '2026년 6월 600억 달러(전액 주식) 인수를 발표하고 8월 마무리했다. 11월 30일 앱 이름이 Grok Build로 바뀌었다.', source: { title: 'SpaceX to acquire the AI coding startup Cursor for $60 billion (CNBC)', url: 'https://www.cnbc.com/2026/06/16/spacex-spcx-cursor-acquisition-ipo.html' } },
  { from: 'alphabet', to: 'waymo', type: 'own', label: '자회사', since: '2016', detail: '2009년 구글의 자율주행 연구로 시작해 2016년 따로 세운 회사다. 2026년 2월 외부 투자를 받은 뒤에도 알파벳이 최대주주다.', source: { title: 'Waymo raises $16B (Yahoo Finance)', url: 'https://finance.yahoo.com/news/waymo-raises-16b-major-funding-125300844.html' } },
  { from: 'samsung', to: 'rainbow-robotics', type: 'own', label: '최대주주 (35.0%)', since: '2023-01', detail: '2023년 지분 투자로 시작해 2025년 35.0%까지 늘리고 자회사로 편입했다.', source: { title: '이정호 레인보우로보틱스 대표이사 (비즈니스포스트)', url: 'https://www.businesspost.co.kr/BP?command=article_view&num=448089' } },

  // ───────── 반도체·장비 공급 (공급사 → 고객) ─────────
  { from: 'tsmc', to: 'nvidia', type: 'supply', label: 'GPU 위탁생산', detail: '엔비디아 AI GPU를 생산하고 CoWoS 첨단 패키징을 맡는다.' },
  { from: 'tsmc', to: 'amd', type: 'supply', label: 'GPU·CPU 위탁생산', detail: 'Instinct GPU와 EPYC CPU를 생산한다.' },
  { from: 'tsmc', to: 'apple', type: 'supply', label: '칩 위탁생산', detail: '아이폰·맥에 들어가는 Apple 실리콘을 생산한다.' },
  { from: 'tsmc', to: 'broadcom', type: 'supply', label: '맞춤형 칩 생산', detail: '구글 TPU 등 브로드컴이 설계한 AI 칩을 생산한다.' },
  { from: 'tsmc', to: 'cerebras', type: 'supply', label: '웨이퍼 칩 생산', detail: '웨이퍼 한 장 크기의 WSE 칩을 생산한다.' },
  { from: 'asml', to: 'tsmc', type: 'supply', label: 'EUV 노광장비', detail: '첨단 공정에 필요한 EUV 노광장비를 공급한다.' },
  { from: 'asml', to: 'samsung', type: 'supply', label: 'EUV 노광장비', detail: '메모리·파운드리 첨단 공정에 EUV 장비를 공급한다.' },
  { from: 'asml', to: 'sk-hynix', type: 'supply', label: 'EUV 노광장비', detail: 'D램 첨단 공정에 EUV 장비를 공급한다.' },
  { from: 'sk-hynix', to: 'nvidia', type: 'supply', label: 'HBM 주 공급사', detail: '엔비디아 AI GPU에 들어가는 고대역폭 메모리(HBM)의 최대 공급사다.' },
  { from: 'micron', to: 'nvidia', type: 'supply', label: 'HBM4 공급', since: '2026-03', detail: '엔비디아 베라 루빈용 HBM4를 대량 생산한다고 발표했다. 2027년 HBM 물량은 모두 팔렸다.', source: { title: 'Micron enters high-volume production of HBM4 for Nvidia Vera Rubin (Tom’s Hardware)', url: 'https://www.tomshardware.com/pc-components/dram/micron-enters-high-volume-production-of-hbm4-for-nvidia-vera-rubin' } },
  { from: 'samsung', to: 'nvidia', type: 'supply', label: 'HBM 공급', since: '2025', detail: '2025년 HBM3E 품질 검증을 통과해 엔비디아에 HBM을 공급한다.' },
  { from: 'samsung', to: 'amd', type: 'supply', label: 'HBM 공급', detail: 'AMD Instinct GPU에 HBM3E를 공급한다.' },
  { from: 'samsung', to: 'openai', type: 'supply', label: '스타게이트 메모리', since: '2025-10', detail: '2025년 10월 스타게이트에 HBM·D램을 공급하고 한국에 데이터센터를 짓는 의향서를 맺었다.', source: STARGATE_KOREA },
  { from: 'sk-hynix', to: 'openai', type: 'supply', label: '스타게이트 메모리', since: '2025-10', detail: '2025년 10월 삼성전자와 함께 스타게이트에 월 최대 90만 장 규모의 D램 웨이퍼를 공급하기로 했다.', source: STARGATE_KOREA },
  { from: 'arm', to: 'nvidia', type: 'supply', label: 'CPU 설계 IP', detail: '엔비디아 Grace CPU가 Arm 아키텍처를 쓴다.' },
  { from: 'arm', to: 'apple', type: 'supply', label: 'CPU 설계 IP', detail: 'Apple 실리콘이 Arm 아키텍처를 쓴다.' },
  { from: 'broadcom', to: 'alphabet', type: 'supply', label: 'TPU 공동 개발', detail: '구글 TPU를 함께 설계하고 공급한다.' },
  { from: 'broadcom', to: 'meta', type: 'supply', label: '맞춤형 AI 칩', detail: 'Meta의 자체 AI 칩(MTIA)을 함께 만든다.' },
  { from: 'broadcom', to: 'openai', type: 'supply', label: '맞춤형 칩 10GW', since: '2025-10', detail: '2025년 10월 OpenAI 자체 AI 가속기 10GW를 함께 개발해 2029년 말까지 배치하기로 했다. 2026년 6월 첫 칩을 공개했다. 금액은 밝히지 않았다.', gw: 10, term: '2029년 말까지', runs: 'later', source: OPENAI_FILINGS },
  { from: 'broadcom', to: 'anthropic', type: 'supply', label: 'TPU 장비 임차 1,612억 달러', since: '2025-12', detail: '2025년 210억 달러어치 TPU 랙 주문으로 시작했다. 상장 서류에는 브로드컴·금융사와 맺은 5년 장비 임차 계약이 이자를 빼고 약 1,612억 달러라고 적혀 있다. 일부는 2026년, 대부분은 2027년부터 들어온다.', usdB: 161.2, gw: 3.5, term: '장비마다 5년', cancel: '빌리는 동안 취소할 수 없다. 앤트로픽이 돈을 내지 못하는 등 부도가 나면 빌려준 쪽이 끊을 수 있다.', runs: 'later', source: ANTHROPIC_S1A, more: [{ title: 'Anthropic adds compute deal with Google and Broadcom (TNW)', url: 'https://thenextweb.com/news/anthropic-google-broadcom-compute-deal' }] },
  { from: 'nvidia', to: 'openai', type: 'supply', label: 'GPU 5GW', since: '2026-02', detail: '2026년 투자와 함께 OpenAI가 엔비디아 시스템으로 추론 3GW·학습 2GW를 쓰기로 했다. 엔비디아는 2026년 8월 OpenAI 쪽 데이터센터 임차료·전기료를 최대 1,050억 달러까지 보증했다.', gw: 5, runs: 'both', source: OPENAI_ROUND_2026, more: [OPENAI_FILINGS] },
  { from: 'nvidia', to: 'microsoft', type: 'supply', label: 'GPU 공급', detail: 'Azure AI 인프라의 핵심 GPU 공급사다.' },
  { from: 'nvidia', to: 'meta', type: 'supply', label: 'GPU 공급', detail: 'Meta의 대규모 학습 클러스터에 GPU를 공급한다.' },
  { from: 'nvidia', to: 'oracle', type: 'supply', label: 'GPU 공급', detail: '오라클 클라우드와 스타게이트 데이터센터에 GPU를 공급한다.' },
  { from: 'nvidia', to: 'coreweave', type: 'supply', label: 'GPU 공급', detail: 'GPU 클라우드의 핵심 공급사다.' },
  { from: 'nvidia', to: 'nebius', type: 'supply', label: 'GPU 공급', detail: 'GPU 클라우드의 핵심 공급사다. Meta 계약에는 차세대 Vera Rubin을 쓴다.', source: NEBIUS_META },
  { from: 'nvidia', to: 'nscale', type: 'supply', label: 'GPU 공급', detail: '2026년 8월 말 기준 가동 중인 GPU는 약 2만 5,000개, 계약한 것까지 더하면 46만 개다.', source: { title: 'Nscale 상장 서류 S-1 (미국 증권거래위원회, 2026-09-18)', url: 'https://www.sec.gov/Archives/edgar/data/0002110365/000119312526395475/ck0002110365-20260918.htm' } },
  { from: 'nvidia', to: 'iren', type: 'supply', label: 'GPU 공급', detail: '마이크로소프트에 빌려주는 GB300 GPU 등을 공급한다. 델이 약 58억 달러어치 장비로 만들어 넘긴다.', source: IREN_MS },
  { from: 'nvidia', to: 'spacex-xai', type: 'supply', label: 'GPU 공급', detail: '멤피스 Colossus 슈퍼컴퓨터에 GPU를 공급한다.' },
  { from: 'amd', to: 'openai', type: 'supply', label: 'GPU 최대 6GW', since: '2025-10', detail: '2025년 10월 최대 6GW 규모 Instinct GPU 공급 계약을 맺었고, OpenAI는 AMD 주식 1억 6,000만 주를 살 권리를 받았다. 꼭 사야 하는 몫은 처음 1GW이고, 2026년 6월 분기 보고서부터는 \'구속력\'이라는 말이 빠졌다.', gw: 6, upTo: true, runs: 'later', source: OPENAI_FILINGS },
  { from: 'amd', to: 'oracle', type: 'supply', label: 'GPU 공급', since: '2025-10', detail: '2025년 10월 오라클 클라우드에 MI450 GPU 5만 개를 배치한다고 발표했다.' },
  { from: 'amd', to: 'meta', type: 'supply', label: 'GPU 최대 6GW', since: '2026-02', detail: '2026년 2월 Instinct GPU를 5년 동안 최대 6GW까지 쓰기로 했다. 최대 600억 달러 규모로 보도됐다.', usdB: 60, gw: 6, upTo: true, term: '5년', runs: 'both', source: COMPUTE_DEALS_2026 },
  { from: 'amd', to: 'anthropic', type: 'supply', label: '컴퓨팅 200억 달러 이상', since: '2026', detail: '앤트로픽 상장 서류에 200억 달러를 넘을 것으로 보이는 컴퓨팅 공급 계약과, AMD가 앤트로픽 주식을 최대 50억 달러어치 사기로 한 내용이 있다.', usdB: 20, runs: 'later', source: ANTHROPIC_S1 },
  { from: 'cerebras', to: 'openai', type: 'supply', label: '추론 컴퓨팅 200억 달러+', since: '2026-01', detail: '750MW 규모 저지연 추론 컴퓨팅 계약이고 1.25GW를 더 살 수 있는 권리가 있다. 2026년 9월 말까지 넘겨준 양이 계약보다 적었다.', usdB: 20, gw: 0.75, term: '2028년까지', cancel: '정해진 날보다 90일 넘게 늦어진 몫은 어느 쪽이든 끊을 수 있다. 2026년에 그렇게 될 몫은 5%가 안 된다고 회사는 봤다.', runs: 'both', seller: { share: 0.34, what: '세레브라스 매출 (2026년 9월 분기)' }, source: OPENAI_FILINGS, more: [{ title: 'Cerebras scores OpenAI deal worth over $10 billion (CNBC)', url: 'https://www.cnbc.com/2026/01/14/cerebras-scores-openai-deal-worth-over-10-billion.html' }] },
  { from: 'furiosa', to: 'lg-ai-research', type: 'supply', label: 'NPU 공급', since: '2025-07', detail: '2025년 LG AI연구원이 엑사원 추론에 퓨리오사의 RNGD 칩을 도입했다.' },
  { from: 'samsung', to: 'tesla', type: 'supply', label: 'AI6 칩 위탁생산 165억 달러', since: '2025-07', detail: '삼성전자가 2025년 7월 약 22조 8,000억 원짜리 위탁생산 계약을 공시했고 (고객 이름은 비공개), 일론 머스크가 테슬라의 AI6 칩이라고 밝혔다. 텍사스 테일러 공장에서 만든다. 테슬라는 AI6 생산을 2028년으로 잡고 있다.', usdB: 16.5, term: '2033년 말까지', runs: 'later', more: [TESLA_Q4], source: TESLA_SAMSUNG },
  { from: 'nvidia', to: 'tesla', type: 'supply', label: 'GPU 공급', detail: '테슬라가 자율주행과 로봇을 학습시키는 데이터센터 Cortex 1은 엔비디아 H100으로 환산해 10만 개가 넘는 규모다.', source: TESLA_Q4 },

  // ───────── 클라우드·컴퓨팅 (제공 → 사용) ─────────
  { from: 'microsoft', to: 'openai', type: 'cloud', label: 'Azure (2,500억 달러 추가 계약)', since: '2019', detail: '2019년부터 OpenAI의 주 클라우드였고, 2025년 10월 개편 때 OpenAI가 Azure를 2,500억 달러어치 더 쓰기로 했다.', usdB: 250, runs: 'both', seller: { share: 0.45, what: '마이크로소프트 기업용 수주잔고 (2025년 12월 말, 회사 발표)' }, source: OPENAI_FILINGS },
  { from: 'oracle', to: 'openai', type: 'cloud', label: '스타게이트 (3,000억 달러)', since: '2025-07', detail: '5년간 3,000억 달러가 넘는 컴퓨팅(최대 4.5GW)을 쓰기로 한 스타게이트 핵심 계약이다. 2026년 3월 애빌린 확장(600MW)은 무산됐지만 본 계약은 그대로다.', usdB: 300, gw: 4.5, term: '5년', runs: 'both', seller: { share: 0.45, what: '오라클 수주잔고 6,640억 달러 (2026년 9월 분기)와 견준 값. 오라클은 고객 이름을 밝히지 않는다', est: true }, source: OPENAI_FILINGS, more: [{ title: 'Oracle and OpenAI scrap planned 600MW Abilene expansion (Tom’s Hardware)', url: 'https://www.tomshardware.com/tech-industry/oracle-and-openai-scrap-planned-600mw-abilene-expansion' }] },
  { from: 'coreweave', to: 'openai', type: 'cloud', label: 'GPU 클라우드 224억 달러', since: '2025', detail: '2025년 세 차례 계약을 합쳐 최대 224억 달러 규모다. 마지막 계약은 2031년 5월까지다.', usdB: 22.4, upTo: true, term: '2031년 5월까지', runs: 'both', seller: { share: 0.17, what: '코어위브 수주잔고 1,323억 달러 (2026년 9월 말)와 견준 최댓값', est: true }, source: OPENAI_FILINGS },
  { from: 'amazon', to: 'openai', type: 'cloud', label: 'AWS 1,380억 달러', since: '2025-11', detail: '2025년 11월 380억 달러 계약을 맺었고, 2026년 초 8년간 1,000억 달러를 더했다. 약 2GW의 Trainium 칩을 쓴다.', usdB: 138, gw: 2, term: '8년', runs: 'both', source: OPENAI_FILINGS, more: [COMPUTE_DEALS_2026] },
  { from: 'amazon', to: 'anthropic', type: 'cloud', label: '주 클라우드 (1,100억 달러 이상)', since: '2023', detail: 'Trainium 칩 기반의 대규모 학습 인프라(Project Rainier)를 제공한다. 앤트로픽은 2026년 5월부터 2036년 4월까지 최소 1,100억 달러를 쓰기로 했고, 덜 써도 차액을 낸다.', usdB: 110, term: '2036년 4월까지', cancel: '취소할 수 없다. 아마존이 중대한 위반을 하고 고치지 않을 때만 예외다.', runs: 'both', source: ANTHROPIC_S1A },
  { from: 'alphabet', to: 'anthropic', type: 'cloud', label: 'TPU·클라우드 (1,213억 달러 이상)', since: '2025-10', detail: '2025년 10월 1GW 이상, TPU 최대 100만 개를 쓰는 계약을 맺었다. 상장 서류에는 2026년 4월부터 2033년 7월까지 최소 1,213억 달러를 쓰고, 덜 써도 차액을 낸다고 적혀 있다.', usdB: 121.3, term: '2033년 7월까지', cancel: '취소할 수 없다. 구글이 중대한 위반을 하고 고치지 않을 때만 예외다.', runs: 'both', source: ANTHROPIC_S1A },
  { from: 'microsoft', to: 'anthropic', type: 'cloud', label: 'Azure 449억 달러 이상', since: '2025-11', detail: '2025년 11월 300억 달러로 시작해, 상장 서류 기준 2026년 11월부터 2033년 6월까지 최소 449억 달러로 늘었다.', usdB: 44.9, term: '2033년 6월까지', cancel: '취소할 수 없다. 마이크로소프트가 중대한 위반을 하거나 정해진 몫을 넘겨주지 못할 때만 예외다.', runs: 'later', source: ANTHROPIC_S1A },
  { from: 'spacex-xai', to: 'anthropic', type: 'cloud', label: 'Colossus 1 (최대 845억 달러)', since: '2026-05', detail: '멤피스 Colossus 1의 300MW, GPU 약 22만 개를 앤트로픽이 빌려 쓴다. 2029년까지 최대 845억 달러이고, 이후 계약까지 더하면 최대 1,205억 달러라는 보도도 있다.', usdB: 84.5, gw: 0.3, upTo: true, term: '2029년까지', cancel: '대부분 90일 전에 알리면 취소할 수 있다.', runs: 'now', source: ANTHROPIC_S1, more: [COMPUTE_DEALS_2026] },
  { from: 'spacex-xai', to: 'alphabet', type: 'cloud', label: 'GPU 11만 개 임대', since: '2026-06', detail: '구글이 2026년 10월부터 2029년 6월까지 엔비디아 GPU 약 11만 개를 빌린다. 한 달 9억 2,000만 달러이고, 총액은 최대 약 253억 달러로 보도됐다.', usdB: 25.3, upTo: true, term: '2029년 6월까지', runs: 'both', source: COMPUTE_DEALS_2026 },
  { from: 'coreweave', to: 'meta', type: 'cloud', label: 'GPU 클라우드 210억 달러', since: '2026-04', detail: 'Meta가 2032년 12월까지 약 210억 달러어치 GPU 클라우드를 쓴다. 엔비디아 Vera Rubin을 일찍 들여놓는 몫도 있다.', usdB: 21, term: '2032년 12월까지', runs: 'both', source: COMPUTE_DEALS_2026 },
  { from: 'coreweave', to: 'microsoft', type: 'cloud', label: 'GPU 클라우드', detail: '초기부터 코어위브의 최대 고객 중 하나다.' },
  { from: 'nebius', to: 'meta', type: 'cloud', label: '전용 120억 + 최대 150억 달러', since: '2025-11', detail: '2026년 3월 계약이다. 전용 용량 120억 달러는 2027년 초부터 5년간 쓴다. 나머지 최대 150억 달러는 네비우스가 다른 고객에게 팔 수도 있는 몫이다. 2025년 11월에 맺은 30억 달러 계약은 따로 있다.', usdB: 27, upTo: true, term: '2027년 초부터 5년', runs: 'later', source: NEBIUS_Q1, more: [NEBIUS_META, NEBIUS_Q3] },
  { from: 'nebius', to: 'microsoft', type: 'cloud', label: 'GPU 클라우드 174억 달러', since: '2025-09', detail: '미국 뉴저지 데이터센터의 GPU를 2031년까지 빌려준다. 용량을 늘리면 최대 194억 달러다. 공사가 늦어져 2026년 말까지 절반 넘게 넘기고, 나머지는 2027년 2분기에 넘길 예정이다.', usdB: 17.4, term: '2031년까지', runs: 'both', source: NEBIUS_Q3, more: [NEBIUS_META] },
  { from: 'nscale', to: 'anthropic', type: 'cloud', label: '모나크 캠퍼스 최대 446억 달러', since: '2026-08', detail: '미국 웨스트버지니아에 짓는 모나크 캠퍼스를 앤트로픽 전용으로 쓰는 계약이다. 2028년 상반기까지 최대 2GW를 계획하지만, 300억 달러 이상을 더 모아야 끝낼 수 있다고 보도됐다.', usdB: 44.6, upTo: true, term: '6년', cancel: '엔스케일이 돈을 구하지 못하거나 제때 가동하지 못하면 앤트로픽이 끊을 수 있다고 보도됐다.', runs: 'later', seller: { share: 0.42, what: '엔스케일 전체 계약 1,058억 달러 (2026년 11월 상장 서류)와 견준 최댓값', est: true }, source: NSCALE_S1A, more: [NSCALE_DELAY] },
  { from: 'nscale', to: 'microsoft', type: 'cloud', label: '포르투갈 GPU 6만 6,000개', since: '2026-05', detail: '포르투갈 시네스 캠퍼스에 엔비디아 Rubin GPU 6만 6,000개 이상을 2027년 말부터 들인다. 첫 건물의 Blackwell GPU 약 1만 2,600개는 이미 넘겼다. 금액은 공개되지 않았다.', source: { title: 'Nscale to Deliver 66,000+ NVIDIA Rubin GPUs to Microsoft (HPCwire)', url: 'https://www.hpcwire.com/off-the-wire/nscale-to-deliver-66000-nvidia-rubin-gpus-to-microsoft-at-start-campus-site-in-portugal/' } },
  { from: 'lambda', to: 'anthropic', type: 'cloud', label: 'GPU 클라우드 약 413억 달러', since: '2026-05', detail: '2026년 5월·6월·8월에 맺은 계약을 합친 금액이다. 가장 큰 8월 계약(약 349억 달러)은 텍사스에 짓는 데이터센터를 쓴다.', usdB: 41.3, term: '2034년까지', cancel: '8월 계약은 람다가 시설 임차를 제때 끝내지 못해 지금은 양쪽 모두 끊을 수 있다. 앤트로픽은 지금은 끊을 생각이 없다고 밝혔다.', runs: 'later', source: LAMBDA_VC, more: [{ title: 'Anthropic signs $35bn cloud deal with Lambda (The Next Web)', url: 'https://thenextweb.com/news/anthropic-lambda-35bn-cloud-deal' }] },
  { from: 'lambda', to: 'microsoft', type: 'cloud', label: '수십억 달러 계약', since: '2025-11', detail: '2025년 11월 수십억 달러 규모의 AI 인프라 계약을 맺었다. 정확한 금액은 공개되지 않았다.', source: LAMBDA_VC },
  { from: 'iren', to: 'microsoft', type: 'cloud', label: 'GPU 클라우드 97억 달러', since: '2025-11', detail: '엔비디아 GB300 GPU를 5년간 빌려준다. 마이크로소프트가 20%를 먼저 냈고, 첫 구역(Horizon 1)은 가동을 시작했다.', usdB: 9.7, term: '5년', runs: 'both', seller: { share: 0.48, what: 'IREN 수주잔고 203억 달러 (2026년 9월 말 분기)와 견준 최댓값', est: true }, source: IREN_MS, more: [IREN_Q1] },
  { from: 'iren', to: 'nvidia', type: 'cloud', label: 'GPU 클라우드 34억 달러', since: '2026-05', detail: '엔비디아가 자기 연구에 쓸 GPU 클라우드를 5년간 빌린다. 텍사스 칠드리스 캠퍼스의 약 60MW를 쓴다.', usdB: 3.4, gw: 0.06, term: '5년', runs: 'later', source: { title: 'IREN Secures $3.4bn AI Cloud Contract with NVIDIA (IREN 보도자료, 2026-05-07)', url: 'https://www.nasdaq.com/press-release/iren-secures-34bn-ai-cloud-contract-nvidia-2026-05-07' } },
  { from: 'crusoe', to: 'microsoft', type: 'cloud', label: '애빌린 새 캠퍼스 900MW', since: '2026-03', detail: '스타게이트 애빌린 옆에 마이크로소프트가 쓸 건물 두 동과 발전소를 짓는다. 첫 건물은 2027년 중반에 전기를 넣을 예정이다.', gw: 0.9, runs: 'later', source: CRUSOE_MS },
  { from: 'crusoe', to: 'oracle', type: 'cloud', label: '스타게이트 애빌린 건설', since: '2024', detail: '오라클이 오픈AI에 빌려주는 텍사스 애빌린 캠퍼스(약 1.2GW)를 크루소가 짓는다.', gw: 1.2, runs: 'both', source: { title: 'Oracle and OpenAI scrap planned 600MW Abilene expansion (Tom’s Hardware)', url: 'https://www.tomshardware.com/tech-industry/oracle-and-openai-scrap-planned-600mw-abilene-expansion' }, more: [CRUSOE_MS] },
  { from: 'crusoe', to: 'perplexity', type: 'cloud', label: 'Crusoe Cloud 고객', since: '2026', detail: '크루소가 2026년 9월 투자 발표에서 자사 클라우드 고객으로 소개했다. 금액은 공개되지 않았다.', source: CRUSOE_F },
  { from: 'fluidstack', to: 'anthropic', type: 'cloud', label: '500억 달러 데이터센터 건설', since: '2025-11', detail: '앤트로픽이 미국 AI 인프라에 500억 달러를 쓰겠다고 발표하며 고른 건설 협력사다. 텍사스와 뉴욕부터 짓는다. 500억 달러는 앤트로픽의 전체 투자 계획이고, 플루이드스택이 받는 금액은 공개되지 않았다.', source: { title: 'Anthropic invests $50 billion in American AI infrastructure (Anthropic 공식)', url: 'https://www.anthropic.com/news/anthropic-invests-50-billion-in-american-ai-infrastructure' } },
  { from: 'g42', to: 'openai', type: 'cloud', label: '스타게이트 UAE', since: '2025-05', detail: '2025년 아부다비에 1GW 규모 스타게이트 UAE를 함께 짓기로 했다.' },
  { from: 'coreweave', to: 'runway', type: 'cloud', label: 'GPU 클라우드', since: '2025-12', detail: '2025년 12월, 런웨이의 다음 영상 모델을 엔비디아 GB300 시스템으로 학습하고 돌리기로 했다. 금액은 공개되지 않았다.', source: { title: 'CoreWeave to Power Runway\'s Next Generation AI Video Models (CoreWeave 공식)', url: 'https://coreweave.com/news/coreweave-announces-agreement-to-power-runways-next-generation-ai-video-models' } },

  // ───────── 제휴 (방향 없음) ─────────
  { from: 'softbank', to: 'openai', type: 'partner', label: '스타게이트·일본 합작사', since: '2025-01', detail: '스타게이트를 함께 추진하고 일본 합작사 SB OAI Japan을 세웠다.' },
  { from: 'apple', to: 'openai', type: 'partner', label: 'ChatGPT 연동', since: '2024-06', detail: '2024년부터 Siri와 Apple Intelligence에서 ChatGPT를 쓸 수 있다.' },
  { from: 'apple', to: 'alphabet', type: 'partner', label: 'Gemini 기반 Siri', since: '2026-01', detail: '2026년 1월 차세대 Apple 파운데이션 모델을 Gemini 기반으로 만든다고 발표했다.', source: { title: "Google's Gemini to power Apple's AI features like Siri (TechCrunch)", url: 'https://techcrunch.com/2026/01/12/googles-gemini-to-power-apples-ai-features-like-siri/' } },
  { from: 'samsung', to: 'alphabet', type: 'partner', label: 'Galaxy AI·Gemini', since: '2024', detail: 'Galaxy 기기에 Gemini를 기본으로 넣는다.' },
  { from: 'kakao', to: 'openai', type: 'partner', label: '전략적 제휴', since: '2025-02', detail: '2025년 제휴를 맺고 카카오톡 안에서 ChatGPT를 제공한다.' },
  { from: 'naver', to: 'nvidia', type: 'partner', label: '소버린 AI 협력', since: '2025', detail: '국가·기업용 AI 인프라와 피지컬 AI에서 협력한다.' },
  { from: 'meta', to: 'naver', type: 'partner', label: 'AI 안경 지도', since: '2026-09', detail: '2026년 Meta AI 안경에 네이버지도 도보 길안내를 넣는다.' },
  { from: 'palantir', to: 'anthropic', type: 'partner', label: '공공·국방 AI', since: '2024-11', detail: '2024년 AWS와 함께 미국 정부·국방 고객에게 Claude를 제공하기로 했다.' },
  { from: 'databricks', to: 'anthropic', type: 'partner', label: '1억 달러 제휴', since: '2025-03', detail: '2025년 3월 5년간 데이터브릭스에서 Claude를 제공하는 제휴를 맺었다.' },
  { from: 'salesforce', to: 'anthropic', type: 'partner', label: 'Agentforce 모델', since: '2025', detail: 'Agentforce에서 Claude를 기본 모델로 제공한다.' },
  { from: 'salesforce', to: 'openai', type: 'partner', label: 'Agentforce·ChatGPT', since: '2025-10', detail: '2025년 10월 Agentforce와 ChatGPT를 서로 연결했다.' },
  { from: 'sap', to: 'mistral', type: 'partner', label: '유럽 소버린 AI', since: '2025-11', detail: '2025년 11월 SAP 플랫폼에서 Mistral 모델을 제공하는 소버린 AI 제휴를 확대했다.', source: { title: 'SAP and Mistral AI: A New Alliance for European Sovereign AI (SAP News)', url: 'https://news.sap.com/2025/11/sap-mistral-ai-new-alliance-european-sovereign-ai/' } },
  { from: 'google-deepmind', to: 'boston-dynamics', type: 'partner', label: '아틀라스에 Gemini 로봇 모델', since: '2026-01', detail: '2026년 1월, 구글 딥마인드의 Gemini Robotics 모델을 사람 모양 로봇 아틀라스에 넣는 연구를 함께 하기로 했다.', source: { title: 'Boston Dynamics & Google DeepMind Form New AI Partnership (보스턴다이내믹스 공식)', url: 'https://bostondynamics.com/blog/boston-dynamics-google-deepmind-form-new-ai-partnership/' } },
  { from: 'sierra', to: 'openai', type: 'partner', label: '모델 사용 · 이사회 의장', detail: 'OpenAI 모델을 앤트로픽 모델과 함께 쓴다. 시에라 대표 브렛 테일러는 OpenAI 이사회 의장이기도 하다.', source: SIERRA_E },
  { from: 'sierra', to: 'anthropic', type: 'partner', label: '모델 사용', detail: '앤트로픽 모델을 OpenAI 모델과 함께 쓴다.', source: SIERRA_E },
  { from: 'microsoft', to: 'replit', type: 'partner', label: 'Azure에서 판매', since: '2025-07', detail: '2025년 7월, 마이크로소프트 Azure를 통해 기업에 레플릿을 팔고 배포하기로 했다. 독점은 아니다.', source: REPLIT_TC },

  // ───────── 출신·분사 (출신 기업 → 새로 세운 기업) ─────────
  { from: 'openai', to: 'anthropic', type: 'alumni', label: 'OpenAI 연구진이 창업', since: '2021', detail: '2021년 다리오 아모데이 등 OpenAI 연구진이 나와 세웠다.' },
  { from: 'openai', to: 'ssi', type: 'alumni', label: '공동창업자 수츠케버', since: '2024', detail: 'OpenAI 공동창업자 일리야 수츠케버가 2024년 세웠다.' },
  { from: 'openai', to: 'thinking-machines', type: 'alumni', label: '전 CTO 무라티', since: '2025', detail: 'OpenAI CTO였던 미라 무라티가 2025년 세웠다.' },
  { from: 'openai', to: 'perplexity', type: 'alumni', label: 'CEO가 OpenAI 연구원 출신', since: '2022', detail: 'CEO 아라빈드 스리니바스가 OpenAI 연구원 출신이다.' },
  { from: 'alphabet', to: 'cohere', type: 'alumni', label: '트랜스포머 저자가 창업', since: '2019', detail: '구글 브레인에서 트랜스포머 논문을 쓴 에이단 고메즈가 세웠다.' },
  { from: 'alphabet', to: 'sakana', type: 'alumni', label: '구글 연구자 출신', since: '2023', detail: '구글 출신 데이비드 하와 트랜스포머 공저자 라이언 존스가 세웠다.' },
  { from: 'google-deepmind', to: 'mistral', type: 'alumni', label: 'CEO가 딥마인드 출신', since: '2023', detail: 'CEO 아르튀르 망슈가 딥마인드 출신이다.' },
  { from: 'meta', to: 'mistral', type: 'alumni', label: '라마 개발진 출신', since: '2023', detail: '공동창업자 기욤 랑플·티모테 라크루아가 Meta 출신이다.' },
  { from: 'naver', to: 'upstage', type: 'alumni', label: '네이버 클로바 출신', since: '2020', detail: '김성훈 대표 등 네이버 클로바 AI 출신이 세웠다.' },
  { from: 'scale-ai', to: 'meta', type: 'alumni', label: '창업자 왕 → Meta', since: '2025-06', detail: '창업자 알렉산더 왕이 2025년 Meta의 최고 AI 책임자로 옮겼다.' },
  { from: 'salesforce', to: 'sierra', type: 'alumni', label: '공동 CEO 출신이 창업', since: '2023', detail: '세일즈포스 공동 CEO였던 브렛 테일러가 2023년에 함께 세웠다.', source: SIERRA_E },
  { from: 'google-deepmind', to: 'physical-intelligence', type: 'alumni', label: '연구자 출신', since: '2024', detail: '구글 딥마인드에서 로봇을 연구하던 카롤 하우스만이 2024년에 함께 세웠다.', source: PI_WIKI },
];
