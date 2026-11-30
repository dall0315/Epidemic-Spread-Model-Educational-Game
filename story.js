// 이야기 장면: 마을 '달빛마을'에 원인 모를 열병이 퍼진다. 촌장(플레이어)의 선택이 결과를 바꾼다.
const spend = (g, c) => { const x = Math.min(c || 0, g.budget); g.budget -= x; g.spent += x; };
const addMod = (g, contact, weeks, indoorBoost) => g.mods.push({ contact, weeks, indoorBoost: indoorBoost || 1 });
const addImports = (g, n) => { g.importQueue += n * g.diff.importScale; };
const fm = n => Math.round(n).toLocaleString('ko-KR');

// choice: tag 'safe'|'risk'|'mid', lesson: 결과 화면에서 모델 원리와 연결해 설명할 문장
const SCENES = {
  0: { title: '첫 환자', text: g =>
      `달빛마을 장터 상인이 며칠째 고열로 앓아누웠어요. 같은 증상의 주민이 ${fm(g.epi.I)}명 더 있어요. 이웃 마을에서는 비슷한 열병으로 사망자가 나왔다는 소문이 돌아요. 촌장님, 어떻게 하시겠어요?`,
    choices: [
      { label: '바로 마을에 알리고 검사소를 연다', desc: '예산 3', cost: 3, tag: 'safe',
        lesson: '초기에 환자를 빨리 찾으면 감염자가 퍼뜨리기 전에 격리할 수 있어 격리 정책의 효과가 커져요.',
        apply: g => { g.flags.earlyAlert = true; } },
      { label: '상황을 며칠 더 지켜본다', desc: '비용 없음', tag: 'risk',
        lesson: '초기 대응을 미루면 잠복기(E)에 숨은 감염자를 놓쳐 이후 정책 효과가 줄어요.', apply: g => {} },
    ] },
  2: { title: '장터가 열리는 날', text: g => `보름마다 열리는 큰 장날이에요. 이웃 마을 사람들도 몰려와요. 현재 감염자는 ${fm(g.epi.I)}명이에요.`,
    choices: [
      { label: '평소처럼 크게 연다', desc: '수입 +8, 접촉이 크게 늘어요', tag: 'risk',
        lesson: '장터처럼 사람이 몰리면 접촉이 늘어 재생산수(Rt)가 올라가요. 이 선택이 그 시기 전파 속도를 높였어요.',
        apply: g => { g.budget += 8; addMod(g, 1.25, 2); addImports(g, 2); } },
      { label: '야외에서 시간을 줄여 연다', desc: '수입 +4', tag: 'mid', lesson: '야외·단축 운영은 접촉과 실내 전파를 모두 줄이는 절충이에요.',
        apply: g => { g.budget += 4; addMod(g, 1.08, 2); } },
      { label: '이번엔 쉰다', desc: '수입 없음', tag: 'safe', lesson: '모임을 줄이면 접촉 수가 줄어 Rt가 내려가요.', apply: g => {} },
    ] },
  4: { title: '학교', text: g => '아이들이 학교에서 어울려요. 학부모들이 걱정하고 있어요.',
    choices: [
      { label: '평소처럼 등교한다', desc: '비용 없음', tag: 'risk', lesson: '학교는 접촉이 많은 곳이라 전체 접촉 배수를 올려 감염 확산을 빠르게 해요.',
        apply: g => addMod(g, 1.15, 4) },
      { label: '격주로 나눠 등교한다', desc: '예산 2', cost: 2, tag: 'mid', lesson: '등교 인원을 나누면 접촉 증가가 줄어요.', apply: g => { spend(g, 2); addMod(g, 1.05, 4); } },
      { label: '원격 수업을 한다', desc: '예산 4', cost: 4, tag: 'safe', lesson: '접촉을 줄이는 대신 비용이 들어요.', apply: g => { spend(g, 4); addMod(g, 0.95, 4); } },
    ] },
  6: { title: '병원의 호소', text: g =>
      `보건소 의사가 찾아왔어요. 중증 환자 ${fm(g.epi.severe)}명, 병상은 ${fm(g.epi.beds)}개예요. 병상이 모자라면 치료를 못 받고 사망 위험이 크게 올라요.`,
    choices: [
      { label: '의료진 수당을 주고 병상을 늘린다', desc: '예산 6, 병상 +4', cost: 6, tag: 'safe',
        lesson: '병상 수는 사망률을 좌우해요. 병상 안에서는 치료받아 살지만 넘으면 위험이 급증해요.', apply: g => { spend(g, 6); g.epi.beds += 4; } },
      { label: '자원봉사자를 모집한다', desc: '비용 없음, 병상 +1', tag: 'mid', lesson: '무료지만 효과는 작아요.', apply: g => { g.epi.beds += 1; } },
      { label: '아직 괜찮다고 본다', desc: '비용 없음', tag: 'risk', lesson: '병상은 확충에 시간이 걸려서 환자가 늘기 전에 미리 준비해야 해요.', apply: g => {} },
    ] },
  8: { title: '귀향객', text: g => '객지에 나갔던 주민들이 돌아오고 있어요. 외부에서 감염자가 들어올 수 있어요.',
    choices: [
      { label: '입구에서 검사하고 격리소를 쓴다', desc: '예산 5, 유입 최소', cost: 5, tag: 'safe',
        lesson: '외부에서 들어오는 노출자는 모델에서 E를 늘려요. 입구 관리가 새 감염의 불씨를 줄여요.', apply: g => { spend(g, 5); addImports(g, 1); } },
      { label: '자유롭게 들어오게 한다', desc: '비용 없음', tag: 'risk',
        lesson: '유입된 노출자가 잠복기를 지나 감염자가 되면서 꺼져 가던 유행에 다시 불이 붙어요.', apply: g => addImports(g, 6) },
      { label: '입장을 완전히 막는다', desc: '예산 3, 주민 피로 +', cost: 3, tag: 'mid',
        lesson: '강한 통제는 유입을 막지만 주민 피로도를 높여요.', apply: g => { spend(g, 3); g.fatigue = Math.min(FATIGUE_MAX, g.fatigue + 0.08); } },
    ] },
  10: { title: '주민들의 목소리', text: g => g.fatigue > 0.12
      ? '오랜 방역에 지친 주민들이 불만을 터뜨려요. 거리두기를 풀자는 목소리가 커져요.'
      : '마을 잔치를 열자는 요청이 들어왔어요. 오랜만의 즐거움이지만 사람이 모이는 자리예요.',
    choices: [
      { label: '보조금을 주고 설득한다', desc: '예산 8, 피로 크게 감소', cost: 8, tag: 'safe',
        lesson: '피로가 쌓이면 거리두기 효과가 줄어요. 보상과 휴식이 효과를 유지해 줘요.', apply: g => { spend(g, 8); g.fatigue = Math.max(0, g.fatigue - 0.25); } },
      { label: '대화로 설득한다', desc: '비용 없음, 피로 조금 감소', tag: 'mid', lesson: '피로 관리는 적은 비용으로도 어느 정도 가능해요.', apply: g => { g.fatigue = Math.max(0, g.fatigue - 0.05); addMod(g, 1.05, 2); } },
      { label: '그냥 밀어붙인다', desc: '비용 없음, 피로 증가', tag: 'risk', lesson: '피로가 쌓인 거리두기는 효과가 약해져 같은 비용으로 얻는 감소가 작아져요.', apply: g => { g.fatigue = Math.min(FATIGUE_MAX, g.fatigue + 0.1); addMod(g, 1.1, 2); } },
    ] },
  12: { title: '떠도는 소문', text: g => '"마스크는 소용없다"는 소문이 돌아요. 일부 주민이 마스크를 벗기 시작했어요.',
    choices: [
      { label: '촌장이 직접 공식 방송을 한다', desc: '예산 2', cost: 2, tag: 'safe', lesson: '정확한 정보는 정책 순응도를 지켜 줘요.', apply: g => spend(g, 2) },
      { label: '무시한다', desc: '비용 없음', tag: 'risk', lesson: '순응도가 떨어지면 정책 효과가 줄어 접촉 배수가 올라요.', apply: g => addMod(g, 1.12, 4) },
    ] },
  16: { title: '한파', text: g => '매서운 추위로 주민들이 실내에 모여 지내요. 실내 감염이 늘기 쉬운 때예요.',
    choices: [
      { label: '난방비를 지원해 각자 집에서 지내게 한다', desc: '예산 5', cost: 5, tag: 'safe', lesson: '실내 모임이 줄면 실내 경로 감염이 줄어요.', apply: g => spend(g, 5) },
      { label: '환기 안내문을 붙인다', desc: '예산 1', cost: 1, tag: 'mid', lesson: '실내 모임이 늘 때는 환기의 효과가 더 커져요.', apply: g => { spend(g, 1); addMod(g, 1.1, 4, 1.4); } },
      { label: '마을회관을 열어 모이게 한다', desc: '비용 없음', tag: 'risk', lesson: '실내 모임은 접촉과 실내 경로 전파를 함께 높여요.', apply: g => addMod(g, 1.25, 4, 1.4) },
    ] },
  20: { title: '백신 소식', text: g => g.vaccineReady === null
      ? '이웃 연구소가 백신을 개발 중이래요. 마을도 투자하면 개발에 참여할 수 있어요. (개발은 20주가 걸려요)'
      : g.epi.week < g.vaccineReady ? `백신 개발이 진행 중이에요. ${g.vaccineReady - g.epi.week}주 뒤 완성돼요.` : '백신이 접종되고 있어요.',
    choices: [
      { label: '개발 지원금을 추가로 낸다', desc: '예산 6, 완성 2주 단축', cost: 6, tag: 'mid',
        show: g => g.vaccineReady !== null && g.epi.week < g.vaccineReady,
        lesson: '백신은 감수자(S)를 줄여요. 앞당길수록 면역자가 일찍 늘어요.', apply: g => { spend(g, 6); g.vaccineReady -= 2; } },
      { label: '계속 지켜본다', desc: '', tag: 'mid', lesson: '', apply: g => {} },
    ] },
  24: { title: '명절 귀향', text: g => '명절이라 많은 사람들이 마을로 돌아와요.',
    choices: [
      { label: '검사 후 입장시킨다', desc: '예산 4', cost: 4, tag: 'safe', lesson: '입구 검사가 새 노출자 유입을 줄여요.', apply: g => { spend(g, 4); addImports(g, 1); } },
      { label: '자유롭게 맞이한다', desc: '비용 없음', tag: 'risk', lesson: '유입이 늘면 E가 늘어 몇 주 뒤 감염자가 다시 늘어요.', apply: g => { addImports(g, 6); addMod(g, 1.1, 2); } },
    ] },
  32: { title: '지역 축제', text: g => '이웃 마을과 함께하는 큰 축제 초청이 왔어요.',
    choices: [
      { label: '정중히 거절한다', desc: '비용 없음', tag: 'safe', lesson: '큰 행사를 피하면 접촉을 늘리지 않아요.', apply: g => {} },
      { label: '참가한다', desc: '수입 +6', tag: 'risk', lesson: '큰 행사는 접촉과 유입을 늘려 Rt를 올려요.', apply: g => { g.budget += 6; addMod(g, 1.25, 2); addImports(g, 3); } },
    ] },
};

// 선택지가 없는 장면에 쓰는 상황 서술
function statusText(g) {
  const e = g.epi, prev = g.history[Math.max(0, g.history.length - 1 - SCENE_WEEKS)];
  const trend = e.I > prev.I * 1.15 ? '늘어나는' : e.I < prev.I * 0.85 ? '줄어드는' : '비슷한';
  let t = `${e.week}주차. 감염자는 ${fm(e.I)}명으로 ${trend} 중이고, 지금까지 ${fm(e.D)}명이 세상을 떠났어요. `;
  if (e.severe > e.beds) t += '중증 환자가 병상보다 많아 의료진이 비명을 지르고 있어요! ';
  else if (e.rt >= 1) t += '아직 전염이 이어지고 있어요. ';
  else t += '전염이 잦아들고 있어요. ';
  return t + '이번 2주는 어떻게 할까요?';
}

function currentScene(g) {
  const sc = SCENES[g.epi.week];
  if (!sc) return { title: `${g.epi.week}주차 소식`, text: statusText(g), choices: [] };
  return { id: g.epi.week, title: sc.title, text: sc.text(g), choices: sc.choices.filter(c => !c.show || c.show(g)) };
}

// 선택을 적용하면서 바뀐 양을 g.pending에 기록해 두었다가, "2주 진행" 전에는 되돌릴 수 있다
function pickChoice(g, scene, idx) {
  const c = scene.choices[idx];
  if (!c || (c.cost && g.budget < c.cost)) return false;
  const b = { budget: g.budget, spent: g.spent, beds: g.epi.beds, fatigue: g.fatigue, imports: g.importQueue,
              vaccine: g.vaccineReady, flags: Object.assign({}, g.flags), mods: g.mods.slice() };
  c.apply(g);
  const rec = { week: g.epi.week, scene: scene.title, label: c.label, tag: c.tag, lesson: c.lesson };
  const entry = { week: g.epi.week, text: `[${scene.title}] ${c.label}`, kind: 'info' };
  g.choices.push(rec); g.log.push(entry);
  g.pending = { idx, rec, entry, b, added: g.mods.filter(m => !b.mods.includes(m)),
                dBudget: g.budget - b.budget, dSpent: g.spent - b.spent, dBeds: g.epi.beds - b.beds,
                dFatigue: g.fatigue - b.fatigue, dImports: g.importQueue - b.imports,
                dVaccine: (g.vaccineReady !== null && b.vaccine !== null) ? g.vaccineReady - b.vaccine : 0 };
  return true;
}

// 방금 한 선택을 취소한다. 선택으로 받은 수입을 이미 써서 예산이 모자라면 취소할 수 없다
function undoChoice(g) {
  const p = g.pending;
  if (!p) return true;
  if (g.budget - p.dBudget < 0) return false;
  g.budget -= p.dBudget; g.spent -= p.dSpent; g.epi.beds -= p.dBeds;
  g.fatigue = Math.min(FATIGUE_MAX, Math.max(0, g.fatigue - p.dFatigue));
  g.importQueue = Math.max(0, g.importQueue - p.dImports);
  if (g.vaccineReady !== null) g.vaccineReady -= p.dVaccine;
  g.flags = p.b.flags;
  g.mods = g.mods.filter(m => !p.added.includes(m));
  g.choices = g.choices.filter(x => x !== p.rec);
  g.log = g.log.filter(x => x !== p.entry);
  g.pending = null;
  return true;
}
