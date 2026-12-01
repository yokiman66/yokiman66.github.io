// ============================================================================
// 单词勇者：魔方大陆 (Word Quest: Lexicon Heroes)
// 核心玩法引擎：5×5 哈密顿路径必解字母棋盘 × 咒语卡牌 × 肉鸽圣物 × 萌宠进化 × 语法结界
// ============================================================================
window.WQ_Game = (() => {
  const { ISLANDS, PETS, RELICS, TITLES, WORD_MAP, BONUS_MAP, ALL_WORDS } = window.WQ_DATA;
  const Audio = window.WQ_Audio;
  const Renderer = window.WQ_Renderer;

  const SAVE_KEY = 'wq_lexicon_heroes_v1';
  const GRID_N = 5;
  const TOTAL_CELLS = 25;
  const FILLER_LETTERS = 'aeiouearstlnmdcpbghkwy';

  // ---- 默认存档与持久化 ----
  function makeDefaultMissions() {
    return [
      { id: 'spell8', desc: '累计成功拼出 8 个英语单词', goal: 8, prog: 0, reward: 45, claimed: false },
      { id: 'gem4', desc: '消除 4 颗元素或彩虹宝石', goal: 4, prog: 0, reward: 40, claimed: false },
      { id: 'boss1', desc: '击败任意 1 只守关大魔王', goal: 1, prog: 0, reward: 65, claimed: false }
    ];
  }

  function loadSave() {
    const fallback = {
      gold: 60,
      starDust: 15,
      difficulty: 'standard', // 'guided' | 'standard' | 'master'
      activePet: 'fox',
      unlockedPets: ['fox'],
      petLevels: { fox: 1, otter: 1, kitty: 1, deer: 1, penguin: 1, dragon: 1 },
      islandStars: {},
      endlessBest: 0,
      totalSpells: 0,
      mutedSfx: false,
      mutedVoice: false,
      bgmOn: true,
      wordStats: {}, // { [word]: { seen, ok, miss, stars } }
      missions: makeDefaultMissions()
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        ...fallback,
        ...parsed,
        petLevels: { ...fallback.petLevels, ...(parsed.petLevels || {}) },
        wordStats: parsed.wordStats || {},
        islandStars: parsed.islandStars || {},
        missions: Array.isArray(parsed.missions) && parsed.missions.length === 3 ? parsed.missions : makeDefaultMissions()
      };
    } catch {
      return fallback;
    }
  }

  let save = loadSave();
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  }

  // ---- 运行时战斗与关卡状态 ----
  const run = {
    mode: 'adventure', // 'adventure' | 'endless' | 'review'
    islandIdx: 0,
    island: ISLANDS[0],
    stageIdx: 0, // 0,1,2 小怪, 3 守关 Boss (endless 下为层数)
    totalStages: 4,
    heroHp: 100,
    heroMaxHp: 100,
    heroShield: 0,
    ultCharge: 0, // 0..100
    combo: 0,
    maxCombo: 0,
    spellCount: 0,
    goldEarned: 0,
    dustEarned: 0,
    wordsLearnedThisRun: [],
    relics: [], // 当前局获得的圣物 id 列表
    enemy: null,
    enemyFrozen: 0,
    enemyStunTimer: 0,
    heroParryTimer: 0,
    comboTimer: 0,
    paused: false,
    bossShieldActive: false,
    bossShieldTriggered: false,
    freeHintShieldUsed: false,

    board: [], // 25 个格子: { idx, r, c, ch, gem, bombTimer, dropAnim }
    cards: [], // 3 张激活法术卡: { slot, role: 'attack'|'shield'|'skill', wordObj, listening, power }
    selectedCardSlot: 0,
    path: [], // 当前选中的格子下标数组
    hintPath: [], // 提示高亮的格子下标数组
    isDragging: false,
    dragMoved: false,
    pointerId: null,
    busy: false,

    // Boss 句型语法结界状态
    sentencePuzzle: null,
    sentenceChosen: [],
    sentenceTimer: 0,
    sentenceMaxTimer: 26
  };

  // ---- 工具函数 ----
  const $ = id => document.getElementById(id);
  const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffleArr = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const hasRelic = id => run.relics.includes(id);

  function getNeighbors(idx) {
    const r = Math.floor(idx / GRID_N);
    const c = idx % GRID_N;
    const res = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < GRID_N && nc >= 0 && nc < GRID_N) {
          res.push(nr * GRID_N + nc);
        }
      }
    }
    return res;
  }
  const NEIGHBORS = Array.from({ length: TOTAL_CELLS }, (_, i) => getNeighbors(i));
  const isAdjacent = (a, b) => NEIGHBORS[a].includes(b);

  // ============================================================================
  // 数学级 100% 必解棋盘生成器（5×5 国王图随机哈密顿路径 + 智能重力修补）
  // ============================================================================
  function genHamiltonian25() {
    // Warnsdorff 启发式随机 DFS，平均 <0.04ms 生成千变万化的 25 格一笔画蛇形路径
    for (let attempt = 0; attempt < 12; attempt++) {
      const visited = new Uint8Array(TOTAL_CELLS);
      const path = [];
      let steps = 0;

      function dfs(u) {
        if (++steps > 600) return false;
        visited[u] = 1;
        path.push(u);
        if (path.length === TOTAL_CELLS) return true;

        const nbrs = shuffleArr(NEIGHBORS[u]);
        nbrs.sort((a, b) => {
          let da = 0, db = 0;
          for (const x of NEIGHBORS[a]) if (!visited[x]) da++;
          for (const x of NEIGHBORS[b]) if (!visited[x]) db++;
          return da - db;
        });

        for (const v of nbrs) {
          if (!visited[v] && dfs(v)) return true;
        }
        visited[u] = 0;
        path.pop();
        return false;
      }

      if (dfs(randInt(0, TOTAL_CELLS - 1))) return path;
    }

    // 保底正交旋转蛇形哈密顿路径（数学上永不失败）
    const flipR = Math.random() < 0.5;
    const flipC = Math.random() < 0.5;
    const transpose = Math.random() < 0.5;
    const base = [];
    for (let r = 0; r < GRID_N; r++) {
      for (let k = 0; k < GRID_N; k++) {
        const c = r % 2 === 0 ? k : GRID_N - 1 - k;
        let rr = flipR ? GRID_N - 1 - r : r;
        let cc = flipC ? GRID_N - 1 - c : c;
        if (transpose) [rr, cc] = [cc, rr];
        base.push(rr * GRID_N + cc);
      }
    }
    return base;
  }

  // 在当前棋盘上查找某个单词的连通路径（支持 '?' 万能彩虹星石，优先经过高价值宝石！）
  function findWordPath(board, word) {
    const target = word.toLowerCase();
    const L = target.length;
    const used = new Uint8Array(TOTAL_CELLS);
    let bestPath = null;
    let bestScore = -1;

    function cellMatches(idx, ch) {
      const cell = board[idx];
      if (!cell || !cell.ch) return false;
      return cell.gem === 'wild' || cell.ch === '?' || cell.ch === ch;
    }

    function gemScore(idx) {
      const g = board[idx].gem;
      if (g === 'fire' || g === 'bolt') return 3;
      if (g === 'heart' || g === 'gold') return 2;
      if (g === 'wild') return 1;
      return 0;
    }

    const cur = [];
    function dfs(pos, score) {
      if (bestScore >= 12) return; // 已找到极优宝石路径
      if (pos === L) {
        if (score > bestScore) {
          bestScore = score;
          bestPath = cur.slice();
        }
        return;
      }
      const ch = target[pos];
      if (pos === 0) {
        for (let i = 0; i < TOTAL_CELLS; i++) {
          if (cellMatches(i, ch)) {
            used[i] = 1;
            cur.push(i);
            dfs(1, gemScore(i));
            cur.pop();
            used[i] = 0;
          }
        }
      } else {
        const prev = cur[pos - 1];
        for (const nb of NEIGHBORS[prev]) {
          if (!used[nb] && cellMatches(nb, ch)) {
            used[nb] = 1;
            cur.push(nb);
            dfs(pos + 1, score + gemScore(nb));
            cur.pop();
            used[nb] = 0;
          }
        }
      }
    }

    dfs(0, 0);
    return bestPath;
  }

  // 在锁定若干格子的前提下，为空槽/可覆盖槽嵌入一条长度为 len 的自避路径
  function carvePathInFreeCells(allowedMask, len) {
    const starts = shuffleArr(
      Array.from({ length: TOTAL_CELLS }, (_, i) => i).filter(i => allowedMask[i])
    );
    const used = new Uint8Array(TOTAL_CELLS);
    const path = [];
    let budget = 500;

    function dfs(u) {
      if (--budget <= 0) return false;
      used[u] = 1;
      path.push(u);
      if (path.length === len) return true;
      const nbrs = shuffleArr(NEIGHBORS[u]).filter(v => allowedMask[v] && !used[v]);
      for (const v of nbrs) {
        if (dfs(v)) return true;
      }
      used[u] = 0;
      path.pop();
      return false;
    }

    for (const s of starts) {
      budget = 350;
      if (dfs(s)) return path;
    }
    return null;
  }

  function rollGemType(forceFireBoost = false) {
    const r = Math.random();
    const fireProb = (hasRelic('fire_orb') || forceFireBoost) ? 0.15 : 0.08;
    if (r < fireProb) return 'fire';
    if (r < fireProb + 0.07) return 'gold';
    if (r < fireProb + 0.13) return 'heart';
    if (r < fireProb + 0.18) return 'bolt';
    return null;
  }

  function applySpecialGemsToBoard(board, guaranteedWildCount = 0) {
    // 保证万能彩虹宝石数量（星辉幼龙 / 彩虹棱镜）
    let currentWilds = board.filter(c => c.gem === 'wild').length;
    const candidates = shuffleArr(board.map((_, i) => i));
    for (const idx of candidates) {
      if (currentWilds >= guaranteedWildCount) break;
      if (board[idx].gem !== 'wild') {
        board[idx].gem = 'wild';
        board[idx].ch = '?';
        currentWilds++;
      }
    }
    // 森语小鹿开局点化爱心宝石
    if (save.activePet === 'deer' && !board.some(c => c.gem === 'heart')) {
      const normalCell = candidates.find(i => !board[i].gem);
      if (normalCell !== undefined) board[normalCell].gem = 'heart';
    }
  }

  function getWildQuota() {
    let w = 0;
    if (save.activePet === 'dragon') w += 1;
    if (hasRelic('prism')) w += 1;
    return w;
  }

  // 完整构建全新 5×5 棋盘，保证 3 张法术卡 100% 均有连通路径
  function buildFreshBoardForCards() {
    const H = genHamiltonian25();
    const lens = run.cards.map(c => c.wordObj.en.length);
    const sumLen = lens.reduce((a, b) => a + b, 0);
    const extra = Math.max(0, TOTAL_CELLS - sumLen);
    // 将剩余空隙随机分配在三段之间，使起点分布更自然
    const g0 = extra > 0 ? randInt(0, extra) : 0;
    const g1 = extra - g0 > 0 ? randInt(0, extra - g0) : 0;

    const board = Array.from({ length: TOTAL_CELLS }, (_, idx) => ({
      idx,
      r: Math.floor(idx / GRID_N),
      c: idx % GRID_N,
      ch: FILLER_LETTERS[randInt(0, FILLER_LETTERS.length - 1)],
      gem: rollGemType(),
      bombTimer: 0,
      dropAnim: 1
    }));

    let cursor = g0;
    run.cards.forEach((card, cIdx) => {
      const w = card.wordObj.en.toLowerCase();
      let seg = H.slice(cursor, cursor + w.length);
      if (Math.random() < 0.5) seg = seg.reverse();
      for (let i = 0; i < w.length; i++) {
        board[seg[i]].ch = w[i];
      }
      cursor += w.length + (cIdx === 0 ? g1 : 0);
    });

    applySpecialGemsToBoard(board, getWildQuota());
    run.board = board;
  }

  // 消除路径后执行重力下落 + 智能补齐新卡路径（保持 100% 全卡可解不死局！）
  function collapseAndRefillBoard(usedIndices) {
    const usedSet = new Set(usedIndices);
    const nextBoard = Array.from({ length: TOTAL_CELLS }, (_, idx) => ({
      idx,
      r: Math.floor(idx / GRID_N),
      c: idx % GRID_N,
      ch: null,
      gem: null,
      bombTimer: 0,
      dropAnim: 0
    }));

    // 按列重力下落保留未消除的宝石、定时炸弹与字母
    for (let c = 0; c < GRID_N; c++) {
      let writeR = GRID_N - 1;
      for (let r = GRID_N - 1; r >= 0; r--) {
        const oldIdx = r * GRID_N + c;
        if (!usedSet.has(oldIdx)) {
          const dstIdx = writeR * GRID_N + c;
          nextBoard[dstIdx].ch = run.board[oldIdx].ch;
          nextBoard[dstIdx].gem = run.board[oldIdx].gem;
          nextBoard[dstIdx].bombTimer = run.board[oldIdx].bombTimer || 0;
          nextBoard[dstIdx].dropAnim = writeR > r ? 1 : 0;
          writeR--;
        }
      }
      // 顶部新掉落格先标记为空
      for (let r = writeR; r >= 0; r--) {
        const dstIdx = r * GRID_N + c;
        nextBoard[dstIdx].dropAnim = 1;
      }
    }

    // 检查哪些法术卡在保留格中仍然完整存在连通路径
    const locked = new Uint8Array(TOTAL_CELLS);
    const missingCards = [];

    for (const card of run.cards) {
      const p = findWordPath(nextBoard, card.wordObj.en);
      if (p) {
        for (const idx of p) locked[idx] = 1;
      } else {
        missingCards.push(card);
      }
    }

    // 尝试在非锁定格中直接雕刻缺失卡片的路径
    let allCarved = true;
    for (const card of missingCards) {
      const w = card.wordObj.en.toLowerCase();
      // 优先只用空白新掉落格，不够则允许重塑未被其他卡锁定的普通格
      const emptyOnlyMask = new Uint8Array(TOTAL_CELLS);
      for (let i = 0; i < TOTAL_CELLS; i++) if (!nextBoard[i].ch && !locked[i]) emptyOnlyMask[i] = 1;
      let carved = carvePathInFreeCells(emptyOnlyMask, w.length);

      if (!carved) {
        const unlockedMask = new Uint8Array(TOTAL_CELLS);
        for (let i = 0; i < TOTAL_CELLS; i++) if (!locked[i]) unlockedMask[i] = 1;
        carved = carvePathInFreeCells(unlockedMask, w.length);
      }

      if (carved) {
        for (let i = 0; i < w.length; i++) {
          const cell = nextBoard[carved[i]];
          cell.ch = w[i];
          if (cell.gem === 'wild') cell.ch = '?';
          else if (!cell.gem) cell.gem = rollGemType();
          locked[carved[i]] = 1;
        }
      } else {
        allCarved = false;
        break;
      }
    }

    if (!allCarved) {
      // 极端拓扑分割下的100%安全兜底：使用哈密顿蛇形重塑并保留掉落动画
      buildFreshBoardForCards();
      return;
    }

    // 填充其余空白掉落格
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (!nextBoard[i].ch) {
        nextBoard[i].ch = FILLER_LETTERS[randInt(0, FILLER_LETTERS.length - 1)];
        nextBoard[i].gem = rollGemType();
      }
    }

    applySpecialGemsToBoard(nextBoard, getWildQuota());

    // 最终安全断言：确保三张卡 100% 均有解
    for (const card of run.cards) {
      if (!findWordPath(nextBoard, card.wordObj.en)) {
        buildFreshBoardForCards();
        return;
      }
    }
    run.board = nextBoard;
  }

  // ============================================================================
  // 词库抽卡与自适应记忆权重（错词/生词优先复习！）
  // ============================================================================
  function getWordPoolForRun() {
    if (run.mode === 'review') {
      const weak = ALL_WORDS.filter(w => {
        const st = save.wordStats[w.en];
        return st && (st.miss > 0 || st.stars < 3);
      });
      return weak.length >= 8 ? weak : ALL_WORDS;
    }
    if (run.mode === 'endless') {
      return ALL_WORDS;
    }
    return run.island.words.map(w => WORD_MAP.get(w.en.toLowerCase()) || w);
  }

  function drawWordForCard(excludeSet, maxAllowedLen = 10) {
    const pool = getWordPoolForRun().filter(
      w => !excludeSet.has(w.en.toLowerCase()) && w.en.length <= maxAllowedLen
    );
    const candidates = pool.length ? pool : ALL_WORDS.filter(w => !excludeSet.has(w.en) && w.en.length <= maxAllowedLen);

    // 加权随机：没学过或曾出错的词权重更高
    const weighted = [];
    for (const w of candidates) {
      const st = save.wordStats[w.en] || { seen: 0, ok: 0, miss: 0, stars: 0 };
      let weight = 3;
      if (st.seen === 0) weight = 5;
      else if (st.miss > 0) weight = 6;
      else if (st.stars >= 3) weight = 2;
      for (let k = 0; k < weight; k++) weighted.push(w);
    }
    return pick(weighted);
  }

  function createSpellCard(slot, role, excludeSet, maxAllowedLen = 10) {
    const wordObj = drawWordForCard(excludeSet, maxAllowedLen);
    const st = save.wordStats[wordObj.en] || { seen: 0, ok: 0, miss: 0, stars: 0 };
    const len = wordObj.en.length;
    // 进阶模式下，已熟悉的词有概率变为【🎧听音辨词暴击卡】
    const listening = save.difficulty === 'standard' && st.stars >= 1 && Math.random() < 0.25;
    const basePower = role === 'attack'
      ? 16 + len * 3
      : role === 'shield'
        ? 11 + len * 2
        : 13 + len * 2;
    return { slot, role, wordObj, listening, basePower };
  }

  function initThreeSpellCards() {
    const roles = ['attack', 'shield', 'skill'];
    const exclude = new Set();
    const cards = [];
    let remainBudget = 23; // 留至少 2 格余量确保棋盘灵动易连
    roles.forEach((role, idx) => {
      const reserveForRest = (2 - idx) * 4;
      const maxLen = Math.min(10, remainBudget - reserveForRest);
      const c = createSpellCard(idx, role, exclude, maxLen);
      exclude.add(c.wordObj.en.toLowerCase());
      remainBudget -= c.wordObj.en.length;
      cards.push(c);
    });
    run.cards = cards;
    run.selectedCardSlot = 0;
  }

  function replaceOneSpellCard(slot) {
    const roles = ['attack', 'shield', 'skill'];
    const exclude = new Set(run.cards.map(c => c.wordObj.en.toLowerCase()));
    const otherLen = run.cards.reduce((s, c, i) => (i === slot ? s : s + c.wordObj.en.length), 0);
    const maxLen = Math.max(3, Math.min(10, 23 - otherLen));
    run.cards[slot] = createSpellCard(slot, roles[slot], exclude, maxLen);
  }

  // 根据难度与掌握度生成法术卡上的字母提示掩码
  function formatCardWordClue(card) {
    const w = card.wordObj.en.toUpperCase();
    const st = save.wordStats[card.wordObj.en] || { stars: 0 };

    if (save.difficulty === 'guided') {
      return w.split('').join(' ');
    }
    if (save.difficulty === 'master' || card.listening) {
      return w[0] + ' ' + Array.from({ length: w.length - 1 }, () => '_').join(' ');
    }
    // standard 四年级进阶：首次见挖空1~2个元音/中字母；1星挖空一半；2星以上保留首尾辅助记忆
    if (st.stars === 0) {
      return w.split('').map((ch, i) => {
        if (i === 0 || i === w.length - 1) return ch;
        return (i % 2 === 1) ? '_' : ch;
      }).join(' ');
    }
    return w.split('').map((ch, i) => (i === 0 || (w.length >= 6 && i === w.length - 1) ? ch : '_')).join(' ');
  }

  // ============================================================================
  // 关卡与战斗流程管理
  // ============================================================================
  function getActivePet() {
    return PETS.find(p => p.id === save.activePet) || PETS[0];
  }

  function getPetLv(petId = save.activePet) {
    return save.petLevels[petId] || 1;
  }

  function startRun(mode, islandIdx = 0) {
    Audio.ensureCtx();
    Audio.startBgm();
    Renderer.setVictoryPose(false);

    run.mode = mode;
    run.islandIdx = islandIdx;
    run.island = ISLANDS[islandIdx] || ISLANDS[0];
    run.stageIdx = 0;
    run.totalStages = mode === 'endless' ? 999 : 4;
    run.heroMaxHp = 105 + Math.min(35, Object.keys(save.wordStats).length);
    run.heroHp = run.heroMaxHp;
    run.heroShield = 0;
    run.ultCharge = 25;
    run.combo = 0;
    run.maxCombo = 0;
    run.spellCount = 0;
    run.goldEarned = 0;
    run.dustEarned = 0;
    run.wordsLearnedThisRun = [];
    run.relics = [];
    run.busy = false;

    hideAllModals();
    $('menuScreen').classList.add('hidden');
    $('battleScreen').classList.remove('hidden');
    setTimeout(() => Renderer.resize(), 20);

    spawnCurrentStageEnemy();
  }

  function spawnCurrentStageEnemy() {
    run.battleToken = (run.battleToken || 0) + 1;
    run.busy = false;
    run.paused = false;
    run.isDragging = false;
    run.dragMoved = false;
    run.pointerId = null;
    run.typedChars = [];
    run.path = [];
    run.hintPath = [];
    run.enemyFrozen = 0;
    run.enemyStunTimer = 0;
    run.heroParryTimer = 0;
    run.bossShieldActive = false;
    run.bossShieldTriggered = false;
    run.freeHintShieldUsed = false;

    // 森语小鹿被动：每场战斗开局护盾
    const petLv = getPetLv('deer');
    run.heroShield = save.activePet === 'deer' ? 12 + petLv * 3 : 0;

    if (run.mode === 'endless') {
      const floor = run.stageIdx + 1;
      const isl = ISLANDS[(floor - 1) % ISLANDS.length];
      run.island = isl;
      const isBoss = floor % 4 === 0;
      const tpl = isBoss ? isl.boss : isl.monsters[(floor - 1) % isl.monsters.length];
      const scale = 1 + floor * 0.12;
      run.enemy = {
        ...tpl,
        isBoss,
        maxHp: Math.round(tpl.hp * scale * 0.88),
        hp: Math.round(tpl.hp * scale * 0.88),
        atk: Math.round(tpl.atk * (0.9 + floor * 0.07)),
        speed: Math.max(4.8, (tpl.speed || 7.2) - floor * 0.08),
        atb: 0.45,
        attackCount: 0,
        heavyCharging: false,
        warned75: false,
        warned90: false
      };
    } else {
      const isl = run.island;
      const isBoss = run.stageIdx === 3;
      const tpl = isBoss ? isl.boss : isl.monsters[run.stageIdx % isl.monsters.length];
      const diffMul = save.difficulty === 'guided' ? 0.82 : save.difficulty === 'master' ? 1.15 : 1.0;
      run.enemy = {
        ...tpl,
        isBoss,
        maxHp: Math.round(tpl.hp * diffMul),
        hp: Math.round(tpl.hp * diffMul),
        atk: Math.round(tpl.atk * diffMul),
        speed: tpl.speed || 7.2,
        atb: isBoss ? 0.52 : 0.44,
        attackCount: 0,
        heavyCharging: isBoss,
        warned75: false,
        warned90: false
      };
    }

    if (run.enemy.isBoss) {
      Audio.sfx.boss();
      showBanner(`👑 守关魔王降临：${run.enemy.name}！`, '#fde047');
    } else {
      showBanner(`⚔️ 第 ${run.stageIdx + 1} 战：遭遇 ${run.enemy.name}！`, '#93c5fd');
    }

    initThreeSpellCards();
    buildFreshBoardForCards();
    // 若首张卡是听音卡，自动播报读音
    const listenCard = run.cards.find(c => c.listening);
    if (listenCard) {
      setTimeout(() => Audio.speak(listenCard.wordObj.en), 350);
    }
    renderBattleUI();
  }

  // ============================================================================
  // 施放单词咒语结算（伤害/护盾/连击/宠物协同/宝石特效/单词记忆统计）
  // ============================================================================
  function recordWordSuccess(wordObj, usedHint = false) {
    const k = wordObj.en.toLowerCase();
    if (!save.wordStats[k]) {
      save.wordStats[k] = { seen: 0, ok: 0, miss: 0, stars: 0 };
    }
    const st = save.wordStats[k];
    st.seen++;
    st.ok++;
    if (!usedHint && st.stars < 3) st.stars++;
    if (!run.wordsLearnedThisRun.some(w => w.en === k)) {
      run.wordsLearnedThisRun.push(wordObj);
    }

    save.totalSpells++;
    bumpMission('spell8', 1);
    persist();
  }

  function bumpMission(id, delta) {
    const m = save.missions.find(x => x.id === id);
    if (m && !m.claimed) {
      m.prog = Math.min(m.goal, m.prog + delta);
    }
  }

  function evaluatePathString(path) {
    // 先检查是否能匹配某张激活法术卡（含 '?' 万能牌精确匹配！）
    for (const card of run.cards) {
      const target = card.wordObj.en.toLowerCase();
      if (target.length === path.length) {
        let ok = true;
        for (let i = 0; i < path.length; i++) {
          const cell = run.board[path[i]];
          if (cell.gem !== 'wild' && cell.ch !== '?' && cell.ch !== target[i]) {
            ok = false;
            break;
          }
        }
        if (ok) return { matchedCard: card, wordObj: card.wordObj };
      }
    }

    // 再检查是否拼出了全局 220+ 词库中的任意自由单词（不含万能牌或将万能牌枚举匹配）
    if (path.length >= 3) {
      const raw = path.map(i => run.board[i].ch).join('');
      if (!raw.includes('?')) {
        const hit = WORD_MAP.get(raw) || BONUS_MAP.get(raw);
        if (hit) return { matchedCard: null, wordObj: hit };
      } else {
        // 含万能格时在全局词典中检索同长度匹配词
        for (const w of ALL_WORDS) {
          if (w.en.length === path.length) {
            let ok = true;
            for (let i = 0; i < path.length; i++) {
              if (raw[i] !== '?' && raw[i] !== w.en[i]) { ok = false; break; }
            }
            if (ok) return { matchedCard: null, wordObj: w };
          }
        }
      }
    }
    return null;
  }

  function isPrefixOfAnyActiveCard(path) {
    if (!path.length) return false;
    return run.cards.some(card => {
      const t = card.wordObj.en.toLowerCase();
      if (path.length >= t.length) return false;
      for (let i = 0; i < path.length; i++) {
        const cell = run.board[path[i]];
        if (cell.gem !== 'wild' && cell.ch !== '?' && cell.ch !== t[i]) return false;
      }
      return true;
    });
  }

  function executeSpellCast(matchResult, usedPath) {
    if (run.busy || !run.enemy || run.enemy.hp <= 0) return;
    run.busy = true;
    const { matchedCard, wordObj } = matchResult;
    const usedHint = run.hintPath.length > 0;
    run.path = [];
    run.hintPath = [];

    // 朗读该英语单词！
    Audio.speak(wordObj.en);
    recordWordSuccess(wordObj, usedHint);

    run.combo++;
    run.comboTimer = 10.5;
    if (run.combo > run.maxCombo) run.maxCombo = run.combo;
    run.spellCount++;

    // 统计路径中包含的元素宝石与定时炸弹拆解！
    let fireCount = 0, goldCount = 0, heartCount = 0, boltCount = 0, wildCount = 0, bombDefused = 0;
    for (const idx of usedPath) {
      const cell = run.board[idx];
      const g = cell.gem;
      if (g === 'fire') fireCount++;
      else if (g === 'gold') goldCount++;
      else if (g === 'heart') heartCount++;
      else if (g === 'bolt') boltCount++;
      else if (g === 'wild') wildCount++;
      if (cell.bombTimer > 0) {
        bombDefused++;
        cell.bombTimer = 0;
      }
    }
    const totalGems = fireCount + goldCount + heartCount + boltCount + wildCount + bombDefused;
    if (totalGems > 0) bumpMission('gem4', totalGems);

    const len = wordObj.en.length;
    const comboStep = hasRelic('combo_ring') ? 0.14 : 0.07;
    let mul = 1 + Math.min(1.2, (run.combo - 1) * comboStep);

    if (fireCount > 0) {
      const perFire = 0.25 + (save.activePet === 'fox' ? 0.25 : 0) + (hasRelic('fire_orb') ? 0.2 : 0);
      mul += fireCount * perFire;
    }
    if (matchedCard && matchedCard.listening) {
      mul += hasRelic('echo_shell') ? 0.8 : 0.35;
      if (hasRelic('echo_shell')) gainGold(8);
    }

    const role = matchedCard ? matchedCard.role : 'bonus';

    // 破招打断判定：怪物蓄力重击时，拼出 ≥5 字母单词或施放 ⚡雷冰咒 直接破招眩晕！
    let brokeHeavy = false;
    if (run.enemy.heavyCharging && (len >= 5 || role === 'skill')) {
      brokeHeavy = true;
      run.enemy.heavyCharging = false;
      run.enemy.atb = 0;
      run.enemyStunTimer = 3.2;
      mul += 0.25;
      Audio.sfx.stagger();
      showBanner('💫 长词破招成功！打断魔物狂暴重击并眩晕 3.2 秒！', '#fde047');
    }

    // 暴击判定
    let critChance = 0.1 + (save.activePet === 'dragon' ? 0.25 : 0);
    if (len >= 6 && hasRelic('long_blade')) {
      critChance = 1.0;
      mul += 0.35;
    }
    const isCrit = Math.random() < critChance;
    if (isCrit) mul *= 1.45;

    // 宝石即时收益
    if (goldCount > 0) {
      const gGain = goldCount * 7;
      gainGold(gGain);
      Renderer.addPopText(170, 125, `+${gGain} 🪙`, '#fde047', false);
    }
    if (heartCount > 0) {
      const hGain = heartCount * 7;
      healHero(hGain);
      Renderer.triggerHealFX(hGain, 0);
    }

    // 充能必杀槽
    const ultAdd = Math.round((16 + boltCount * 14) * (hasRelic('ult_core') ? 1.4 : 1.0));
    run.ultCharge = Math.min(100, run.ultCharge + ultAdd);

    // 根据法术卡角色结算效果
    let totalDmgToApply = 0;

    if (role === 'attack') {
      const dmg = Math.round(matchedCard.basePower * mul);
      totalDmgToApply += dmg;
      Audio.sfx.attack(isCrit);
      Renderer.triggerAttackFX({ elem: fireCount > 0 ? 'fire' : 'arcane', isCrit, dmg });
      if (hasRelic('vamp_fang')) {
        healHero(4);
      }
    } else if (role === 'shield') {
      const sh = Math.round(matchedCard.basePower * (1 + (run.combo - 1) * 0.05));
      const hpGain = Math.round(7 + len * 1.5);
      run.heroShield += sh;
      run.heroParryTimer = 3.8; // 开启 3.8 秒黄金完美弹反窗口！
      healHero(hpGain);
      const holyDmg = Math.round((8 + len * 2) * (isCrit ? 1.4 : 1));
      totalDmgToApply += holyDmg;
      Audio.sfx.heal();
      Renderer.triggerHealFX(hpGain, sh);
      Renderer.triggerAttackFX({ elem: 'water', isCrit: false, dmg: holyDmg, label: '✨圣盾波' });
      if (!brokeHeavy) {
        showBanner('🛡️ 圣光护盾展开！3.8秒内受击将触发【⚡完美弹反】！', '#7dd3fc');
      }
    } else if (role === 'skill') {
      const dmg = Math.round(matchedCard.basePower * mul);
      totalDmgToApply += dmg;
      Audio.sfx.skill();
      Renderer.triggerAttackFX({ elem: 'bolt', isCrit, dmg, label: '⚡雷冰咒' });
      // 击退怪物蓄力条，冰晶企鹅或 ≥6 字母附带寒冰冻结！
      run.enemy.atb = Math.max(0, (run.enemy.atb || 0) - 0.45);
      if (save.activePet === 'penguin' || len >= 6) {
        run.enemyFrozen = 3.2;
        Renderer.addPopText(505, 118, '❄️ 冰封 3.2秒!', '#67e8f9', false);
      } else {
        Renderer.addPopText(505, 118, '⚡ 击退蓄力!', '#bae6fd', false);
      }
    } else {
      // 自由发现额外词汇惊喜奖励！
      const bonusDmg = Math.round((12 + len * 3) * mul);
      totalDmgToApply += bonusDmg;
      gainGold(5);
      Audio.sfx.skill();
      Renderer.triggerAttackFX({ elem: 'star', isCrit, dmg: bonusDmg, label: '🌟博学奖励' });
    }

    // 拆解定时炸弹反踢给怪物！
    if (bombDefused > 0) {
      const bombDmg = bombDefused * 26;
      totalDmgToApply += bombDmg;
      gainGold(bombDefused * 6);
      setTimeout(() => {
        Renderer.triggerAttackFX({ elem: 'fire', isCrit: true, dmg: bombDmg, label: '💣拆弹反击' });
      }, 75);
      showBanner(`💣 漂亮！成功拆解炸弹并反踢魔物 -${bombDmg}！`, '#fde047');
    }

    // 闪电宝石溅射真伤
    if (boltCount > 0) {
      const bDmg = boltCount * 11;
      totalDmgToApply += bDmg;
      setTimeout(() => Renderer.triggerAttackFX({ elem: 'bolt', dmg: bDmg, label: '⚡雷珠' }), 90);
    }

    // 萌宠被动协同技！
    const pet = getActivePet();
    const petLv = getPetLv(pet.id);
    if (pet.id === 'fox' && run.spellCount % 3 === 0) {
      const foxDmg = 10 + petLv * 3;
      totalDmgToApply += foxDmg;
      setTimeout(() => {
        Renderer.triggerAttackFX({ elem: 'fire', fromPet: true, dmg: foxDmg, label: '🦊狐火' });
      }, 130);
    } else if (pet.id === 'otter' && len >= 5) {
      const healAmt = 6 + petLv;
      healHero(healAmt);
      setTimeout(() => Renderer.triggerHealFX(healAmt, 0), 120);
    } else if (pet.id === 'kitty' && run.combo >= 2) {
      const catDmg = 6 + Math.min(14, run.combo * 2) + petLv * 2;
      totalDmgToApply += catDmg;
      setTimeout(() => {
        Renderer.triggerAttackFX({ elem: 'bolt', fromPet: true, dmg: catDmg, label: '🐱雷爪' });
      }, 130);
    }

    // 展示大号中英双语记忆横幅
    const exText = wordObj.ex ? ` · "${wordObj.ex}"` : '';
    showWordTeachToast(wordObj, role === 'bonus');

    // 更新法术卡与重力掉落棋盘
    if (matchedCard) {
      replaceOneSpellCard(matchedCard.slot);
    }
    collapseAndRefillBoard(usedPath);

    // Boss 语法结界减伤判断
    if (run.bossShieldActive) {
      totalDmgToApply = Math.max(2, Math.round(totalDmgToApply * 0.25));
    }

    const token = run.battleToken;
    setTimeout(() => {
      if (token !== run.battleToken || !run.enemy) { run.busy = false; return; }
      applyDamageToEnemy(totalDmgToApply);

      if (run.enemy.hp <= 0) {
        handleEnemyDefeated();
        return;
      }

      // 检查 Boss 半血触发【魔王句型语法结界】！
      if (
        run.enemy.isBoss &&
        !run.bossShieldTriggered &&
        run.enemy.hp <= run.enemy.maxHp * 0.55
      ) {
        run.bossShieldTriggered = true;
        run.bossShieldActive = true;
        run.busy = false;
        openBossSentenceModal();
        renderBattleUI();
        return;
      }

      run.busy = false;
      renderBattleUI();
    }, 290);

    renderBattleUI();
  }

  function applyDamageToEnemy(dmg) {
    if (!run.enemy) return;
    run.enemy.hp = Math.max(0, run.enemy.hp - dmg);
  }

  function healHero(amount) {
    run.heroHp = Math.min(run.heroMaxHp, run.heroHp + amount);
  }

  function gainGold(amount) {
    const finalAmt = Math.round(
      amount *
      (hasRelic('gold_clover') ? 1.4 : 1.0) *
      (save.difficulty === 'master' ? 1.35 : 1.0)
    );
    save.gold += finalAmt;
    run.goldEarned += finalAmt;
    persist();
  }

  // ============================================================================
  // 实时紧迫感战斗引擎：怪物 ATB 主动猛攻 + 投掷定时炸弹 + 完美弹反 + 连击热度
  // ============================================================================
  function updateHudStatusOnly() {
    const hpPct = Math.max(0, Math.min(100, (run.heroHp / run.heroMaxHp) * 100));
    $('heroHpFill').style.width = `${hpPct}%`;
    const parryTxt = run.heroParryTimer > 0 ? ' ⚡弹反准备' : '';
    $('heroHpText').textContent = `${run.heroHp}/${run.heroMaxHp}` + (run.heroShield > 0 ? ` (🛡️+${run.heroShield}${parryTxt})` : '');

    if (run.enemy) {
      const ePct = Math.max(0, Math.min(100, (run.enemy.hp / run.enemy.maxHp) * 100));
      $('enemyHpFill').style.width = `${ePct}%`;
      $('enemyHpText').textContent = `${run.enemy.hp}/${run.enemy.maxHp}`;
    }

    $('hudCombo').textContent = run.combo > 1
      ? `🔥 ${run.combo} 连击 (${Math.ceil(run.comboTimer)}s)`
      : '✨ 准备施法';

    const ultBtn = $('ultCastBtn');
    const ultReady = run.ultCharge >= 100;
    ultBtn.classList.toggle('ready', ultReady);
    ultBtn.innerHTML = ultReady ? '🌟 释放星穹奥义！' : `🔮 奥义 ${run.ultCharge}%`;
  }

  // 不重建 DOM 节点原地刷新单个格子的炸弹倒计时角标，绝不打断手指连线！
  function syncTileBombBadgeInPlace(idx) {
    const gridEl = $('letterGrid');
    if (!gridEl) return;
    const tiles = gridEl.querySelectorAll('.letter-tile');
    const tile = tiles[idx];
    if (!tile) return;
    const cell = run.board[idx];
    const t = cell ? cell.bombTimer || 0 : 0;
    let badge = tile.querySelector('.tile-bomb');
    if (t > 0) {
      tile.classList.add('has-bomb');
      tile.classList.toggle('bomb-urgent', t <= 4.2);
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'tile-bomb';
        tile.appendChild(badge);
      }
      const secTxt = `💣${Math.ceil(t)}s`;
      if (badge.textContent !== secTxt) badge.textContent = secTxt;
    } else {
      tile.classList.remove('has-bomb', 'bomb-urgent');
      if (badge) badge.remove();
    }
  }

  function plantBombOnBoard() {
    if (!run.board.length || !run.cards.length) return false;
    const activeBombs = run.board.filter(c => c.bombTimer > 0).length;
    if (activeBombs >= 2) return false;

    // 优先投掷在当前激活法术卡的路径字母上，让孩子明确有词可拆弹反击！
    const candidateIndices = [];
    for (const card of run.cards) {
      const p = findWordPath(run.board, card.wordObj.en);
      if (p) {
        for (const idx of p) {
          if (!run.board[idx].bombTimer) candidateIndices.push(idx);
        }
      }
    }
    if (!candidateIndices.length) return false;
    const targetIdx = pick(candidateIndices);
    run.board[targetIdx].bombTimer = save.difficulty === 'guided' ? 15 : save.difficulty === 'master' ? 9.5 : 11.5;
    syncTileBombBadgeInPlace(targetIdx);
    return true;
  }

  function triggerBombExplosionOnHero(idx) {
    syncTileBombBadgeInPlace(idx);
    Audio.sfx.bombExplode();
    const rawDmg = 14;
    const blocked = Math.min(run.heroShield, rawDmg);
    const dmg = rawDmg - blocked;
    run.heroShield -= blocked;
    run.heroHp = Math.max(0, run.heroHp - dmg);
    Renderer.triggerBombHurtFX(dmg > 0 ? dmg : blocked);

    if (dmg > 0 && run.combo > 1) {
      run.combo = 0;
    }
    showBanner(dmg > 0 ? `💥 定时炸弹爆炸！受到 ${dmg} 点伤害，快拼带💣的词踢回去！` : '🛡️ 护盾抵挡了棋盘炸弹爆炸！', '#f87171');
    updateHudStatusOnly();

    if (run.heroHp <= 0) {
      handleRunGameOver(false);
    }
  }

  function triggerMonsterRealtimeStrike() {
    if (!run.enemy || run.enemy.hp <= 0 || run.enemy.defeated) return;
    const token = run.battleToken;
    const wasHeavy = !!run.enemy.heavyCharging;

    run.enemy.atb = 0;
    run.enemy.warned75 = false;
    run.enemy.warned90 = false;
    run.enemy.attackCount = (run.enemy.attackCount || 0) + 1;
    // 每隔一次普攻，下一次蓄力升级为可打断的【狂暴重击】！
    run.enemy.heavyCharging = (run.enemy.attackCount % 2 === 1);

    let incoming = wasHeavy ? Math.round(run.enemy.atk * 1.55) : run.enemy.atk;

    // 判定是否处于 🛡️圣光盾 3.8 秒黄金【完美弹反】窗口！
    if (run.heroParryTimer > 0 && run.heroShield > 0) {
      run.heroParryTimer = 0;
      incoming = Math.round(incoming * 0.45);
      const blocked = Math.min(run.heroShield, incoming);
      const dmg = incoming - blocked;
      run.heroShield -= blocked;
      run.heroHp = Math.max(0, run.heroHp - dmg);

      const reflectDmg = (24 + run.stageIdx * 4) * (hasRelic('thorn_mail') ? 2 : 1);
      run.ultCharge = Math.min(100, run.ultCharge + 20);
      run.enemyStunTimer = 1.8;

      Audio.sfx.parry();
      Renderer.triggerParryFX(reflectDmg);
      showBanner(`⚡ 完美格挡弹反！反震魔物 -${reflectDmg} 并眩晕！`, '#fde047');

      applyDamageToEnemy(reflectDmg);
      updateHudStatusOnly();
      if (run.enemy.hp <= 0) {
        handleEnemyDefeated();
      }
      return;
    }

    // 常规魔物猛击结算
    const hadShield = run.heroShield > 0;
    const blocked = Math.min(run.heroShield, incoming);
    const dmg = incoming - blocked;
    run.heroShield -= blocked;
    run.heroHp = Math.max(0, run.heroHp - dmg);

    if (dmg > 0) {
      Audio.sfx.hurt();
      if (run.combo > 1) {
        run.combo = 0;
        showBanner('💔 遭魔物猛击，连击中断！注意头顶蓄力条及时开🛡️护盾！', '#fda4af');
      } else if (wasHeavy) {
        showBanner(`💥 承受魔物狂暴重击 -${dmg}！下次拼≥5字母长词可打断它！`, '#fda4af');
      }
    } else {
      Audio.sfx.shieldBlock();
      showBanner(`🛡️ 护盾稳稳挡下 ${blocked} 点攻击，连击不断！`, '#7dd3fc');
    }
    Renderer.triggerEnemyAttackFX(dmg, blocked);

    // 魔物攻击时高概率向棋盘投掷一颗 💣 定时炸弹宝石，制造拆弹压迫感！
    if (run.heroHp > 0 && (wasHeavy || run.enemy.isBoss || Math.random() < 0.72)) {
      const planted = plantBombOnBoard();
      if (planted && dmg === 0) {
        showBanner('💣 魔物在棋盘埋下了定时炸弹！快连出带💣的单词踢回去！', '#fde047');
      }
    }

    // 荆棘圣盾普通反伤
    if (hadShield && hasRelic('thorn_mail') && run.heroHp > 0) {
      setTimeout(() => {
        if (token !== run.battleToken || !run.enemy) return;
        applyDamageToEnemy(22);
        Renderer.triggerAttackFX({ elem: 'bolt', dmg: 22, label: '🛡️荆棘反伤' });
        updateHudStatusOnly();
        if (run.enemy && run.enemy.hp <= 0) {
          handleEnemyDefeated();
        }
      }, 220);
    }

    updateHudStatusOnly();
    if (run.heroHp <= 0) {
      setTimeout(() => {
        if (token === run.battleToken) handleRunGameOver(false);
      }, 320);
    }
  }

  function isAnyBlockingModalOpen() {
    return ['relicModal', 'resultModal', 'petModal', 'grimoireModal', 'pauseModal'].some(id => {
      const el = $(id);
      return el && !el.classList.contains('hidden');
    });
  }

  function tickRealTimeCombat(dt) {
    if ($('battleScreen').classList.contains('hidden')) return;
    if (run.paused || isAnyBlockingModalOpen()) return;
    if (!run.enemy || run.enemy.hp <= 0 || run.enemy.defeated || run.heroHp <= 0) return;

    // 若处于 Boss 句型结界弹窗，推进结界破盾限时倒计时！
    if (!$('sentenceModal').classList.contains('hidden') && run.bossShieldActive) {
      run.sentenceTimer = Math.max(0, run.sentenceTimer - dt);
      const fill = $('sentTimerFill');
      const txt = $('sentTimerText');
      if (fill) fill.style.width = `${(run.sentenceTimer / run.sentenceMaxTimer) * 100}%`;
      if (txt) txt.textContent = `⏱️ 破盾倒计时 ${Math.ceil(run.sentenceTimer)}s`;
      if (run.sentenceTimer <= 0) {
        resolveSentenceTimeout();
      }
      return;
    }

    // 弹反窗口与连击热度衰减
    if (run.heroParryTimer > 0) {
      run.heroParryTimer = Math.max(0, run.heroParryTimer - dt);
    }
    if (run.combo > 1) {
      run.comboTimer -= dt;
      if (run.comboTimer <= 0) {
        run.combo = 0;
      }
    }

    // 棋盘定时炸弹倒计时
    for (let i = 0; i < run.board.length; i++) {
      const cell = run.board[i];
      if (cell && cell.bombTimer > 0) {
        cell.bombTimer -= dt;
        if (cell.bombTimer <= 0) {
          cell.bombTimer = 0;
          triggerBombExplosionOnHero(i);
          if (run.heroHp <= 0) return;
        } else {
          syncTileBombBadgeInPlace(i);
        }
      }
    }

    // 怪物冰封 / 眩晕 / 实时 ATB 蓄力推进
    if (run.enemyFrozen > 0) {
      run.enemyFrozen = Math.max(0, run.enemyFrozen - dt);
    } else if (run.enemyStunTimer > 0) {
      run.enemyStunTimer = Math.max(0, run.enemyStunTimer - dt);
    } else {
      const diffScale = save.difficulty === 'guided' ? 1.55 : save.difficulty === 'master' ? 0.8 : 1.0;
      const relicScale = hasRelic('hourglass') ? 1.25 : 1.0;
      const heavyScale = run.enemy.heavyCharging ? 1.12 : 1.0;
      const interval = (run.enemy.speed || 7.2) * diffScale * relicScale * heavyScale;

      run.enemy.atb = (run.enemy.atb || 0) + dt / interval;

      if (run.enemy.atb >= 0.74 && !run.enemy.warned75) {
        run.enemy.warned75 = true;
        Audio.sfx.warnTick();
      }
      if (run.enemy.atb >= 0.88 && !run.enemy.warned90) {
        run.enemy.warned90 = true;
        Audio.sfx.warnTick();
      }

      if (run.enemy.atb >= 1.0) {
        if (run.busy) {
          // 玩家正在施法动画最后 0.2s 瞬间，优先结算玩家的极限反杀/开盾！
          run.enemy.atb = 0.99;
        } else {
          triggerMonsterRealtimeStrike();
          return;
        }
      }
    }

    updateHudStatusOnly();
  }

  // 终极必杀技：星穹奥义（满 100 能量可免费瞬发！）
  function castUltimateSkill() {
    if (run.busy || run.ultCharge < 100 || !run.enemy || run.enemy.hp <= 0) return;
    run.busy = true;
    run.ultCharge = 0;
    const dmg = Math.round(42 + run.stageIdx * 8 + getPetLv() * 4);
    Audio.sfx.ultimate();
    Renderer.triggerUltimateFX(dmg);
    healHero(12);

    const token = run.battleToken;
    setTimeout(() => {
      if (token !== run.battleToken || !run.enemy) { run.busy = false; return; }
      applyDamageToEnemy(dmg);
      if (run.enemy.hp <= 0) {
        handleEnemyDefeated();
        return;
      }
      run.busy = false;
      renderBattleUI();
    }, 420);
    renderBattleUI();
  }

  // ============================================================================
  // Boss 句型语法结界问答（连词成句 + 情景对话破盾暴击！）
  // ============================================================================
  function openBossSentenceModal() {
    const sentences = run.island.sentences || ISLANDS[0].sentences;
    const pz = pick(sentences);
    run.sentencePuzzle = pz;
    run.sentenceChosen = [];
    run.sentenceMaxTimer = save.difficulty === 'guided' ? 35 : save.difficulty === 'master' ? 20 : 26;
    run.sentenceTimer = run.sentenceMaxTimer;

    const modal = $('sentenceModal');
    modal.classList.remove('hidden');
    renderSentenceModal();
    if (pz.type === 'qa') {
      Audio.speak(pz.q, 0.9);
    }
  }

  function resolveSentenceTimeout() {
    if (!run.sentencePuzzle) return;
    delete run.sentencePuzzle._shuffled;
    delete run.sentencePuzzle._opts;
    $('sentenceModal').classList.add('hidden');
    run.bossShieldActive = false;
    Audio.sfx.bombExplode();
    const meteorDmg = 18;
    const blocked = Math.min(run.heroShield, meteorDmg);
    const dmg = meteorDmg - blocked;
    run.heroShield -= blocked;
    run.heroHp = Math.max(0, run.heroHp - dmg);
    Renderer.triggerBombHurtFX(dmg > 0 ? dmg : blocked);
    showBanner(`☄️ 结界吟唱超时！魔王释放陨石造成 ${dmg} 点伤害！`, '#f87171');
    updateHudStatusOnly();
    if (run.heroHp <= 0) {
      handleRunGameOver(false);
    }
  }

  function renderSentenceModal() {
    const pz = run.sentencePuzzle;
    if (!pz) return;
    const body = $('sentenceBody');
    $('sentenceBossTitle').textContent = `🔮 ${run.enemy ? run.enemy.name : '魔王'}展开了【四年级句型结界】！`;
    const pct = Math.max(0, Math.min(100, (run.sentenceTimer / run.sentenceMaxTimer) * 100));
    const timerBarHtml = `
      <div class="sent-timer-wrap">
        <span id="sentTimerText">⏱️ 破盾倒计时 ${Math.ceil(run.sentenceTimer)}s</span>
        <div class="sent-timer-track"><div id="sentTimerFill" style="width:${pct}%"></div></div>
      </div>
    `;

    if (pz.type === 'order') {
      if (!pz._shuffled) {
        pz._shuffled = shuffleArr(pz.tokens.map((t, idx) => ({ t, idx })));
      }
      const chosenTokens = run.sentenceChosen.map(i => pz._shuffled[i].t);
      body.innerHTML = `
        ${timerBarHtml}
        <div class="sent-prompt">
          <div class="sent-tag">✨ 连词成句破除护盾 · 直扣魔王 28% 血量！</div>
          <div class="sent-zh">中文提示：<b>${pz.zh}</b></div>
        </div>
        <div class="sent-slots" id="sentAnswerRow">
          ${chosenTokens.length
            ? chosenTokens.map((t, pos) => `<button class="word-stone placed" data-unpick="${pos}">${t}</button>`).join('')
            : '<span class="sent-placeholder">👇 依次点击下方英文词块拼成完整句子</span>'}
        </div>
        <div class="sent-bank">
          ${pz._shuffled.map((item, idx) => {
            const used = run.sentenceChosen.includes(idx);
            return `<button class="word-stone ${used ? 'used' : ''}" data-pick="${idx}" ${used ? 'disabled' : ''}>${item.t}</button>`;
          }).join('')}
        </div>
        <div class="sent-feedback" id="sentFeedback"></div>
        <div class="modal-actions">
          <button class="btn-secondary" id="sentSpeakHintBtn">🔊 听英文朗读提示</button>
          <button class="btn-primary" id="sentSubmitBtn" ${chosenTokens.length === pz.tokens.length ? '' : 'disabled'}>⚡ 吟唱破盾！</button>
        </div>
      `;

      body.querySelectorAll('[data-pick]').forEach(btn => {
        btn.onclick = () => {
          const idx = +btn.dataset.pick;
          Audio.sfx.step(run.sentenceChosen.length);
          run.sentenceChosen.push(idx);
          renderSentenceModal();
        };
      });
      body.querySelectorAll('[data-unpick]').forEach(btn => {
        btn.onclick = () => {
          const pos = +btn.dataset.unpick;
          Audio.sfx.undo();
          run.sentenceChosen.splice(pos, 1);
          renderSentenceModal();
        };
      });
      $('sentSpeakHintBtn').onclick = () => Audio.speak(pz.full, 0.85);
      $('sentSubmitBtn').onclick = () => {
        const built = run.sentenceChosen.map(i => pz._shuffled[i].t).join(' ');
        if (built === pz.tokens.join(' ')) {
          resolveSentenceSuccess(pz.full);
        } else {
          Audio.sfx.invalid();
          $('sentFeedback').textContent = '💡 语序差一点点哦！可点“🔊听英文朗读提示”或点击上方词块调整顺序~';
        }
      };
    } else {
      if (!pz._opts) pz._opts = shuffleArr(pz.opts);
      body.innerHTML = `
        ${timerBarHtml}
        <div class="sent-prompt">
          <div class="sent-tag">🗣️ 情景对话接招 · 选出最地道的回答破盾！</div>
          <div class="sent-en-q">"${pz.q}" <button class="mini-icon-btn" id="qaReplayBtn" title="再听一遍">🔊</button></div>
          <div class="sent-zh">${pz.qZh}</div>
        </div>
        <div class="qa-options">
          ${pz._opts.map((opt, idx) => `<button class="qa-opt-btn" data-qa="${idx}">${opt}</button>`).join('')}
        </div>
        <div class="sent-feedback" id="sentFeedback"></div>
      `;
      $('qaReplayBtn').onclick = () => Audio.speak(pz.q, 0.88);
      body.querySelectorAll('[data-qa]').forEach(btn => {
        btn.onclick = () => {
          const picked = pz._opts[+btn.dataset.qa];
          if (picked === pz.ans) {
            resolveSentenceSuccess(`${pz.q} ${pz.ans}`);
          } else {
            Audio.sfx.invalid();
            btn.classList.add('wrong');
            $('sentFeedback').textContent = '💡 仔细看看问句含义，再试另一个选项吧！';
          }
        };
      });
    }
  }

  function resolveSentenceSuccess(spokenSentence) {
    delete run.sentencePuzzle._shuffled;
    delete run.sentencePuzzle._opts;
    $('sentenceModal').classList.add('hidden');
    run.bossShieldActive = false;
    run.busy = true;
    Audio.speak(spokenSentence, 0.92);
    Audio.sfx.ultimate();

    const shieldBreakDmg = Math.max(30, Math.round(run.enemy.maxHp * 0.28));
    gainGold(18);
    Renderer.triggerUltimateFX(shieldBreakDmg);
    showBanner('💥 语法结界粉碎！对魔王造成巨额真实伤害！', '#fde047');

    const token = run.battleToken;
    setTimeout(() => {
      if (token !== run.battleToken || !run.enemy) { run.busy = false; return; }
      applyDamageToEnemy(shieldBreakDmg);
      if (run.enemy && run.enemy.hp <= 0) {
        handleEnemyDefeated();
        return;
      }
      run.busy = false;
      renderBattleUI();
    }, 350);
  }

  // ============================================================================
  // 击败怪物、肉鸽圣物三选一与通关结算
  // ============================================================================
  function handleEnemyDefeated() {
    if (!run.enemy || run.enemy.defeated) return;
    run.enemy.defeated = true;
    run.battleToken = (run.battleToken || 0) + 1;
    const token = run.battleToken;
    run.busy = true;
    run.isDragging = false;
    run.pointerId = null;

    const wasBoss = run.enemy && run.enemy.isBoss;
    Audio.sfx.victory();
    gainGold(wasBoss ? 38 : 16);
    const dust = wasBoss ? 12 : 4;
    save.starDust += dust;
    run.dustEarned += dust;
    if (wasBoss) bumpMission('boss1', 1);

    if (hasRelic('chalice')) {
      healHero(28);
    }

    if (run.mode === 'endless') {
      const clearedFloor = run.stageIdx + 1;
      if (clearedFloor > save.endlessBest) save.endlessBest = clearedFloor;
      persist();
      run.stageIdx++;
      if (clearedFloor % 2 === 1) {
        openRelicDraftModal(() => spawnCurrentStageEnemy());
      } else {
        setTimeout(() => {
          if (token === run.battleToken) spawnCurrentStageEnemy();
        }, 650);
      }
      return;
    }

    persist();

    // 岛屿 4 战全胜！
    if (run.stageIdx >= run.totalStages - 1) {
      Renderer.setVictoryPose(true);
      const hpRatio = run.heroHp / run.heroMaxHp;
      const stars = hpRatio >= 0.65 ? 3 : hpRatio >= 0.3 ? 2 : 1;
      const prevStars = save.islandStars[run.island.id] || 0;
      if (stars > prevStars) save.islandStars[run.island.id] = stars;
      persist();
      setTimeout(() => {
        if (token === run.battleToken) handleRunGameOver(true, stars);
      }, 650);
      return;
    }

    // 第 1、2 战胜利后弹出肉鸽圣物三选一！
    run.stageIdx++;
    if (run.stageIdx <= 2) {
      openRelicDraftModal(() => spawnCurrentStageEnemy());
    } else {
      setTimeout(() => {
        if (token === run.battleToken) spawnCurrentStageEnemy();
      }, 550);
    }
  }

  function openRelicDraftModal(onPicked) {
    const available = RELICS.filter(r => !run.relics.includes(r.id));
    const choices = shuffleArr(available).slice(0, 3);
    if (!choices.length) {
      onPicked();
      return;
    }
    Audio.sfx.relic();
    const modal = $('relicModal');
    const grid = $('relicChoices');
    grid.innerHTML = choices.map(r => `
      <button class="relic-card" data-relic="${r.id}">
        <div class="relic-icon">${r.icon}</div>
        <div class="relic-name">${r.name}</div>
        <div class="relic-desc">${r.desc}</div>
      </button>
    `).join('');
    modal.classList.remove('hidden');

    grid.querySelectorAll('[data-relic]').forEach(btn => {
      btn.onclick = () => {
        const rid = btn.dataset.relic;
        run.relics.push(rid);
        Audio.sfx.relic();
        modal.classList.add('hidden');
        onPicked();
      };
    });
  }

  function handleRunGameOver(victory, stars = 0) {
    run.busy = false;
    const modal = $('resultModal');
    $('resultTitle').textContent = victory ? '🏆 奇幻岛屿大捷！' : '💫 勇者暂时休整';
    $('resultStars').textContent = victory ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars) : '🌱 每次拼读都在变强！';
    $('resGold').textContent = `+${run.goldEarned} 🪙`;
    $('resDust').textContent = `+${run.dustEarned} ✨`;
    $('resWords').textContent = `${run.wordsLearnedThisRun.length} 词`;
    $('resCombo').textContent = `${run.maxCombo} 连击`;

    const wordChips = $('resultWordList');
    if (run.wordsLearnedThisRun.length) {
      wordChips.innerHTML = run.wordsLearnedThisRun.slice(0, 12).map(w => `
        <button class="learned-chip" data-speak="${w.en}">
          <span>${w.icon || '📘'} <b>${w.en}</b> · ${w.zh} 🔊</span>
        </button>
      `).join('');
      wordChips.querySelectorAll('[data-speak]').forEach(b => {
        b.onclick = () => Audio.speak(b.dataset.speak);
      });
    } else {
      wordChips.innerHTML = '<span style="opacity:.7;font-size:13px">点击再来一局，收集更多魔法词汇吧！</span>';
    }

    const nextBtn = $('resultNextIslandBtn');
    if (victory && run.mode === 'adventure' && run.islandIdx < ISLANDS.length - 1) {
      nextBtn.classList.remove('hidden');
      nextBtn.onclick = () => startRun('adventure', run.islandIdx + 1);
    } else {
      nextBtn.classList.add('hidden');
    }

    modal.classList.remove('hidden');
  }

  // ============================================================================
  // 辅助道具：精灵指路提示 (💡) 与 魔力重排 (🔄)
  // ============================================================================
  function triggerHint() {
    if (run.busy) return;
    Audio.ensureCtx();
    const card = run.cards[run.selectedCardSlot] || run.cards[0];
    if (!card) return;
    const p = findWordPath(run.board, card.wordObj.en);
    if (p) {
      Audio.sfx.hint();
      Audio.speak(card.wordObj.en, 0.86);
      // 每次点击多点亮 2 格路径（直到整条路径显示！）
      const nextLen = Math.min(p.length, (run.hintPath.length || 0) + 2);
      run.hintPath = p.slice(0, nextLen);
      // 记录该词需要重点复习
      const k = card.wordObj.en.toLowerCase();
      if (!save.wordStats[k]) save.wordStats[k] = { seen: 1, ok: 0, miss: 1, stars: 0 };
      else save.wordStats[k].miss++;
      persist();

      if (hasRelic('star_cloak') && !run.freeHintShieldUsed) {
        run.freeHintShieldUsed = true;
        run.heroShield += 8;
        Renderer.triggerHealFX(0, 8);
      }
      renderBattleUI();
    }
  }

  function triggerShuffle() {
    if (run.busy) return;
    Audio.ensureCtx();
    Audio.sfx.shuffle();
    run.path = [];
    run.hintPath = [];
    buildFreshBoardForCards();
    if (hasRelic('star_cloak') && !run.freeHintShieldUsed) {
      run.freeHintShieldUsed = true;
      run.heroShield += 8;
      Renderer.triggerHealFX(0, 8);
    }
    renderBattleUI();
  }

  // ============================================================================
  // 三栖丝滑输入：触屏/鼠标一笔连线 + 逐格点选 + 电脑键盘直接打字！
  // ============================================================================
  function bindBoardInteractions() {
    const gridEl = $('letterGrid');

    function getTileIndexFromPoint(clientX, clientY, strictCenter = false) {
      const tiles = gridEl.querySelectorAll('.letter-tile');
      for (let i = 0; i < tiles.length; i++) {
        const r = tiles[i].getBoundingClientRect();
        if (strictCenter) {
          // 76% 内切圆判定：斜向连线丝滑穿过对角缝隙，绝不误触旁格！
          const cx = r.left + r.width * 0.5;
          const cy = r.top + r.height * 0.5;
          const rad = Math.min(r.width, r.height) * 0.39;
          const dx = clientX - cx, dy = clientY - cy;
          if (dx * dx + dy * dy <= rad * rad) return i;
        } else {
          if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
            return i;
          }
        }
      }
      return -1;
    }

    gridEl.addEventListener('pointerdown', e => {
      if (run.busy) return;
      Audio.ensureCtx();
      Audio.startBgm();
      const idx = getTileIndexFromPoint(e.clientX, e.clientY, false);
      if (idx < 0) return;
      e.preventDefault();
      try { gridEl.setPointerCapture(e.pointerId); } catch {}
      run.pointerId = e.pointerId;
      run.isDragging = true;
      run.dragMoved = false;

      // 鼠标或触屏操作时清空键盘缓存，保持完全同步
      run.typedChars = [];

      // 若之前正处于逐格点击模式，检查这次点击是否是续接相邻格或撤回上一格
      if (run.path.length > 0) {
        const last = run.path[run.path.length - 1];
        if (idx === last) {
          Audio.sfx.undo();
          run.path.pop();
          run.isDragging = false;
          renderGridSelectionOnly();
          return;
        }
        if (run.path.length >= 2 && idx === run.path[run.path.length - 2]) {
          Audio.sfx.undo();
          run.path.pop();
          run.isDragging = false;
          renderGridSelectionOnly();
          return;
        }
        if (!run.path.includes(idx) && isAdjacent(last, idx)) {
          run.path.push(idx);
          Audio.sfx.step(run.path.length - 1);
          renderGridSelectionOnly();
          // 逐格点选时若恰好完整命中法术卡且不是更长法术卡前缀，自动丝滑施法！
          const match = evaluatePathString(run.path);
          if (match && match.matchedCard && !isPrefixOfAnyActiveCard(run.path)) {
            run.isDragging = false;
            executeSpellCast(match, run.path.slice());
          }
          return;
        }
      }

      // 否则开启全新路径起点
      run.path = [idx];
      Audio.sfx.step(0);
      renderGridSelectionOnly();
    });

    gridEl.addEventListener('pointermove', e => {
      if (!run.isDragging || e.pointerId !== run.pointerId || run.busy) return;
      const idx = getTileIndexFromPoint(e.clientX, e.clientY, true);
      if (idx < 0 || !run.path.length) return;
      const last = run.path[run.path.length - 1];
      if (idx === last) return;

      // 回退到倒数第二格 = 丝滑撤销
      if (run.path.length >= 2 && idx === run.path[run.path.length - 2]) {
        run.dragMoved = true;
        run.path.pop();
        Audio.sfx.undo();
        renderGridSelectionOnly();
        return;
      }

      if (!run.path.includes(idx) && isAdjacent(last, idx)) {
        run.dragMoved = true;
        run.path.push(idx);
        Audio.sfx.step(run.path.length - 1);
        renderGridSelectionOnly();
      }
    });

    function finishPointer(e) {
      if (!run.isDragging || (run.pointerId !== null && e.pointerId !== run.pointerId)) return;
      run.isDragging = false;
      run.pointerId = null;

      // 如果发生了拖拽滑动，松手时立即判定施法！
      if (run.dragMoved) {
        if (run.path.length >= 3) {
          const match = evaluatePathString(run.path);
          if (match) {
            executeSpellCast(match, run.path.slice());
            return;
          }
          Audio.sfx.invalid();
          if (run.enemy && !run.enemyStunTimer && !run.enemyFrozen) {
            run.enemy.atb = Math.min(0.95, (run.enemy.atb || 0) + 0.12);
            Renderer.addPopText(505, 148, '💢怒气+12%', '#fb7185', false);
          }
        }
        run.path = [];
        renderGridSelectionOnly();
      }
    }

    gridEl.addEventListener('pointerup', finishPointer);
    gridEl.addEventListener('pointercancel', finishPointer);

    // 电脑键盘打字智能寻路支持！
    window.addEventListener('keydown', e => {
      if ($('battleScreen').classList.contains('hidden')) return;
      if (!$('sentenceModal').classList.contains('hidden')) return;
      if (!$('relicModal').classList.contains('hidden')) return;
      if (!$('resultModal').classList.contains('hidden')) return;
      if (run.busy) return;

      if (e.key === 'Backspace') {
        if (run.path.length > 0) {
          e.preventDefault();
          run.path.pop();
          if (run.typedChars && run.typedChars.length > run.path.length) {
            run.typedChars.length = run.path.length;
          }
          Audio.sfx.undo();
          renderGridSelectionOnly();
        }
        return;
      }
      if (e.key === 'Escape') {
        run.path = [];
        run.typedChars = [];
        renderGridSelectionOnly();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (run.path.length >= 3) {
          e.preventDefault();
          const match = evaluatePathString(run.path);
          if (match) executeSpellCast(match, run.path.slice());
          else {
            Audio.sfx.invalid();
            run.path = [];
            renderGridSelectionOnly();
          }
        }
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        Audio.ensureCtx();
        const ch = e.key.toLowerCase();
        const currentTyped = run.path.map((idx, pos) => run.typedChars?.[pos] || run.board[idx].ch).join('') + ch;
        const nextPath = findWordPath(run.board, currentTyped);
        if (nextPath) {
          if (!run.typedChars) run.typedChars = [];
          run.typedChars = currentTyped.split('');
          run.path = nextPath;
          Audio.sfx.step(run.path.length - 1);
          renderGridSelectionOnly();

          const match = evaluatePathString(run.path);
          if (match && match.matchedCard && !isPrefixOfAnyActiveCard(run.path)) {
            run.typedChars = [];
            setTimeout(() => executeSpellCast(match, nextPath.slice()), 110);
          }
        } else {
          Audio.sfx.invalid();
        }
      }
    });
  }

  // ============================================================================
  // 界面渲染：战斗 HUD、法术卡、5×5 连线激光与菜单弹窗
  // ============================================================================
  function showBanner(text, color = '#fde047') {
    const el = $('battleBanner');
    if (!el) return;
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function showWordTeachToast(wordObj, isBonus = false) {
    const box = $('wordTeachBar');
    if (!box) return;
    box.innerHTML = `
      <span class="wt-icon">${wordObj.icon || '✨'}</span>
      <span class="wt-word">${wordObj.en.toUpperCase()}</span>
      ${wordObj.ph ? `<span class="wt-ph">${wordObj.ph}</span>` : ''}
      <span class="wt-zh">${wordObj.zh}</span>
      ${isBonus ? '<span class="wt-tag">自由发现 +5🪙</span>' : ''}
      ${wordObj.ex ? `<span class="wt-ex">"${wordObj.ex}"</span>` : ''}
    `;
    box.classList.remove('flash');
    void box.offsetWidth;
    box.classList.add('flash');
  }

  function renderBattleUI() {
    // 顶部关卡与勇者/怪物血条
    const stageLabel = run.mode === 'endless'
      ? `🗼 无尽词塔 · 第 ${run.stageIdx + 1} 层`
      : run.mode === 'review'
        ? `📖 错词特训营 · 第 ${run.stageIdx + 1}/${run.totalStages} 战`
        : `${run.island.icon} ${run.island.name} · 第 ${run.stageIdx + 1}/${run.totalStages} 战`;
    $('hudStageTitle').textContent = stageLabel;
    $('hudGold').textContent = save.gold;
    $('hudCombo').textContent = run.combo > 1 ? `🔥 ${run.combo} 连击` : '✨ 准备施法';

    // 勇者与萌宠状态
    const hpPct = Math.max(0, Math.min(100, (run.heroHp / run.heroMaxHp) * 100));
    $('heroHpFill').style.width = `${hpPct}%`;
    $('heroHpText').textContent = `${run.heroHp}/${run.heroMaxHp}` + (run.heroShield > 0 ? ` (🛡️+${run.heroShield})` : '');

    const pet = getActivePet();
    const petLv = getPetLv(pet.id);
    const evoIdx = petLv >= 6 ? 2 : petLv >= 3 ? 1 : 0;
    $('heroPetBadge').textContent = `${pet.icon} ${pet.forms[evoIdx]} Lv.${petLv}`;

    // 敌人血条
    if (run.enemy) {
      const ePct = Math.max(0, Math.min(100, (run.enemy.hp / run.enemy.maxHp) * 100));
      $('enemyNameText').textContent = `${run.enemy.isBoss ? '👑 ' : ''}${run.enemy.name}`;
      $('enemyHpFill').style.width = `${ePct}%`;
      $('enemyHpText').textContent = `${run.enemy.hp}/${run.enemy.maxHp}`;
    }

    // 圣物图标栏
    const relicBar = $('activeRelicsBar');
    relicBar.innerHTML = run.relics.map(rid => {
      const r = RELICS.find(x => x.id === rid);
      return r ? `<span class="relic-pill" title="${r.name}：${r.desc}">${r.icon} ${r.name}</span>` : '';
    }).join('');

    // 终极奥义按钮
    const ultBtn = $('ultCastBtn');
    const ultReady = run.ultCharge >= 100;
    ultBtn.classList.toggle('ready', ultReady);
    ultBtn.innerHTML = ultReady ? '🌟 释放星穹奥义！' : `🔮 奥义 ${run.ultCharge}%`;

    // 3 张魔法咒语卡
    const cardsEl = $('spellCardsRow');
    const roleMeta = {
      attack: { badge: '⚔️ 烈焰斩', cls: 'role-attack', sub: c => `伤害 ${c.basePower}` },
      shield: { badge: '🛡️ 圣光盾', cls: 'role-shield', sub: c => `护盾 ${c.basePower} + 回血` },
      skill: { badge: '⚡ 雷冰咒', cls: 'role-skill', sub: c => `伤害 ${c.basePower} + 充能` }
    };

    cardsEl.innerHTML = run.cards.map((c, idx) => {
      const m = roleMeta[c.role];
      const active = idx === run.selectedCardSlot ? 'selected' : '';
      const clue = formatCardWordClue(c);
      return `
        <div class="spell-card ${m.cls} ${active}" data-card-slot="${idx}">
          <div class="sc-top">
            <span class="sc-role">${m.badge}</span>
            <button class="sc-speak" data-speak-word="${c.wordObj.en}" title="听标准英语发音">🔊</button>
          </div>
          <div class="sc-meaning">
            <span class="sc-emoji">${c.wordObj.icon || '📘'}</span>
            <span class="sc-zh">${c.wordObj.zh}</span>
          </div>
          <div class="sc-clue ${c.listening ? 'listening' : ''}">
            ${c.listening ? '🎧 听音辨词 · ' : ''}${clue}
          </div>
          <div class="sc-foot">${m.sub(c)} · ${c.wordObj.en.length}字母</div>
        </div>
      `;
    }).join('');

    cardsEl.querySelectorAll('[data-card-slot]').forEach(el => {
      el.onclick = e => {
        if (e.target.closest('[data-speak-word]')) return;
        const slot = +el.dataset.cardSlot;
        run.selectedCardSlot = slot;
        run.hintPath = [];
        Audio.speak(run.cards[slot].wordObj.en, 0.9);
        renderBattleUI();
      };
    });
    cardsEl.querySelectorAll('[data-speak-word]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        Audio.speak(btn.dataset.speakWord, 0.88);
      };
    });

    // 5×5 魔法宝石棋盘
    const gridEl = $('letterGrid');
    const gemIcons = { fire: '🔥', gold: '🪙', heart: '💖', bolt: '⚡', wild: '🌈' };
    gridEl.innerHTML = run.board.map((cell, idx) => {
      const gCls = cell.gem ? `gem-${cell.gem}` : '';
      const dropCls = cell.dropAnim ? 'drop-in' : '';
      const bombCls = cell.bombTimer > 0 ? `has-bomb ${cell.bombTimer <= 4.2 ? 'bomb-urgent' : ''}` : '';
      cell.dropAnim = 0;
      return `
        <div class="letter-tile ${gCls} ${dropCls} ${bombCls}" data-idx="${idx}">
          <span class="tile-ch">${cell.gem === 'wild' ? '?' : cell.ch.toUpperCase()}</span>
          ${cell.gem ? `<span class="tile-gem">${gemIcons[cell.gem]}</span>` : ''}
          ${cell.bombTimer > 0 ? `<span class="tile-bomb">💣${Math.ceil(cell.bombTimer)}s</span>` : ''}
        </div>
      `;
    }).join('');

    renderGridSelectionOnly();
  }

  function renderGridSelectionOnly() {
    const gridEl = $('letterGrid');
    const tiles = gridEl.querySelectorAll('.letter-tile');
    if (!tiles.length) return;

    const pathSet = new Set(run.path);
    const hintSet = new Set(run.hintPath);

    // 若在启蒙模式下，轻柔提示当前选中卡的首字母位置
    let startHighlight = -1;
    if (save.difficulty === 'guided' && run.path.length === 0 && !run.hintPath.length) {
      const card = run.cards[run.selectedCardSlot];
      if (card) {
        const p = findWordPath(run.board, card.wordObj.en);
        if (p && p.length) startHighlight = p[0];
      }
    }

    tiles.forEach((el, idx) => {
      el.classList.toggle('active', pathSet.has(idx));
      el.classList.toggle('last', run.path.length > 0 && run.path[run.path.length - 1] === idx);
      el.classList.toggle('hint', hintSet.has(idx) || idx === startHighlight);
    });

    // 绘制 SVG 激光连线
    const svg = $('pathSvg');
    if (svg) {
      const wrapRect = gridEl.getBoundingClientRect();
      if (run.path.length >= 2 && wrapRect.width > 0) {
        const pts = run.path.map(idx => {
          const r = tiles[idx].getBoundingClientRect();
          return `${(r.left - wrapRect.left + r.width / 2).toFixed(1)},${(r.top - wrapRect.top + r.height / 2).toFixed(1)}`;
        }).join(' ');
        svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
        svg.innerHTML = `
          <polyline points="${pts}" fill="none" stroke="rgba(56,189,248,0.42)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="${pts}" fill="none" stroke="#fde047" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        `;
      } else {
        svg.innerHTML = '';
      }
    }

    // 实时更新当前拼写预览条与手动施法按钮
    const previewEl = $('currentWordPreview');
    const castBtn = $('manualCastBtn');
    const clearBtn = $('clearPathBtn');
    if (run.path.length === 0) {
      previewEl.textContent = '✨ 滑动连线 / 点击相邻字母 / 键盘输入拼出咒语';
      previewEl.classList.remove('valid');
      castBtn.classList.add('hidden');
      clearBtn.classList.add('hidden');
    } else {
      const raw = run.path.map(i => (run.board[i].gem === 'wild' ? '★' : run.board[i].ch.toUpperCase())).join(' - ');
      const match = evaluatePathString(run.path);
      if (match) {
        previewEl.innerHTML = `⚡ 可施放：<b>${match.wordObj.en.toUpperCase()}</b> (${match.wordObj.zh})`;
        previewEl.classList.add('valid');
        castBtn.classList.remove('hidden');
      } else {
        previewEl.textContent = `🔮 正在吟唱：${raw}`;
        previewEl.classList.remove('valid');
        castBtn.classList.add('hidden');
      }
      clearBtn.classList.remove('hidden');
    }
  }

  // ============================================================================
  // 主菜单、岛屿地图、萌宠进化工坊、四年级魔典单词本、每日委托
  // ============================================================================
  function getHeroTitle() {
    const mastered = Object.values(save.wordStats).filter(s => s.ok > 0).length;
    let cur = TITLES[0].title;
    for (const t of TITLES) {
      if (mastered >= t.minWords) cur = t.title;
    }
    return { title: cur, mastered };
  }

  function renderMainMenu() {
    const { title, mastered } = getHeroTitle();
    $('menuHeroTitle').textContent = title;
    $('menuMasteredCount').textContent = `${mastered} / ${ALL_WORDS.length}`;
    $('menuGold').textContent = save.gold;
    $('menuDust').textContent = save.starDust;
    $('menuEndlessBest').textContent = save.endlessBest;

    // 难度选择高亮
    document.querySelectorAll('[data-diff]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === save.difficulty);
    });

    // 八大主题岛屿卡片（支持任意教材单元直达学习与闯关！）
    const mapGrid = $('islandMapGrid');
    mapGrid.innerHTML = ISLANDS.map((isl, idx) => {
      const stars = save.islandStars[isl.id] || 0;
      const learnedInIsl = isl.words.filter(w => save.wordStats[w.en]?.ok > 0).length;
      return `
        <div class="island-card" data-island="${idx}" style="--isl-accent:${isl.theme.accent}">
          <div class="isl-head">
            <span class="isl-icon">${isl.icon}</span>
            <span class="isl-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
          </div>
          <div class="isl-name">${isl.num}. ${isl.name}</div>
          <div class="isl-sub">${isl.sub}</div>
          <div class="isl-prog">词汇掌握 ${learnedInIsl}/${isl.words.length}</div>
        </div>
      `;
    }).join('');

    mapGrid.querySelectorAll('[data-island]').forEach(card => {
      card.onclick = () => startRun('adventure', +card.dataset.island);
    });

    // 每日冒险委托渲染
    const mBox = $('dailyMissionsList');
    mBox.innerHTML = save.missions.map((m, idx) => {
      const done = m.prog >= m.goal;
      return `
        <div class="mission-row ${m.claimed ? 'claimed' : ''}">
          <span>${m.desc} <b>(${m.prog}/${m.goal})</b></span>
          ${m.claimed
            ? '<span class="m-done">✅ 已领奖</span>'
            : done
              ? `<button class="btn-claim" data-claim="${idx}">🎁 领 +${m.reward}🪙</button>`
              : `<span class="m-reward">+${m.reward}🪙</span>`}
        </div>
      `;
    }).join('');

    mBox.querySelectorAll('[data-claim]').forEach(btn => {
      btn.onclick = () => {
        const m = save.missions[+btn.dataset.claim];
        if (m && !m.claimed && m.prog >= m.goal) {
          m.claimed = true;
          save.gold += m.reward;
          Audio.sfx.victory();
          if (save.missions.every(x => x.claimed)) {
            save.missions = makeDefaultMissions();
          }
          persist();
          renderMainMenu();
        }
      };
    });
  }

  function openPetShopModal() {
    const modal = $('petModal');
    const renderPets = () => {
      $('petModalGold').textContent = save.gold;
      $('petModalDust').textContent = save.starDust;
      $('petGrid').innerHTML = PETS.map(p => {
        const owned = save.unlockedPets.includes(p.id);
        const equipped = save.activePet === p.id;
        const lv = getPetLv(p.id);
        const evoIdx = lv >= 6 ? 2 : lv >= 3 ? 1 : 0;
        const upCost = lv * 8;
        return `
          <div class="pet-card ${equipped ? 'equipped' : ''}">
            <div class="pet-avatar" style="background:${p.color}28;border-color:${p.color}">
              <span>${p.icon}</span>
            </div>
            <div class="pet-title">${p.forms[evoIdx]} <small>Lv.${lv}</small></div>
            <div class="pet-en">${p.en} · ${lv >= 6 ? '👑圣兽期' : lv >= 3 ? '🌟觉醒期' : '🌱幼年期'}</div>
            <div class="pet-desc">${p.desc}</div>
            <div class="pet-actions">
              ${!owned
                ? `<button class="btn-buy-pet" data-unlock-pet="${p.id}" ${save.gold < p.cost ? 'disabled' : ''}>🪙 ${p.cost} 召唤</button>`
                : `
                  <button class="btn-equip-pet ${equipped ? 'on' : ''}" data-equip-pet="${p.id}">
                    ${equipped ? '✅ 出战中' : '出战'}
                  </button>
                  ${lv < 6
                    ? `<button class="btn-up-pet" data-up-pet="${p.id}" ${save.starDust < upCost ? 'disabled' : ''}>✨${upCost} 进化</button>`
                    : '<span class="max-lv">满阶圣兽</span>'}
                `}
            </div>
          </div>
        `;
      }).join('');

      $('petGrid').querySelectorAll('[data-unlock-pet]').forEach(btn => {
        btn.onclick = () => {
          const p = PETS.find(x => x.id === btn.dataset.unlockPet);
          if (p && save.gold >= p.cost && !save.unlockedPets.includes(p.id)) {
            save.gold -= p.cost;
            save.unlockedPets.push(p.id);
            save.activePet = p.id;
            Audio.sfx.victory();
            persist();
            renderPets();
            renderMainMenu();
          }
        };
      });
      $('petGrid').querySelectorAll('[data-equip-pet]').forEach(btn => {
        btn.onclick = () => {
          save.activePet = btn.dataset.equipPet;
          Audio.sfx.relic();
          persist();
          renderPets();
          renderMainMenu();
        };
      });
      $('petGrid').querySelectorAll('[data-up-pet]').forEach(btn => {
        btn.onclick = () => {
          const pid = btn.dataset.upPet;
          const lv = getPetLv(pid);
          const cost = lv * 8;
          if (lv < 6 && save.starDust >= cost) {
            save.starDust -= cost;
            save.petLevels[pid] = lv + 1;
            Audio.sfx.ultimate();
            persist();
            renderPets();
            renderMainMenu();
          }
        };
      });
    };
    renderPets();
    modal.classList.remove('hidden');
  }

  function openWordBookModal(filterIsland = 'all') {
    const modal = $('grimoireModal');
    const renderBook = (curFilter) => {
      const tabs = $('grimoireTabs');
      tabs.innerHTML = `
        <button class="grim-tab ${curFilter === 'all' ? 'active' : ''}" data-gf="all">全部 (${ALL_WORDS.length})</button>
        <button class="grim-tab ${curFilter === 'weak' ? 'active' : ''}" data-gf="weak">📌 重点温习</button>
        ${ISLANDS.map(isl => `<button class="grim-tab ${curFilter === isl.id ? 'active' : ''}" data-gf="${isl.id}">${isl.icon} ${isl.name.slice(0, 4)}</button>`).join('')}
      `;
      tabs.querySelectorAll('[data-gf]').forEach(b => {
        b.onclick = () => renderBook(b.dataset.gf);
      });

      let list = ALL_WORDS;
      if (curFilter === 'weak') {
        list = ALL_WORDS.filter(w => {
          const s = save.wordStats[w.en];
          return s && (s.miss > 0 || (s.seen > 0 && s.stars < 3));
        });
      } else if (curFilter !== 'all') {
        list = ALL_WORDS.filter(w => w.islandId === curFilter);
      }

      const grid = $('grimoireList');
      if (!list.length) {
        grid.innerHTML = '<div style="padding:28px;text-align:center;color:#94a3b8">🎉 太棒啦！当前没有需要重点补强的易错词，快去闯关点亮更多词汇吧！</div>';
        return;
      }
      grid.innerHTML = list.map(w => {
        const st = save.wordStats[w.en] || { seen: 0, ok: 0, stars: 0 };
        return `
          <div class="grim-item ${st.ok > 0 ? 'learned' : ''}" data-speak-card="${w.en}">
            <div class="gi-top">
              <span class="gi-word">${w.icon} ${w.en}</span>
              <span class="gi-stars">${'⭐'.repeat(st.stars)}${'☆'.repeat(3 - st.stars)} 🔊</span>
            </div>
            <div class="gi-ph">${w.ph} · <b>${w.zh}</b></div>
            <div class="gi-ex">${w.ex} (${w.exZh})</div>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('[data-speak-card]').forEach(el => {
        el.onclick = () => {
          const w = WORD_MAP.get(el.dataset.speakCard);
          if (w) Audio.speak(`${w.en}. ${w.ex}`, 0.9);
        };
      });
    };
    renderBook(filterIsland);
    modal.classList.remove('hidden');
  }

  function hideAllModals() {
    ['sentenceModal', 'relicModal', 'resultModal', 'petModal', 'grimoireModal', 'pauseModal'].forEach(id => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
  }

  function syncAudioButtons() {
    Audio.setState({
      mutedSfx: save.mutedSfx,
      mutedVoice: save.mutedVoice,
      bgmOn: save.bgmOn
    });
    const sfxBtn = $('toggleSfxBtn');
    const voiceBtn = $('toggleVoiceBtn');
    if (sfxBtn) sfxBtn.textContent = save.mutedSfx ? '🔇 音效关' : '🎵 音效开';
    if (voiceBtn) voiceBtn.textContent = save.mutedVoice ? '🙊 朗读关' : '🗣️ 朗读开';
  }

  // ============================================================================
  // 启动入口绑定
  // ============================================================================
  function init() {
    syncAudioButtons();

    Renderer.init($('battleCanvas'), () => ({
      island: run.island,
      pet: getActivePet(),
      petLv: getPetLv(),
      heroShield: run.heroShield,
      heroParryTimer: run.heroParryTimer,
      enemy: run.enemy,
      enemyFrozen: run.enemyFrozen,
      enemyStunTimer: run.enemyStunTimer,
      bossShieldActive: run.bossShieldActive
    }));

    // 启动 60FPS 实时紧迫感战斗主循环
    let lastTick = performance.now();
    function combatLoop(now) {
      const dt = Math.min(0.1, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;
      tickRealTimeCombat(dt);
      requestAnimationFrame(combatLoop);
    }
    requestAnimationFrame(combatLoop);

    bindBoardInteractions();

    // 菜单难度切换
    document.querySelectorAll('[data-diff]').forEach(btn => {
      btn.onclick = () => {
        save.difficulty = btn.dataset.diff;
        Audio.ensureCtx();
        Audio.sfx.step(2);
        persist();
        renderMainMenu();
      };
    });

    // 快捷功能按钮
    $('openPetsBtn').onclick = () => { Audio.ensureCtx(); openPetShopModal(); };
    $('closePetModalBtn').onclick = () => $('petModal').classList.add('hidden');

    $('openGrimoireBtn').onclick = () => { Audio.ensureCtx(); openWordBookModal('all'); };
    $('hudGrimoireBtn').onclick = () => openWordBookModal(run.island.id);
    $('closeGrimoireModalBtn').onclick = () => $('grimoireModal').classList.add('hidden');
    $('startReviewRunBtn').onclick = () => startRun('review', 0);

    $('startEndlessBtn').onclick = () => startRun('endless', 0);

    $('hintBtn').onclick = triggerHint;
    $('shuffleBtn').onclick = triggerShuffle;
    $('ultCastBtn').onclick = castUltimateSkill;

    $('manualCastBtn').onclick = () => {
      const match = evaluatePathString(run.path);
      if (match) executeSpellCast(match, run.path.slice());
    };
    $('clearPathBtn').onclick = () => {
      run.path = [];
      run.typedChars = [];
      Audio.sfx.undo();
      renderGridSelectionOnly();
    };

    if ($('pauseBtn')) {
      $('pauseBtn').onclick = () => {
        run.paused = true;
        $('pauseModal').classList.remove('hidden');
      };
    }
    if ($('resumeBattleBtn')) {
      $('resumeBattleBtn').onclick = () => {
        run.paused = false;
        $('pauseModal').classList.add('hidden');
      };
    }

    $('retreatBtn').onclick = () => {
      run.battleToken = (run.battleToken || 0) + 1;
      run.busy = false;
      run.paused = false;
      run.isDragging = false;
      hideAllModals();
      $('battleScreen').classList.add('hidden');
      $('menuScreen').classList.remove('hidden');
      renderMainMenu();
    };

    $('resultBackMenuBtn').onclick = () => {
      hideAllModals();
      $('battleScreen').classList.add('hidden');
      $('menuScreen').classList.remove('hidden');
      renderMainMenu();
    };
    $('resultRetryBtn').onclick = () => startRun(run.mode, run.islandIdx);

    $('toggleSfxBtn').onclick = () => {
      save.mutedSfx = !save.mutedSfx;
      persist();
      syncAudioButtons();
    };
    $('toggleVoiceBtn').onclick = () => {
      save.mutedVoice = !save.mutedVoice;
      persist();
      syncAudioButtons();
      if (!save.mutedVoice) Audio.speak('Ready for magic words!', 0.95);
    };

    window.addEventListener('resize', () => {
      if (!$('battleScreen').classList.contains('hidden')) {
        renderGridSelectionOnly();
      }
    });

    renderMainMenu();
  }

  // 暴露内部纯算法接口方便自动化验证测试
  return {
    init,
    _test: {
      genHamiltonian25,
      findWordPath,
      initThreeSpellCards,
      buildFreshBoardForCards,
      collapseAndRefillBoard,
      replaceOneSpellCard,
      startRun,
      evaluatePathString,
      executeSpellCast,
      castUltimateSkill,
      resolveSentenceSuccess,
      tickRealTimeCombat,
      run
    }
  };
})();
