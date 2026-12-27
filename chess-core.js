/* =====================================================================
   chess-core.js — Complete offline chess rules engine (no dependencies)
   Board representation: 0..63 (row 0 = rank 8, col 0 = file a)
   Pieces: 'P','N','B','R','Q','K' (white), 'p','n','b','r','q','k' (black), '' (empty)
   ===================================================================== */
(function (global) {
  'use strict';

  const FILES = 'abcdefgh';
  const RANKS = '87654321';

  const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

  function isWhite(p) { return p !== '' && p === p.toUpperCase(); }
  function isBlack(p) { return p !== '' && p === p.toLowerCase(); }
  function colorOf(p) { return p === '' ? null : (isWhite(p) ? 'w' : 'b'); }
  function typeOf(p) { return p === '' ? '' : p.toLowerCase(); }
  function opposite(c) { return c === 'w' ? 'b' : 'w'; }

  function idx(r, c) { return r * 8 + c; }
  function rowOf(i) { return (i >> 3); }
  function colOf(i) { return i & 7; }
  function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

  function sqToAlg(i) {
    return FILES[colOf(i)] + RANKS[rowOf(i)];
  }
  function algToSq(s) {
    if (!s || s.length !== 2) return -1;
    const c = FILES.indexOf(s[0]);
    const r = RANKS.indexOf(s[1]);
    if (c < 0 || r < 0) return -1;
    return idx(r, c);
  }

  class Chess {
    constructor(fen) {
      this.board = new Array(64).fill('');
      this.turn = 'w';
      this.castling = { K: true, Q: true, k: true, q: true };
      this.ep = -1; // en passant target square index
      this.halfmove = 0;
      this.fullmove = 1;
      this.history = []; // undo stack with snapshots + san
      this.positionCounts = new Map();
      this.load(fen || Chess.START_FEN);
    }

    load(fen) {
      const parts = fen.trim().split(/\s+/);
      const rows = parts[0].split('/');
      this.board.fill('');
      for (let r = 0; r < 8; r++) {
        let c = 0;
        for (const ch of rows[r]) {
          if (ch >= '1' && ch <= '8') {
            c += parseInt(ch, 10);
          } else {
            this.board[idx(r, c)] = ch;
            c++;
          }
        }
      }
      this.turn = parts[1] === 'b' ? 'b' : 'w';
      const cast = parts[2] || '-';
      this.castling = {
        K: cast.includes('K'),
        Q: cast.includes('Q'),
        k: cast.includes('k'),
        q: cast.includes('q')
      };
      this.ep = (parts[3] && parts[3] !== '-') ? algToSq(parts[3]) : -1;
      this.halfmove = parts[4] ? parseInt(parts[4], 10) : 0;
      this.fullmove = parts[5] ? parseInt(parts[5], 10) : 1;
      this.history = [];
      this.positionCounts = new Map();
      this._recordPosition();
    }

    fenKey() {
      let s = '';
      for (let r = 0; r < 8; r++) {
        let empty = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.board[idx(r, c)];
          if (p === '') empty++;
          else {
            if (empty > 0) { s += empty; empty = 0; }
            s += p;
          }
        }
        if (empty > 0) s += empty;
        if (r < 7) s += '/';
      }
      let cast = '';
      if (this.castling.K) cast += 'K';
      if (this.castling.Q) cast += 'Q';
      if (this.castling.k) cast += 'k';
      if (this.castling.q) cast += 'q';
      if (!cast) cast = '-';
      const ep = this.ep >= 0 ? sqToAlg(this.ep) : '-';
      return `${s} ${this.turn} ${cast} ${ep}`;
    }

    fen() {
      return `${this.fenKey()} ${this.halfmove} ${this.fullmove}`;
    }

    _recordPosition() {
      const k = this.fenKey();
      this.positionCounts.set(k, (this.positionCounts.get(k) || 0) + 1);
    }

    _unrecordPosition() {
      const k = this.fenKey();
      const cnt = this.positionCounts.get(k) || 0;
      if (cnt <= 1) this.positionCounts.delete(k);
      else this.positionCounts.set(k, cnt - 1);
    }

    clone() {
      const g = new Chess();
      g.board = this.board.slice();
      g.turn = this.turn;
      g.castling = { ...this.castling };
      g.ep = this.ep;
      g.halfmove = this.halfmove;
      g.fullmove = this.fullmove;
      g.positionCounts = new Map(this.positionCounts);
      g.history = this.history.slice();
      return g;
    }

    findKing(color) {
      const target = color === 'w' ? 'K' : 'k';
      for (let i = 0; i < 64; i++) {
        if (this.board[i] === target) return i;
      }
      return -1;
    }

    isSquareAttacked(sq, byColor) {
      const r = rowOf(sq);
      const c = colOf(sq);
      const b = this.board;

      // Pawns
      if (byColor === 'w') {
        if (r + 1 < 8) {
          if (c - 1 >= 0 && b[idx(r + 1, c - 1)] === 'P') return true;
          if (c + 1 < 8 && b[idx(r + 1, c + 1)] === 'P') return true;
        }
      } else {
        if (r - 1 >= 0) {
          if (c - 1 >= 0 && b[idx(r - 1, c - 1)] === 'p') return true;
          if (c + 1 < 8 && b[idx(r - 1, c + 1)] === 'p') return true;
        }
      }

      // Knights
      const knight = byColor === 'w' ? 'N' : 'n';
      const kOffsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (let i = 0; i < 8; i++) {
        const nr = r + kOffsets[i][0], nc = c + kOffsets[i][1];
        if (inBounds(nr, nc) && b[idx(nr, nc)] === knight) return true;
      }

      // King
      const king = byColor === 'w' ? 'K' : 'k';
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (inBounds(nr, nc) && b[idx(nr, nc)] === king) return true;
        }
      }

      // Bishops / Queens (diagonals)
      const bishop = byColor === 'w' ? 'B' : 'b';
      const queen = byColor === 'w' ? 'Q' : 'q';
      const diags = [[-1,-1],[-1,1],[1,-1],[1,1]];
      for (let d = 0; d < 4; d++) {
        let nr = r + diags[d][0], nc = c + diags[d][1];
        while (inBounds(nr, nc)) {
          const p = b[idx(nr, nc)];
          if (p !== '') {
            if (p === bishop || p === queen) return true;
            break;
          }
          nr += diags[d][0]; nc += diags[d][1];
        }
      }

      // Rooks / Queens (orthogonals)
      const rook = byColor === 'w' ? 'R' : 'r';
      const orthos = [[-1,0],[1,0],[0,-1],[0,1]];
      for (let d = 0; d < 4; d++) {
        let nr = r + orthos[d][0], nc = c + orthos[d][1];
        while (inBounds(nr, nc)) {
          const p = b[idx(nr, nc)];
          if (p !== '') {
            if (p === rook || p === queen) return true;
            break;
          }
          nr += orthos[d][0]; nc += orthos[d][1];
        }
      }

      return false;
    }

    inCheck(color) {
      const c = color || this.turn;
      const kSq = this.findKing(c);
      if (kSq < 0) return false;
      return this.isSquareAttacked(kSq, opposite(c));
    }

    generatePseudoMoves(color) {
      const c = color || this.turn;
      const b = this.board;
      const moves = [];
      const enemy = opposite(c);

      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (p === '' || colorOf(p) !== c) continue;
        const r = rowOf(i);
        const col = colOf(i);
        const t = typeOf(p);

        if (t === 'p') {
          const dir = c === 'w' ? -1 : 1;
          const startRow = c === 'w' ? 6 : 1;
          const promoRow = c === 'w' ? 0 : 7;

          // Single push
          const r1 = r + dir;
          if (inBounds(r1, col) && b[idx(r1, col)] === '') {
            if (r1 === promoRow) {
              for (const pr of ['q','r','b','n']) {
                moves.push({ from: i, to: idx(r1, col), piece: p, captured: '', promo: c === 'w' ? pr.toUpperCase() : pr });
              }
            } else {
              moves.push({ from: i, to: idx(r1, col), piece: p, captured: '' });
              // Double push
              const r2 = r + dir * 2;
              if (r === startRow && b[idx(r2, col)] === '') {
                moves.push({ from: i, to: idx(r2, col), piece: p, captured: '', doublePush: true });
              }
            }
          }

          // Captures + En passant
          for (const dc of [-1, 1]) {
            const nc = col + dc;
            if (!inBounds(r1, nc)) continue;
            const target = idx(r1, nc);
            const tp = b[target];
            if (tp !== '' && colorOf(tp) === enemy) {
              if (r1 === promoRow) {
                for (const pr of ['q','r','b','n']) {
                  moves.push({ from: i, to: target, piece: p, captured: tp, promo: c === 'w' ? pr.toUpperCase() : pr });
                }
              } else {
                moves.push({ from: i, to: target, piece: p, captured: tp });
              }
            } else if (target === this.ep) {
              const epCapSq = idx(r, nc);
              moves.push({ from: i, to: target, piece: p, captured: b[epCapSq], enPassant: true, epCapSq });
            }
          }
        } else if (t === 'n') {
          const offs = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
          for (let k = 0; k < 8; k++) {
            const nr = r + offs[k][0], nc = col + offs[k][1];
            if (!inBounds(nr, nc)) continue;
            const target = idx(nr, nc);
            const tp = b[target];
            if (tp === '' || colorOf(tp) === enemy) {
              moves.push({ from: i, to: target, piece: p, captured: tp });
            }
          }
        } else if (t === 'b' || t === 'r' || t === 'q') {
          const dirs = [];
          if (t === 'b' || t === 'q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
          if (t === 'r' || t === 'q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
          for (let d = 0; d < dirs.length; d++) {
            let nr = r + dirs[d][0], nc = col + dirs[d][1];
            while (inBounds(nr, nc)) {
              const target = idx(nr, nc);
              const tp = b[target];
              if (tp === '') {
                moves.push({ from: i, to: target, piece: p, captured: '' });
              } else {
                if (colorOf(tp) === enemy) {
                  moves.push({ from: i, to: target, piece: p, captured: tp });
                }
                break;
              }
              nr += dirs[d][0]; nc += dirs[d][1];
            }
          }
        } else if (t === 'k') {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr, nc = col + dc;
              if (!inBounds(nr, nc)) continue;
              const target = idx(nr, nc);
              const tp = b[target];
              if (tp === '' || colorOf(tp) === enemy) {
                moves.push({ from: i, to: target, piece: p, captured: tp });
              }
            }
          }
          // Castling
          if (c === 'w' && i === 60) {
            if (this.castling.K && b[61] === '' && b[62] === '' && b[63] === 'R' &&
                !this.isSquareAttacked(60, 'b') && !this.isSquareAttacked(61, 'b') && !this.isSquareAttacked(62, 'b')) {
              moves.push({ from: 60, to: 62, piece: 'K', captured: '', castle: 'K' });
            }
            if (this.castling.Q && b[59] === '' && b[58] === '' && b[57] === '' && b[56] === 'R' &&
                !this.isSquareAttacked(60, 'b') && !this.isSquareAttacked(59, 'b') && !this.isSquareAttacked(58, 'b')) {
              moves.push({ from: 60, to: 58, piece: 'K', captured: '', castle: 'Q' });
            }
          } else if (c === 'b' && i === 4) {
            if (this.castling.k && b[5] === '' && b[6] === '' && b[7] === 'r' &&
                !this.isSquareAttacked(4, 'w') && !this.isSquareAttacked(5, 'w') && !this.isSquareAttacked(6, 'w')) {
              moves.push({ from: 4, to: 6, piece: 'k', captured: '', castle: 'k' });
            }
            if (this.castling.q && b[3] === '' && b[2] === '' && b[1] === '' && b[0] === 'r' &&
                !this.isSquareAttacked(4, 'w') && !this.isSquareAttacked(3, 'w') && !this.isSquareAttacked(2, 'w')) {
              moves.push({ from: 4, to: 2, piece: 'k', captured: '', castle: 'q' });
            }
          }
        }
      }
      return moves;
    }

    legalMoves(color) {
      const c = color || this.turn;
      const pseudo = this.generatePseudoMoves(c);
      const legal = [];
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        const snap = this._applyRaw(m);
        if (!this.inCheck(c)) {
          legal.push(m);
        }
        this._revertRaw(snap);
      }
      return legal;
    }

    legalMovesFrom(sq) {
      return this.legalMoves(this.turn).filter(m => m.from === sq);
    }

    _applyRaw(m) {
      const snap = {
        move: m,
        castling: { ...this.castling },
        ep: this.ep,
        halfmove: this.halfmove,
        fullmove: this.fullmove,
        turn: this.turn,
        capturedPiece: this.board[m.to]
      };

      const b = this.board;
      b[m.from] = '';
      if (m.enPassant) {
        b[m.epCapSq] = '';
      }
      b[m.to] = m.promo ? m.promo : m.piece;

      if (m.castle === 'K') { b[63] = ''; b[61] = 'R'; }
      else if (m.castle === 'Q') { b[56] = ''; b[59] = 'R'; }
      else if (m.castle === 'k') { b[7] = ''; b[5] = 'r'; }
      else if (m.castle === 'q') { b[0] = ''; b[3] = 'r'; }

      // Update castling rights
      if (m.from === 60 || m.to === 60) { this.castling.K = false; this.castling.Q = false; }
      if (m.from === 4 || m.to === 4) { this.castling.k = false; this.castling.q = false; }
      if (m.from === 63 || m.to === 63) this.castling.K = false;
      if (m.from === 56 || m.to === 56) this.castling.Q = false;
      if (m.from === 7 || m.to === 7) this.castling.k = false;
      if (m.from === 0 || m.to === 0) this.castling.q = false;

      // Update en passant
      if (m.doublePush) {
        this.ep = (m.from + m.to) >> 1;
      } else {
        this.ep = -1;
      }

      if (typeOf(m.piece) === 'p' || m.captured !== '') {
        this.halfmove = 0;
      } else {
        this.halfmove++;
      }

      if (this.turn === 'b') this.fullmove++;
      this.turn = opposite(this.turn);
      return snap;
    }

    _revertRaw(snap) {
      const m = snap.move;
      const b = this.board;
      this.turn = snap.turn;
      this.castling = snap.castling;
      this.ep = snap.ep;
      this.halfmove = snap.halfmove;
      this.fullmove = snap.fullmove;

      b[m.from] = m.piece;
      b[m.to] = snap.capturedPiece;
      if (m.enPassant) {
        b[m.epCapSq] = m.captured;
        b[m.to] = '';
      }
      if (m.castle === 'K') { b[61] = ''; b[63] = 'R'; }
      else if (m.castle === 'Q') { b[59] = ''; b[56] = 'R'; }
      else if (m.castle === 'k') { b[5] = ''; b[7] = 'r'; }
      else if (m.castle === 'q') { b[3] = ''; b[0] = 'r'; }
    }

    toSAN(m, allLegal) {
      if (m.castle === 'K' || m.castle === 'k') {
        const snap = this._applyRaw(m);
        const chk = this.inCheck(this.turn);
        const mate = chk && this.legalMoves().length === 0;
        this._revertRaw(snap);
        return 'O-O' + (mate ? '#' : (chk ? '+' : ''));
      }
      if (m.castle === 'Q' || m.castle === 'q') {
        const snap = this._applyRaw(m);
        const chk = this.inCheck(this.turn);
        const mate = chk && this.legalMoves().length === 0;
        this._revertRaw(snap);
        return 'O-O-O' + (mate ? '#' : (chk ? '+' : ''));
      }

      const t = typeOf(m.piece);
      let san = '';
      if (t !== 'p') {
        san += t.toUpperCase();
        const legal = allLegal || this.legalMoves();
        const same = legal.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
        if (same.length > 0) {
          const sameFile = same.some(o => colOf(o.from) === colOf(m.from));
          const sameRank = same.some(o => rowOf(o.from) === rowOf(m.from));
          if (!sameFile) san += FILES[colOf(m.from)];
          else if (!sameRank) san += RANKS[rowOf(m.from)];
          else san += sqToAlg(m.from);
        }
      } else if (m.captured !== '') {
        san += FILES[colOf(m.from)];
      }

      if (m.captured !== '') san += 'x';
      san += sqToAlg(m.to);
      if (m.promo) san += '=' + m.promo.toUpperCase();

      const snap = this._applyRaw(m);
      const chk = this.inCheck(this.turn);
      const mate = chk && this.legalMoves().length === 0;
      this._revertRaw(snap);
      if (mate) san += '#';
      else if (chk) san += '+';
      return san;
    }

    makeMove(m) {
      const legal = this.legalMoves();
      const match = legal.find(o =>
        o.from === m.from && o.to === m.to &&
        (o.promo || '') === (m.promo || '')
      );
      if (!match) return null;

      const san = this.toSAN(match, legal);
      const uci = sqToAlg(match.from) + sqToAlg(match.to) + (match.promo ? match.promo.toLowerCase() : '');
      const snap = this._applyRaw(match);
      this._recordPosition();
      const givesCheck = this.inCheck(this.turn);
      const record = {
        ...snap,
        san,
        uci,
        fen: this.fen(),
        givesCheck,
        color: snap.turn
      };
      this.history.push(record);
      return record;
    }

    makeUCIMove(uci) {
      if (!uci || uci.length < 4) return null;
      const from = algToSq(uci.slice(0, 2));
      const to = algToSq(uci.slice(2, 4));
      const promoChar = uci.length >= 5 ? uci[4] : '';
      const promo = promoChar ? (this.turn === 'w' ? promoChar.toUpperCase() : promoChar.toLowerCase()) : '';
      return this.makeMove({ from, to, promo });
    }

    undo() {
      if (this.history.length === 0) return null;
      this._unrecordPosition();
      const rec = this.history.pop();
      this._revertRaw(rec);
      return rec;
    }

    isThreefold() {
      return (this.positionCounts.get(this.fenKey()) || 0) >= 3;
    }

    isInsufficientMaterial() {
      const pieces = [];
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p !== '' && typeOf(p) !== 'k') pieces.push({ p, sq: i });
      }
      if (pieces.length === 0) return true;
      if (pieces.length === 1) {
        const t = typeOf(pieces[0].p);
        return t === 'n' || t === 'b';
      }
      if (pieces.length === 2) {
        const t0 = typeOf(pieces[0].p), t1 = typeOf(pieces[1].p);
        if (t0 === 'b' && t1 === 'b') {
          const c0 = (rowOf(pieces[0].sq) + colOf(pieces[0].sq)) & 1;
          const c1 = (rowOf(pieces[1].sq) + colOf(pieces[1].sq)) & 1;
          return c0 === c1;
        }
      }
      return false;
    }

    gameStatus() {
      const legal = this.legalMoves();
      const chk = this.inCheck(this.turn);
      if (legal.length === 0) {
        if (chk) {
          return { over: true, result: this.turn === 'w' ? '0-1' : '1-0', reason: 'checkmate', winner: opposite(this.turn) };
        }
        return { over: true, result: '1/2-1/2', reason: 'stalemate', winner: null };
      }
      if (this.halfmove >= 100) {
        return { over: true, result: '1/2-1/2', reason: '50-move rule', winner: null };
      }
      if (this.isThreefold()) {
        return { over: true, result: '1/2-1/2', reason: 'repetition', winner: null };
      }
      if (this.isInsufficientMaterial()) {
        return { over: true, result: '1/2-1/2', reason: 'insufficient material', winner: null };
      }
      return { over: false, inCheck: chk };
    }

    capturedMaterial() {
      const start = { P: 8, N: 2, B: 2, R: 2, Q: 1, p: 8, n: 2, b: 2, r: 2, q: 1 };
      const cur = { P: 0, N: 0, B: 0, R: 0, Q: 0, p: 0, n: 0, b: 0, r: 0, q: 0 };
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p !== '' && cur[p] !== undefined) cur[p]++;
      }
      const whiteCaptured = []; // black pieces captured by white
      const blackCaptured = []; // white pieces captured by black
      let wMat = 0, bMat = 0;
      for (const t of ['q','r','b','n','p']) {
        const wt = t.toUpperCase();
        wMat += cur[wt] * PIECE_VALUES[t];
        bMat += cur[t] * PIECE_VALUES[t];
        for (let k = 0; k < start[t] - cur[t]; k++) whiteCaptured.push(t);
        for (let k = 0; k < start[wt] - cur[wt]; k++) blackCaptured.push(wt);
      }
      return {
        whiteCaptured,
        blackCaptured,
        diff: wMat - bMat // positive = white up
      };
    }

    uciHistory() {
      return this.history.map(h => h.uci);
    }
  }

  Chess.START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  Chess.FILES = FILES;
  Chess.RANKS = RANKS;
  Chess.PIECE_VALUES = PIECE_VALUES;
  Chess.isWhite = isWhite;
  Chess.isBlack = isBlack;
  Chess.colorOf = colorOf;
  Chess.typeOf = typeOf;
  Chess.opposite = opposite;
  Chess.idx = idx;
  Chess.rowOf = rowOf;
  Chess.colOf = colOf;
  Chess.sqToAlg = sqToAlg;
  Chess.algToSq = algToSq;

  global.Chess = Chess;
})(typeof window !== 'undefined' ? window : globalThis);
