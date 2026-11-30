// 감염자 곡선 그리기: 내 곡선, 대책 없을 때(점선), 병상 한계선
function drawChart(canvas, g, baseline) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const L = 56, R = 14, T = 30, B = 34;
  const pw = W - L - R, ph = H - T - B;
  const ymax = Math.max(...baseline.map(s => s.I)) * 1.15;
  const X = w => L + w / WEEKS * pw;
  const Y = v => T + ph - Math.min(v, ymax) / ymax * ph;
  const d = g.diff;

  ctx.clearRect(0, 0, W, H);
  ctx.font = '13px sans-serif';
  ctx.textBaseline = 'middle';

  // 격자와 축 글자
  ctx.strokeStyle = '#e7eaf0'; ctx.lineWidth = 1; ctx.fillStyle = '#5a6578';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = ymax / 4 * i, y = Y(v);
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(W - R, y); ctx.stroke();
    ctx.fillText(Math.round(v), L - 6, y);
  }
  ctx.textAlign = 'center';
  for (let w = 0; w <= WEEKS; w += 10) ctx.fillText(w + '주', X(w), H - B + 16);
  ctx.textAlign = 'left'; ctx.fillStyle = '#2a3447';
  ctx.fillText('감염자 수 (명)', L, 12);

  // 대책 없을 때 (점선)
  ctx.setLineDash([7, 5]); ctx.strokeStyle = '#9aa5b5'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  baseline.forEach((s, i) => (i ? ctx.lineTo(X(i), Y(s.I)) : ctx.moveTo(X(i), Y(s.I))));
  ctx.stroke(); ctx.setLineDash([]);

  // 병상 한계선: 병상이 감당하는 감염자 수 = 병상 / 중증률
  ctx.strokeStyle = '#1f6feb'; ctx.lineWidth = 3;
  ctx.beginPath();
  g.history.forEach((s, i) => {
    const y = Y(s.beds / d.severeRate);
    if (i === 0) ctx.moveTo(X(0), y); else { ctx.lineTo(X(i), Y(g.history[i - 1].beds / d.severeRate)); ctx.lineTo(X(i), y); }
  });
  const last = g.history[g.history.length - 1];
  ctx.lineTo(X(WEEKS), Y(last.beds / d.severeRate));
  ctx.stroke();

  // 내 곡선 (병상을 넘으면 빨강)
  ctx.lineWidth = 4; ctx.lineJoin = 'round';
  for (let i = 1; i < g.history.length; i++) {
    const a = g.history[i - 1], b = g.history[i];
    ctx.strokeStyle = b.severe > b.beds ? '#d62728' : '#16a05a';
    ctx.beginPath(); ctx.moveTo(X(i - 1), Y(a.I)); ctx.lineTo(X(i), Y(b.I)); ctx.stroke();
  }
  ctx.fillStyle = last.severe > last.beds ? '#d62728' : '#16a05a';
  ctx.beginPath(); ctx.arc(X(last.week), Y(last.I), 6, 0, Math.PI * 2); ctx.fill();

  // 백신 완성 예정 표시
  if (g.vaccineReady !== null) {
    ctx.strokeStyle = '#8e44ad'; ctx.setLineDash([3, 4]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(g.vaccineReady), T); ctx.lineTo(X(g.vaccineReady), T + ph); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = '#8e44ad'; ctx.textAlign = 'center';
    ctx.fillText('💉', X(g.vaccineReady), T + 8);
  }

  // 범례
  const legend = [['#16a05a', '내 곡선'], ['#d62728', '병상 초과'], ['#1f6feb', '병상 한계선'], ['#9aa5b5', '대책 없을 때']];
  ctx.textAlign = 'left'; let lx = W - R - 380;
  for (const [c, t] of legend) {
    ctx.fillStyle = c; ctx.fillRect(lx, 7, 14, 6); ctx.fillStyle = '#2a3447';
    ctx.fillText(t, lx + 18, 11); lx += ctx.measureText(t).width + 38;
  }
}
