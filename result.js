// 최종 점수 계산과 감염 모델 원리에 연결한 해설
function weeksOf(g, id) { return g.weekPolicies.filter(p => p[id]).length; }

function computeStats(g, baseline) {
  const H = g.history, e = g.epi, d = g.diff;
  const deaths = Math.round(e.D), baseDeaths = Math.round(baseline[WEEKS].D);
  const peak = H.reduce((a, s) => (s.I > a.I ? s : a), H[0]);
  const maxSevere = Math.max(...H.map(s => s.severe));
  const minBeds = H[0].beds, endBeds = e.beds;
  const rtAbove = H.filter(s => s.rt >= 1).length - 0;
  // 대책이 없었다면 중증 환자가 병상의 절반에 닿는 주차 (대응 시점의 기준)
  const wRisk = baseline.findIndex(s => s.severe >= d.beds * 0.5);
  const weeks = {}; POLICY_IDS.forEach(id => (weeks[id] = weeksOf(g, id)));
  const b6 = baseline[6].I, b10 = baseline[10].I;
  const doubling = b10 > b6 * 1.01 ? 4 * Math.log(2) / Math.log(b10 / b6) : null;
  return { deaths, baseDeaths, peak, maxSevere, minBeds, endBeds, rtAbove, wRisk, weeks, doubling,
           attack: (POP - e.S) / POP, spentFrac: g.spent / d.budget };
}

function computeScore(g, baseline, st) {
  const ratio = st.baseDeaths > 0 ? Math.min(1, st.deaths / st.baseDeaths) : 0;
  const death = st.deaths === 0 ? 50 : 45 * Math.pow(1 - ratio, 2);
  const savedFrac = st.baseDeaths > 0 ? Math.max(0, (st.baseDeaths - st.deaths) / st.baseDeaths) : 1;
  const eff = 25 * savedFrac * (1 - 0.5 * st.spentFrac);
  const bed = 15 * (1 - Math.min(1, g.epi.overflow / 8));
  let timing = 0;
  if (g.firstStart !== null) timing = st.wRisk < 0 ? 10 : 10 * Math.max(0, 1 - Math.max(0, g.firstStart - st.wRisk) / 10);
  const total = Math.round(death + eff + bed + timing);
  const success = st.deaths === 0 && g.forcedStops === 0;
  const grade = success && total >= 88 ? 'S' : total >= 80 ? 'A' : total >= 65 ? 'B' : total >= 45 ? 'C' : 'D';
  return { total, grade, success, parts: [
    ['사망자 수', Math.round(death), 50], ['예산 효율', Math.round(eff), 25],
    ['병상 안정', Math.round(bed), 15], ['대응 시점', Math.round(timing), 10]] };
}

const pct = x => Math.round(x * 100) + '%';

// 놓친 점: 중요도(w)가 큰 것부터 보여 준다. easy는 쉬운 말, tech는 모델 용어
function buildInsights(g, baseline, st) {
  const d = g.diff, out = [], f = fm;
  const dbl = st.doubling ? Math.round(st.doubling * 10) / 10 : '몇';

  if (g.firstStart === null) out.push({ w: 100, title: '대책을 쓰지 않았어요',
    easy: `아무것도 하지 않으면 아픈 사람이 약 ${dbl}주마다 두 배로 늘어요. 늘어날수록 퍼지는 속도도 더 빨라져요.`,
    tech: `새 감염은 β·S·I/N으로, I가 클수록 더 빨리 늘어나는 지수 성장이에요. 대책이 없으면 감염자가 약 ${dbl}주마다 2배가 됩니다.`,
    formula: '새 노출자 = β × S × I / N' });
  else if (st.wRisk >= 0 && g.firstStart > st.wRisk) out.push({ w: 90, title: '대응이 늦었어요',
    easy: `첫 대책이 ${g.firstStart}주차였어요. 대책이 없었다면 ${st.wRisk}주차에 이미 병원이 위험해져요. 효과는 몇 주 뒤에야 나타나서, 일찍 시작할수록 적은 돈으로 막을 수 있어요.`,
    tech: `병상 위험 시점(${st.wRisk}주차) 뒤인 ${g.firstStart}주차에 시작했어요. 노출자(E)가 감염자(I)가 되기까지 잠복기가 있어, 정책 효과는 1~2주 늦게 곡선에 나타나요. 지수 성장 구간에서는 늦은 1주가 이후 큰 차이를 만들어요.`,
    formula: '효과가 보이는 시점 ≈ 정책 시작 + 잠복기(1/σ ≈ 1.25주)' });

  if (g.epi.overflow > 0) out.push({ w: 95, title: '병상이 모자랐어요',
    easy: `중증 환자가 병상보다 많았던 주가 ${g.epi.overflow}주예요. 병상에 못 들어간 환자가 사망했고, 마을 사망자 ${st.deaths}명은 모두 이때 생겼어요. 병상은 주문 후 2주가 걸려요. 환자가 많아지기 전에 미리 늘려야 해요.`,
    tech: `이 모델에서 사망은 중증 환자(I×${pct(d.severeRate)})가 병상을 넘는 만큼에서만 발생해요. 최고 중증 ${f(st.maxSevere)}명 대 병상 ${f(st.minBeds)}→${f(st.endBeds)}개, 초과 ${g.epi.overflow}주. 평탄화는 곡선을 병상선 아래로 낮추거나(정책), 병상선을 올리는(확충) 두 방향이에요. 확충은 ${BEDS.delay}주가 걸려 미리 주문해야 해요.`,
    formula: '사망 = (중증 − 병상)⁺ × 사망확률 / 주' });
  else if (st.endBeds === st.minBeds && st.maxSevere > st.minBeds * 0.7) out.push({ w: 55, title: '병상 여유가 아슬아슬했어요',
    easy: `중증 환자가 병상의 대부분까지 찼어요(최고 ${f(st.maxSevere)}명/병상 ${f(st.minBeds)}개). 조금만 더 퍼졌으면 사망자가 생겼을 거예요.`,
    tech: `최고 중증 ${f(st.maxSevere)}명이 병상 ${f(st.minBeds)}개의 ${pct(st.maxSevere / st.minBeds)}까지 찼어요. 정점 높이를 낮추거나 병상을 미리 늘려 여유를 확보하세요.`, formula: '' });

  if (st.rtAbove > 6) {
    const combo = d.r0 * POLICIES.mask.contact * (1 - DISEASE.indoorShare * POLICIES.vent.indoorCut) * infectiousWeeks(POLICIES.isolation.isolate) / infectiousWeeks(0);
    out.push({ w: 80, title: '감염이 오래 늘어났어요',
      easy: `한 사람이 다른 사람에게 옮기는 수(Rt)가 1보다 큰 주가 ${st.rtAbove}주나 됐어요. 1보다 크면 늘어나고 작으면 줄어요. 마스크·환기·격리를 함께 쓰면 이 수가 약 ${combo.toFixed(1)}까지 내려가요.`,
      tech: `Rt ≥ 1인 주가 ${st.rtAbove}주였어요. Rt는 R0×접촉배수×실내경로×(격리 반영 전파기간)×S/N이라 정책이 곱셈으로 쌓여요. 마스크(×0.8)+환기(실내 경로 −27%)+격리만으로도 Rt≈${combo.toFixed(2)}가 돼요(R0=${d.r0}).`,
      formula: 'Rt = R0 × 접촉 × 실내경로 × (1−격리) × S/N' });
  }

  if (st.weeks.vent === 0) out.push({ w: 60, title: '환기를 쓰지 않았어요',
    easy: '전염의 큰 부분(6할)이 실내에서 일어나요. 창문을 여는 환기는 값이 싸면서 전체 전염을 약 4분의 1 줄여 줘요.',
    tech: `전파의 ${pct(DISEASE.indoorShare)}가 실내 경로예요. 환기는 실내 경로를 ${pct(POLICIES.vent.indoorCut)} 줄여 전체 전파를 약 ${pct(DISEASE.indoorShare * POLICIES.vent.indoorCut)} 낮추는데 비용은 거리두기의 절반이에요.`,
    formula: '실내경로 = 1 − 0.6 × 환기감소율' });
  if (st.weeks.isolation === 0) out.push({ w: 58, title: '격리를 쓰지 않았어요',
    easy: '아픈 사람이 집에 머물면 남에게 옮기지 못해요. 격리는 돌아다니는 감염자를 절반으로 줄여 줘요.',
    tech: `격리는 증상이 나타난 감염자(I)를 접촉 풀에서 ${pct(POLICIES.isolation.isolate)} 빼요(초기 알림을 했다면 더 커요). 다만 증상 전 전파가능 노출자(P)는 격리로 막을 수 없어서, 마스크·환기·거리두기와 함께 써야 Rt가 충분히 내려가요.`,
    formula: '전파 참여자 = I × (1 − 격리율) + 0.5 × P' });

  if (st.weeks.distancing > 8 && g.maxFatigue >= 0.25) {
    const eff = 1 - (1 - POLICIES.distancing.contact) * (1 - g.maxFatigue);
    out.push({ w: 62, title: '거리두기가 오래돼 주민이 지쳤어요',
      easy: `거리두기를 ${st.weeks.distancing}주 했더니 주민이 지쳐서(피로 ${pct(g.maxFatigue)}) 효과가 줄었어요. 쉬어 가거나 보조금으로 달래 주세요.`,
      tech: `거리두기 ${st.weeks.distancing}주, 최대 피로 ${pct(g.maxFatigue)}. 피로가 쌓이면 접촉 배수가 ${POLICIES.distancing.contact}에서 ${eff.toFixed(2)}로 올라 같은 비용으로 얻는 감소가 줄어요.`,
      formula: '거리두기 효과 = 1 − (1 − 0.55) × (1 − 피로)' });
  }

  if (g.forcedStops > 0) out.push({ w: 75, title: '예산이 바닥났어요',
    easy: `돈이 모자라 정책이 ${g.forcedStops}번 멈췄어요. 비싼 정책을 오래 켜 두기보다 위험할 때 집중하고 평소엔 싼 정책을 쓰는 게 좋아요.`,
    tech: `예산 소진으로 정책이 ${g.forcedStops}회 강제 중단됐어요. 중단 시점에 접촉 배수가 1로 돌아가 Rt가 다시 올라요. 총비용 대비 Rt 감소량이 큰 마스크·환기·격리를 기본으로 두세요.`,
    formula: '' });
  else if (st.deaths > 0 && g.budget > g.diff.budget * 0.3) out.push({ w: 70, title: '예산이 남았어요',
    easy: `예산이 ${f(g.budget)}이나 남았는데 사망자가 생겼어요. 더 일찍, 더 과감하게 써도 됐어요.`,
    tech: `예산 ${f(g.budget)}(${pct(g.budget / g.diff.budget)})가 남았는데 사망자 ${st.deaths}명이 생겼어요. 병상 확충이나 마스크·환기·격리를 앞당겨 쓸 여유가 있었어요.`, formula: '' });

  if (g.vaccineStart === null) out.push({ w: 45, title: '백신을 개발하지 않았어요',
    easy: `백신 없이 마을 사람의 ${pct(st.attack)}가 병을 겪었어요. 백신은 개발에 오래 걸리지만 완성되면 걸릴 사람 수를 줄여 줘요.`,
    tech: `감수자(S)가 ${pct(st.attack)} 줄어든 건 대부분 자연 감염 때문이에요. 백신은 S를 직접 줄여 유행이 끝나는 시점(면역 형성)을 앞당겨요. 개발에 ${VACCINE.delay}주가 걸려 초기에 시작해야 후반 유행을 막아요.`,
    formula: 'S → R (접종) = 접종률 × S' });
  else {
    const at = Math.min(g.vaccineReady, WEEKS), sRatio = g.history[at].S / POP;
    if (sRatio < 0.5) out.push({ w: 50, title: '백신이 너무 늦게 도착했어요',
      easy: `백신이 완성된 ${g.vaccineReady}주차에는 이미 마을의 ${pct(1 - sRatio)}가 병을 겪은 뒤였어요. 개발에 20주가 걸리니 처음부터 시작해야 해요.`,
      tech: `백신이 ${g.vaccineReady}주차에 완성됐을 때 이미 S는 ${pct(sRatio)}만 남았어요. 접종은 남은 S에만 작용하므로 개발 시작이 늦을수록 가치가 줄어요(개발 시작 ${g.vaccineStart}주차).`, formula: '' });
    else out.push({ w: 10, title: '백신 투자가 도움이 됐어요',
      easy: `백신이 ${g.vaccineReady}주차에 완성돼 걸릴 수 있는 사람을 줄였어요.`,
      tech: `완성 시점 S가 ${pct(sRatio)}로 충분히 남아 있어 접종이 유행 후반 감염을 줄였어요(개발 시작 ${g.vaccineStart}주차).`, formula: '' });
  }

  g.choices.filter(c => c.tag === 'risk' && c.lesson).slice(0, 3).forEach((c, i) => out.push({
    w: 65 - i, title: `${c.week}주차 선택: ${c.scene}`,
    easy: `"${c.label}"을(를) 골랐어요. ${c.lesson}`, tech: `"${c.label}" 선택. ${c.lesson}`, formula: '' }));

  out.push({ w: 5, title: '선택의 결과는 늦게 보여요',
    easy: '오늘 한 선택이 곡선에 나타나는 데는 1~2주가 걸려요. 곡선이 올라간 뒤에 움직이면 이미 늦어요.',
    tech: '노출(E)→감염(I) 사이 잠복기 때문에 오늘의 선택은 1~2주 뒤 곡선에 나타나요. 곡선을 보고 반응하면 항상 한발 늦으니 Rt와 중증 환자 추세를 보고 앞서 움직이세요.', formula: '' });
  return out.sort((a, b) => b.w - a.w);
}

function buildResult(g, baseline) {
  const st = computeStats(g, baseline);
  return { st, score: computeScore(g, baseline, st), insights: buildInsights(g, baseline, st) };
}
