import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray(arr, rand) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * ランダム出題用の4択クイズ（全30問）
 */
export const QUIZ_BANK_30 = [
  {
    q: '猫のヒゲ（触毛）の主な役割として、最も当てはまらないものはどれ？',
    choices: ['狭い隙間の幅を測る', '空気の流れや接近物を察知する', '平衡感覚を保つ補助をする', '体温を一定に保つために汗をかく'],
    answer: 3,
    explain: '猫の汗腺は主に肉球や鼻先などにあり、ヒゲはセンサーやバランス感覚の補助に使われます。'
  },
  {
    q: 'キジトラ猫の毛柄の特徴として一般的なものはどれ？',
    choices: ['全身が真っ白で目が青い', '茶・黒・灰などの縞模様や斑点がある', '背中に大きな丸い水玉模様がある', '尻尾だけがシマウマのように白黒'],
    answer: 1,
    explain: 'キジトラ（雉虎）は、山鳥のキジのような褐色・黒・灰色が混ざったトラ柄が特徴です。'
  },
  {
    q: '空が青く見える主な理由はどれ？',
    choices: ['海の色が上空に反射しているから', '太陽光のうち波長の短い青い光が空気中で散乱しやすいから', 'オゾン層が青い光だけを通すから', '大気中の水蒸気が青く光るから'],
    answer: 1,
    explain: 'レイリー散乱により、波長の短い青い光は空気の分子に散乱されやすく、空が青く見えます。'
  },
  {
    q: '雲が白く見える主な理由はどれ？',
    choices: ['雲の中の氷や水滴がさまざまな波長の光をほぼ均等に散乱するから', '太陽の熱で雲が白く燃えているから', '月光が昼間も反射しているから', '雲の内部に白い鉱物が含まれるから'],
    answer: 0,
    explain: '雲を構成する水滴や氷の粒は光の波長より大きいため、可視光線をほぼ均等に散乱（ミー散乱）して白く見えます。'
  },
  {
    q: '太陽系で最も大きい惑星はどれ？',
    choices: ['土星', '火星', '木星', '海王星'],
    answer: 2,
    explain: '木星は太陽系最大の惑星で、地球の1,300個以上が入るほどの体積があります。'
  },
  {
    q: '植物が光合成を行うときに吸収する気体はどれ？',
    choices: ['酸素', '二酸化炭素', '窒素', '水素'],
    answer: 1,
    explain: '植物は光のエネルギーを使って二酸化炭素と水からデンプンなどを作り、酸素を放出します。'
  },
  {
    q: '日本で最も面積が広い都道府県はどこ？',
    choices: ['岩手県', '長野県', '北海道', '福島県'],
    answer: 2,
    explain: '北海道は日本の都道府県の中でダントツに広く、日本の国土の約2割を占めます。'
  },
  {
    q: '世界で最も長い川とされることが多い川はどれ？',
    choices: ['ナイル川', '隅田川', 'ライン川', 'ドナウ川'],
    answer: 0,
    explain: 'ナイル川（およびアマゾン川）は世界最長級の川として知られています。'
  },
  {
    q: '1時間は何秒？',
    choices: ['600秒', '1,800秒', '3,600秒', '6,000秒'],
    answer: 2,
    explain: '1分＝60秒、1時間＝60分なので、60 × 60 ＝ 3,600秒です。'
  },
  {
    q: '正三角形の1つの内角は何度？',
    choices: ['45度', '60度', '90度', '120度'],
    answer: 1,
    explain: '三角形の内角の和は180度なので、正三角形の1つは 180 ÷ 3 ＝ 60度です。'
  },
  {
    q: '水の沸点（1気圧・純水）は何度？',
    choices: ['0℃', '50℃', '100℃', '150℃'],
    answer: 2,
    explain: '標準大気圧（1気圧）のもとで純水が沸騰する温度は100℃です。'
  },
  {
    q: '「一期一会」の意味として最も近いものはどれ？',
    choices: ['何度でもやり直せる機会', '一生に一度きりの出会い・機会を大切にすること', '季節ごとの行事を楽しむこと', '遠い旅に出かけること'],
    answer: 1,
    explain: 'その瞬間の出会いは二度とないかもしれないという心構えを表す言葉です。'
  },
  {
    q: '次のうち、哺乳類ではないものはどれ？',
    choices: ['イルカ', 'コウモリ', 'ペンギン', 'カモノハシ'],
    answer: 2,
    explain: 'ペンギンは鳥類です。イルカやコウモリ、カモノハシは哺乳類に分類されます。'
  },
  {
    q: '光の速さは1秒あたり約どれくらい？',
    choices: ['約300m', '約3万km', '約30万km', '約3億km'],
    answer: 2,
    explain: '真空中の光速は約30万km/秒（正確には約299,792km/秒）です。'
  },
  {
    q: '虹が7色に見えるとき、最も外側（上側）に来やすい色はどれ？',
    choices: ['赤', '緑', '青', '紫'],
    answer: 0,
    explain: '主虹では外側に赤、内側に紫が現れます。'
  },
  {
    q: '「温故知新」の意味として正しいものはどれ？',
    choices: ['古いものを捨てて新しいものだけを取り入れる', '古いものをたずね求めて、そこから新しい道理や知識を得ること', '気温の変化を予測すること', '昔話を語り継ぐこと'],
    answer: 1,
    explain: '過去の事柄を学び、そこから新しい気づきや知恵を得ることを意味します。'
  },
  {
    q: '地球の衛星である「月」が地球を1周する周期（朔望月・満ち欠けの周期）は約何日？',
    choices: ['約7日', '約29.5日', '約90日', '約365日'],
    answer: 1,
    explain: '新月から次の新月までの周期は約29.5日です。'
  },
  {
    q: '音の伝わり方について正しいものはどれ？',
    choices: ['真空中でも音は伝わる', '空気中より水中や金属中の方が速く伝わる', '光よりも音の方が速い', '音は壁を一切通り抜けない'],
    answer: 1,
    explain: '音は物質の振動なので真空では伝わらず、分子が密な水や固体の方が空気中より速く伝わります。'
  },
  {
    q: '「七転び八起き」の読み方として正しいものはどれ？',
    choices: ['しちころびやおき', 'ななころびはちおき', 'しちてんばっき', 'ななてんやっき'],
    answer: 0,
    explain: '「七転び八起き（しちころびやおき）」は、何度失敗してもくじけず立ち上がることの例えです。'
  },
  {
    q: '日本で最も高い山はどれ？',
    choices: ['北岳', '奥穂高岳', '富士山', '槍ヶ岳'],
    answer: 2,
    explain: '富士山は標高3,776mで日本最高峰の山です。'
  },
  {
    q: '次のうち、素数はどれ？',
    choices: ['9', '15', '17', '21'],
    answer: 2,
    explain: '17は1と自分自身以外に約数を持たない素数です（9=3×3、15=3×5、21=3×7）。'
  },
  {
    q: '四季のうち、昼の長さ（日の出から日の入りまで）が最も長くなる日はどれ？',
    choices: ['春分の日', '夏至', '秋分の日', '冬至'],
    answer: 1,
    explain: '北半球では夏至の日に昼が最も長く、冬至の日に最も短くなります。'
  },
  {
    q: '「急がば回れ」の意味として最も近いものはどれ？',
    choices: ['急ぐときは走った方が安全', '急ぐときほど危険な近道より安全で確実な道を選ぶべき', '遠回りすると時間が足りなくなる', '急ぐときは休憩をとるべき'],
    answer: 1,
    explain: '危険や失敗を避けて、結局はそれが一番の近道になるという意味のことわざです。'
  },
  {
    q: '人間の体の中で最も硬い組織とされるものはどれ？',
    choices: ['太ももの骨', '歯のエナメル質', '爪', '軟骨'],
    answer: 1,
    explain: '歯を覆うエナメル質は人体で最も硬い組織とされています。'
  },
  {
    q: '方位磁針（コンパス）のN極が指すのは一般的にどちら？',
    choices: ['北', '南', '東', '西'],
    answer: 0,
    explain: '方位磁針のN極は北（地磁気の北極付近）を指します。'
  },
  {
    q: '「百聞は一見にしかず」の意味として正しいものはどれ？',
    choices: ['百回聞くより一度自分の目で見る方が確かだということ', '百人の話を聞くより一人の意見を聞くべきだということ', '一度見たものは百回聞くより忘れやすいということ', '百回見るより一度聞く方がよくわかるということ'],
    answer: 0,
    explain: '人から何度も聞くよりも、実際に自分の目で見たり体験したりする方がよくわかるという意味です。'
  },
  {
    q: '次のうち、昆虫の特徴として正しいものはどれ？',
    choices: ['脚が8本ある', '体が頭・胸・腹に分かれている', '背骨がある', '肺呼吸のみを行う'],
    answer: 1,
    explain: '成虫の昆虫は体が頭・胸・腹に分かれ、胸から6本（3対）の脚が生えています。'
  },
  {
    q: '1キログラムは何グラム？',
    choices: ['10グラム', '100グラム', '1,000グラム', '10,000グラム'],
    answer: 2,
    explain: '「キロ（k）」は1,000倍を表す接頭辞なので、1kg ＝ 1,000g です。'
  },
  {
    q: '「漁夫の利」の意味として最も近いものはどれ？',
    choices: ['漁師が魚をたくさん捕ること', '当事者同士が争っている隙に、第三者が思わぬ利益を得ること', '海辺で散歩して気分転換すること', '協力して大きな成果を出すこと'],
    answer: 1,
    explain: 'シギとハマグリが争っている間に漁師が両方捕まえた故事に由来します。'
  },
  {
    q: '地球の海が占める割合は、地球表面全体の約どれくらい？',
    choices: ['約30%', '約50%', '約70%', '約90%'],
    answer: 2,
    explain: '地球の表面積の約7割（約71%）が海で覆われています。'
  }
];

function createQuestionMarkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  // 光彩バッジ
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 118);
  grad.addColorStop(0.0, 'rgba(255, 246, 170, 0.98)');
  grad.addColorStop(0.65, 'rgba(255, 196, 48, 0.88)');
  grad.addColorStop(1.0, 'rgba(255, 170, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  // 「？」文字
  ctx.font = 'bold 156px "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#5c3408';
  ctx.strokeText('？', 128, 136);

  ctx.fillStyle = '#fffdf2';
  ctx.fillText('？', 128, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createQuizModalController() {
  if (typeof document === 'undefined') {
    return {
      open: () => {},
      close: () => {},
      dispose: () => {}
    };
  }

  const styleId = 'sougen-quiz-modal-style';
  let styleEl = document.getElementById(styleId);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    styleEl.textContent = `
      .sq-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(16, 24, 32, 0.56);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        padding: 16px;
        font-family: "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif;
      }
      .sq-backdrop.is-open {
        display: flex;
      }
      .sq-card {
        width: 100%;
        max-width: 500px;
        background: #fffdf8;
        border: 3px solid #7a4b24;
        border-radius: 18px;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.35);
        padding: 22px 24px;
        color: #26201a;
      }
      .sq-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      .sq-badge {
        background: #f5b935;
        color: #3d2208;
        font-weight: 700;
        font-size: 13px;
        padding: 4px 12px;
        border-radius: 999px;
      }
      .sq-close {
        border: none;
        background: transparent;
        font-size: 22px;
        line-height: 1;
        cursor: pointer;
        color: #6d5b4b;
        padding: 4px 8px;
      }
      .sq-close:hover {
        color: #26201a;
      }
      .sq-question {
        font-size: 18px;
        font-weight: 700;
        line-height: 1.5;
        margin: 8px 0 18px;
      }
      .sq-choices {
        display: grid;
        gap: 10px;
      }
      .sq-choice-btn {
        text-align: left;
        padding: 12px 14px;
        border-radius: 12px;
        border: 2px solid #d6c3a5;
        background: #ffffff;
        color: #26201a;
        font-size: 15px;
        font-weight: 600;
        cursor: pointer;
        transition: transform 0.1s ease, background-color 0.15s ease, border-color 0.15s ease;
      }
      .sq-choice-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        border-color: #c6862e;
        background: #fff6e0;
      }
      .sq-choice-btn.is-correct {
        border-color: #2e8b57;
        background: #e2f6ea;
        color: #155732;
      }
      .sq-choice-btn.is-wrong {
        border-color: #c93b3b;
        background: #fde8e8;
        color: #7d1d1d;
      }
      .sq-feedback {
        margin-top: 16px;
        padding: 12px 14px;
        border-radius: 12px;
        background: #f4efe4;
        font-size: 14px;
        line-height: 1.55;
        display: none;
      }
      .sq-feedback.is-visible {
        display: block;
      }
      .sq-footer {
        margin-top: 16px;
        display: flex;
        justify-content: flex-end;
      }
      .sq-done-btn {
        border: none;
        border-radius: 10px;
        background: #7a4b24;
        color: #fffdf8;
        font-weight: 700;
        font-size: 14px;
        padding: 10px 18px;
        cursor: pointer;
      }
      .sq-done-btn:hover {
        background: #5e3819;
      }
    `;
    document.head.appendChild(styleEl);
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'sq-backdrop';
  backdrop.innerHTML = `
    <div class="sq-card" role="dialog" aria-modal="true">
      <div class="sq-header">
        <span class="sq-badge" data-sq-badge>宝箱クイズ</span>
        <button type="button" class="sq-close" data-sq-close aria-label="閉じる">×</button>
      </div>
      <div class="sq-question" data-sq-question></div>
      <div class="sq-choices" data-sq-choices></div>
      <div class="sq-feedback" data-sq-feedback></div>
      <div class="sq-footer">
        <button type="button" class="sq-done-btn" data-sq-done>閉じる</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const badgeEl = backdrop.querySelector('[data-sq-badge]');
  const questionEl = backdrop.querySelector('[data-sq-question]');
  const choicesEl = backdrop.querySelector('[data-sq-choices]');
  const feedbackEl = backdrop.querySelector('[data-sq-feedback]');
  const closeBtn = backdrop.querySelector('[data-sq-close]');
  const doneBtn = backdrop.querySelector('[data-sq-done]');

  let onCompleteCallback = null;
  let answered = false;

  function close() {
    backdrop.classList.remove('is-open');
  }

  function open(chestItem, onAnswered) {
    const { index, quiz, solved, chosenIndex } = chestItem;
    onCompleteCallback = onAnswered || null;
    answered = Boolean(solved);

    badgeEl.textContent = `宝箱 #${index + 1}（4択クイズ）`;
    questionEl.textContent = quiz.q;
    choicesEl.innerHTML = '';

    feedbackEl.classList.remove('is-visible');
    feedbackEl.textContent = '';

    const labels = ['A', 'B', 'C', 'D'];
    quiz.choices.forEach((choiceText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sq-choice-btn';
      btn.textContent = `${labels[idx]}. ${choiceText}`;

      if (answered) {
        btn.disabled = true;
        if (idx === quiz.answer) btn.classList.add('is-correct');
        else if (idx === chosenIndex) btn.classList.add('is-wrong');
      }

      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const isCorrect = idx === quiz.answer;

        const allBtns = choicesEl.querySelectorAll('.sq-choice-btn');
        allBtns.forEach((b, bIdx) => {
          b.disabled = true;
          if (bIdx === quiz.answer) b.classList.add('is-correct');
          else if (bIdx === idx && !isCorrect) b.classList.add('is-wrong');
        });

        feedbackEl.innerHTML = `<strong>${isCorrect ? '正解！🎉' : '残念、不正解！'}</strong><br>${quiz.explain}`;
        feedbackEl.classList.add('is-visible');

        if (onCompleteCallback) {
          onCompleteCallback({ isCorrect, chosenIndex: idx });
        }
      });

      choicesEl.appendChild(btn);
    });

    if (answered) {
      const wasCorrect = chosenIndex === quiz.answer;
      feedbackEl.innerHTML = `<strong>${wasCorrect ? '解答済み（正解）✅' : '解答済み（不正解）'}</strong><br>${quiz.explain}`;
      feedbackEl.classList.add('is-visible');
    }

    backdrop.classList.add('is-open');
  }

  closeBtn.addEventListener('click', close);
  doneBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  function dispose() {
    close();
    backdrop.remove();
    if (styleEl && styleEl.parentNode) {
      styleEl.parentNode.removeChild(styleEl);
    }
  }

  return { open, close, dispose };
}

/**
 * sougen.js の地形上に「？」付き宝箱クイズボタンをランダムに10個設置します。
 * @param {Object} options
 * @param {(x: number, z: number) => number} options.getTerrainHeight - sougen の getTerrainHeight
 * @param {THREE.Camera} [options.camera] - クリック判定を有効にする場合に指定
 * @param {HTMLElement} [options.domElement] - renderer.domElement を指定するとクリックで宝箱を開けます
 * @param {number} [options.count=10] - 設置する宝箱の数（デフォルト10）
 * @param {number} [options.seed=90210]
 * @param {Array} [options.quizPool=QUIZ_BANK_30]
 * @param {(event: { chestIndex: number, isCorrect: boolean, solvedCount: number, totalCount: number }) => void} [options.onAnswer]
 */
export function createQuizChests(options = {}) {
  const {
    getTerrainHeight,
    camera = null,
    domElement = null,
    count = 10,
    seed = 90210,
    quizPool = QUIZ_BANK_30,
    onAnswer = null
  } = options;

  if (typeof getTerrainHeight !== 'function') {
    throw new Error('createQuizChests には getTerrainHeight 関数が必要です。');
  }

  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const geometries = [];
  const materials = [];
  const textures = [];

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };

  const woodBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b4a1e,
      roughness: 0.72,
      metalness: 0.05
    })
  );
  const woodLidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa45a26,
      roughness: 0.68,
      metalness: 0.06
    })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      roughness: 0.28,
      metalness: 0.78
    })
  );
  const darkInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x24150b,
      roughness: 0.9
    })
  );

  const qTex = createQuestionMarkTexture();
  textures.push(qTex);
  const qMat = trackMat(
    new THREE.SpriteMaterial({
      map: qTex,
      transparent: true,
      depthTest: true
    })
  );

  const baseBoxGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.46, 0.64));
  const interiorGeo = trackGeo(new THREE.BoxGeometry(0.82, 0.08, 0.54));
  const trimGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.06, 0.68));
  const lockGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.18, 0.08));
  const lidCylGeo = trackGeo(
    new THREE.CylinderGeometry(0.32, 0.32, 0.94, 18, 1, false, 0, Math.PI)
  );
  lidCylGeo.rotateZ(Math.PI / 2);
  lidCylGeo.rotateY(Math.PI / 2);

  const selectedQuizzes = shuffleArray(quizPool, rand).slice(
    0,
    Math.min(count, quizPool.length)
  );

  const chests = [];
  const placedPositions = [];

  function pickNonOverlappingXZ() {
    for (let attempt = 0; attempt < 80; attempt++) {
      const radius = 3.5 + Math.sqrt(rand()) * 22;
      const theta = rand() * Math.PI * 2;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius - 4;
      const tooClose = placedPositions.some((p) => Math.hypot(p.x - x, p.z - z) < 2.6);
      if (!tooClose) {
        placedPositions.push({ x, z });
        return { x, z };
      }
    }
    const fallbackX = (rand() - 0.5) * 28;
    const fallbackZ = -4 + (rand() - 0.5) * 28;
    placedPositions.push({ x: fallbackX, z: fallbackZ });
    return { x: fallbackX, z: fallbackZ };
  }

  selectedQuizzes.forEach((quiz, index) => {
    const { x, z } = pickNonOverlappingXZ();
    const y = getTerrainHeight(x, z);

    const chestRoot = new THREE.Group();
    chestRoot.position.set(x, y, z);
    chestRoot.rotation.y = (rand() - 0.5) * 0.9;

    // 宝箱の土台（箱本体）
    const bodyMesh = new THREE.Mesh(baseBoxGeo, woodBodyMat);
    bodyMesh.position.y = 0.23;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    chestRoot.add(bodyMesh);

    const interiorMesh = new THREE.Mesh(interiorGeo, darkInteriorMat);
    interiorMesh.position.y = 0.43;
    chestRoot.add(interiorMesh);

    const bottomTrim = new THREE.Mesh(trimGeo, goldMat);
    bottomTrim.position.y = 0.05;
    chestRoot.add(bottomTrim);

    const topTrim = new THREE.Mesh(trimGeo, goldMat);
    topTrim.position.y = 0.44;
    chestRoot.add(topTrim);

    const lockMesh = new THREE.Mesh(lockGeo, goldMat);
    lockMesh.position.set(0, 0.36, 0.34);
    chestRoot.add(lockMesh);

    // 蓋のピボット（後ろ側を軸に開く）
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.46, -0.3);
    const lidMesh = new THREE.Mesh(lidCylGeo, woodLidMat);
    lidMesh.position.set(0, 0, 0.3);
    lidMesh.castShadow = true;
    lidPivot.add(lidMesh);
    chestRoot.add(lidPivot);

    // 宝箱の上の「？」スプライト
    const qSprite = new THREE.Sprite(qMat);
    const qBaseY = 1.05;
    qSprite.position.set(0, qBaseY, 0);
    qSprite.scale.set(0.62, 0.62, 1);
    chestRoot.add(qSprite);

    const chestItem = {
      index,
      quiz,
      root: chestRoot,
      lidPivot,
      qSprite,
      qBaseY,
      phase: rand() * Math.PI * 2,
      opened: false,
      solved: false,
      isCorrect: false,
      chosenIndex: null,
      lidAngle: 0
    };

    // Raycast 対象をタグ付け
    chestRoot.traverse((obj) => {
      obj.userData.quizChest = chestItem;
    });

    chests.push(chestItem);
    group.add(chestRoot);
  });

  const modal = createQuizModalController();
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  function openChest(chestItem) {
    if (!chestItem) return;
    chestItem.opened = true;

    modal.open(chestItem, ({ isCorrect, chosenIndex }) => {
      chestItem.solved = true;
      chestItem.isCorrect = isCorrect;
      chestItem.chosenIndex = chosenIndex;
      chestItem.qSprite.visible = false;

      const solvedCount = chests.filter((c) => c.solved).length;
      if (typeof onAnswer === 'function') {
        onAnswer({
          chestIndex: chestItem.index,
          isCorrect,
          solvedCount,
          totalCount: chests.length
        });
      }
    });
  }

  function pickChest(customRaycaster) {
    const rc = customRaycaster || raycaster;
    const hits = rc.intersectObjects(group.children, true);
    for (const hit of hits) {
      const target = hit.object?.userData?.quizChest;
      if (target) return target;
    }
    return null;
  }

  function handlePointerUp(event) {
    if (!camera || !domElement) return;
    const rect = domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);
    const hitChest = pickChest(raycaster);
    if (hitChest) {
      openChest(hitChest);
    }
  }

  if (domElement && camera) {
    domElement.addEventListener('pointerup', handlePointerUp);
  }

  function update(elapsedTime, deltaTime = 0.016) {
    const dt = Math.max(0, Math.min(0.1, deltaTime));
    for (const c of chests) {
      const targetAngle = c.opened ? -1.15 : 0;
      c.lidAngle += (targetAngle - c.lidAngle) * Math.min(1, dt * 8);
      c.lidPivot.rotation.x = c.lidAngle;

      if (c.qSprite.visible) {
        c.qSprite.position.y =
          c.qBaseY + Math.sin(elapsedTime * 2.6 + c.phase) * 0.09;
      }
    }
  }

  function dispose() {
    if (domElement) {
      domElement.removeEventListener('pointerup', handlePointerUp);
    }
    modal.dispose();
    textures.forEach((t) => t.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    group,
    chests,
    quizzes: selectedQuizzes,
    openChest,
    pickChest,
    update,
    dispose
  };
}