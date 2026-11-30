// 화면 그리기와 버튼 연결
let game = null, baseline = null, scene = null, pickedIdx = -1;
const $ = id => document.getElementById(id);
const BADGE = { easy: '#16a05a', normal: '#e08a00', hard: '#d62728' };

function show(id) { ['intro', 'start', 'game', 'result'].forEach(s => ($(s).hidden = s !== id)); window.scrollTo(0, 0); }

function renderStart() {
  const box = $('diff-cards');
  box.innerHTML = '';
  for (const [id, d] of Object.entries(DIFFICULTY)) {
    const b = document.createElement('button');
    b.className = 'dcard';
    b.innerHTML = `<span class="badge" style="background:${BADGE[id]}">${d.label}</span><br><b>${d.title}</b>
      <p>${d.desc}</p><small>${d.who}</small>
      <small>예산 ${d.budget} · 병상 ${d.beds}개 · 전염력 ${d.r0}</small>`;
    b.onclick = () => startGame(id);
    box.append(b);
  }
  show('start');
}

function startGame(id) {
  game = createGame(id);
  baseline = computeBaseline(game.diff);
  scene = currentScene(game);
  pickedIdx = -1;
  show('game');
  render();
}

function stat(label, value, cls, extra) {
  return `<div class="stat ${cls || ''}"><span>${label}</span><b>${value}</b>${extra || ''}</div>`;
}

function renderTop() {
  const e = game.epi, g = game;
  const over = e.severe > e.beds;
  const fat = g.diff.fatigueUp > 0 ? stat('주민 피로도', pct(g.fatigue / FATIGUE_MAX), g.fatigue / FATIGUE_MAX > 0.6 ? 'bad' : '') : '';
  $('topbar').innerHTML =
    stat('주차', `${e.week} / ${WEEKS}`, '', `<div class="bar"><i style="width:${e.week / WEEKS * 100}%"></i></div>`) +
    stat('남은 예산', fm(g.budget), g.budget < 15 ? 'bad' : '') +
    stat('누적 사망', fm(e.D) + '명', e.D >= 0.5 ? 'bad' : 'good') +
    stat('감염자', fm(e.I) + '명') +
    stat('중증 / 병상', `${fm(e.severe)} / ${fm(e.beds)}`, over ? 'bad' : '') +
    stat('Rt (1 미만 = 감소)', e.rt.toFixed(2), e.rt < 1 ? 'good' : 'bad') + fat;
}

function renderStory() {
  const box = $('story');
  box.innerHTML = `<h2>${scene.title}</h2><p>${scene.text}</p>`;
  if (!scene.choices.length) return;
  scene.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'choice' + (i === pickedIdx ? ' picked' : '');
    b.innerHTML = `${i === pickedIdx ? '✔ ' : ''}${c.label}${c.desc ? `<small>${c.desc}</small>` : ''}`;
    b.disabled = pickedIdx < 0 && !!c.cost && game.budget < c.cost;   // 바꾸는 중에는 환불액을 계산해 클릭 때 판단
    b.onclick = () => choose(i);
    box.append(b);
  });
  const note = document.createElement('p');
  note.className = 'small';
  note.textContent = pickedIdx >= 0 ? '“2주 진행”을 누르기 전에는 다른 선택지를 눌러 바꾸거나, 같은 선택지를 다시 눌러 취소할 수 있어요.' : '';
  box.append(note);
}

// 선택지 누르기: 같은 것을 다시 누르면 취소, 다른 것을 누르면 이전 선택을 되돌리고 바꾼다
function choose(i) {
  const prev = pickedIdx;
  const msg = text => { $('notice').textContent = text; };
  if (prev >= 0 && !undoChoice(game)) { msg('선택으로 받은 수입을 이미 써서 바꿀 수 없어요. 예산을 확보한 뒤 다시 시도하세요.'); return; }
  if (prev === i) { pickedIdx = -1; msg(''); render(); return; }
  if (pickChoice(game, scene, i)) { pickedIdx = i; msg(''); }
  else {
    if (prev >= 0) { pickChoice(game, scene, prev); pickedIdx = prev; } else pickedIdx = -1;
    msg('예산이 부족해서 이 선택지는 고를 수 없어요.');
  }
  render();
}

function hintText(g) {
  const e = g.epi, h = g.diff.hints;
  if (!h) return '';
  const active = POLICY_IDS.some(id => g.active[id]);
  const danger = e.severe > e.beds * 0.8;
  if (danger) return `💡 중증 환자가 병상에 거의 찼어요! 병상은 주문 후 ${BEDS.delay}주 뒤에 도착하니 지금 확충하고, 감염 자체도 줄여야 해요.`;
  if (g.forcedStops > 0 && e.rt >= 1) return '💡 예산이 바닥나 정책이 멈췄어요. 남은 돈으로 가장 효과 좋은 정책부터 고르세요.';
  if (h < 2) return '';
  if (!active && g.firstStart === null) return '💡 감염자는 처음엔 적어 보여도 빠르게 늘어요. 값싼 마스크와 환기부터 일찍 켜 보세요. 효과는 1~2주 뒤에 보여요.';
  if (e.rt >= 1) return '💡 Rt가 1보다 커서 감염이 늘고 있어요. 환기나 격리를 더하면 1 아래로 내릴 수 있어요.';
  if (g.vaccineStart === null && e.week < 10) return `💡 백신은 개발에 ${VACCINE.delay}주나 걸려요. 늦게 시작하면 도움이 안 되니 일찍 결정하세요.`;
  if (g.budget < g.diff.budget * 0.25 && active) return '💡 예산이 줄고 있어요. 위험이 낮을 때는 비싼 정책을 잠시 꺼 두세요.';
  return '💡 곡선이 파란 병상선 아래에 있으면 안전해요. 지금 상태를 유지해 보세요.';
}

function policyCard(icon, name, desc, btnText, onClick, o = {}) {
  const row = document.createElement('div');
  row.className = 'pcard';
  row.innerHTML = `<div style="font-size:30px">${icon}</div><div class="txt"><b>${name}</b><small>${desc}</small></div>`;
  const b = document.createElement('button');
  b.textContent = btnText; b.disabled = !!o.disabled;
  if (o.on) b.className = 'on';
  b.onclick = () => { onClick(); $('notice').textContent = ''; render(); };
  row.append(b);
  return row;
}

function renderPolicies() {
  const g = game, box = $('policies');
  box.innerHTML = '';
  let weekly = 0;
  for (const id of POLICY_IDS) {
    const p = POLICIES[id], on = g.active[id];
    if (on) weekly += p.cost;
    box.append(policyCard(p.icon, p.name, `${p.desc} (매주 ${p.cost})`, on ? '켜짐 ●' : '꺼짐 ○', () => toggle(g, id),
      { on, disabled: !on && g.budget < p.cost }));
  }
  box.append(policyCard(BEDS.icon, BEDS.name, `${BEDS.desc} (${BEDS.cost}, 남은 횟수 ${BEDS.max - g.bedsBought})` +
    (g.bedOrders.length ? ` · 배송 중 ${g.bedOrders.length}건` : ''), `구매 -${BEDS.cost}`, () => buyBeds(g), { disabled: !canBuyBeds(g) }));
  let vtxt = `개발 -${VACCINE.cost}`, left = 0;
  if (g.vaccineReady !== null) { left = g.vaccineReady - g.epi.week; vtxt = left > 0 ? `${left}주 남음` : '접종 중'; }
  box.append(policyCard(VACCINE.icon, VACCINE.name, `${VACCINE.desc} (${VACCINE.cost})`, vtxt, () => buyVaccine(g),
    { disabled: !canBuyVaccine(g), on: g.vaccineReady !== null }));
  $('weekly').textContent = `· 이번 주 지출 ${weekly}`;
}

function renderLog() {
  $('log').innerHTML = game.log.length
    ? game.log.slice(-8).reverse().map(l => `<div class="${l.kind}">[${l.week}주] ${l.text}</div>`).join('')
    : '<div>아직 기록이 없어요.</div>';
}

function render() {
  renderTop(); renderStory(); renderPolicies(); renderLog();
  const h = hintText(game);
  $('hint').hidden = !h; $('hint').textContent = h;
  $('next').disabled = scene.choices.length > 0 && pickedIdx < 0;
  $('next').textContent = scene.choices.length > 0 && pickedIdx < 0 ? '먼저 위에서 선택하세요' : '2주 진행 ▶';
  drawChart($('chart'), game, baseline);
  drawDots($('dots'), $('legend'), game);
}

$('next').onclick = () => {
  const before = POLICY_IDS.filter(id => game.active[id]);
  advanceScene(game);
  const stopped = before.filter(id => !game.active[id]);
  $('notice').textContent = stopped.length ? `예산 부족으로 중단: ${stopped.map(id => POLICIES[id].name).join(', ')}` : '';
  if (isOver(game)) { showResult(); return; }
  scene = currentScene(game); pickedIdx = -1;
  render(); window.scrollTo(0, 0);
};
$('quit').onclick = () => { if (confirm('처음 화면으로 돌아갈까요? 진행 중인 게임은 사라져요.')) renderStart(); };

startIntro();
