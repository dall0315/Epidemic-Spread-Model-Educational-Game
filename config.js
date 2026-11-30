// 게임 규칙 상수와 난이도 설정 (1턴 = 1주, 장면 1개 = 2주)
const WEEKS = 40;
const SCENE_WEEKS = 2;
const POP = 2000;

// 켜 두는 동안 매주 비용이 드는 정책
const POLICIES = {
  mask:      { name: '마스크 착용',   icon: '😷', cost: 1, contact: 0.80,
               desc: '입과 코로 나가는 침방울을 막아 전파를 조금 줄여요.' },
  distancing:{ name: '사회적 거리두기', icon: '↔️', cost: 4, contact: 0.55,
               desc: '만나는 사람 수를 줄여 전파를 크게 줄이지만 비싸고 주민이 지쳐요.' },
  vent:      { name: '환기',          icon: '🪟', cost: 2, indoorCut: 0.45,
               desc: '실내 감염 경로를 줄여요. 실내 모임이 많을 때 특히 효과적이에요.' },
  isolation: { name: '격리·치료 지원', icon: '🏠', cost: 3, isolate: 0.5,
               desc: '증상이 나타난 사람이 남을 만나지 않게 해요. 증상 전에 퍼뜨리는 사람은 못 막아요.' },
};
const POLICY_IDS = Object.keys(POLICIES);

// 한 번 돈을 내면 시간이 지난 뒤 효과가 나타나는 투자
const BEDS = { name: '병상 확충', icon: '🏥', cost: 15, add: 12, delay: 2, max: 3,
               desc: '2주 뒤 병상이 늘어나요. 병상이 모자라면 치료를 못 받아 사망 위험이 커져요.' };
const VACCINE = { name: '백신 개발', icon: '💉', cost: 40, delay: 20, rate: 0.05,
                  desc: '개발에 20주가 걸려요. 완성되면 매주 감염될 수 있는 주민의 5%가 면역을 얻어요.' };

// 질병 공통 값
const DISEASE = {
  toP: 0.9,            // 주당 E(전파불가) -> P(전파가능) 전환
  toI: 0.9,            // 주당 P -> I(증상 시작) 전환
  preWeight: 0.5,      // 증상 전(P) 노출자의 전파력 (감염자 대비)
  gamma: 0.5,          // 주당 I 종료 (감염 약 2주)
  indoorShare: 0.6,    // 전파 중 실내에서 일어나는 비율
  untreatedDeath: 0.35 // 병상을 넘은 중증 환자 1명이 한 주에 사망할 확률
};

// 난이도: 하 / 중 / 상
const DIFFICULTY = {
  easy: {
    label: '하', title: '쉬운 이야기', who: '처음 해보는 분, 어린이, 어르신도 쉽게',
    desc: '전염이 느리고 예산이 넉넉해요. 매 장면 도움말과 쉬운 해설이 나와요.',
    r0: 2.2, severeRate: 0.10, beds: 14, budget: 150, fatigueUp: 0, importScale: 0.5, hints: 2,
  },
  normal: {
    label: '중', title: '보통 이야기', who: '기본 난이도',
    desc: '전염력과 예산이 보통이에요. 위험할 때만 도움말이 나와요.',
    r0: 2.8, severeRate: 0.14, beds: 14, budget: 125, fatigueUp: 0.02, importScale: 1, hints: 1,
  },
  hard: {
    label: '상', title: '어려운 이야기', who: '도전해 보고 싶은 분',
    desc: '전염이 빠르고 예산이 빠듯해요. 도움말이 없고 주민 피로도가 쌓여요.',
    r0: 3.4, severeRate: 0.18, beds: 12, budget: 115, fatigueUp: 0.04, importScale: 1.5, hints: 0,
  },
};
const FATIGUE_MAX = 0.6, FATIGUE_DOWN = 0.06;
