import { C, META, CHARACTERS, buildDeck, shuffle } from './cards.js';

// ============================================================
//  Bang! game engine
// ============================================================

export class Game {
  constructor(players) {
    this.players = players.map(p => ({
      id: p.id, name: p.name, seat: 0,
      role: null, character: null,
      maxHp: 0, hp: 0,
      hand: [], inPlay: [],
      alive: true,
      isBot: !!p.isBot,
    }));
    this.deck = [];
    this.discard = [];
    this.turnIdx = 0;
    this.phase = 'draw';           // 'draw' | 'play' | 'discard'
    this.pending = [];             // stack of PendingItem
    this.bangsPlayed = 0;
    this.log = [];
    this.ended = false;
    this.winner = null;            // 'sheriff' | 'outlaws' | 'renegade'
    this.lastPlay = null;          // {by, card, target?, label} - persists until next play
    this.lastReveal = null;        // {by, card, label} - transient (Black Jack, Draw! flips)
    this.setup();
  }

  // ------------------------- setup -------------------------
  setup() {
    const n = this.players.length;
    let roles;
    switch (n) {
      case 4: roles = ['sheriff','renegade','outlaw','outlaw']; break;
      case 5: roles = ['sheriff','deputy','renegade','outlaw','outlaw']; break;
      case 6: roles = ['sheriff','deputy','renegade','outlaw','outlaw','outlaw']; break;
      case 7: roles = ['sheriff','deputy','deputy','renegade','outlaw','outlaw','outlaw']; break;
      default: throw new Error('4-7 players required');
    }
    // shuffle seat order
    this.players = shuffle(this.players).map((p, i) => ({ ...p, seat: i }));
    // shuffle roles, then put sheriff at seat 0
    roles = shuffle(roles);
    const sIdx = roles.indexOf('sheriff');
    [roles[0], roles[sIdx]] = [roles[sIdx], roles[0]];
    this.players.forEach((p, i) => p.role = roles[i]);

    // characters
    const chars = shuffle(CHARACTERS).slice(0, n);
    this.players.forEach((p, i) => {
      p.character = chars[i];
      p.maxHp = chars[i].hp + (p.role === 'sheriff' ? 1 : 0);
      p.hp = p.maxHp;
    });

    // deck + opening hand (= maxHp)
    this.deck = buildDeck();
    this.players.forEach(p => {
      for (let i = 0; i < p.maxHp; i++) p.hand.push(this.drawFromDeck());
    });

    this.log.push(`게임 시작! 보안관은 ${this.players[0].name}.`);
    this.beginTurn();
  }

  // ------------------------- helpers -----------------------
  getPlayer(id)    { return this.players.find(p => p.id === id); }
  alivePlayers()   { return this.players.filter(p => p.alive); }
  currentPlayer()  { return this.players[this.turnIdx]; }

  drawFromDeck() {
    if (this.deck.length === 0) {
      if (this.discard.length === 0) return null;
      this.deck = shuffle(this.discard);
      this.discard = [];
      this.log.push('덱 소진 → 버린 더미 재셔플');
    }
    return this.deck.shift();
  }

  // "Draw!" effect: flip one card into discard, return it.
  // Lucky Duke flips 2, picks the preferred outcome.
  flipDraw(player, predicate, label) {
    if (player.character.id === 'lucky_duke') {
      const a = this.drawFromDeck(); const b = this.drawFromDeck();
      if (!a) return null;
      if (!b) { this.discard.push(a); this.lastReveal = { by: player.id, card: a, label: `${label || 'Draw!'}` }; return a; }
      const pickA = predicate ? predicate(a) : true;
      const pick = pickA ? a : b;
      const other = pickA ? b : a;
      this.discard.push(other);
      this.discard.push(pick);
      this.lastReveal = { by: player.id, card: pick, label: `${label || 'Draw!'} (러키 듀크 2택)`, extraCard: other };
      this.log.push(`${player.name} 러키 듀크: ${a.rank}${suitChar(a.suit)} / ${b.rank}${suitChar(b.suit)} → ${pick.rank}${suitChar(pick.suit)} 채택`);
      return pick;
    }
    const c = this.drawFromDeck();
    if (!c) return null;
    this.discard.push(c);
    this.lastReveal = { by: player.id, card: c, label: label || 'Draw!' };
    return c;
  }

  // ------------------------ distance -----------------------
  distance(from, to) {
    const alive = this.alivePlayers().sort((a,b) => a.seat - b.seat);
    const fi = alive.indexOf(from), ti = alive.indexOf(to);
    if (fi < 0 || ti < 0) return 999;
    const n = alive.length;
    let d = Math.min(Math.abs(fi - ti), n - Math.abs(fi - ti));
    // Mustang / Paul Regret: target is seen +1 further
    if (this.hasInPlay(to, 'mustang') || to.character.id === 'paul_regret') d += 1;
    // Scope / Rose Doolan: source sees others -1 closer
    if (this.hasInPlay(from, 'scope') || from.character.id === 'rose_doolan') d -= 1;
    return Math.max(1, d);
  }

  weaponRange(p) {
    const w = p.inPlay.find(c => META[c.type].slot === 'weapon');
    return w ? META[w.type].range : 1; // Colt .45 default
  }

  hasInPlay(p, slot) { return p.inPlay.some(c => META[c.type].slot === slot); }
  getInPlay(p, slot) { return p.inPlay.find(c => META[c.type].slot === slot); }

  // ------------------------ turn flow ----------------------
  beginTurn() {
    const p = this.currentPlayer();
    if (!p.alive) { this.advanceTurn(); return; }
    this.bangsPlayed = 0;

    // Queue turn-start Draw! checks (player clicks deck to resolve each)
    if (this.getInPlay(p, 'dynamite')) {
      this.pending.push({ type: 'draw_check', subtype: 'dynamite', responder: p.id, label: '다이너마이트 ♠2-9?' });
    }
    if (this.getInPlay(p, 'jail')) {
      this.pending.push({ type: 'draw_check', subtype: 'jail', responder: p.id, label: '감옥 ♥?' });
    }
    if (this.pending.length === 0) {
      this.phase = 'draw';
    } else {
      this.phase = 'turn_start';
    }
  }

  // Continue after a turn-start draw_check resolves
  continueTurnStart() {
    if (this.ended) return;
    if (!this.currentPlayer().alive) { this.advanceTurn(); return; }
    if (this._skipThisTurn) {
      this._skipThisTurn = false;
      this.advanceTurn();
      return;
    }
    if (this.pending.length === 0) this.phase = 'draw';
  }

  advanceTurn() {
    if (this.ended) return;
    // discard pending (shouldn't exist here but safety)
    this.pending = [];
    // find next alive
    let i = this.turnIdx;
    for (let k = 0; k < this.players.length; k++) {
      i = (i + 1) % this.players.length;
      if (this.players[i].alive) { this.turnIdx = i; this.beginTurn(); return; }
    }
    this.endGame('draw');
  }

  nextAlive(from, step = 1) {
    const alive = this.alivePlayers().sort((a,b) => a.seat - b.seat);
    const i = alive.indexOf(from);
    return alive[(i + step) % alive.length];
  }

  // ------------------------ actions ------------------------
  // Main dispatcher called by server on client actions.
  action(playerId, act) {
    if (this.ended) throw new Error('게임 종료됨');
    const p = this.getPlayer(playerId);
    if (!p || !p.alive) throw new Error('플레이어 없음/사망');

    if (this.pending.length > 0) {
      this.respondPending(p, act);
    } else {
      if (p !== this.currentPlayer()) throw new Error('지금 당신 턴 아님');
      if (act.type === 'draw')          this.actDraw(p, act);
      else if (act.type === 'play')     this.actPlay(p, act);
      else if (act.type === 'discard')  this.actDiscard(p, act);
      else if (act.type === 'end_turn') this.actEndTurn(p);
      else if (act.type === 'sid_heal') this.actSidHeal(p, act);
      else throw new Error('알 수 없는 액션');
    }

    // If the active player died (e.g., duel), auto-advance once pending clears.
    if (!this.ended && this.pending.length === 0 && !this.currentPlayer().alive) {
      this.advanceTurn();
    }
  }

  // ---- Phase 1: Draw ----
  actDraw(p, act) {
    if (this.phase !== 'draw') throw new Error('지금 드로우 페이즈 아님');

    // Kit Carlson: look 3 pick 2
    if (p.character.id === 'kit_carlson' && !act.chosen) {
      const look = [this.drawFromDeck(), this.drawFromDeck(), this.drawFromDeck()].filter(Boolean);
      this.pending.push({
        type: 'kit_carlson_pick',
        responder: p.id,
        cards: look,
      });
      return;
    }
    if (p.character.id === 'kit_carlson' && act.chosen) {
      // handled in respondPending
      return;
    }

    // Jesse Jones: first card from someone's hand
    if (p.character.id === 'jesse_jones' && act.jesseTarget) {
      const t = this.getPlayer(act.jesseTarget);
      if (!t || t === p || !t.alive || t.hand.length === 0) throw new Error('잘못된 대상');
      const idx = Math.floor(Math.random() * t.hand.length);
      const c = t.hand.splice(idx, 1)[0];
      p.hand.push(c);
      this.log.push(`${p.name} (제시 존스) ${t.name} 손에서 1장 훔침`);
      p.hand.push(this.drawFromDeck());
      this.afterDraw(p, 1);
      this.phase = 'play';
      return;
    }

    // Pedro Ramirez: first card from discard top
    if (p.character.id === 'pedro_ramirez' && act.pedroDiscard && this.discard.length > 0) {
      p.hand.push(this.discard.pop());
      this.log.push(`${p.name} (페드로) 버린 더미에서 1장`);
      p.hand.push(this.drawFromDeck());
      this.afterDraw(p, 1);
      this.phase = 'play';
      return;
    }

    // Default: draw 2
    const c1 = this.drawFromDeck();
    const c2 = this.drawFromDeck();
    if (c1) p.hand.push(c1);
    if (c2) p.hand.push(c2);
    // Black Jack: optional reveal of 2nd card. He sees it and decides.
    //   Reveal ♥/♦ → +1 bonus draw. Reveal ♣/♠ → no bonus, but info leaked.
    //   Skip → no bonus, no info.
    if (p.character.id === 'black_jack' && c2) {
      this.pending.push({ type: 'black_jack_choice', responder: p.id, secondCard: c2 });
      this.afterDraw(p, 2);
      return; // phase stays 'draw' until choice is made; pending blocks other actions
    }
    this.afterDraw(p, 2);
    this.phase = 'play';
  }

  afterDraw(p, n) {
    this.log.push(`${p.name} 드로우 ${n}장`);
  }

  // ---- Phase 2: Play card ----
  actPlay(p, act) {
    if (this.phase !== 'play') throw new Error('지금 플레이 페이즈 아님');
    const idx = p.hand.findIndex(c => c.id === act.cardId);
    if (idx < 0) throw new Error('손에 그 카드 없음');
    const card = p.hand[idx];
    const meta = META[card.type];
    const targetId = act.target || null;

    // Calamity Janet: Bang <-> Missed treatment
    let effectiveType = card.type;
    if (p.character.id === 'calamity_janet') {
      if (act.asMissed && card.type === C.BANG) effectiveType = C.MISSED;
      if (act.asBang && card.type === C.MISSED) effectiveType = C.BANG;
    }
    if (meta.reactive && effectiveType !== C.BANG) throw new Error('지금 반응 카드 낼 수 없음');

    // blue (equipment)
    if (meta.kind === 'blue') {
      p.hand.splice(idx, 1);
      this.lastPlay = { by: p.id, card, target: targetId || null, label: META[card.type].ko + ' 장착' };
      this.equipBlue(p, card, targetId);
      this.onSuzyCheck(p);
      return;
    }

    // brown card effects
    p.hand.splice(idx, 1);
    const effLabel = META[effectiveType] ? META[effectiveType].ko : META[card.type].ko;
    this.lastPlay = { by: p.id, card, target: targetId || null, label: effLabel };

    switch (effectiveType) {
      case C.BANG:          this.playBang(p, card, targetId); break;
      case C.BEER:          this.playBeer(p, card); break;
      case C.STAGECOACH:    this.playDraws(p, card, 2, '역마차'); break;
      case C.WELLS_FARGO:   this.playDraws(p, card, 3, '웰스파고'); break;
      case C.SALOON:        this.playSaloon(p, card); break;
      case C.PANIC:         this.playPanic(p, card, targetId, act.cardTarget); break;
      case C.CAT_BALOU:     this.playCatBalou(p, card, targetId, act.cardTarget); break;
      case C.GENERAL_STORE: this.playGeneralStore(p, card); break;
      case C.INDIANS:       this.playIndians(p, card); break;
      case C.GATLING:       this.playGatling(p, card); break;
      case C.DUEL:          this.playDuel(p, card, targetId); break;
      case C.MISSED:        throw new Error('Missed! 는 혼자 낼 수 없음');
      default: throw new Error('이 카드 효과 미구현: ' + effectiveType);
    }
    this.onSuzyCheck(p);
  }

  // ---- equip blue card ----
  equipBlue(p, card, targetId) {
    const slot = META[card.type].slot;
    if (slot === 'weapon') {
      const cur = p.inPlay.find(c => META[c.type].slot === 'weapon');
      if (cur) { this.discard.push(cur); p.inPlay = p.inPlay.filter(c => c !== cur); }
      p.inPlay.push(card);
      this.log.push(`${p.name} ${META[card.type].ko} 장착`);
      return;
    }
    if (slot === 'jail') {
      const t = this.getPlayer(targetId);
      if (!t || !t.alive || t === p || t.role === 'sheriff') throw new Error('감옥 대상 불가');
      if (this.hasInPlay(t, 'jail')) throw new Error('이미 감옥에 걸림');
      t.inPlay.push(card);
      this.log.push(`${p.name} 감옥을 ${t.name} 에게 걸음`);
      return;
    }
    // barrel/scope/mustang/dynamite: one of each in self
    if (p.inPlay.some(c => META[c.type].slot === slot)) throw new Error('같은 장비 이미 장착');
    p.inPlay.push(card);
    this.log.push(`${p.name} ${META[card.type].ko} 장착`);
  }

  // ---- Bang! ----
  playBang(p, card, targetId) {
    const t = this.getPlayer(targetId);
    if (!t || !t.alive || t === p) throw new Error('잘못된 대상');
    if (this.distance(p, t) > this.weaponRange(p)) throw new Error('사거리 밖');
    const weap = this.getInPlay(p, 'weapon');
    const unlimited = (weap && META[weap.type].unlimited) || p.character.id === 'willy_the_kid';
    if (this.bangsPlayed >= 1 && !unlimited) {
      throw new Error('턴당 Bang! 1회 제한');
    }
    this.bangsPlayed++;
    this.discard.push(card);
    this.log.push(`${p.name} → ${t.name} Bang!`);

    const needed = p.character.id === 'slab_the_killer' ? 2 : 1;
    this.pending.push({
      type: 'bang_reaction',
      source: p.id, responder: t.id,
      missedNeeded: needed, missedGot: 0,
      barrelUsed: false, // regular barrel card
      jourdonnaisUsed: false,
    });
  }

  // ---- Beer ----
  playBeer(p, card) {
    if (this.alivePlayers().length <= 2) throw new Error('2명 남으면 맥주 효과 없음');
    if (p.hp >= p.maxHp) throw new Error('HP 가 이미 최대');
    this.discard.push(card);
    p.hp++;
    this.log.push(`${p.name} 맥주, HP ${p.hp}/${p.maxHp}`);
  }

  playDraws(p, card, n, label) {
    this.discard.push(card);
    for (let i = 0; i < n; i++) {
      const c = this.drawFromDeck();
      if (c) p.hand.push(c);
    }
    this.log.push(`${p.name} ${label} → ${n}장 드로우`);
  }

  playSaloon(p, card) {
    this.discard.push(card);
    let s = '';
    for (const a of this.alivePlayers()) {
      if (a.hp < a.maxHp) { a.hp++; s += `${a.name}+1 `; }
    }
    this.log.push(`${p.name} 살롱: ${s}`);
  }

  // ---- Panic! (steal, range 1) ----
  playPanic(p, card, targetId, cardTargetId) {
    const t = this.getPlayer(targetId);
    if (!t || !t.alive || t === p) throw new Error('잘못된 대상');
    if (this.distance(p, t) > 1) throw new Error('공포!는 거리 1 전용');
    this.discard.push(card);
    this.stealFrom(p, t, cardTargetId, '공포!');
  }

  // ---- Cat Balou (force discard, any range) ----
  playCatBalou(p, card, targetId, cardTargetId) {
    const t = this.getPlayer(targetId);
    if (!t || !t.alive || t === p) throw new Error('잘못된 대상');
    this.discard.push(card);
    this.discardFrom(p, t, cardTargetId, '캣 벨루');
  }

  stealFrom(p, t, cardTargetId, label) {
    if (cardTargetId) {
      // specific in-play card, or 'hand' meaning random hand card
      if (cardTargetId === 'hand') {
        if (t.hand.length === 0) throw new Error('손패 없음');
        const idx = Math.floor(Math.random() * t.hand.length);
        const stolen = t.hand.splice(idx, 1)[0];
        p.hand.push(stolen);
        this.log.push(`${p.name} ${label} → ${t.name} 손에서 1장 뺏음`);
      } else {
        const i = t.inPlay.findIndex(c => c.id === cardTargetId);
        if (i < 0) throw new Error('그 카드 없음');
        const stolen = t.inPlay.splice(i, 1)[0];
        p.hand.push(stolen);
        this.log.push(`${p.name} ${label} → ${t.name} ${META[stolen.type].ko} 뺏음`);
      }
    }
    this.onSuzyCheck(t);
  }

  discardFrom(p, t, cardTargetId, label) {
    if (cardTargetId === 'hand') {
      if (t.hand.length === 0) throw new Error('손패 없음');
      const idx = Math.floor(Math.random() * t.hand.length);
      const d = t.hand.splice(idx, 1)[0];
      this.discard.push(d);
      this.log.push(`${p.name} ${label} → ${t.name} 손 1장 버림`);
    } else {
      const i = t.inPlay.findIndex(c => c.id === cardTargetId);
      if (i < 0) throw new Error('그 카드 없음');
      const d = t.inPlay.splice(i, 1)[0];
      this.discard.push(d);
      this.log.push(`${p.name} ${label} → ${t.name} ${META[d.type].ko} 버림`);
    }
    this.onSuzyCheck(t);
  }

  // ---- General Store ----
  playGeneralStore(p, card) {
    this.discard.push(card);
    const alive = this.alivePlayers();
    // reveal cards, order starting with current player going clockwise (by seat)
    const sorted = alive.slice().sort((a,b) => a.seat - b.seat);
    const startI = sorted.indexOf(p);
    const pickOrder = [];
    for (let i = 0; i < sorted.length; i++) pickOrder.push(sorted[(startI + i) % sorted.length].id);
    const faceUp = [];
    for (let i = 0; i < alive.length; i++) {
      const c = this.drawFromDeck();
      if (c) faceUp.push(c);
    }
    this.pending.push({
      type: 'general_store',
      responder: pickOrder[0],
      pickOrder, pickedIdx: 0,
      cards: faceUp,
    });
    this.log.push(`${p.name} 잡화점 발동: ${faceUp.length}장 공개`);
  }

  // ---- Indians ----
  playIndians(p, card) {
    this.discard.push(card);
    this.log.push(`${p.name} 인디언 습격!`);
    const others = this.alivePlayers().filter(x => x !== p);
    // queue pending for each, in clockwise seating from p
    const sorted = others.sort((a,b) => {
      const aa = (a.seat - p.seat + this.players.length) % this.players.length;
      const bb = (b.seat - p.seat + this.players.length) % this.players.length;
      return aa - bb;
    });
    for (const o of sorted) {
      this.pending.push({ type: 'indians_reaction', source: p.id, responder: o.id });
    }
  }

  // ---- Gatling ----
  playGatling(p, card) {
    this.discard.push(card);
    this.log.push(`${p.name} 개틀링!`);
    const others = this.alivePlayers().filter(x => x !== p);
    const sorted = others.sort((a,b) => {
      const aa = (a.seat - p.seat + this.players.length) % this.players.length;
      const bb = (b.seat - p.seat + this.players.length) % this.players.length;
      return aa - bb;
    });
    for (const o of sorted) {
      this.pending.push({
        type: 'gatling_reaction',
        source: p.id, responder: o.id,
        barrelUsed: false, jourdonnaisUsed: false,
      });
    }
  }

  // ---- Duel ----
  playDuel(p, card, targetId) {
    const t = this.getPlayer(targetId);
    if (!t || !t.alive || t === p) throw new Error('잘못된 대상');
    this.discard.push(card);
    this.log.push(`${p.name} → ${t.name} 결투 신청`);
    this.pending.push({
      type: 'duel_reaction',
      source: p.id,          // who started it (loser takes damage from source)
      activeShooter: p.id,   // who demanded bang
      responder: t.id,       // who must now play Bang!
    });
  }

  // ---- Discard phase ----
  actDiscard(p, act) {
    if (this.phase !== 'discard') throw new Error('지금 버리기 페이즈 아님');
    const idx = p.hand.findIndex(c => c.id === act.cardId);
    if (idx < 0) throw new Error('손에 그 카드 없음');
    this.discard.push(p.hand.splice(idx, 1)[0]);
    this.log.push(`${p.name} 손패 1장 버림`);
  }

  actEndTurn(p) {
    if (this.phase === 'draw') throw new Error('아직 드로우 안 함');
    if (this.phase === 'play') {
      if (p.hand.length > p.hp) { this.phase = 'discard'; return; }
      this.advanceTurn();
      return;
    }
    if (this.phase === 'discard') {
      if (p.hand.length > p.hp) throw new Error(`아직 ${p.hand.length - p.hp}장 더 버려야 함`);
      this.advanceTurn();
    }
  }

  // Sid Ketchum: discard 2 cards to heal 1
  actSidHeal(p, act) {
    if (p.character.id !== 'sid_ketchum') throw new Error('이 능력 없음');
    if (p.hp >= p.maxHp) throw new Error('HP 가 이미 최대');
    if (!act.card1 || !act.card2 || act.card1 === act.card2) throw new Error('카드 2장 필요');
    const i1 = p.hand.findIndex(c => c.id === act.card1);
    const i2 = p.hand.findIndex(c => c.id === act.card2);
    if (i1 < 0 || i2 < 0) throw new Error('손에 없음');
    // discard both
    const high = Math.max(i1, i2), low = Math.min(i1, i2);
    this.discard.push(p.hand.splice(high, 1)[0]);
    this.discard.push(p.hand.splice(low, 1)[0]);
    p.hp++;
    this.log.push(`${p.name} (시드) 2장 버리고 HP+1 → ${p.hp}/${p.maxHp}`);
    this.onSuzyCheck(p);
  }

  // ------------------------ pending ------------------------
  respondPending(p, act) {
    const top = this.pending[0];
    if (!top) throw new Error('응답할 pending 없음');
    if (top.responder !== p.id) throw new Error('지금 당신 응답 아님');

    if (top.type === 'bang_reaction')        return this.respBang(p, top, act);
    if (top.type === 'gatling_reaction')     return this.respGatling(p, top, act);
    if (top.type === 'indians_reaction')     return this.respIndians(p, top, act);
    if (top.type === 'duel_reaction')        return this.respDuel(p, top, act);
    if (top.type === 'general_store')        return this.respGeneralStore(p, top, act);
    if (top.type === 'kit_carlson_pick')     return this.respKitCarlson(p, top, act);
    if (top.type === 'black_jack_choice')    return this.respBlackJack(p, top, act);
    if (top.type === 'draw_check')           return this.respDrawCheck(p, top, act);
    throw new Error('알 수 없는 pending 응답');
  }

  // Draw! check (player clicks deck to flip, Lucky Duke flips 2 and picks)
  respDrawCheck(p, item, act) {
    const isLucky = p.character.id === 'lucky_duke';

    if (act.type === 'click_draw') {
      if (item.resolved) throw new Error('이미 뽑기 완료');
      if (isLucky && !item.flips) {
        // First click: flip 2
        const a = this.drawFromDeck(); const b = this.drawFromDeck();
        if (a) this.discard.push(a);
        if (b) this.discard.push(b);
        item.flips = [a, b].filter(Boolean);
        this.lastReveal = { by: p.id, card: a, label: `${item.label} (러키 듀크 2택)`, extraCard: b };
        this.log.push(`${p.name} (러키) 2장: ${a.rank}${suitChar(a.suit)} / ${b.rank}${suitChar(b.suit)}`);
        return; // wait for pick
      }
      // Normal: single flip
      const flip = this.drawFromDeck();
      if (!flip) return;
      this.discard.push(flip);
      item.flips = [flip];
      item.resolved = true;
      this.lastReveal = { by: p.id, card: flip, label: item.label };
      this.log.push(`${p.name} 뽑기 (${item.label}): ${flip.rank}${suitChar(flip.suit)}`);
      this._resolveDrawCheck(p, item, flip);
      return;
    }

    if (act.type === 'lucky_duke_pick') {
      if (!item.flips || item.flips.length < 1) throw new Error('뽑기 먼저');
      if (item.resolved) throw new Error('이미 선택 완료');
      const picked = item.flips.find(c => c.id === act.cardId);
      if (!picked) throw new Error('카드 없음');
      item.resolved = true;
      this.lastReveal = { by: p.id, card: picked, label: `${item.label} 선택` };
      this.log.push(`${p.name} (러키) ${picked.rank}${suitChar(picked.suit)} 채택`);
      this._resolveDrawCheck(p, item, picked);
      return;
    }

    throw new Error('덱 클릭 필요');
  }

  _resolveDrawCheck(p, item, flip) {
    const sub = item.subtype;

    if (sub === 'dynamite') {
      // Shift the pending BEFORE any damage call (damage → onDeath may filter pending)
      this.pending.shift();
      const dyn = this.getInPlay(p, 'dynamite');
      if (dyn) {
        p.inPlay = p.inPlay.filter(c => c !== dyn);
        const explodes = flip.suit === 'spades' && rankVal(flip.rank) >= 2 && rankVal(flip.rank) <= 9;
        if (explodes) {
          this.discard.push(dyn);
          this.log.push(`${p.name} 다이너마이트 폭발! 3 피해`);
          this.damage(p, 3, null);
        } else {
          const next = this.nextAlive(p, 1);
          next.inPlay.push(dyn);
          this.log.push(`${p.name} 다이너마이트를 ${next.name} 에게 전달`);
        }
      }
      this.continueTurnStart();
      return;
    }

    if (sub === 'jail') {
      this.pending.shift();
      const jail = this.getInPlay(p, 'jail');
      if (jail) {
        p.inPlay = p.inPlay.filter(c => c !== jail);
        this.discard.push(jail);
        if (flip.suit === 'hearts') {
          this.log.push(`${p.name} 감옥 탈출`);
        } else {
          this.log.push(`${p.name} 감옥에 갇혀 턴 스킵`);
          this._skipThisTurn = true;
        }
      }
      this.continueTurnStart();
      return;
    }

    if (sub === 'barrel_bang' || sub === 'barrel_gatling') {
      // find the outer bang/gatling pending (should be right below this one)
      const outer = this.pending[1];
      // Track per-flip for this barrel session
      item.flipCount = (item.flipCount || 0) + 1;
      if (flip.suit === 'hearts') item.gotHeart = true;

      const needMore = item.flipsAllowed > item.flipCount;
      if (needMore) {
        // Prep for another click
        item.resolved = false;
        item.flips = null;
        return;
      }
      // Done with flips
      this.pending.shift(); // remove draw_check
      if (outer && (outer.type === 'bang_reaction' || outer.type === 'gatling_reaction')) {
        if (item.gotHeart) {
          outer.missedGot = (outer.missedGot || 0) + 1;
          if (outer.missedGot >= outer.missedNeeded) {
            this.log.push(`${p.name} ${outer.type === 'bang_reaction' ? 'Bang!' : '개틀링'} 회피`);
            this.pending.shift(); // remove outer too
          }
        }
      }
      return;
    }
  }

  respBlackJack(p, item, act) {
    if (act.type === 'bj_reveal') {
      this.lastReveal = { by: p.id, card: item.secondCard, label: '블랙잭 2번째 카드 (공개)' };
      const red = item.secondCard.suit === 'hearts' || item.secondCard.suit === 'diamonds';
      if (red) {
        this.log.push(`${p.name} (블랙잭) 2번째 ${item.secondCard.rank}${suitChar(item.secondCard.suit)} ♥/♦ → +1 추가 드로우`);
        const extra = this.drawFromDeck();
        if (extra) p.hand.push(extra);
      } else {
        this.log.push(`${p.name} (블랙잭) 2번째 ${item.secondCard.rank}${suitChar(item.secondCard.suit)} ♣/♠ → 보너스 없음 (정보만 노출)`);
      }
      this.pending.shift();
      this.phase = 'play';
      return;
    }
    if (act.type === 'bj_skip') {
      this.log.push(`${p.name} (블랙잭) 2번째 카드 비공개`);
      this.pending.shift();
      this.phase = 'play';
      return;
    }
    throw new Error('응답 타입 오류');
  }

  // Bang! ← Missed!
  respBang(p, item, act) {
    if (act.type === 'barrel_flip') {
      if (item.barrelUsed) throw new Error('이미 배럴 사용');
      const hasBarrelCard = this.hasInPlay(p, 'barrel');
      const isJourdonnais = p.character.id === 'jourdonnais';
      if (!hasBarrelCard && !isJourdonnais) throw new Error('배럴 없음');
      item.barrelUsed = true;
      const flipsAllowed = (isJourdonnais && hasBarrelCard) ? 2 : 1;
      // Push draw_check sub-pending (resolves before the outer bang_reaction)
      this.pending.unshift({
        type: 'draw_check',
        subtype: 'barrel_bang',
        responder: p.id,
        label: flipsAllowed === 2 ? '배럴 ♥? (주르도네 ×2)' : '배럴 ♥?',
        flipsAllowed,
        flipCount: 0,
        gotHeart: false,
      });
      return;
    }
    if (act.type === 'play_missed') {
      const i = p.hand.findIndex(c => c.id === act.cardId);
      if (i < 0) throw new Error('카드 없음');
      const c = p.hand[i];
      let ok = c.type === C.MISSED;
      if (p.character.id === 'calamity_janet' && c.type === C.BANG) ok = true;
      if (!ok) throw new Error('Missed! 아님');
      p.hand.splice(i, 1);
      this.discard.push(c);
      this.lastPlay = { by: p.id, card: c, label: 'Missed!' };
      item.missedGot++;
      this.log.push(`${p.name} Missed! (${item.missedGot}/${item.missedNeeded})`);
      this.onSuzyCheck(p);
      if (item.missedGot >= item.missedNeeded) {
        this.pending.shift();
      }
      return;
    }
    if (act.type === 'take_hit') {
      this.pending.shift();
      const src = this.getPlayer(item.source);
      this.log.push(`${p.name} Bang! 맞음`);
      this.damage(p, 1, src);
      return;
    }
    throw new Error('응답 타입 오류');
  }

  // Gatling reaction: play Missed! or lose 1 HP
  respGatling(p, item, act) {
    if (act.type === 'barrel_flip') {
      if (item.barrelUsed) throw new Error('이미 배럴 사용');
      const hasBarrelCard = this.hasInPlay(p, 'barrel');
      const isJourdonnais = p.character.id === 'jourdonnais';
      if (!hasBarrelCard && !isJourdonnais) throw new Error('배럴 없음');
      item.barrelUsed = true;
      const flipsAllowed = (isJourdonnais && hasBarrelCard) ? 2 : 1;
      this.pending.unshift({
        type: 'draw_check',
        subtype: 'barrel_gatling',
        responder: p.id,
        label: flipsAllowed === 2 ? '배럴 ♥? (주르도네 ×2)' : '배럴 ♥?',
        flipsAllowed,
        flipCount: 0,
        gotHeart: false,
      });
      return;
    }
    if (act.type === 'play_missed') {
      const i = p.hand.findIndex(c => c.id === act.cardId);
      if (i < 0) throw new Error('카드 없음');
      const c = p.hand[i];
      let ok = c.type === C.MISSED;
      if (p.character.id === 'calamity_janet' && c.type === C.BANG) ok = true;
      if (!ok) throw new Error('Missed! 아님');
      p.hand.splice(i, 1);
      this.discard.push(c);
      this.lastPlay = { by: p.id, card: c, label: 'Missed!' };
      this.onSuzyCheck(p);
      this.log.push(`${p.name} 개틀링 회피`);
      this.pending.shift();
      return;
    }
    if (act.type === 'take_hit') {
      this.pending.shift();
      const src = this.getPlayer(item.source);
      this.damage(p, 1, src);
      return;
    }
    throw new Error('응답 타입 오류');
  }

  // Indians reaction: play Bang! or lose 1 HP
  respIndians(p, item, act) {
    if (act.type === 'play_bang') {
      const i = p.hand.findIndex(c => c.id === act.cardId);
      if (i < 0) throw new Error('카드 없음');
      const c = p.hand[i];
      let ok = c.type === C.BANG;
      if (p.character.id === 'calamity_janet' && c.type === C.MISSED) ok = true;
      if (!ok) throw new Error('Bang! 아님');
      p.hand.splice(i, 1);
      this.discard.push(c);
      this.lastPlay = { by: p.id, card: c, label: 'Bang!' };
      this.onSuzyCheck(p);
      this.log.push(`${p.name} 인디언 저항 Bang!`);
      this.pending.shift();
      return;
    }
    if (act.type === 'take_hit') {
      this.pending.shift();
      const src = this.getPlayer(item.source);
      this.damage(p, 1, src);
      return;
    }
    throw new Error('응답 타입 오류');
  }

  // Duel reaction: play Bang! to pass the turn back, or lose 1 HP
  respDuel(p, item, act) {
    if (act.type === 'play_bang') {
      const i = p.hand.findIndex(c => c.id === act.cardId);
      if (i < 0) throw new Error('카드 없음');
      const c = p.hand[i];
      let ok = c.type === C.BANG;
      if (p.character.id === 'calamity_janet' && c.type === C.MISSED) ok = true;
      if (!ok) throw new Error('Bang! 아님');
      p.hand.splice(i, 1);
      this.discard.push(c);
      this.lastPlay = { by: p.id, card: c, label: 'Bang! (결투)' };
      this.onSuzyCheck(p);
      this.log.push(`${p.name} 결투 반격 Bang!`);
      // swap active shooter
      const otherId = item.activeShooter;
      item.activeShooter = p.id;
      item.responder = otherId;
      return;
    }
    if (act.type === 'take_hit') {
      this.pending.shift();
      // damage comes from the one who banged last (activeShooter)
      const src = this.getPlayer(item.activeShooter);
      this.log.push(`${p.name} 결투 패배`);
      this.damage(p, 1, src);
      return;
    }
    throw new Error('응답 타입 오류');
  }

  // General Store: pick a card
  respGeneralStore(p, item, act) {
    if (act.type !== 'pick_card') throw new Error('잘못된 응답');
    const i = item.cards.findIndex(c => c.id === act.cardId);
    if (i < 0) throw new Error('그 카드 없음');
    const [chosen] = item.cards.splice(i, 1);
    p.hand.push(chosen);
    this.log.push(`${p.name} 잡화점에서 ${META[chosen.type].ko} 선택`);
    item.pickedIdx++;
    if (item.pickedIdx >= item.pickOrder.length) {
      this.pending.shift();
    } else {
      item.responder = item.pickOrder[item.pickedIdx];
    }
  }

  // Kit Carlson: pick 2 of 3
  respKitCarlson(p, item, act) {
    if (act.type !== 'pick_cards') throw new Error('잘못된 응답');
    if (!Array.isArray(act.cardIds) || act.cardIds.length !== 2) throw new Error('2장 선택');
    const picked = [];
    for (const id of act.cardIds) {
      const i = item.cards.findIndex(c => c.id === id);
      if (i < 0) throw new Error('그 카드 없음');
      picked.push(item.cards.splice(i, 1)[0]);
    }
    p.hand.push(...picked);
    // remaining goes back to top of deck
    for (const c of item.cards) this.deck.unshift(c);
    this.log.push(`${p.name} (키트) 3장 중 2장 선택`);
    this.pending.shift();
    this.phase = 'play';
  }

  // ---- damage / death ----
  damage(target, amount, source) {
    target.hp -= amount;
    if (target.hp > 0) {
      // Bart Cassidy
      if (target.character.id === 'bart_cassidy') {
        for (let i = 0; i < amount; i++) {
          const c = this.drawFromDeck();
          if (c) target.hand.push(c);
        }
        this.log.push(`${target.name} (바트) 피해 ${amount}장 드로우`);
      }
      // El Gringo
      if (target.character.id === 'el_gringo' && source && source.hand.length > 0) {
        const idx = Math.floor(Math.random() * source.hand.length);
        const stolen = source.hand.splice(idx, 1)[0];
        target.hand.push(stolen);
        this.log.push(`${target.name} (엘 그링고) ${source.name} 손에서 1장 뺏음`);
      }
      return;
    }
    // Dying: give chance to save with Beer (only if 3+ alive)
    // auto-play beers from hand; each heals +1 HP
    if (this.alivePlayers().length >= 3) {
      while (target.hp <= 0) {
        const beerIdx = target.hand.findIndex(c => c.type === C.BEER);
        if (beerIdx < 0) break;
        this.discard.push(target.hand.splice(beerIdx, 1)[0]);
        target.hp += 1;
        this.log.push(`${target.name} 맥주 사용 → HP ${target.hp}`);
      }
    }
    if (target.hp <= 0) this.onDeath(target, source);
  }

  onDeath(dead, killer) {
    dead.alive = false;
    this.log.push(`${dead.name} 사망 — 역할: ${roleKo(dead.role)}`);
    // Sheriff kills Deputy penalty
    if (killer && killer.role === 'sheriff' && dead.role === 'deputy') {
      this.log.push(`${killer.name} 부관 오사 — 보유 카드 전부 폐기`);
      for (const c of killer.hand) this.discard.push(c);
      for (const c of killer.inPlay) this.discard.push(c);
      killer.hand = [];
      killer.inPlay = [];
    }
    // Vulture Sam
    const sam = this.alivePlayers().find(x => x.character.id === 'vulture_sam' && x !== dead);
    if (sam) {
      sam.hand.push(...dead.hand);
      sam.hand.push(...dead.inPlay);
      this.log.push(`${sam.name} (벌처) 사망자 카드 전부 흡수`);
    } else {
      for (const c of dead.hand) this.discard.push(c);
      for (const c of dead.inPlay) this.discard.push(c);
    }
    dead.hand = [];
    dead.inPlay = [];

    // Bounty: outlaw killed by non-outlaw → killer draws 3
    if (dead.role === 'outlaw' && killer && killer.alive) {
      for (let i = 0; i < 3; i++) { const c = this.drawFromDeck(); if (c) killer.hand.push(c); }
      this.log.push(`${killer.name} 무법자 처치 보상 3장 드로우`);
    }

    // Also: pending items referring to dead player get cleaned
    this.pending = this.pending.filter(pend => {
      if (pend.responder === dead.id) return false;
      if (pend.type === 'general_store') pend.pickOrder = pend.pickOrder.filter(x => x !== dead.id);
      return true;
    });

    this.checkWin();
    // If the dead one was current turn, advance
    if (!this.ended && !this.currentPlayer().alive && this.pending.length === 0) {
      // only advance if NOT in middle of handling (we'll let the caller handle)
    }
  }

  onSuzyCheck(p) {
    if (p.character.id === 'suzy_lafayette' && p.hand.length === 0) {
      const c = this.drawFromDeck();
      if (c) p.hand.push(c);
      this.log.push(`${p.name} (수지) 손패 비어 즉시 1장`);
    }
  }

  checkWin() {
    const alive = this.alivePlayers();
    const sheriffAlive = alive.find(p => p.role === 'sheriff');
    const outlaws = alive.filter(p => p.role === 'outlaw');
    const renegades = alive.filter(p => p.role === 'renegade');

    if (!sheriffAlive) {
      if (alive.length === 1 && renegades.length === 1) {
        this.endGame('renegade');
      } else {
        this.endGame('outlaws');
      }
      return;
    }
    if (outlaws.length === 0 && renegades.length === 0) {
      this.endGame('sheriff');
    }
  }

  endGame(who) {
    this.ended = true;
    this.winner = who;
    this.log.push(`게임 종료! 승자: ${who}`);
  }

  // ------------------------ view ---------------------------
  stateFor(viewerId) {
    const viewer = this.getPlayer(viewerId);
    const top = this.pending[0] || null;
    return {
      phase: 'playing',
      ended: this.ended,
      winner: this.winner,
      turnPlayerId: this.currentPlayer().id,
      turnPhase: this.phase,
      bangsPlayed: this.bangsPlayed,
      deckCount: this.deck.length,
      discardTop: this.discard[this.discard.length - 1] || null,
      lastPlay: this.lastPlay,
      lastReveal: this.lastReveal,
      pending: top ? this.publicPending(top, viewer) : null,
      me: viewer ? {
        id: viewer.id,
        hand: viewer.hand,
        role: viewer.role,
      } : null,
      players: this.players.map(p => ({
        id: p.id, name: p.name, seat: p.seat,
        hp: p.hp, maxHp: p.maxHp,
        handCount: p.hand.length,
        inPlay: p.inPlay,
        character: p.character,
        role: (p.role === 'sheriff' || !p.alive) ? p.role : null,
        alive: p.alive,
        isBot: p.isBot,
      })),
      log: this.log.slice(-40),
    };
  }

  // ------------------------ bot AI ------------------------
  botAction(botId) {
    const bot = this.getPlayer(botId);
    if (!bot || !bot.alive || !bot.isBot) return null;

    // Priority 1: pending response
    if (this.pending.length > 0) {
      const top = this.pending[0];
      if (top.responder !== botId) return null;
      return this._botReact(bot, top);
    }

    // Priority 2: active turn
    if (this.currentPlayer() !== bot) return null;

    if (this.phase === 'draw') return { type: 'draw' };
    if (this.phase === 'play') return this._botPlay(bot);
    if (this.phase === 'discard') {
      const over = bot.hand.length - bot.hp;
      if (over <= 0) return { type: 'end_turn' };
      // discard lowest-value card (just drop first; could be smarter)
      return { type: 'discard', cardId: bot.hand[0].id };
    }
    return null;
  }

  _botPlay(bot) {
    // 1) Heal with Beer if damaged
    if (bot.hp < bot.maxHp && this.alivePlayers().length > 2) {
      const beer = bot.hand.find(c => c.type === C.BEER);
      if (beer) return { type: 'play', cardId: beer.id };
    }

    // 2) Equip useful blue cards (not Jail/Dynamite; weapon only if better range)
    for (const c of bot.hand) {
      const m = META[c.type];
      if (!m || m.kind !== 'blue') continue;
      if (m.slot === 'jail' || m.slot === 'dynamite') continue;
      if (m.slot === 'weapon') {
        const cur = bot.inPlay.find(x => META[x.type].slot === 'weapon');
        if (cur && META[cur.type].range >= m.range) continue;
        return { type: 'play', cardId: c.id };
      }
      if (bot.inPlay.some(x => META[x.type].slot === m.slot)) continue;
      return { type: 'play', cardId: c.id };
    }

    // 3) Bang! on in-range enemy
    const bangs = bot.hand.filter(c =>
      c.type === C.BANG || (bot.character.id === 'calamity_janet' && c.type === C.MISSED)
    );
    if (bangs.length > 0) {
      const weap = this.getInPlay(bot, 'weapon');
      const unlimited = (weap && META[weap.type].unlimited) || bot.character.id === 'willy_the_kid';
      if (this.bangsPlayed === 0 || unlimited) {
        const enemies = this.alivePlayers().filter(p =>
          p !== bot && this.distance(bot, p) <= this.weaponRange(bot)
        );
        if (enemies.length > 0) {
          const target = enemies[Math.floor(Math.random() * enemies.length)];
          const bang = bangs[0];
          return {
            type: 'play', cardId: bang.id, target: target.id,
            asBang: bot.character.id === 'calamity_janet' && bang.type === C.MISSED
          };
        }
      }
    }

    // 4) Panic! at range 1
    const panic = bot.hand.find(c => c.type === C.PANIC);
    if (panic) {
      const t = this.alivePlayers().find(p =>
        p !== bot && this.distance(bot, p) <= 1 && (p.hand.length > 0 || p.inPlay.length > 0)
      );
      if (t) {
        const cardTarget = t.inPlay.length > 0 ? t.inPlay[0].id : 'hand';
        return { type: 'play', cardId: panic.id, target: t.id, cardTarget };
      }
    }

    // 5) Cat Balou (any range)
    const cb = bot.hand.find(c => c.type === C.CAT_BALOU);
    if (cb) {
      const t = this.alivePlayers().find(p =>
        p !== bot && (p.hand.length > 0 || p.inPlay.length > 0)
      );
      if (t) {
        const cardTarget = t.inPlay.length > 0 ? t.inPlay[0].id : 'hand';
        return { type: 'play', cardId: cb.id, target: t.id, cardTarget };
      }
    }

    // 6) Draws
    const drawCard = bot.hand.find(c => c.type === C.STAGECOACH || c.type === C.WELLS_FARGO);
    if (drawCard) return { type: 'play', cardId: drawCard.id };

    const gs = bot.hand.find(c => c.type === C.GENERAL_STORE);
    if (gs) return { type: 'play', cardId: gs.id };

    // 7) Area attacks (useful even without specific target)
    const indians = bot.hand.find(c => c.type === C.INDIANS);
    if (indians) return { type: 'play', cardId: indians.id };
    const gatling = bot.hand.find(c => c.type === C.GATLING);
    if (gatling) return { type: 'play', cardId: gatling.id };

    // 8) Duel on random enemy
    const duel = bot.hand.find(c => c.type === C.DUEL);
    if (duel) {
      const enemy = this.alivePlayers().find(p => p !== bot);
      if (enemy) return { type: 'play', cardId: duel.id, target: enemy.id };
    }

    // 9) Saloon if damaged
    if (bot.hp < bot.maxHp) {
      const sal = bot.hand.find(c => c.type === C.SALOON);
      if (sal) return { type: 'play', cardId: sal.id };
    }

    // 10) Jail on non-sheriff enemy
    const jail = bot.hand.find(c => c.type === C.JAIL);
    if (jail) {
      const t = this.alivePlayers().find(p =>
        p !== bot && p.role !== 'sheriff' && !p.inPlay.some(x => x.type === 'jail')
      );
      if (t) return { type: 'play', cardId: jail.id, target: t.id };
    }

    // 11) Last resort: play Dynamite to pass it to next player
    const dyn = bot.hand.find(c => c.type === C.DYNAMITE);
    if (dyn && !this.getInPlay(bot, 'dynamite')) {
      return { type: 'play', cardId: dyn.id };
    }

    return { type: 'end_turn' };
  }

  _botReact(bot, pending) {
    if (pending.type === 'bang_reaction' || pending.type === 'gatling_reaction') {
      const missed = bot.hand.find(c =>
        c.type === C.MISSED || (bot.character.id === 'calamity_janet' && c.type === C.BANG)
      );
      if (missed) return { type: 'play_missed', cardId: missed.id };
      if (!pending.barrelUsed && (this.hasInPlay(bot, 'barrel') || bot.character.id === 'jourdonnais')) {
        return { type: 'barrel_flip' };
      }
      return { type: 'take_hit' };
    }
    if (pending.type === 'indians_reaction' || pending.type === 'duel_reaction') {
      const bang = bot.hand.find(c =>
        c.type === C.BANG || (bot.character.id === 'calamity_janet' && c.type === C.MISSED)
      );
      if (bang) return { type: 'play_bang', cardId: bang.id };
      return { type: 'take_hit' };
    }
    if (pending.type === 'general_store') {
      if (!pending.cards || pending.cards.length === 0) return null;
      return { type: 'pick_card', cardId: pending.cards[0].id };
    }
    if (pending.type === 'kit_carlson_pick') {
      if (!pending.cards || pending.cards.length < 2) return null;
      return { type: 'pick_cards', cardIds: pending.cards.slice(0, 2).map(c => c.id) };
    }
    if (pending.type === 'black_jack_choice') {
      if (!pending.secondCard) return null;
      const red = pending.secondCard.suit === 'hearts' || pending.secondCard.suit === 'diamonds';
      return { type: red ? 'bj_reveal' : 'bj_skip' };
    }
    if (pending.type === 'draw_check') {
      // If Lucky Duke and awaiting pick (two cards revealed), pick the preferred
      const isLucky = bot.character.id === 'lucky_duke';
      if (isLucky && pending.flips && pending.flips.length >= 1 && !pending.resolved) {
        // Pick the one that satisfies the predicate (hearts for barrel/jail, non-explosion for dynamite)
        const want = (c) => {
          if (pending.subtype === 'dynamite') return !(c.suit === 'spades' && rankVal(c.rank) >= 2 && rankVal(c.rank) <= 9);
          return c.suit === 'hearts';
        };
        const good = pending.flips.find(want) || pending.flips[0];
        return { type: 'lucky_duke_pick', cardId: good.id };
      }
      return { type: 'click_draw' };
    }
    return null;
  }

  // Returns the ID of whoever needs to act next (bot or human)
  currentActorId() {
    if (this.ended) return null;
    if (this.pending.length > 0) return this.pending[0].responder;
    return this.currentPlayer().id;
  }

  publicPending(item, viewer) {
    const common = {
      type: item.type,
      responder: item.responder,
      source: item.source || null,
    };
    if (item.type === 'bang_reaction' || item.type === 'gatling_reaction') {
      return { ...common, missedNeeded: item.missedNeeded, missedGot: item.missedGot, barrelUsed: item.barrelUsed, jourdonnaisUsed: item.jourdonnaisUsed };
    }
    if (item.type === 'duel_reaction') {
      return { ...common, activeShooter: item.activeShooter };
    }
    if (item.type === 'general_store') {
      return { ...common, cards: item.cards, pickOrder: item.pickOrder, pickedIdx: item.pickedIdx };
    }
    if (item.type === 'kit_carlson_pick') {
      // only responder sees the cards
      if (viewer && item.responder === viewer.id) return { ...common, cards: item.cards };
      return { ...common, cards: null };
    }
    if (item.type === 'black_jack_choice') {
      if (viewer && item.responder === viewer.id) return { ...common, secondCard: item.secondCard };
      return { ...common, secondCard: null };
    }
    if (item.type === 'draw_check') {
      return {
        ...common,
        subtype: item.subtype,
        label: item.label,
        flipsAllowed: item.flipsAllowed || 1,
        flipCount: item.flipCount || 0,
        flips: item.flips || null,  // for Lucky Duke display
        resolved: !!item.resolved,
      };
    }
    return common;
  }
}

// helpers
function suitChar(s) {
  return s === 'hearts' ? '♥' : s === 'diamonds' ? '♦' : s === 'clubs' ? '♣' : '♠';
}
function rankVal(r) {
  if (r === 'A') return 1;
  if (r === 'J') return 11;
  if (r === 'Q') return 12;
  if (r === 'K') return 13;
  return parseInt(r, 10);
}
function roleKo(r) {
  return r === 'sheriff' ? '보안관' : r === 'deputy' ? '부관' : r === 'outlaw' ? '무법자' : r === 'renegade' ? '배신자' : r;
}
