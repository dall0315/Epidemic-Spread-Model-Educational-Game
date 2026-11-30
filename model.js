// 확장 SEIRD 모델 (1턴 = 1주)
// S 감수성자 → E 전파불가 노출자 → P 전파가능 노출자(증상 전) → I 감염자(경증/중증/입원) → R 회복·면역 / D 사망
function createEpi(diff) {
  const I0 = 4;
  return { week: 0, S: POP - I0, E: 0, P: 0, I: I0, R: 0, D: 0, beds: diff.beds, rt: diff.r0, overflow: 0, severe: I0 * diff.severeRate };
}

// 감염자 1명이 남을 감염시키는 기간(주)을 가중 평균해 R0의 의미를 유지한다
function infectiousWeeks(isolate) {
  const d = DISEASE;
  return d.preWeight / d.toI + (1 - isolate) / d.gamma;   // 증상 전(P) 전파 + 증상 후(I) 전파
}

// ctx: contact(접촉 배수), indoorCut(실내 감염 감소 0~1), isolate(격리 비율 0~1),
//      vaccRate(주당 접종률), imports(외부에서 들어온 노출자 수)
function stepEpi(s, diff, ctx) {
  const d = DISEASE;
  const alive = POP - s.D;
  const route = 1 - d.indoorShare * ctx.indoorCut;                 // 실내 경로가 줄면 전체 전파가 줄어든다
  const beta = diff.r0 / infectiousWeeks(0) * ctx.contact * route; // 한 사람이 한 주에 퍼뜨리는 속도
  // 전파에 참여하는 사람: 격리되지 않은 감염자 + 증상 전 노출자(P, 격리로 못 막음)
  const force = s.I * (1 - ctx.isolate) + d.preWeight * s.P;

  let S = s.S;
  const imp = Math.min(S, ctx.imports || 0);
  S -= imp;
  const newE = Math.min(S, beta * S * force / alive);
  const vacc = ctx.vaccRate * (S - newE);
  const toP = d.toP * s.E;
  const toI = d.toI * s.P;
  const ended = d.gamma * s.I;

  const severe = s.I * diff.severeRate;
  const over = Math.max(0, severe - s.beds);                // 병상 없이 버티는 중증 환자
  const deaths = Math.min(s.I - ended, over * d.untreatedDeath);

  const rt = diff.r0 * ctx.contact * route * infectiousWeeks(ctx.isolate) / infectiousWeeks(0) * (S / alive);
  return {
    week: s.week + 1,
    S: S - newE - vacc,
    E: s.E + imp + newE - toP,
    P: s.P + toP - toI,
    I: Math.max(0, s.I + toI - ended - deaths),
    R: s.R + ended + vacc,
    D: s.D + deaths,
    beds: s.beds,
    rt: rt,
    overflow: s.overflow + (over > 0 ? 1 : 0),
    severe: severe,
  };
}
