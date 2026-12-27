/* =====================================================================
   app.js — Main UI controller for Offline Chess Bots
   Includes Chess.com-style right-click arrows (straight + knight L-shape),
   square highlights, drag/click moves, promotion, eval bar, sounds, bots.
   ===================================================================== */
(function () {
  'use strict';

  const ARROW_COLORS = {
    green:  'rgba(129, 182, 76, 0.88)',
    red:    'rgba(235, 97, 80, 0.90)',
    blue:   'rgba(82, 176, 220, 0.90)',
    orange: 'rgba(255, 170, 0, 0.90)',
    hint:   'rgba(129, 182, 76, 0.95)'
  };

  // --- State ---
  let chess = new Chess();
  let selectedBot = BOTS[2]; // Default: Clara (1000)
  let sidePref = 'w';        // 'w' | 'r' | 'b'
  let playerColor = 'w';     // actual color this game
  let flipped = false;
  let gameOver = false;
  let botThinking = false;
  let botTimer = null;

  // View index for history navigation: -1 means live position (chess.history.length)
  let viewPly = null; // null = live

  // Selection & drag state
  let selectedSq = -1;
  let legalForSelected = [];
  let dragState = null; // { fromSq, piece, startX, startY, moved }
  let pendingPromo = null; // { from, to, color }

  // Annotations (right-click & Ctrl arrows + square highlights)
  let arrows = [];      // [{ from, to, color }]
  let highlights = new Map(); // sq -> color
  let hintArrow = null; // { from, to }
  let arrowDrag = null; // { from, to, color, button, isCtrlArrow }
  let ctrlArrowStart = -1; // first tile clicked while holding Ctrl
  let ctrlHoverSq = -1;    // live hovered tile for Ctrl click-to-click preview
  let ctrlArrowColor = 'green';
  let wasDraggedMove = false;
  let drawMode = false;    // Touch Draw Arrow mode (for iPhone/iPad)
  let drawColor = 'green';
  let touchDrag = null;    // { fromSq, piece, startX, startY, moved }
  let touchArrowDrag = null; // { from, to }

  // Settings
  let showEval = true;
  let timeControlSec = 0; // 0 = untimed, 600 = Rapid 10m, 300 = Blitz 5m
  let clocks = { w: 0, b: 0 }; // remaining ms
  let clockInterval = null;
  let lastClockTick = 0;

  // --- DOM Elements ---
  const boardEl = document.getElementById('board');
  const boardWrapEl = document.getElementById('board-wrap');
  const arrowsLayer = document.getElementById('arrows-layer');
  const dragPieceEl = document.getElementById('drag-piece');
  const promoOverlay = document.getElementById('promo-overlay');
  const promoMenu = document.getElementById('promo-menu');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const gameoverBadge = document.getElementById('gameover-badge');
  const gameoverTitle = document.getElementById('gameover-title');
  const gameoverSubtitle = document.getElementById('gameover-subtitle');

  const topAvatar = document.getElementById('top-avatar');
  const topName = document.getElementById('top-name');
  const topElo = document.getElementById('top-elo');
  const topCaptured = document.getElementById('top-captured');
  const topDiff = document.getElementById('top-diff');
  const topStatus = document.getElementById('top-status');
  const topClockEl = document.getElementById('top-clock');
  const botThinkingBadge = document.getElementById('bot-thinking');

  const bottomSideBadge = document.getElementById('bottom-side-badge');
  const bottomCaptured = document.getElementById('bottom-captured');
  const bottomDiff = document.getElementById('bottom-diff');
  const bottomStatus = document.getElementById('bottom-status');
  const bottomClockEl = document.getElementById('bottom-clock');

  const evalFillWhite = document.getElementById('eval-fill-white');
  const evalScoreEl = document.getElementById('eval-score');

  const chatAvatar = document.getElementById('chat-avatar');
  const chatName = document.getElementById('chat-name');
  const chatElo = document.getElementById('chat-elo');
  const chatText = document.getElementById('chat-text');

  const botListEl = document.getElementById('bot-list');
  const moveTbody = document.getElementById('move-tbody');
  const moveEmpty = document.getElementById('move-empty');

  const btnNavStart = document.getElementById('btn-nav-start');
  const btnNavPrev = document.getElementById('btn-nav-prev');
  const btnNavNext = document.getElementById('btn-nav-next');
  const btnNavEnd = document.getElementById('btn-nav-end');

  // --- Helpers ---
  function pickLine(bot, category) {
    const arr = bot && bot.lines && bot.lines[category];
    if (!arr || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function sayBot(text) {
    if (!text) return;
    chatAvatar.src = selectedBot.avatar;
    chatName.textContent = selectedBot.name;
    chatElo.textContent = selectedBot.elo;
    chatText.textContent = text;
  }

  function getModifierColor(e, isCtrlArrow) {
    if (e.shiftKey) return 'red';
    if (e.altKey) return 'blue';
    if (!isCtrlArrow && (e.ctrlKey || e.metaKey)) return 'orange';
    return 'green';
  }

  function clearAnnotations() {
    arrows = [];
    highlights.clear();
    hintArrow = null;
    ctrlArrowStart = -1;
    ctrlHoverSq = -1;
    renderArrows();
    renderHighlightsOnly();
  }

  function getDisplayChess() {
    if (viewPly === null || viewPly === chess.history.length) {
      return { boardChess: chess, isLive: true, lastMove: chess.history[chess.history.length - 1] || null };
    }
    const temp = new Chess();
    for (let i = 0; i < viewPly; i++) {
      temp.makeUCIMove(chess.history[i].uci);
    }
    return { boardChess: temp, isLive: false, lastMove: temp.history[temp.history.length - 1] || null };
  }

  function sqToBoardCoords(sq) {
    const r = Chess.rowOf(sq);
    const c = Chess.colOf(sq);
    const dr = flipped ? (7 - r) : r;
    const dc = flipped ? (7 - c) : c;
    return { dr, dc };
  }

  function sqCenterSVG(sq) {
    const { dr, dc } = sqToBoardCoords(sq);
    return { x: dc * 100 + 50, y: dr * 100 + 50 };
  }

  function clientToSq(clientX, clientY) {
    const rect = boardEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return -1;
    const dc = Math.floor((x / rect.width) * 8);
    const dr = Math.floor((y / rect.height) * 8);
    const c = flipped ? (7 - dc) : dc;
    const r = flipped ? (7 - dr) : dr;
    return Chess.idx(r, c);
  }

  // --- SVG Arrow Rendering (straight + L-shaped knight arrows) ---
  function buildArrowSVG(from, to, colorKey, isHint, isPreview) {
    const p1 = sqCenterSVG(from);
    const p2 = sqCenterSVG(to);
    const fill = ARROW_COLORS[colorKey] || ARROW_COLORS.green;
    const opacity = isPreview ? '0.62' : '0.92';

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const adx = Math.abs(Math.round(dx / 100));
    const ady = Math.abs(Math.round(dy / 100));

    // Check if knight L-shape move
    const isKnight = (adx === 2 && ady === 1) || (adx === 1 && ady === 2);
    const shaftW = 20;
    const headLen = 36;
    const headHalfW = 29;
    const dashAttr = isHint ? ' stroke-dasharray="14,8"' : '';

    if (isKnight) {
      // Go 2 squares along the long axis first, then turn 90° to target
      const elbow = Math.abs(dx) > Math.abs(dy)
        ? { x: p2.x, y: p1.y }
        : { x: p1.x, y: p2.y };

      const sx = Math.sign(p2.x - elbow.x);
      const sy = Math.sign(p2.y - elbow.y);
      const endX = p2.x - sx * headLen;
      const endY = p2.y - sy * headLen;

      // Start slightly inset from source center
      const ix = Math.sign(elbow.x - p1.x);
      const iy = Math.sign(elbow.y - p1.y);
      const startX = p1.x + ix * 18;
      const startY = p1.y + iy * 18;

      const dHead = [
        `${p2.x},${p2.y}`,
        `${endX - sy * headHalfW},${endY + sx * headHalfW}`,
        `${endX + sy * headHalfW},${endY - sx * headHalfW}`
      ].join(' ');

      return `<g opacity="${opacity}">
        <path d="M ${startX} ${startY} L ${elbow.x} ${elbow.y} L ${endX} ${endY}"
              fill="none" stroke="${fill}" stroke-width="${shaftW}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>
        <polygon points="${dHead}" fill="${fill}"/>
      </g>`;
    }

    const len = Math.hypot(dx, dy);
    if (len < 10) return '';
    const ux = dx / len;
    const uy = dy / len;

    const startOffset = 22;
    const sx = p1.x + ux * startOffset;
    const sy = p1.y + uy * startOffset;
    const bx = p2.x - ux * (headLen - 2);
    const by = p2.y - uy * (headLen - 2);

    const headPts = [
      `${p2.x},${p2.y}`,
      `${bx - uy * headHalfW},${by + ux * headHalfW}`,
      `${bx + uy * headHalfW},${by - ux * headHalfW}`
    ].join(' ');

    return `<g opacity="${opacity}">
      <line x1="${sx}" y1="${sy}" x2="${bx}" y2="${by}"
            stroke="${fill}" stroke-width="${shaftW}" stroke-linecap="round"${dashAttr}/>
      <polygon points="${headPts}" fill="${fill}"/>
    </g>`;
  }

  function renderArrows() {
    let svg = '';
    if (hintArrow) {
      svg += buildArrowSVG(hintArrow.from, hintArrow.to, 'hint', true, false);
    }
    for (const a of arrows) {
      svg += buildArrowSVG(a.from, a.to, a.color, false, false);
    }
    if (arrowDrag && arrowDrag.from !== arrowDrag.to && arrowDrag.to >= 0) {
      svg += buildArrowSVG(arrowDrag.from, arrowDrag.to, arrowDrag.color, false, true);
    } else if (touchArrowDrag && touchArrowDrag.from !== touchArrowDrag.to && touchArrowDrag.to >= 0) {
      svg += buildArrowSVG(touchArrowDrag.from, touchArrowDrag.to, drawColor, false, true);
    } else if (ctrlArrowStart >= 0 && ctrlHoverSq >= 0 && ctrlHoverSq !== ctrlArrowStart) {
      svg += buildArrowSVG(ctrlArrowStart, ctrlHoverSq, ctrlArrowColor, false, true);
    }
    arrowsLayer.innerHTML = svg;
  }

  function renderHighlightsOnly() {
    const sqEls = boardEl.querySelectorAll('.square');
    sqEls.forEach(el => {
      const old = el.querySelector('.sq-highlight');
      if (old) old.remove();
      const oldAnchor = el.querySelector('.ctrl-anchor');
      if (oldAnchor) oldAnchor.remove();
      const sq = parseInt(el.dataset.sq, 10);
      const col = highlights.get(sq);
      if (col) {
        const hl = document.createElement('div');
        hl.className = `sq-highlight hl-${col}`;
        el.appendChild(hl);
      }
      if (sq === ctrlArrowStart) {
        const anc = document.createElement('div');
        anc.className = 'ctrl-anchor';
        el.appendChild(anc);
      }
    });
  }

  // --- Board Rendering ---
  function renderBoard() {
    const { boardChess, isLive, lastMove } = getDisplayChess();
    const inChk = boardChess.inCheck(boardChess.turn);
    const checkedKingSq = inChk ? boardChess.findKing(boardChess.turn) : -1;

    boardEl.innerHTML = '';
    for (let dr = 0; dr < 8; dr++) {
      for (let dc = 0; dc < 8; dc++) {
        const r = flipped ? (7 - dr) : dr;
        const c = flipped ? (7 - dc) : dc;
        const sq = Chess.idx(r, c);
        const isLight = ((r + c) & 1) === 0;

        const sqEl = document.createElement('div');
        sqEl.className = `square ${isLight ? 'light' : 'dark'}`;
        sqEl.dataset.sq = sq;

        if (lastMove && (lastMove.move.from === sq || lastMove.move.to === sq)) {
          sqEl.classList.add('last-move');
        }
        if (isLive && sq === selectedSq) {
          sqEl.classList.add('selected');
        }
        if (sq === checkedKingSq) {
          sqEl.classList.add('check-king');
        }

        // Right-click highlight
        const hlCol = highlights.get(sq);
        if (hlCol) {
          const hl = document.createElement('div');
          hl.className = `sq-highlight hl-${hlCol}`;
          sqEl.appendChild(hl);
        }

        // Edge coordinates (Chess.com style)
        if (dc === 0) {
          const rankLbl = document.createElement('span');
          rankLbl.className = 'coord coord-rank';
          rankLbl.textContent = Chess.RANKS[r];
          sqEl.appendChild(rankLbl);
        }
        if (dr === 7) {
          const fileLbl = document.createElement('span');
          fileLbl.className = 'coord coord-file';
          fileLbl.textContent = Chess.FILES[c];
          sqEl.appendChild(fileLbl);
        }

        // Legal move dot / capture ring
        if (isLive && legalForSelected.some(m => m.to === sq)) {
          const hasPiece = boardChess.board[sq] !== '';
          const dot = document.createElement('div');
          dot.className = hasPiece ? 'move-ring' : 'move-dot';
          sqEl.appendChild(dot);
        }

        // Piece SVG
        const p = boardChess.board[sq];
        if (p !== '') {
          const pEl = document.createElement('div');
          pEl.className = 'piece';
          if (dragState && dragState.fromSq === sq && dragState.moved) {
            pEl.classList.add('dragging-origin');
          }
          pEl.innerHTML = PIECES_SVG[p];
          sqEl.appendChild(pEl);
        }

        boardEl.appendChild(sqEl);
      }
    }

    renderArrows();
    updatePlayerBars(boardChess, inChk);
    updateMoveList();
    updateEvalBar(boardChess);
  }

  function formatClock(ms) {
    const safe = Math.max(0, ms);
    const totalSec = Math.floor(safe / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    if (safe < 20000 && safe > 0) {
      const tenths = Math.floor((safe % 1000) / 100);
      return `${min}:${sec.toString().padStart(2, '0')}.${tenths}`;
    }
    return `${min}:${sec.toString().padStart(2, '0')}`;
  }

  function renderClocks() {
    if (timeControlSec <= 0) {
      topClockEl.classList.add('hidden');
      bottomClockEl.classList.add('hidden');
      return;
    }
    topClockEl.classList.remove('hidden');
    bottomClockEl.classList.remove('hidden');

    const botColor = Chess.opposite(playerColor);
    const botMs = clocks[botColor];
    const youMs = clocks[playerColor];

    topClockEl.textContent = formatClock(botMs);
    bottomClockEl.textContent = formatClock(youMs);

    const botActive = !gameOver && chess.turn === botColor && chess.history.length > 0;
    const youActive = !gameOver && chess.turn === playerColor && chess.history.length > 0;

    topClockEl.classList.toggle('clock-active', botActive);
    bottomClockEl.classList.toggle('clock-active', youActive);

    topClockEl.classList.toggle('clock-low', botMs < 20000);
    bottomClockEl.classList.toggle('clock-low', youMs < 20000);
  }

  function stopClock() {
    if (clockInterval) {
      clearInterval(clockInterval);
      clockInterval = null;
    }
  }

  function startClock() {
    stopClock();
    if (timeControlSec <= 0) return;
    lastClockTick = Date.now();
    clockInterval = setInterval(() => {
      if (gameOver || chess.history.length === 0) {
        lastClockTick = Date.now();
        return;
      }
      const now = Date.now();
      const dt = now - lastClockTick;
      lastClockTick = now;

      const side = chess.turn;
      clocks[side] = Math.max(0, clocks[side] - dt);
      renderClocks();

      if (clocks[side] <= 0) {
        stopClock();
        const timedOutBot = side !== playerColor;
        const winner = Chess.opposite(side);
        const resultStr = winner === 'w' ? '1–0' : '0–1';
        sayBot(pickLine(selectedBot, timedOutBot ? 'lose' : 'win'));
        finishGame(
          { over: true, result: resultStr, reason: 'timeout', winner },
          timedOutBot ? 'You Won on Time!' : 'Time Out',
          timedOutBot
            ? `${selectedBot.name} ran out of time`
            : `${selectedBot.name} (${selectedBot.elo}) wins on time`,
          resultStr
        );
      }
    }, 100);
  }

  function updatePlayerBars(boardChess, inChk) {
    renderClocks();
    topAvatar.src = selectedBot.avatar;
    topName.textContent = selectedBot.name;
    topElo.textContent = selectedBot.elo;
    bottomSideBadge.textContent = playerColor === 'w' ? 'White' : 'Black';

    botThinkingBadge.classList.toggle('hidden', !botThinking);

    const cap = boardChess.capturedMaterial();
    const botColor = Chess.opposite(playerColor);

    const botCapPieces = botColor === 'w' ? cap.whiteCaptured : cap.blackCaptured;
    const youCapPieces = playerColor === 'w' ? cap.whiteCaptured : cap.blackCaptured;

    topCaptured.innerHTML = botCapPieces.map(p => PIECES_SVG[p]).join('');
    bottomCaptured.innerHTML = youCapPieces.map(p => PIECES_SVG[p]).join('');

    const botDiff = botColor === 'w' ? cap.diff : -cap.diff;
    const youDiff = playerColor === 'w' ? cap.diff : -cap.diff;

    topDiff.textContent = botDiff > 0 ? `+${botDiff}` : '';
    bottomDiff.textContent = youDiff > 0 ? `+${youDiff}` : '';

    topStatus.className = 'status-pill';
    bottomStatus.className = 'status-pill';
    topStatus.textContent = '';
    bottomStatus.textContent = '';

    if (!gameOver && viewPly === null) {
      if (boardChess.turn === botColor) {
        topStatus.textContent = inChk ? 'Check' : 'Turn';
        topStatus.classList.add(inChk ? 'in-check' : 'active-turn');
      } else {
        bottomStatus.textContent = inChk ? 'Check' : 'Your move';
        bottomStatus.classList.add(inChk ? 'in-check' : 'active-turn');
      }
    }
  }

  function updateEvalBar(boardChess) {
    if (!showEval) return;
    const status = boardChess.gameStatus();
    if (status.over) {
      if (status.reason === 'checkmate') {
        const wWon = status.winner === 'w';
        evalFillWhite.style.height = wWon ? '100%' : '0%';
        evalScoreEl.textContent = wWon ? '1-0' : '0-1';
        evalScoreEl.classList.toggle('dark-side', !wWon);
      } else {
        evalFillWhite.style.height = '50%';
        evalScoreEl.textContent = '½';
        evalScoreEl.classList.remove('dark-side');
      }
      return;
    }
    const cp = ChessEngine.evaluateWhite(boardChess);
    const pawns = cp / 100;
    // Smooth logistic mapping to 4%..96%
    const pct = 50 + 46 * Math.tanh(pawns / 4.2);
    evalFillWhite.style.height = `${pct.toFixed(1)}%`;

    const absP = Math.abs(pawns).toFixed(1);
    evalScoreEl.textContent = pawns >= 0 ? (pawns > 0.05 ? `+${absP}` : '0.0') : `-${absP}`;
    evalScoreEl.classList.toggle('dark-side', pawns < -0.5);
  }

  function updateMoveList() {
    const hist = chess.history;
    moveEmpty.classList.toggle('hidden', hist.length > 0);
    moveTbody.innerHTML = '';

    const activeIdx = viewPly === null ? hist.length - 1 : viewPly - 1;

    for (let i = 0; i < hist.length; i += 2) {
      const tr = document.createElement('tr');
      const numTd = document.createElement('td');
      numTd.className = 'move-num';
      numTd.textContent = `${Math.floor(i / 2) + 1}.`;
      tr.appendChild(numTd);

      const wTd = document.createElement('td');
      wTd.className = `move-cell ${activeIdx === i ? 'active' : ''}`;
      wTd.textContent = hist[i].san;
      wTd.addEventListener('click', () => jumpToPly(i + 1));
      tr.appendChild(wTd);

      const bTd = document.createElement('td');
      if (hist[i + 1]) {
        bTd.className = `move-cell ${activeIdx === i + 1 ? 'active' : ''}`;
        bTd.textContent = hist[i + 1].san;
        bTd.addEventListener('click', () => jumpToPly(i + 2));
      }
      tr.appendChild(bTd);
      moveTbody.appendChild(tr);
    }

    // Auto-scroll to active move
    const wrap = moveTbody.closest('.move-list-wrap');
    if (wrap && activeIdx === hist.length - 1) {
      wrap.scrollTop = wrap.scrollHeight;
    }

    const curPly = viewPly === null ? hist.length : viewPly;
    btnNavStart.disabled = curPly === 0;
    btnNavPrev.disabled = curPly === 0;
    btnNavNext.disabled = curPly === hist.length;
    btnNavEnd.disabled = curPly === hist.length;
  }

  function animateMove(moveRec, skipMainPiece) {
    if (!moveRec || !moveRec.move) return;
    const m = moveRec.move;
    const pairs = [];
    if (!skipMainPiece) {
      pairs.push({ from: m.from, to: m.to });
    }
    // Also animate rook on castling
    if (m.castle === 'K') pairs.push({ from: 63, to: 61 });
    else if (m.castle === 'Q') pairs.push({ from: 56, to: 59 });
    else if (m.castle === 'k') pairs.push({ from: 7, to: 5 });
    else if (m.castle === 'q') pairs.push({ from: 0, to: 3 });

    // Subtle fade-out ghost on captured piece
    if (m.captured && m.captured !== '') {
      const capSq = m.enPassant ? m.epCapSq : m.to;
      const capEl = boardEl.querySelector(`.square[data-sq="${capSq}"]`);
      if (capEl) {
        const ghost = document.createElement('div');
        ghost.className = 'capture-ghost';
        ghost.innerHTML = PIECES_SVG[m.captured];
        capEl.appendChild(ghost);
        setTimeout(() => ghost.remove(), 240);
      }
    }

    const sqSize = boardEl.getBoundingClientRect().width / 8;
    if (!sqSize || pairs.length === 0) return;

    pairs.forEach(({ from, to }) => {
      const toSqEl = boardEl.querySelector(`.square[data-sq="${to}"]`);
      if (!toSqEl) return;
      const pieceEl = toSqEl.querySelector('.piece');
      if (!pieceEl) return;

      const f = sqToBoardCoords(from);
      const t = sqToBoardCoords(to);
      const dx = (f.dc - t.dc) * sqSize;
      const dy = (f.dr - t.dr) * sqSize;

      pieceEl.classList.add('animating');
      pieceEl.style.transition = 'none';
      pieceEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      // Force reflow so the start transform is applied before animating to (0, 0)
      pieceEl.getBoundingClientRect();

      pieceEl.style.transition = 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)';
      pieceEl.style.transform = 'translate3d(0, 0, 0)';

      setTimeout(() => {
        pieceEl.classList.remove('animating');
        pieceEl.style.transition = '';
        pieceEl.style.transform = '';
      }, 210);
    });
  }

  function jumpToPly(ply) {
    const prevPly = viewPly === null ? chess.history.length : viewPly;
    if (ply < 0) ply = 0;
    if (ply >= chess.history.length) viewPly = null;
    else viewPly = ply;
    const nextPly = viewPly === null ? chess.history.length : viewPly;
    selectedSq = -1;
    legalForSelected = [];
    hintArrow = null;
    renderBoard();

    // Animate single-step forward/backward history navigation
    if (nextPly === prevPly + 1 && chess.history[nextPly - 1]) {
      animateMove(chess.history[nextPly - 1], false);
    } else if (nextPly === prevPly - 1 && chess.history[prevPly - 1]) {
      const rec = chess.history[prevPly - 1];
      animateMove({ move: { from: rec.move.to, to: rec.move.from, castle: null, captured: '' } }, false);
    }
  }

  // --- Tabs ---
  function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `panel-${tab}`));
  }

  // --- Bot Roster ---
  function renderBotList() {
    botListEl.innerHTML = '';
    const tiers = ['Beginner', 'Intermediate', 'Advanced', 'Master'];
    tiers.forEach(tier => {
      const group = BOTS.filter(b => b.tier === tier);
      if (group.length === 0) return;
      const lbl = document.createElement('div');
      lbl.className = 'bot-tier-label';
      lbl.textContent = tier;
      botListEl.appendChild(lbl);

      group.forEach(bot => {
        const card = document.createElement('button');
        card.className = `bot-card ${bot.id === selectedBot.id ? 'selected' : ''}`;
        card.innerHTML = `
          <img src="${bot.avatar}" alt="${bot.name}" />
          <div class="bot-card-info">
            <div class="bot-card-top">
              <span class="bot-card-name">${bot.name}</span>
              <span class="bot-card-elo">${bot.elo}</span>
            </div>
            <div class="bot-card-tag">${bot.tag}</div>
          </div>
        `;
        card.addEventListener('click', () => {
          selectedBot = bot;
          renderBotList();
          sayBot(bot.desc);
          topAvatar.src = bot.avatar;
          topName.textContent = bot.name;
          topElo.textContent = bot.elo;
        });
        botListEl.appendChild(card);
      });
    });
  }

  // --- Game Control ---
  function startNewGame() {
    if (botTimer) { clearTimeout(botTimer); botTimer = null; }
    stopClock();
    clocks = { w: timeControlSec * 1000, b: timeControlSec * 1000 };
    chess = new Chess();
    viewPly = null;
    selectedSq = -1;
    legalForSelected = [];
    pendingPromo = null;
    promoOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    gameOver = false;
    botThinking = false;
    clearAnnotations();

    if (sidePref === 'r') {
      playerColor = Math.random() < 0.5 ? 'w' : 'b';
    } else {
      playerColor = sidePref;
    }
    flipped = (playerColor === 'b');

    switchTab('moves');
    Sound.gameStart();
    sayBot(pickLine(selectedBot, 'start'));
    renderBoard();
    startClock();

    if (chess.turn !== playerColor) {
      scheduleBotMove();
    }
  }

  function finishGame(status, customTitle, customSub, badge) {
    gameOver = true;
    botThinking = false;
    stopClock();
    if (botTimer) { clearTimeout(botTimer); botTimer = null; }
    Sound.gameOver();

    if (badge) {
      gameoverBadge.textContent = badge;
      gameoverTitle.textContent = customTitle;
      gameoverSubtitle.textContent = customSub;
    } else {
      gameoverBadge.textContent = status.result.replace('/', '⁄');
      if (status.reason === 'checkmate') {
        const playerWon = status.winner === playerColor;
        gameoverTitle.textContent = playerWon ? 'You Won!' : 'Checkmate';
        gameoverSubtitle.textContent = playerWon
          ? `You checkmated ${selectedBot.name} (${selectedBot.elo})`
          : `${selectedBot.name} (${selectedBot.elo}) won by checkmate`;
        sayBot(pickLine(selectedBot, playerWon ? 'lose' : 'win'));
      } else {
        gameoverTitle.textContent = 'Draw';
        gameoverSubtitle.textContent = `Game drawn by ${status.reason}`;
        sayBot(pickLine(selectedBot, 'draw'));
      }
    }
    gameoverOverlay.classList.remove('hidden');
    renderBoard();
  }

  function playMoveSound(rec) {
    if (rec.givesCheck) Sound.check();
    else if (rec.move.promo) Sound.promote();
    else if (rec.move.castle) Sound.castle();
    else if (rec.move.captured !== '') Sound.capture();
    else Sound.move();
  }

  function commitMove(moveObj, isBot) {
    const rec = chess.makeMove(moveObj);
    if (!rec) return false;
    viewPly = null;
    selectedSq = -1;
    legalForSelected = [];
    hintArrow = null;
    playMoveSound(rec);

    // Bot reactive chatter
    if (isBot) {
      if (rec.givesCheck) sayBot(pickLine(selectedBot, 'check'));
      else if (rec.move.captured !== '') sayBot(pickLine(selectedBot, 'capture'));
    } else {
      if (rec.move.captured !== '') sayBot(pickLine(selectedBot, 'playerCapture'));
    }

    const skipMain = wasDraggedMove && !isBot;
    wasDraggedMove = false;
    renderBoard();
    animateMove(rec, skipMain);

    const status = chess.gameStatus();
    if (status.over) {
      finishGame(status);
      return true;
    }

    if (!isBot && chess.turn !== playerColor) {
      scheduleBotMove();
    }
    return true;
  }

  function scheduleBotMove() {
    if (gameOver || botThinking) return;
    botThinking = true;
    renderBoard();

    // Small human-like thinking pause so moves are easy to follow
    const delay = selectedBot.elo <= 600 ? 320 : 460;
    botTimer = setTimeout(() => {
      botTimer = null;
      if (gameOver) { botThinking = false; renderBoard(); return; }
      const result = ChessEngine.chooseBotMove(chess, selectedBot);
      botThinking = false;
      if (!result || !result.move) {
        const st = chess.gameStatus();
        if (st.over) finishGame(st);
        return;
      }
      commitMove(result.move, true);
    }, delay);
  }

  // --- Promotion Picker ---
  function openPromotionPicker(from, to, color) {
    pendingPromo = { from, to, color };
    const { dr, dc } = sqToBoardCoords(to);
    const pieces = color === 'w' ? ['Q','R','B','N'] : ['q','r','b','n'];
    promoMenu.innerHTML = '';
    promoMenu.style.left = `${dc * 12.5}%`;
    if (dr === 0) {
      promoMenu.style.top = '0';
      promoMenu.style.bottom = 'auto';
    } else {
      promoMenu.style.top = 'auto';
      promoMenu.style.bottom = '0';
    }

    const order = dr === 0 ? pieces : pieces.slice().reverse();
    order.forEach(p => {
      const btn = document.createElement('button');
      btn.className = 'promo-item';
      btn.innerHTML = PIECES_SVG[p];
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        promoOverlay.classList.add('hidden');
        const pp = pendingPromo;
        pendingPromo = null;
        commitMove({ from: pp.from, to: pp.to, promo: p }, false);
      });
      promoMenu.appendChild(btn);
    });
    promoOverlay.classList.remove('hidden');
  }

  promoOverlay.addEventListener('click', () => {
    promoOverlay.classList.add('hidden');
    pendingPromo = null;
    selectedSq = -1;
    legalForSelected = [];
    renderBoard();
  });

  function attemptPlayerMove(from, to) {
    if (gameOver || botThinking || viewPly !== null || chess.turn !== playerColor) return false;
    const legal = chess.legalMovesFrom(from).filter(m => m.to === to);
    if (legal.length === 0) return false;

    const isPromo = legal.some(m => m.promo);
    if (isPromo) {
      openPromotionPicker(from, to, playerColor);
      return true;
    }
    return commitMove(legal[0], false);
  }

  function toggleArrow(from, to, color) {
    if (from < 0 || to < 0 || from === to) return;
    const idx = arrows.findIndex(a => a.from === from && a.to === to && a.color === color);
    if (idx >= 0) {
      arrows.splice(idx, 1);
    } else {
      arrows = arrows.filter(a => !(a.from === from && a.to === to));
      arrows.push({ from, to, color });
    }
  }

  // --- Pointer Events: Left-click / Drag to move, Right-click & Ctrl click/drag for Arrows ---
  boardWrapEl.addEventListener('contextmenu', e => e.preventDefault());
  boardWrapEl.addEventListener('dragstart', e => e.preventDefault());

  boardEl.addEventListener('mousedown', (e) => {
    const sq = clientToSq(e.clientX, e.clientY);
    if (sq < 0) return;

    // CTRL / CMD + LEFT CLICK: supports BOTH click-tile-1 -> click-tile-2 AND click-and-drag
    if (e.button === 0 && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      const color = getModifierColor(e, true);

      // If a start tile is already anchored, clicking a second tile draws the arrow right away!
      if (ctrlArrowStart >= 0) {
        if (sq !== ctrlArrowStart) {
          toggleArrow(ctrlArrowStart, sq, color);
        }
        ctrlArrowStart = -1;
        ctrlHoverSq = -1;
        renderHighlightsOnly();
        renderArrows();
        return;
      }

      // Otherwise start a drag OR anchor tile 1 on mouseup if it was a simple click
      arrowDrag = {
        from: sq,
        to: sq,
        color,
        button: 0,
        isCtrlArrow: true
      };
      ctrlArrowColor = color;
      renderArrows();
      return;
    }

    // RIGHT CLICK -> single click to highlight square (no right-click hold-drag)
    if (e.button === 2) {
      e.preventDefault();
      e.stopPropagation();
      const color = getModifierColor(e, false);
      if (highlights.get(sq) === color) highlights.delete(sq);
      else highlights.set(sq, color);
      renderHighlightsOnly();
      return;
    }

    // LEFT CLICK (single click, drag, or double-click sticky grab)
    if (e.button === 0) {
      e.preventDefault();
      if (arrows.length > 0 || highlights.size > 0 || hintArrow || ctrlArrowStart >= 0) {
        clearAnnotations();
      }
      if (gameOver || botThinking || viewPly !== null || chess.turn !== playerColor) return;

      // If a piece is currently sticky-grabbed (from double-click), drop it on this click!
      if (dragState && dragState.sticky) {
        const fromSq = dragState.fromSq;
        dragState = null;
        dragPieceEl.classList.add('hidden');
        dragPieceEl.innerHTML = '';
        if (sq !== fromSq && legalForSelected.some(m => m.to === sq)) {
          wasDraggedMove = true;
          const ok = attemptPlayerMove(fromSq, sq);
          if (!ok) { wasDraggedMove = false; renderBoard(); }
        } else {
          selectedSq = -1;
          legalForSelected = [];
          renderBoard();
        }
        return;
      }

      const p = chess.board[sq];
      // Clicking a legal destination for the currently selected piece
      if (selectedSq >= 0 && legalForSelected.some(m => m.to === sq)) {
        wasDraggedMove = false;
        attemptPlayerMove(selectedSq, sq);
        return;
      }

      // Clicking (or double-clicking to sticky-grab) own piece: select & begin drag
      if (p !== '' && Chess.colorOf(p) === playerColor) {
        selectedSq = sq;
        legalForSelected = chess.legalMovesFrom(sq);
        const grabNow = e.detail >= 2;
        dragState = {
          fromSq: sq,
          piece: p,
          startX: e.clientX,
          startY: e.clientY,
          moved: grabNow,
          sticky: grabNow
        };
        if (grabNow) {
          dragPieceEl.innerHTML = PIECES_SVG[p];
          dragPieceEl.style.left = `${e.clientX}px`;
          dragPieceEl.style.top = `${e.clientY}px`;
          dragPieceEl.classList.remove('hidden');
        }
        renderBoard();
      } else {
        selectedSq = -1;
        legalForSelected = [];
        renderBoard();
      }
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (arrowDrag) {
      const sq = clientToSq(e.clientX, e.clientY);
      const nextColor = getModifierColor(e, arrowDrag.isCtrlArrow);
      if (sq !== arrowDrag.to || nextColor !== arrowDrag.color) {
        arrowDrag.to = sq;
        arrowDrag.color = nextColor;
        renderArrows();
      }
      return;
    }

    // Live preview arrow while moving from tile 1 to tile 2 after Ctrl-click
    if (ctrlArrowStart >= 0) {
      const sq = clientToSq(e.clientX, e.clientY);
      const nextColor = getModifierColor(e, true);
      if (sq !== ctrlHoverSq || nextColor !== ctrlArrowColor) {
        ctrlHoverSq = sq;
        ctrlArrowColor = nextColor;
        renderArrows();
      }
      return;
    }

    if (dragState) {
      const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      if (!dragState.moved && dist > 3) {
        dragState.moved = true;
        dragPieceEl.innerHTML = PIECES_SVG[dragState.piece];
        dragPieceEl.classList.remove('hidden');
        renderBoard();
      }
      if (dragState.moved) {
        dragPieceEl.style.left = `${e.clientX}px`;
        dragPieceEl.style.top = `${e.clientY}px`;
      }
    }
  });

  window.addEventListener('mouseup', (e) => {
    // Finish RIGHT-CLICK or CTRL+LEFT-CLICK arrow
    if (arrowDrag && e.button === arrowDrag.button) {
      const from = arrowDrag.from;
      const to = clientToSq(e.clientX, e.clientY);
      const color = arrowDrag.color;
      const isCtrlArrow = arrowDrag.isCtrlArrow;
      arrowDrag = null;

      if (to >= 0) {
        if (from === to) {
          if (isCtrlArrow) {
            // Anchor tile 1 so the next Ctrl-click draws the arrow!
            ctrlArrowStart = from;
            ctrlHoverSq = from;
            ctrlArrowColor = color;
            renderHighlightsOnly();
          } else {
            // Right-click single square toggles highlight
            if (highlights.get(from) === color) highlights.delete(from);
            else highlights.set(from, color);
            renderHighlightsOnly();
          }
        } else {
          // Completed drag from tile 1 -> tile 2
          toggleArrow(from, to, color);
          ctrlArrowStart = -1;
          ctrlHoverSq = -1;
          renderHighlightsOnly();
        }
      }
      renderArrows();
      return;
    }

    // Finish LEFT-CLICK drag
    if (e.button === 0 && dragState) {
      const wasMoved = dragState.moved;
      const fromSq = dragState.fromSq;
      const toSq = clientToSq(e.clientX, e.clientY);

      // If double-clicked and released on the SAME square, keep piece grabbed (sticky)!
      if (dragState.sticky && toSq === fromSq) {
        return;
      }

      dragState = null;
      dragPieceEl.classList.add('hidden');
      dragPieceEl.innerHTML = '';

      if (wasMoved) {
        if (toSq >= 0 && toSq !== fromSq) {
          wasDraggedMove = true;
          const ok = attemptPlayerMove(fromSq, toSq);
          if (!ok) {
            wasDraggedMove = false;
            renderBoard();
          }
        } else {
          renderBoard();
        }
      }
    }
  });

  // --- Touch Events (iPhone / iPad): tap or drag to move, Draw mode for arrows ---
  let audioUnlocked = false;
  function unlockAudioOnce() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    if (Sound && Sound.isEnabled()) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { const c = new AC(); c.resume().catch(() => {}); }
      } catch (_) {}
    }
  }

  boardEl.addEventListener('touchstart', (e) => {
    unlockAudioOnce();
    if (!e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    const sq = clientToSq(t.clientX, t.clientY);
    if (sq < 0) return;
    e.preventDefault();

    // DRAW MODE: drag tile 1 -> tile 2, or tap tile 1 -> tap tile 2, or tap same tile to highlight
    if (drawMode) {
      if (ctrlArrowStart >= 0) {
        if (sq !== ctrlArrowStart) {
          toggleArrow(ctrlArrowStart, sq, drawColor);
        } else {
          if (highlights.get(sq) === drawColor) highlights.delete(sq);
          else highlights.set(sq, drawColor);
        }
        ctrlArrowStart = -1;
        ctrlHoverSq = -1;
        renderHighlightsOnly();
        renderArrows();
        return;
      }
      touchArrowDrag = { from: sq, to: sq };
      renderArrows();
      return;
    }

    // NORMAL MOVE MODE
    if (gameOver || botThinking || viewPly !== null || chess.turn !== playerColor) return;

    const p = chess.board[sq];
    if (selectedSq >= 0 && legalForSelected.some(m => m.to === sq)) {
      wasDraggedMove = false;
      clearAnnotations();
      attemptPlayerMove(selectedSq, sq);
      return;
    }

    if (p !== '' && Chess.colorOf(p) === playerColor) {
      selectedSq = sq;
      legalForSelected = chess.legalMovesFrom(sq);
      touchDrag = {
        fromSq: sq,
        piece: p,
        startX: t.clientX,
        startY: t.clientY,
        moved: false
      };
      renderBoard();
    } else {
      selectedSq = -1;
      legalForSelected = [];
      renderBoard();
    }
  }, { passive: false });

  boardEl.addEventListener('touchmove', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];

    if (touchArrowDrag) {
      e.preventDefault();
      const sq = clientToSq(t.clientX, t.clientY);
      if (sq !== touchArrowDrag.to) {
        touchArrowDrag.to = sq;
        renderArrows();
      }
      return;
    }

    if (touchDrag) {
      e.preventDefault();
      const dist = Math.hypot(t.clientX - touchDrag.startX, t.clientY - touchDrag.startY);
      if (!touchDrag.moved && dist > 6) {
        touchDrag.moved = true;
        dragPieceEl.innerHTML = PIECES_SVG[touchDrag.piece];
        dragPieceEl.classList.add('touch-lift');
        dragPieceEl.classList.remove('hidden');
        renderBoard();
      }
      if (touchDrag.moved) {
        dragPieceEl.style.left = `${t.clientX}px`;
        dragPieceEl.style.top = `${t.clientY}px`;
      }
    }
  }, { passive: false });

  function finishTouch(e) {
    const t = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : null;
    const toSq = t ? clientToSq(t.clientX, t.clientY) : -1;

    if (touchArrowDrag) {
      e.preventDefault();
      const from = touchArrowDrag.from;
      touchArrowDrag = null;
      if (toSq >= 0) {
        if (toSq === from) {
          // Anchor tile 1 so the user can either tap tile 2 next, OR tap again to highlight
          ctrlArrowStart = from;
          ctrlHoverSq = from;
          ctrlArrowColor = drawColor;
          renderHighlightsOnly();
        } else {
          toggleArrow(from, toSq, drawColor);
          ctrlArrowStart = -1;
          ctrlHoverSq = -1;
          renderHighlightsOnly();
        }
      }
      renderArrows();
      return;
    }

    if (touchDrag) {
      const wasMoved = touchDrag.moved;
      const fromSq = touchDrag.fromSq;
      touchDrag = null;
      dragPieceEl.classList.add('hidden');
      dragPieceEl.classList.remove('touch-lift');
      dragPieceEl.innerHTML = '';

      if (wasMoved) {
        e.preventDefault();
        if (toSq >= 0 && toSq !== fromSq) {
          wasDraggedMove = true;
          clearAnnotations();
          const ok = attemptPlayerMove(fromSq, toSq);
          if (!ok) {
            wasDraggedMove = false;
            renderBoard();
          }
        } else {
          renderBoard();
        }
      }
    }
  }

  boardEl.addEventListener('touchend', finishTouch, { passive: false });
  boardEl.addEventListener('touchcancel', finishTouch, { passive: false });

  // Touch Draw Toolbar Controls
  const btnDrawMode = document.getElementById('btn-draw-mode');
  const btnDrawClear = document.getElementById('btn-draw-clear');
  if (btnDrawMode) {
    btnDrawMode.addEventListener('click', () => {
      drawMode = !drawMode;
      btnDrawMode.classList.toggle('active', drawMode);
      btnDrawMode.textContent = drawMode ? '↗ Drawing ON' : '↗ Draw Arrows';
      ctrlArrowStart = -1;
      ctrlHoverSq = -1;
      touchArrowDrag = null;
      if (drawMode) {
        selectedSq = -1;
        legalForSelected = [];
      }
      renderBoard();
    });
  }
  document.querySelectorAll('#draw-color-picker .draw-color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('#draw-color-picker .draw-color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      drawColor = dot.dataset.color;
      ctrlArrowColor = drawColor;
      if (!drawMode && btnDrawMode) {
        btnDrawMode.click();
      }
    });
  });
  if (btnDrawClear) {
    btnDrawClear.addEventListener('click', clearAnnotations);
  }

  // --- Controls & Toolbar Wiring ---
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('#time-picker .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#time-picker .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      timeControlSec = parseInt(btn.dataset.time, 10) || 0;
      if (chess.history.length === 0) {
        clocks = { w: timeControlSec * 1000, b: timeControlSec * 1000 };
        renderClocks();
      }
    });
  });

  document.querySelectorAll('#side-picker .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#side-picker .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      sidePref = btn.dataset.side;
    });
  });

  document.querySelectorAll('#theme-picker .theme-dot').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#theme-picker .theme-dot').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.body.classList.remove('theme-green', 'theme-brown', 'theme-blue', 'theme-slate');
      document.body.classList.add(`theme-${btn.dataset.theme}`);
    });
  });

  document.getElementById('btn-play').addEventListener('click', startNewGame);
  document.getElementById('btn-new-game').addEventListener('click', () => switchTab('bots'));
  document.getElementById('btn-rematch').addEventListener('click', startNewGame);
  document.getElementById('btn-review-close').addEventListener('click', () => {
    gameoverOverlay.classList.add('hidden');
  });

  btnNavStart.addEventListener('click', () => jumpToPly(0));
  btnNavPrev.addEventListener('click', () => {
    const cur = viewPly === null ? chess.history.length : viewPly;
    jumpToPly(Math.max(0, cur - 1));
  });
  btnNavNext.addEventListener('click', () => {
    const cur = viewPly === null ? chess.history.length : viewPly;
    jumpToPly(cur + 1);
  });
  btnNavEnd.addEventListener('click', () => jumpToPly(chess.history.length));

  document.getElementById('btn-flip').addEventListener('click', () => {
    flipped = !flipped;
    renderBoard();
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    if (gameOver || viewPly !== null) return;
    const best = ChessEngine.getBestMoveHint(chess, 3, 650);
    if (best && best.move) {
      hintArrow = { from: best.move.from, to: best.move.to };
      renderArrows();
    }
  });

  document.getElementById('btn-undo').addEventListener('click', () => {
    if (chess.history.length === 0) return;
    if (botTimer) { clearTimeout(botTimer); botTimer = null; }
    botThinking = false;
    gameOver = false;
    gameoverOverlay.classList.add('hidden');
    viewPly = null;
    hintArrow = null;

    // Undo back to player's turn
    chess.undo();
    if (chess.turn !== playerColor && chess.history.length > 0) {
      chess.undo();
    }
    selectedSq = -1;
    legalForSelected = [];
    renderBoard();
  });

  document.getElementById('btn-resign').addEventListener('click', () => {
    if (gameOver) return;
    const res = playerColor === 'w' ? '0–1' : '1–0';
    sayBot(pickLine(selectedBot, 'win'));
    finishGame(
      { over: true, result: res, reason: 'resignation' },
      'You Resigned',
      `${selectedBot.name} (${selectedBot.elo}) wins`,
      res
    );
  });

  document.getElementById('toggle-eval').addEventListener('click', (e) => {
    showEval = !showEval;
    e.currentTarget.classList.toggle('active', showEval);
    document.body.classList.toggle('no-eval', !showEval);
    renderBoard();
  });

  document.getElementById('toggle-sound').addEventListener('click', (e) => {
    const next = !Sound.isEnabled();
    Sound.setEnabled(next);
    e.currentTarget.classList.toggle('active', next);
  });

  document.getElementById('btn-clear-arrows').addEventListener('click', clearAnnotations);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { btnNavPrev.click(); }
    else if (e.key === 'ArrowRight') { btnNavNext.click(); }
    else if (e.key === 'Home') { btnNavStart.click(); }
    else if (e.key === 'End') { btnNavEnd.click(); }
    else if (e.key.toLowerCase() === 'f') { document.getElementById('btn-flip').click(); }
    else if (e.key.toLowerCase() === 'h') { document.getElementById('btn-hint').click(); }
    else if (e.key === 'Escape') { clearAnnotations(); }
  });

  // --- Initial Boot ---
  renderBotList();
  sayBot(selectedBot.desc);
  renderBoard();
})();
