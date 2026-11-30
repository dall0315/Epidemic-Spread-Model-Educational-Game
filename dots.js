// 마을 주민 2,000명을 점으로 표시: 분류마다 색이 다르다
const DOT_GROUPS = [
  { key: 'S',  label: '감수성자',          color: '#a9b8cc' },
  { key: 'E',  label: '전파불가 노출자',    color: '#ffe066' },
  { key: 'P',  label: '전파가능 노출자',    color: '#ffa94d' },
  { key: 'M',  label: '경증 감염자',        color: '#ff6b6b' },
  { key: 'V',  label: '중증 감염자(입원 못 함)', color: '#b02a37' },
  { key: 'H',  label: '입원자',            color: '#7048e8' },
  { key: 'R',  label: '회복자',            color: '#40c057' },
  { key: 'D',  label: '사망자',            color: '#343a40' },
];

// 현재 상태를 8개 분류의 인원으로 나눈다 (합계는 항상 POP)
function dotCounts(g) {
  const e = g.epi, sev = e.I * g.diff.severeRate;
  const hosp = Math.min(sev, e.beds);
  const raw = { S: e.S, E: e.E, P: e.P, M: e.I - sev, V: sev - hosp, H: hosp, R: e.R, D: e.D };
  // 반올림 오차를 없애기 위해 가장 큰 소수부부터 1명씩 더해 합을 맞춘다
  const counts = {}, rem = [];
  let total = 0;
  for (const k of Object.keys(raw)) { counts[k] = Math.floor(raw[k]); total += counts[k]; rem.push([raw[k] - counts[k], k]); }
  rem.sort((a, b) => b[0] - a[0]);
  for (let i = 0; total < POP && i < rem.length; i++, total++) counts[rem[i][1]]++;
  return counts;
}

function drawDots(canvas, legend, g) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const cols = 100, rows = Math.ceil(POP / cols);
  const gap = Math.min((W - 20) / cols, (H - 16) / rows);
  const r = gap * 0.36;
  const ox = (W - gap * cols) / 2 + gap / 2, oy = (H - gap * rows) / 2 + gap / 2;
  const counts = dotCounts(g);

  ctx.clearRect(0, 0, W, H);
  let idx = 0;
  for (const grp of DOT_GROUPS) {
    ctx.fillStyle = grp.color;
    for (let n = 0; n < counts[grp.key]; n++, idx++) {
      ctx.beginPath();
      ctx.arc(ox + (idx % cols) * gap, oy + Math.floor(idx / cols) * gap, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  legend.innerHTML = DOT_GROUPS.map(grp =>
    `<span class="lg"><i style="background:${grp.color}"></i>${grp.label} <b>${counts[grp.key].toLocaleString('ko-KR')}</b></span>`).join('');
}
