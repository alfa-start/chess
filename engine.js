/* =====================================================================
   engine.js — Pure-JS offline chess engine with personality tuning
   Features: PST evaluation, alpha-beta pruning, quiescence search,
   iterative deepening, MultiPV candidate sampling, and style biases.
   ===================================================================== */
(function (global) {
  'use strict';

  const MAT = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
  const PST_P = [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 27, 27, 10,  5,  5,
     0,  0,  0, 24, 24,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ];
  const PST_N = [
   -50,-40,-30,-30,-30,-30,-40,-50,
   -40,-20,  0,  0,  0,  0,-20,-40,
   -30,  0, 10, 15, 15, 10,  0,-30,
   -30,  5, 15, 20, 20, 15,  5,-30,
   -30,  0, 15, 20, 20, 15,  0,-30,
   -30,  5, 10, 15, 15, 10,  5,-30,
   -40,-20,  0,  5,  5,  0,-20,-40,
   -50,-40,-30,-30,-30,-30,-40,-50
  ];
  const PST_B = [
   -20,-10,-10,-10,-10,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  5, 10, 10,  5,  0,-10,
   -10,  5,  5, 10, 10,  5,  5,-10,
   -10,  0, 10, 10, 10, 10,  0,-10,
   -10, 10, 10, 10, 10, 10, 10,-10,
   -10,  5,  0,  0,  0,  0,  5,-10,
   -20,-10,-10,-10,-10,-10,-10,-20
  ];
  const PST_R = [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0
  ];
  const PST_Q = [
   -20,-10,-10, -5, -5,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  5,  5,  5,  5,  0,-10,
    -5,  0,  5,  5,  5,  5,  0, -5,
     0,  0,  5,  5,  5,  5,  0, -5,
   -10,  5,  5,  5,  5,  5,  0,-10,
   -10,  0,  5,  0,  0,  0,  0,-10,
   -20,-10,-10, -5, -5,-10,-10,-20
  ];
  const PST_K_MG = [
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20,
   -10,-20,-20,-20,-20,-20,-20,-10,
    20, 20,  0,  0,  0,  0, 20, 20,
    20, 30, 10,  0,  0, 10, 30, 20
  ];
  const PST_K_EG = [
   -50,-40,-30,-20,-20,-30,-40,-50,
   -30,-20,-10,  0,  0,-10,-20,-30,
   -30,-10, 20, 30, 30, 20,-10,-30,
   -30,-10, 30, 40, 40, 30,-10,-30,
   -30,-10, 30, 40, 40, 30,-10,-30,
   -30,-10, 20, 30, 30, 20,-10,-30,
   -30,-30,  0,  0,  0,  0,-30,-30,
   -50,-30,-30,-30,-30,-30,-30,-50
  ];

  const TABLES = { p: PST_P, n: PST_N, b: PST_B, r: PST_R, q: PST_Q };
  const INF = 1000000;
  const MATE = 100000;

  function evaluate(chess) {
    const b = chess.board;
    let score = 0;
    let nonPawnMat = 0;
    let wBishops = 0, bBishops = 0;

    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (p === '') continue;
      const t = p.toLowerCase();
      if (t !== 'p' && t !== 'k') nonPawnMat += MAT[t];
    }
    const isEndgame = nonPawnMat <= 2600;

    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (p === '') continue;
      const isW = p === p.toUpperCase();
      const t = p.toLowerCase();
      const pstIdx = isW ? i : ((7 - (i >> 3)) << 3) + (i & 7);
      let val = MAT[t];
      if (t === 'k') {
        val += isEndgame ? PST_K_EG[pstIdx] : PST_K_MG[pstIdx];
      } else {
        val += TABLES[t][pstIdx];
      }
      if (t === 'b') {
        if (isW) wBishops++; else bBishops++;
      }
      score += isW ? val : -val;
    }

    if (wBishops >= 2) score += 30;
    if (bBishops >= 2) score -= 30;

    return chess.turn === 'w' ? score : -score;
  }

  function evaluateWhite(chess) {
    const s = evaluate(chess);
    return chess.turn === 'w' ? s : -s;
  }

  function mvvLvaScore(m) {
    let s = 0;
    if (m.captured !== '') {
      const victim = MAT[m.captured.toLowerCase()] || 0;
      const attacker = MAT[m.piece.toLowerCase()] || 0;
      s += 10000 + victim * 10 - attacker;
    }
    if (m.promo) {
      s += 9000 + (MAT[m.promo.toLowerCase()] || 0);
    }
    if (m.castle) s += 400;
    return s;
  }

  function orderMoves(moves, bestFrom, bestTo) {
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      if (m.from === bestFrom && m.to === bestTo) {
        m._ord = 1000000;
      } else {
        m._ord = mvvLvaScore(m);
      }
    }
    moves.sort((a, b) => b._ord - a._ord);
    return moves;
  }

  function quiescence(chess, alpha, beta, deadline, state) {
    state.nodes++;
    if ((state.nodes & 2047) === 0 && Date.now() >= deadline) {
      state.aborted = true;
      return 0;
    }
    const standPat = evaluate(chess);
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;

    const moves = chess.generatePseudoMoves(chess.turn).filter(m => m.captured !== '' || m.promo);
    orderMoves(moves, -1, -1);

    const turnColor = chess.turn;
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      const snap = chess._applyRaw(m);
      if (chess.inCheck(turnColor)) {
        chess._revertRaw(snap);
        continue;
      }
      const score = -quiescence(chess, -beta, -alpha, deadline, state);
      chess._revertRaw(snap);
      if (state.aborted) return 0;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(chess, depth, alpha, beta, ply, deadline, state) {
    state.nodes++;
    if ((state.nodes & 2047) === 0 && Date.now() >= deadline) {
      state.aborted = true;
      return 0;
    }
    if (ply > 0 && (chess.halfmove >= 100 || chess.isThreefold())) {
      return 0;
    }
    const inChk = chess.inCheck(chess.turn);
    if (inChk && depth < 1 && ply < 8) {
      depth = 1; // check extension
    }
    if (depth <= 0) {
      return quiescence(chess, alpha, beta, deadline, state);
    }

    const moves = chess.legalMoves(chess.turn);
    if (moves.length === 0) {
      return inChk ? (-MATE + ply) : 0;
    }

    orderMoves(moves, -1, -1);
    let best = -INF;
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      const snap = chess._applyRaw(m);
      const score = -negamax(chess, depth - 1, -beta, -alpha, ply + 1, deadline, state);
      chess._revertRaw(snap);
      if (state.aborted) return 0;
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return best;
  }

  function searchCandidates(chess, maxDepth, timeLimitMs) {
    const start = Date.now();
    const deadline = start + (timeLimitMs || 800);
    const legal = chess.legalMoves(chess.turn);
    if (legal.length === 0) return [];
    if (legal.length === 1) {
      return [{ move: legal[0], score: evaluate(chess), depth: 1 }];
    }

    let bestResults = legal.map(m => ({ move: m, score: 0, depth: 0 }));
    const state = { nodes: 0, aborted: false };

    for (let d = 1; d <= maxDepth; d++) {
      const currentResults = [];
      let prevOrder = bestResults.slice().sort((a, b) => b.score - a.score);
      for (let i = 0; i < prevOrder.length; i++) {
        const m = prevOrder[i].move;
        const snap = chess._applyRaw(m);
        const score = -negamax(chess, d - 1, -INF, INF, 1, deadline, state);
        chess._revertRaw(snap);
        if (state.aborted) break;
        currentResults.push({ move: m, score, depth: d });
      }
      if (!state.aborted) {
        currentResults.sort((a, b) => b.score - a.score);
        bestResults = currentResults;
      } else {
        break;
      }
      if (Date.now() - start > (timeLimitMs || 800) * 0.65) break;
    }
    return bestResults;
  }

  function styleBonus(chess, m, bot) {
    let bonus = 0;
    const pType = m.piece.toLowerCase();
    const agg = bot.aggression || 0;
    const queenLove = bot.queenLove || 0;
    const solid = bot.solid || 0;

    if (m.captured !== '') {
      bonus += agg * 28;
    }
    if (pType === 'q') {
      bonus += queenLove * 55;
    }
    if (m.castle) {
      bonus += solid * 45;
    }
    // Check bonus for aggressive bots
    const snap = chess._applyRaw(m);
    if (chess.inCheck(chess.turn)) {
      bonus += agg * 42;
      if (chess.legalMoves(chess.turn).length === 0) {
        bonus += 50000; // Always take mate if seen
      }
    }
    chess._revertRaw(snap);

    // Solid bots prefer central pawn/minor development, dislike pushing flank pawns early
    if (solid > 0 && chess.fullmove <= 10) {
      const toCol = m.to & 7;
      if (pType === 'p' && (toCol === 3 || toCol === 4)) bonus += solid * 22;
      if (pType === 'p' && (toCol === 0 || toCol === 7)) bonus -= solid * 28;
      if (pType === 'n' || pType === 'b') bonus += solid * 25;
    }
    return bonus;
  }

  function pickBookMove(chess, bot) {
    if (!bot || !bot.book) return null;
    const key = chess.uciHistory().join(' ');
    const options = bot.book[key];
    if (!options || options.length === 0) return null;
    const uci = options[Math.floor(Math.random() * options.length)];
    const from = global.Chess.algToSq(uci.slice(0, 2));
    const to = global.Chess.algToSq(uci.slice(2, 4));
    const promoChar = uci.length >= 5 ? uci[4] : '';
    const promo = promoChar ? (chess.turn === 'w' ? promoChar.toUpperCase() : promoChar.toLowerCase()) : '';
    const legal = chess.legalMoves(chess.turn);
    return legal.find(m => m.from === from && m.to === to && (m.promo || '') === promo) || null;
  }

  function chooseBotMove(chess, bot) {
    // 1. Opening book check
    const bookMove = pickBookMove(chess, bot);
    if (bookMove) {
      return { move: bookMove, score: evaluate(chess), fromBook: true };
    }

    const legal = chess.legalMoves(chess.turn);
    if (legal.length === 0) return null;
    if (legal.length === 1) return { move: legal[0], score: evaluate(chess), fromBook: false };

    // 2. Very low-rated bots occasionally pick a random / blunder move directly
    if (bot.randomMoveChance && Math.random() < bot.randomMoveChance) {
      const m = legal[Math.floor(Math.random() * legal.length)];
      return { move: m, score: evaluate(chess), blundered: true };
    }

    // 3. Engine search with personality scoring
    const depth = bot.depth || 2;
    const timeMs = bot.timeMs || 450;
    const candidates = searchCandidates(chess, depth, timeMs);

    // Always play forced mate-in-1 if bot is >= 500
    if (bot.elo >= 500 && candidates[0].score > MATE - 5) {
      return { move: candidates[0].move, score: candidates[0].score };
    }

    // Apply style bias to top candidates
    const scored = candidates.map(c => ({
      ...c,
      adjScore: c.score + styleBonus(chess, c.move, bot)
    }));
    scored.sort((a, b) => b.adjScore - a.adjScore);

    // Blunder simulation (pick a weaker move proportional to bot Elo)
    if (bot.blunderChance && Math.random() < bot.blunderChance && scored.length > 2) {
      const maxIdx = Math.min(scored.length - 1, bot.blunderPool || 8);
      const pickIdx = 1 + Math.floor(Math.random() * maxIdx);
      return { move: scored[pickIdx].move, score: scored[pickIdx].score, blundered: true };
    }

    // Softmax / noise selection across top MultiPV moves
    const noise = bot.noise || 0;
    if (noise <= 0) {
      return { move: scored[0].move, score: scored[0].score };
    }

    const pool = scored.slice(0, Math.min(scored.length, bot.multiPV || 5));
    const noisy = pool.map(c => ({
      ...c,
      nScore: c.adjScore + (Math.random() * 2 - 1) * noise
    }));
    noisy.sort((a, b) => b.nScore - a.nScore);
    return { move: noisy[0].move, score: noisy[0].score };
  }

  function getBestMoveHint(chess, depth, timeMs) {
    const cands = searchCandidates(chess, depth || 3, timeMs || 700);
    if (!cands || cands.length === 0) return null;
    return cands[0];
  }

  global.ChessEngine = {
    evaluate,
    evaluateWhite,
    searchCandidates,
    chooseBotMove,
    getBestMoveHint,
    MATE
  };
})(typeof window !== 'undefined' ? window : globalThis);
