// 시작 소개 화면: 달 모자를 쓴 수염 촌장이 말풍선으로 게임을 소개한다
const CHIEF_SVG = `
<svg class="chief" viewBox="0 0 220 270" xmlns="http://www.w3.org/2000/svg" aria-label="달빛마을 촌장">
  <ellipse cx="108" cy="262" rx="62" ry="7" fill="rgba(0,0,0,.25)"/>
  <!-- 몸: 남색 두루마기 -->
  <path d="M52 262 C46 205 58 168 108 160 C158 168 170 205 164 262 Z" fill="#33477f"/>
  <path d="M96 164 L108 262 L120 164 Z" fill="#f2e6c2"/>
  <path d="M52 262 C50 240 52 225 56 212 L68 214 C66 230 66 246 68 262 Z" fill="#273766"/>
  <circle cx="108" cy="200" r="4" fill="#f7d154"/><circle cx="108" cy="224" r="4" fill="#f7d154"/>
  <!-- 왼팔(지팡이) -->
  <path d="M60 178 C42 190 40 212 46 230 L62 226 C60 212 64 198 74 190 Z" fill="#3d548f"/>
  <circle cx="50" cy="232" r="9" fill="#f1c7a0"/>
  <rect x="44" y="120" width="6" height="150" rx="3" fill="#8a5a2b"/>
  <circle cx="47" cy="116" r="11" fill="#f7d154"/><circle cx="51" cy="113" r="9" fill="#fff6cc"/>
  <!-- 오른팔(손 흔들기) -->
  <g class="wave">
    <path d="M150 176 C172 176 184 160 186 142 L170 138 C168 150 162 158 148 160 Z" fill="#3d548f"/>
    <circle cx="178" cy="136" r="10" fill="#f1c7a0"/>
  </g>
  <!-- 머리와 흰머리 -->
  <ellipse cx="58" cy="112" rx="14" ry="20" fill="#f4f4f4"/>
  <ellipse cx="158" cy="112" rx="14" ry="20" fill="#f4f4f4"/>
  <circle cx="108" cy="112" r="46" fill="#f1c7a0"/>
  <!-- 모자 -->
  <path d="M56 92 C52 50 76 20 118 4 C112 26 130 38 138 62 C146 74 154 84 160 92 C130 102 84 102 56 92 Z" fill="#2c3e78"/>
  <path d="M118 4 C132 -2 142 6 138 16 C134 10 126 8 118 4 Z" fill="#2c3e78"/>
  <path d="M50 94 C80 108 138 108 166 94 C170 100 162 110 108 112 C54 110 46 100 50 94 Z" fill="#22305f"/>
  <!-- 모자 위 초승달과 별 -->
  <circle cx="98" cy="62" r="17" fill="#ffd95a"/>
  <circle cx="106" cy="57" r="15" fill="#2c3e78"/>
  <path d="M128 52 l2.2 5.4 5.8.4 -4.5 3.7 1.5 5.7 -5-3.2 -5 3.2 1.5 -5.7 -4.5 -3.7 5.8 -.4z" fill="#fff3a8"/>
  <circle cx="76" cy="40" r="2.4" fill="#fff3a8"/><circle cx="88" cy="26" r="1.8" fill="#fff3a8"/>
  <!-- 얼굴 -->
  <path d="M74 100 Q86 94 98 100" stroke="#f4f4f4" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M118 100 Q130 94 142 100" stroke="#f4f4f4" stroke-width="7" stroke-linecap="round" fill="none"/>
  <g class="eyes"><ellipse cx="88" cy="113" rx="5" ry="6.5" fill="#222"/><ellipse cx="128" cy="113" rx="5" ry="6.5" fill="#222"/>
    <circle cx="90" cy="110" r="2" fill="#fff"/><circle cx="130" cy="110" r="2" fill="#fff"/></g>
  <ellipse cx="108" cy="126" rx="7" ry="6" fill="#e8ae84"/>
  <ellipse cx="78" cy="128" rx="8" ry="5" fill="#f5a3a3" opacity=".6"/><ellipse cx="138" cy="128" rx="8" ry="5" fill="#f5a3a3" opacity=".6"/>
  <!-- 수염 -->
  <path d="M64 124 C56 170 82 204 108 206 C134 204 160 170 152 124 C140 146 76 146 64 124 Z" fill="#f7f7f7"/>
  <path d="M82 190 C92 200 124 200 134 190" stroke="#dcdcdc" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M108 142 C92 130 74 132 72 144 C86 152 100 150 108 142 Z" fill="#fff"/>
  <path d="M108 142 C124 130 142 132 144 144 C130 152 116 150 108 142 Z" fill="#fff"/>
  <ellipse class="mouth" cx="108" cy="154" rx="9" ry="4" fill="#a8504a"/>
</svg>`;

const INTRO_LINES = [
  '어서 오게! 나는 달빛마을 촌장이라네. 🌙 달이 유난히 밝은 이 마을을 오랫동안 돌봐 왔지.',
  '그런데 큰일이 났다네. 마을에 원인 모를 열병이 번지기 시작했어. 그냥 두면 눈덩이처럼 불어날 걸세.',
  '나는 이제 기운이 달려서… 오늘부터는 자네가 촌장이 되어 마을을 지켜 주게. 목표는 단 하나, 한 명도 잃지 않는 것이야!',
  '쓸 수 있는 건 정해진 예산뿐이라네. 마스크, 거리두기, 환기, 격리, 병상 확충, 그리고 오래 걸리는 백신 개발까지. 정책마다 돈이 들고, 효과는 늦게 나타나지.',
  '2주마다 장터, 학교, 귀향객 같은 사건이 생길 걸세. 어떤 선택을 하느냐에 따라 마을의 운명이 달라져. "2주 진행"을 누르기 전에는 마음을 바꿔도 좋네.',
  '40주가 지나면 점수와 함께, 무엇을 놓쳤는지 병이 퍼지는 원리로 풀어서 알려 주겠네. 자, 준비되었나? 난이도를 골라 보게!',
];

let introIdx = 0, typeTimer = null, typing = false;

function typeLine() {
  const bubble = document.getElementById('bubble-text'), chief = document.getElementById('intro-chief');
  const text = INTRO_LINES[introIdx];
  let n = 0;
  typing = true; chief.classList.add('talking'); bubble.textContent = '';
  clearInterval(typeTimer);
  typeTimer = setInterval(() => {
    bubble.textContent = text.slice(0, ++n);
    if (n >= text.length) finishTyping();
  }, 38);
  document.getElementById('intro-count').textContent = `${introIdx + 1} / ${INTRO_LINES.length}`;
  document.getElementById('intro-next').textContent = introIdx === INTRO_LINES.length - 1 ? '난이도 고르기 ▶' : '다음 ▶';
}

function finishTyping() {
  clearInterval(typeTimer); typing = false;
  document.getElementById('bubble-text').textContent = INTRO_LINES[introIdx];
  document.getElementById('intro-chief').classList.remove('talking');
}

function introNext() {
  if (typing) { finishTyping(); return; }          // 글자가 나오는 중이면 먼저 끝까지 보여 준다
  if (introIdx >= INTRO_LINES.length - 1) { endIntro(); return; }
  introIdx++; typeLine();
}

function endIntro() { clearInterval(typeTimer); renderStart(); }

function startIntro() {
  introIdx = 0;
  show('intro');
  typeLine();
}

document.getElementById('intro-chief').innerHTML = CHIEF_SVG;
document.getElementById('start-chief').innerHTML = CHIEF_SVG;
document.getElementById('intro-next').onclick = introNext;
document.getElementById('intro-skip').onclick = endIntro;
document.getElementById('bubble').onclick = introNext;
