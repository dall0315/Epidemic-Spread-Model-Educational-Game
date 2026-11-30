// 결과 화면: 점수, 요약, 놓친 점 해설
const GRADE_COLOR = { S: '#8e44ad', A: '#16a05a', B: '#1f6feb', C: '#e08a00', D: '#d62728' };

function showResult() {
  const g = game, r = buildResult(g, baseline), st = r.st, sc = r.score, d = g.diff;
  const level = g.diffId;                       // easy: 쉬운 말, normal: 모델 용어, hard: 모델 용어 + 식
  const maxItems = level === 'easy' ? 5 : level === 'normal' ? 6 : 7;
  const headline = sc.success
    ? '🎉 한 명도 잃지 않고 마을을 지켜 냈어요!'
    : st.deaths === 0 ? '사망자는 없었지만 예산 문제로 대책이 끊긴 적이 있어요.'
    : `아쉽게도 ${st.deaths}명을 잃었어요. 하지만 대책이 없었다면 ${st.baseDeaths}명이 희생됐을 거예요.`;

  const parts = sc.parts.map(([n, v, m]) => `<div class="part"><span>${n}</span><b>${v} / ${m}</b></div>`).join('');
  const insights = r.insights.slice(0, maxItems).map(i => {
    const text = level === 'easy' ? i.easy : i.tech;
    const formula = level === 'hard' && i.formula ? `<p><span class="formula">${i.formula}</span></p>` : '';
    return `<div class="insight ${i.title.includes('도움') ? 'ok' : ''}"><b>${i.title}</b><p>${text}</p>${formula}</div>`;
  }).join('');
  const gloss = level === 'easy'
    ? '<b>알아 두면 좋은 말</b> · Rt: 한 사람이 다른 사람에게 옮기는 평균 수(1보다 크면 늘고 작으면 줆) · 잠복기: 감염되고 증상이 나타나기 전 기간'
    : '<b>모델 한눈에</b> · S 감수자 → E 노출(잠복) → I 감염 → R 회복·면역 / D 사망. Rt = R0 × 접촉 × 실내경로 × (1−격리) × S/N';

  $('result').innerHTML = `
    <h1>${headline}</h1>
    <div class="rcard"><div class="scorebox">
      <div class="grade" style="background:${GRADE_COLOR[sc.grade]}">${sc.grade}</div>
      <div><div class="total">${sc.total}점</div><div class="small">난이도 ${d.label} · ${d.title}</div></div>
      <div class="parts">${parts}</div></div></div>
    <div class="rcard">
      <div class="part"><span>최종 사망자</span><b>${st.deaths}명</b></div>
      <div class="part"><span>대책이 없었다면</span><b>${st.baseDeaths}명</b></div>
      <div class="part"><span>쓴 예산 / 전체</span><b>${fm(g.spent)} / ${d.budget} (${pct(st.spentFrac)})</b></div>
      <div class="part"><span>병상이 모자랐던 기간</span><b>${g.epi.overflow}주</b></div>
      <div class="part"><span>병을 겪은 주민 비율</span><b>${pct(st.attack)}</b></div>
      ${st.deaths > 0 ? `<div class="part"><span>구한 사람 / 쓴 예산 10당</span><b>${(Math.max(0, st.baseDeaths - st.deaths) / Math.max(1, g.spent) * 10).toFixed(1)}명</b></div>` : ''}
    </div>
    <div class="rcard"><h3>내 곡선 돌아보기</h3><canvas id="rchart" width="1000" height="300"></canvas></div>
    <div class="rcard"><h3>📘 놓친 점과 감염병 모델의 원리</h3>${insights}<p class="glossary">${gloss}</p></div>
    <button class="primary" id="again">같은 난이도로 다시 도전</button>
    <button class="ghost" id="menu">난이도 선택으로</button>`;
  show('result');
  drawChart($('rchart'), g, baseline);
  $('again').onclick = () => startGame(g.diffId);
  $('menu').onclick = renderStart;
}
