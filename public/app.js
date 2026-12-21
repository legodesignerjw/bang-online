// =====================================================
//  Bang! client
// =====================================================

const META = {
  bang:          { ko:'뱅!',       kind:'brown' },
  missed:        { ko:'빗나감!',   kind:'brown' },
  beer:          { ko:'맥주',       kind:'brown' },
  stagecoach:    { ko:'역마차',     kind:'brown' },
  wells_fargo:   { ko:'웰스파고',   kind:'brown' },
  general_store: { ko:'잡화점',     kind:'brown' },
  indians:       { ko:'인디언',     kind:'brown' },
  duel:          { ko:'결투',       kind:'brown' },
  gatling:       { ko:'개틀링',     kind:'brown' },
  saloon:        { ko:'살롱',       kind:'brown' },
  panic:         { ko:'공포!',      kind:'brown' },
  cat_balou:     { ko:'캣 벨루',    kind:'brown' },
  volcanic:      { ko:'볼카닉 (1★)',   kind:'blue', slot:'weapon' },
  schofield:     { ko:'스코필드 (2)',  kind:'blue', slot:'weapon' },
  remington:     { ko:'레밍턴 (3)',    kind:'blue', slot:'weapon' },
  carabine:      { ko:'카빈 (4)',      kind:'blue', slot:'weapon' },
  winchester:    { ko:'윈체스터 (5)',  kind:'blue', slot:'weapon' },
  barrel:        { ko:'배럴',      kind:'blue', slot:'barrel' },
  scope:         { ko:'조준경',    kind:'blue', slot:'scope' },
  mustang:       { ko:'머스탱',    kind:'blue', slot:'mustang' },
  jail:          { ko:'감옥',      kind:'blue', slot:'jail' },
  dynamite:      { ko:'다이너마이트', kind:'blue', slot:'dynamite' },
};
const ROLE_KO = { sheriff:'보안관', deputy:'부관', outlaw:'무법자', renegade:'배신자' };

let ws = null;
let myId = null;
let state = null;      // last game state
let roomState = null;  // last room state
let picking = null;    // targeting mode: { card, needs:'player'|'card', phase }

// ---------- connect ----------
function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}`);
  ws.onopen = () => ws.send(JSON.stringify({ t:'hello' }));
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.t === 'hello_ack') { myId = m.id; }
    else if (m.t === 'joined') { show('game', false); }
    else if (m.t === 'state') { roomState = m.room; state = m.game; render(); }
    else if (m.t === 'error') { toast(m.msg); }
  };
  ws.onclose = () => { toast('연결 끊김. 새로고침.'); };
}

function send(obj) { ws.send(JSON.stringify(obj)); }
function act(a)    { send({ t:'action', action:a }); }

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2500);
}

function $(sel) { return document.querySelector(sel); }
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function show(which, lobby) {
  $('#lobby').classList.toggle('hidden', !lobby);
  $('#game').classList.toggle('hidden', lobby);
}

// ---------- lobby ----------
$('#btn-create').onclick = () => {
  const name = $('#name').value.trim(); if (!name) return toast('이름 입력');
  send({ t:'create_room', name });
};
$('#btn-join').onclick = () => {
  const name = $('#name').value.trim(); if (!name) return toast('이름 입력');
  const code = $('#join-code').value.trim().toUpperCase();
  if (!code) return toast('방 코드 입력');
  send({ t:'join_room', name, code });
};
$('#btn-leave').onclick = () => { send({ t:'leave_room' }); location.reload(); };
$('#btn-start').onclick = () => send({ t:'start_game' });

// ---------- render ----------
function render() {
  if (!roomState) return;
  if (roomState.phase === 'lobby') { renderLobby(); show('lobby', true); return; }
  show('lobby', false);
  if (state) renderGame();
}

function renderLobby() {
  $('#lobby-join').classList.add('hidden');
  $('#lobby-room').classList.remove('hidden');
  $('#room-code').textContent = roomState.code;
  const ul = $('#player-list'); ul.innerHTML = '';
  roomState.players.forEach(p => {
    const li = el('li', p.id === roomState.hostId ? 'host' : '', p.name);
    ul.appendChild(li);
  });
  const amHost = roomState.hostId === myId;
  const canStart = amHost && roomState.players.length >= 4 && roomState.players.length <= 7;
  $('#btn-start').classList.toggle('hidden', !amHost);
  $('#btn-start').disabled = !canStart;
}

function renderGame() {
  renderOpponents();
  renderMe();
  renderCenter();
  renderLog();
  if (state.ended) {
    const winText = state.winner === 'sheriff' ? '보안관/부관 승' : state.winner === 'outlaws' ? '무법자 승' : state.winner === 'renegade' ? '배신자 승' : '무승부';
    toast(`게임 종료 — ${winText}`);
  }
}

function renderOpponents() {
  const box = $('#opponents'); box.innerHTML = '';
  // sort by seat, put me at end (hidden), others clockwise
  const me = state.players.find(p => p.id === myId);
  const mySeat = me ? me.seat : 0;
  const others = state.players.filter(p => p.id !== myId).sort((a,b) => {
    const aa = (a.seat - mySeat + state.players.length) % state.players.length;
    const bb = (b.seat - mySeat + state.players.length) % state.players.length;
    return aa - bb;
  });
  for (const p of others) box.appendChild(renderPlayerCard(p));
}

function renderPlayerCard(p) {
  const d = el('div', 'player');
  if (p.id === state.turnPlayerId) d.classList.add('turn');
  if (!p.alive) d.classList.add('dead');
  // selectable in targeting mode
  if (picking && picking.needs === 'player') {
    if (picking.filter(p)) {
      d.classList.add('selectable');
      d.onclick = () => chooseTarget(p);
    }
  }
  const head = el('div', 'phead');
  const nm = el('div', 'pname', p.name);
  if (p.role) {
    const r = el('span', 'prole', '  '+ROLE_KO[p.role]);
    nm.appendChild(r);
  }
  head.appendChild(nm);
  d.appendChild(head);
  d.appendChild(el('div', 'pchar', p.character ? p.character.name : ''));
  d.appendChild(el('div', 'php', `♥ ${p.hp}/${p.maxHp}`));
  d.appendChild(el('div', 'pstats', `손패 ${p.handCount}`));
  const ip = el('div', 'pinplay');
  (p.inPlay || []).forEach(c => {
    const miniC = renderCard(c, true);
    if (picking && picking.needs === 'card' && picking.ownerFilter && picking.ownerFilter(p)) {
      miniC.classList.add('playable');
      miniC.onclick = ev => { ev.stopPropagation(); chooseCardTarget(p, c); };
    }
    ip.appendChild(miniC);
  });
  // represent hand pile as "hand" clickable in targeting
  if (picking && picking.needs === 'card' && picking.ownerFilter && picking.ownerFilter(p) && p.handCount > 0 && picking.allowHand) {
    const h = el('div', 'card mini');
    h.textContent = `손 ×${p.handCount}`;
    h.classList.add('playable');
    h.onclick = ev => { ev.stopPropagation(); chooseCardTarget(p, { id:'hand' }); };
    ip.appendChild(h);
  }
  d.appendChild(ip);
  return d;
}

function renderMe() {
  const me = state.players.find(p => p.id === myId);
  const myPriv = state.me;
  if (!me || !myPriv) return;
  const head = $('#me-head'); head.innerHTML = '';
  head.append(
    el('div', '', '👤 '),
    (() => { const b = el('b', '', me.name); return b; })(),
    el('div', '', `${me.character ? me.character.name : ''}`),
    el('div', 'hp', `♥ ${me.hp}/${me.maxHp}`),
    el('div', '', `역할: ${ROLE_KO[myPriv.role] || '???'}`),
    el('div', '', `덱 ${state.deckCount}`),
    el('div', '', `버린 ${state.discardTop ? META[state.discardTop.type].ko : '없음'}`),
  );
  if (me.character) {
    const ab = el('div', 'muted');
    ab.textContent = me.character.ability || '';
    head.appendChild(ab);
  }

  const inplay = $('#me-inplay'); inplay.innerHTML = '';
  me.inPlay.forEach(c => inplay.appendChild(renderCard(c, false)));

  const hand = $('#me-hand'); hand.innerHTML = '';
  myPriv.hand.forEach(c => {
    const cd = renderCard(c, false);
    if (canPlayNow(c)) {
      cd.classList.add('playable');
      cd.onclick = () => tryPlay(c);
    }
    hand.appendChild(cd);
  });

  renderActions(me, myPriv);
}

function renderActions(me, myPriv) {
  const box = $('#me-actions'); box.innerHTML = '';

  if (state.pending && state.pending.responder === myId) {
    return renderPendingPrompt(me, myPriv, box);
  }

  const myTurn = state.turnPlayerId === myId;
  if (!myTurn) {
    box.append(el('div', 'muted', `${state.players.find(p=>p.id===state.turnPlayerId)?.name || '???'} 턴`));
    return;
  }

  if (state.turnPhase === 'draw') {
    if (me.character && me.character.id === 'kit_carlson') {
      box.append(el('div','','키트: 3장 중 2장 선택'));
      const b = el('button', '', '3장 보기');
      b.onclick = () => act({type:'draw'});
      box.appendChild(b);
      return;
    }
    if (me.character && me.character.id === 'jesse_jones') {
      box.append(el('div','','제시: 첫 장 어디서?'));
      const b1 = el('button','','덱에서'); b1.onclick = () => act({type:'draw'});
      const b2 = el('button','','다른 사람 손에서'); b2.onclick = () => { picking = {
        needs:'player', filter: p => p.id !== myId && p.alive && p.handCount > 0,
        onPick: p => { picking=null; act({type:'draw', jesseTarget: p.id}); render(); }
      }; render(); };
      box.append(b1, b2);
      return;
    }
    if (me.character && me.character.id === 'pedro_ramirez' && state.discardTop) {
      box.append(el('div','','페드로: 첫 장 어디서?'));
      const b1 = el('button','','덱에서'); b1.onclick = () => act({type:'draw'});
      const b2 = el('button','','버린 더미에서'); b2.onclick = () => act({type:'draw', pedroDiscard:true});
      box.append(b1, b2);
      return;
    }
    const b = el('button', '', '2장 드로우');
    b.onclick = () => act({type:'draw'});
    box.appendChild(b);
    return;
  }

  if (state.turnPhase === 'play') {
    if (me.character && me.character.id === 'sid_ketchum' && me.hp < me.maxHp && myPriv.hand.length >= 2) {
      const b = el('button', '', '시드: 2장 버리고 HP+1');
      b.onclick = () => sidHeal();
      box.appendChild(b);
    }
    const endBtn = el('button', '', '턴 종료');
    endBtn.onclick = () => act({type:'end_turn'});
    box.appendChild(endBtn);
    return;
  }

  if (state.turnPhase === 'discard') {
    const over = myPriv.hand.length - me.hp;
    box.append(el('div', '', `손패 과잉 ${over}장 — 카드를 클릭해 버리기`));
    const endBtn = el('button', '', '턴 종료');
    endBtn.disabled = over > 0;
    endBtn.onclick = () => act({type:'end_turn'});
    box.appendChild(endBtn);
  }
}

function renderPendingPrompt(me, myPriv, box) {
  const p = state.pending;
  const info = $('#pending-info');
  info.textContent = '';
  if (p.type === 'bang_reaction') {
    info.textContent = `Bang! 응답 필요 (${p.missedGot}/${p.missedNeeded})`;
    const canBarrel = !p.barrelUsed && (me.inPlay.some(c => c.type === 'barrel') || (me.character && me.character.id === 'jourdonnais'));
    if (canBarrel) {
      const b = el('button','','배럴 뽑기'); b.onclick = () => act({type:'barrel_flip'});
      box.appendChild(b);
    }
    const missedCards = myPriv.hand.filter(c => c.type === 'missed' || (me.character.id === 'calamity_janet' && c.type === 'bang'));
    missedCards.forEach(c => {
      const b = el('button','', `${META[c.type].ko} 내기`);
      b.onclick = () => act({type:'play_missed', cardId:c.id});
      box.appendChild(b);
    });
    const hit = el('button','', '맞음 (HP-1)'); hit.onclick = () => act({type:'take_hit'});
    box.appendChild(hit);
    return;
  }
  if (p.type === 'gatling_reaction') {
    info.textContent = `개틀링 응답 필요`;
    const canBarrel = !p.barrelUsed && (me.inPlay.some(c => c.type === 'barrel') || (me.character && me.character.id === 'jourdonnais'));
    if (canBarrel) {
      const b = el('button','','배럴 뽑기'); b.onclick = () => act({type:'barrel_flip'});
      box.appendChild(b);
    }
    const missedCards = myPriv.hand.filter(c => c.type === 'missed' || (me.character.id === 'calamity_janet' && c.type === 'bang'));
    missedCards.forEach(c => {
      const b = el('button','', `${META[c.type].ko} 내기`);
      b.onclick = () => act({type:'play_missed', cardId:c.id});
      box.appendChild(b);
    });
    const hit = el('button','', '맞음 (HP-1)'); hit.onclick = () => act({type:'take_hit'});
    box.appendChild(hit);
    return;
  }
  if (p.type === 'indians_reaction') {
    info.textContent = `인디언 — Bang! 아니면 HP-1`;
    const bangs = myPriv.hand.filter(c => c.type === 'bang' || (me.character.id === 'calamity_janet' && c.type === 'missed'));
    bangs.forEach(c => {
      const b = el('button','', `${META[c.type].ko} 내기`);
      b.onclick = () => act({type:'play_bang', cardId:c.id});
      box.appendChild(b);
    });
    const hit = el('button','', '맞음 (HP-1)'); hit.onclick = () => act({type:'take_hit'});
    box.appendChild(hit);
    return;
  }
  if (p.type === 'duel_reaction') {
    info.textContent = `결투 — Bang! 아니면 HP-1`;
    const bangs = myPriv.hand.filter(c => c.type === 'bang' || (me.character.id === 'calamity_janet' && c.type === 'missed'));
    bangs.forEach(c => {
      const b = el('button','', `${META[c.type].ko} 내기`);
      b.onclick = () => act({type:'play_bang', cardId:c.id});
      box.appendChild(b);
    });
    const hit = el('button','', '패배 (HP-1)'); hit.onclick = () => act({type:'take_hit'});
    box.appendChild(hit);
    return;
  }
  if (p.type === 'general_store') {
    info.textContent = `잡화점 — 카드 하나 선택`;
    const choices = el('div', 'gs-choices');
    p.cards.forEach(c => {
      const cd = renderCard(c, false);
      cd.classList.add('playable');
      cd.onclick = () => act({type:'pick_card', cardId:c.id});
      choices.appendChild(cd);
    });
    box.appendChild(choices);
    return;
  }
  if (p.type === 'kit_carlson_pick') {
    info.textContent = `키트 — 3장 중 2장 선택`;
    if (!p.cards) return;
    const selected = new Set();
    const container = el('div', 'gs-choices');
    p.cards.forEach(c => {
      const cd = renderCard(c, false);
      cd.classList.add('playable');
      cd.onclick = () => {
        if (selected.has(c.id)) { selected.delete(c.id); cd.classList.remove('selected'); }
        else if (selected.size < 2) { selected.add(c.id); cd.classList.add('selected'); }
      };
      container.appendChild(cd);
    });
    box.appendChild(container);
    const confirm = el('button','','확정 (2장 선택 후)');
    confirm.onclick = () => {
      if (selected.size !== 2) return toast('2장 선택');
      act({ type:'pick_cards', cardIds:[...selected] });
    };
    box.appendChild(confirm);
    return;
  }
}

function sidHeal() {
  // pick 2 cards from hand
  picking = {
    needs: 'ownHand2',
    picked: [],
  };
  toast('손패 2장 선택');
  render();
  // Simplified: prompt via picking state on hand card clicks
}

// ---------- card rendering ----------
function renderCard(c, mini) {
  const m = META[c.type] || { ko:c.type, kind:'brown' };
  const d = el('div', `card ${mini?'mini':''} ${m.kind}`);
  const red = c.suit === 'hearts' || c.suit === 'diamonds';
  const sch = c.suit === 'hearts' ? '♥' : c.suit === 'diamonds' ? '♦' : c.suit === 'clubs' ? '♣' : '♠';
  const colorCls = red ? 'suit-red' : 'suit-black';
  const top = el('div', 'ctop');
  top.appendChild(el('span', colorCls, c.rank));
  top.appendChild(el('span', colorCls, sch));
  d.appendChild(top);
  d.appendChild(el('div', 'cname', m.ko));
  const bot = el('div', 'cbot');
  bot.appendChild(el('span', colorCls, sch));
  bot.appendChild(el('span', colorCls, c.rank));
  d.appendChild(bot);
  d.dataset.id = c.id;
  return d;
}

// ---------- play dispatch ----------
function canPlayNow(c) {
  if (!state) return false;
  // Pending reaction: hand cards aren't directly playable (reaction buttons handle it)
  if (state.pending && state.pending.responder === myId) return false;
  if (state.turnPlayerId !== myId) return false;
  // in discard phase any card is 'discardable' via click
  if (state.turnPhase === 'discard') return true;
  if (state.turnPhase !== 'play') return false;
  // Bang! limit (Volcanic / Willy exception)
  const me = state.players.find(p=>p.id===myId);
  if (c.type === 'bang') {
    const w = me.inPlay.find(x => META[x.type].slot === 'weapon');
    const unlimited = (w && w.type === 'volcanic') || me.character.id === 'willy_the_kid';
    if (state.bangsPlayed >= 1 && !unlimited) return false;
  }
  if (c.type === 'missed') {
    // only Calamity Janet can play Missed! as Bang!
    if (me.character.id !== 'calamity_janet') return false;
    const w = me.inPlay.find(x => META[x.type].slot === 'weapon');
    const unlimited = (w && w.type === 'volcanic') || me.character.id === 'willy_the_kid';
    if (state.bangsPlayed >= 1 && !unlimited) return false;
  }
  return true;
}

function tryPlay(c) {
  if (state.turnPhase === 'discard') { act({type:'discard', cardId:c.id}); return; }
  const me = state.players.find(p=>p.id===myId);

  // handle Sid heal picking
  if (picking && picking.needs === 'ownHand2') {
    picking.picked.push(c.id);
    if (picking.picked.length === 2) {
      act({type:'sid_heal', card1:picking.picked[0], card2:picking.picked[1]});
      picking = null;
      render();
    } else { toast('1장 더'); }
    return;
  }

  const t = c.type;
  const needsPlayerTarget = ['bang','panic','cat_balou','duel','jail'];
  const needsCardTarget   = ['panic','cat_balou'];

  // Calamity Janet uses Missed! as Bang!
  const effType = (me.character.id === 'calamity_janet' && t === 'missed') ? 'bang' : t;

  if (effType === 'bang' || needsPlayerTarget.includes(t)) {
    // pick target player
    picking = {
      needs: 'player',
      filter: p => {
        if (!p.alive || p.id === myId) return false;
        if (effType === 'bang') return dist(me, p) <= rangeOf(me);
        if (t === 'panic') return dist(me, p) <= 1;
        if (t === 'jail') return p.role !== 'sheriff' && !p.inPlay.some(x => x.type === 'jail');
        return true;
      },
      onPick: tp => {
        picking = null;
        if (needsCardTarget.includes(t)) {
          // choose which card of theirs
          picking = {
            needs: 'card',
            ownerFilter: pp => pp.id === tp.id,
            allowHand: true,
            onPick: (pp, cc) => {
              picking = null;
              act({ type:'play', cardId:c.id, target:tp.id, cardTarget: cc.id, asBang: t==='missed' && me.character.id==='calamity_janet' });
              render();
            }
          };
          toast(`${tp.name} 카드 선택`);
          render();
        } else {
          act({ type:'play', cardId:c.id, target:tp.id, asBang: t==='missed' && me.character.id==='calamity_janet' });
          render();
        }
      }
    };
    toast('대상 선택');
    render();
    return;
  }

  // simple non-target cards
  act({ type:'play', cardId:c.id });
}

function chooseTarget(p) {
  if (!picking) return;
  if (picking.needs === 'player') picking.onPick(p);
}
function chooseCardTarget(p, c) {
  if (!picking) return;
  if (picking.needs === 'card') picking.onPick(p, c);
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && picking) { picking = null; toast('취소'); render(); }
});

function dist(from, to) {
  const alive = state.players.filter(p=>p.alive).sort((a,b)=>a.seat-b.seat);
  const fi = alive.indexOf(from), ti = alive.indexOf(to);
  const n = alive.length;
  let d = Math.min(Math.abs(fi-ti), n - Math.abs(fi-ti));
  if (to.inPlay.some(c => c.type === 'mustang') || (to.character && to.character.id === 'paul_regret')) d++;
  if (from.inPlay.some(c => c.type === 'scope') || (from.character && from.character.id === 'rose_doolan')) d--;
  return Math.max(1, d);
}
function rangeOf(p) {
  const w = p.inPlay.find(c => META[c.type].slot === 'weapon');
  if (w) return { volcanic:1, schofield:2, remington:3, carabine:4, winchester:5 }[w.type];
  return 1;
}

// ---------- center ----------
function renderCenter() {
  $('#deck-count').textContent = state.deckCount;
  const pile = $('#discard-pile'); pile.innerHTML = '';
  if (state.discardTop) pile.appendChild(renderCard(state.discardTop, false));
  else pile.textContent = '버린 더미';

  const turnP = state.players.find(p=>p.id===state.turnPlayerId);
  $('#turn-info').textContent = `턴: ${turnP ? turnP.name : ''} (${state.turnPhase})`;
  const pi = $('#pending-info');
  if (state.pending) {
    const r = state.players.find(p=>p.id===state.pending.responder);
    pi.textContent = `대기: ${r ? r.name : '?'} (${state.pending.type})`;
  } else pi.textContent = '';
}

// ---------- log ----------
function renderLog() {
  const lg = $('#log'); lg.innerHTML = '';
  (state.log || []).forEach(line => {
    lg.appendChild(el('div', 'entry', line));
  });
  lg.scrollTop = lg.scrollHeight;
}

// Expose act() for inline handlers
window.act = act;

connect();
