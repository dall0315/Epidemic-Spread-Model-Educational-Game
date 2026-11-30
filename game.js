// 게임 상태와 한 주 진행 규칙 (정책, 예산, 피로도, 이벤트 효과)
function createGame(diffId) {
  const diff = DIFFICULTY[diffId];
  const epi = createEpi(diff);
  return {
    diffId, diff, epi, history: [epi],
    budget: diff.budget, spent: 0,
    active: { mask: false, distancing: false, vent: false, isolation: false },
    fatigue: 0, maxFatigue: 0,
    bedOrders: [], bedsBought: 0, vaccineStart: null, vaccineReady: null,
    mods: [],            // 이벤트로 생긴 임시 효과 {contact, indoorBoost, weeks}
    flags: {},           // 이벤트 선택으로 생긴 영구 효과
    importQueue: 0,      // 다음 주에 외부에서 들어올 노출자 수
    forcedStops: 0, firstStart: null,
    log: [], choices: [], pending: null,   // pending: 아직 확정 전인 이야기 선택(되돌릴 수 있음)
    weekPolicies: [],    // 주마다 켜져 있던 정책 기록
  };
}

function logEvent(g, text, kind) { g.log.push({ week: g.epi.week, text, kind: kind || 'info' }); }
function markStart(g) { if (g.firstStart === null) g.firstStart = g.epi.week; }

function toggle(g, id) {
  const p = POLICIES[id];
  if (g.active[id]) { g.active[id] = false; logEvent(g, `${p.name} 끔`); }
  else if (g.budget >= p.cost) { g.active[id] = true; markStart(g); logEvent(g, `${p.name} 시작`); }
}

function canBuyBeds(g) { return g.bedsBought < BEDS.max && g.budget >= BEDS.cost; }
function buyBeds(g) {
  if (!canBuyBeds(g)) return;
  g.budget -= BEDS.cost; g.spent += BEDS.cost; g.bedsBought++;
  g.bedOrders.push(g.epi.week + BEDS.delay); markStart(g);
  logEvent(g, '병상 확충 주문');
}

function canBuyVaccine(g) { return g.vaccineReady === null && g.budget >= VACCINE.cost; }
function buyVaccine(g) {
  if (!canBuyVaccine(g)) return;
  g.budget -= VACCINE.cost; g.spent += VACCINE.cost;
  g.vaccineStart = g.epi.week; g.vaccineReady = g.epi.week + VACCINE.delay; markStart(g);
  logEvent(g, `백신 개발 시작 (${g.vaccineReady}주차 완성 예정)`);
}
function vaccineActive(g) { return g.vaccineReady !== null && g.epi.week >= g.vaccineReady; }

function distancingContact(g) {
  return 1 - (1 - POLICIES.distancing.contact) * (1 - g.fatigue);   // 피로가 쌓이면 효과가 줄어든다
}

function weekContext(g) {
  let contact = 1, indoorBoost = 1;
  if (g.active.mask) contact *= POLICIES.mask.contact;
  if (g.active.distancing) contact *= distancingContact(g);
  for (const m of g.mods) { contact *= m.contact || 1; indoorBoost *= m.indoorBoost || 1; }
  const indoorCut = g.active.vent ? Math.min(0.9, POLICIES.vent.indoorCut * indoorBoost) : 0;
  const isolate = g.active.isolation ? Math.min(0.8, POLICIES.isolation.isolate + (g.flags.earlyAlert ? 0.15 : 0)) : 0;
  const imports = g.importQueue; g.importQueue = 0;
  return { contact, indoorCut, isolate, imports, vaccRate: vaccineActive(g) ? VACCINE.rate : 0 };
}

function isOver(g) { return g.epi.week >= WEEKS; }

function advanceWeek(g) {
  if (isOver(g)) return;
  for (const id of POLICY_IDS) {            // 이번 주 비용 지불. 돈이 모자라면 정책이 꺼진다
    if (!g.active[id]) continue;
    const c = POLICIES[id].cost;
    if (g.budget >= c) { g.budget -= c; g.spent += c; }
    else { g.active[id] = false; g.forcedStops++; logEvent(g, `${POLICIES[id].name}: 예산 부족으로 중단`, 'bad'); }
  }
  g.weekPolicies.push(Object.assign({}, g.active));
  g.fatigue = g.active.distancing ? Math.min(FATIGUE_MAX, g.fatigue + g.diff.fatigueUp) : Math.max(0, g.fatigue - FATIGUE_DOWN);
  g.maxFatigue = Math.max(g.maxFatigue, g.fatigue);

  g.epi = stepEpi(g.epi, g.diff, weekContext(g));
  g.mods.forEach(m => m.weeks--);
  g.mods = g.mods.filter(m => m.weeks > 0);

  const arrived = g.bedOrders.filter(w => w <= g.epi.week).length;
  if (arrived) {
    g.epi.beds += arrived * BEDS.add;
    g.bedOrders = g.bedOrders.filter(w => w > g.epi.week);
    logEvent(g, `병상 ${arrived * BEDS.add}개 도착`, 'good');
  }
  if (g.vaccineReady === g.epi.week) logEvent(g, '백신 완성! 접종 시작', 'good');
  g.history.push(g.epi);
}

function advanceScene(g) {
  g.pending = null;    // 진행하는 순간 선택이 확정된다
  for (let i = 0; i < SCENE_WEEKS; i++) advanceWeek(g);
}

// 대책을 하나도 쓰지 않았을 때의 곡선
function computeBaseline(diff) {
  let s = createEpi(diff);
  const out = [s];
  const ctx = { contact: 1, indoorCut: 0, isolate: 0, imports: 0, vaccRate: 0 };
  for (let w = 0; w < WEEKS; w++) { s = stepEpi(s, diff, ctx); out.push(s); }
  return out;
}
