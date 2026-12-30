// =====================================================
//  Bang! client (SVG-illustrated UI)
// =====================================================

const META = {
  bang:          { ko:'뱅!',       kind:'brown' },
  missed:        { ko:'빗나감',    kind:'brown' },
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
  volcanic:      { ko:'볼카닉',     kind:'weapon', slot:'weapon', range:1 },
  schofield:     { ko:'스코필드',   kind:'weapon', slot:'weapon', range:2 },
  remington:     { ko:'레밍턴',     kind:'weapon', slot:'weapon', range:3 },
  carabine:      { ko:'카빈',       kind:'weapon', slot:'weapon', range:4 },
  winchester:    { ko:'윈체스터',   kind:'weapon', slot:'weapon', range:5 },
  barrel:        { ko:'배럴',       kind:'blue', slot:'barrel'  },
  scope:         { ko:'조준경',     kind:'blue', slot:'scope'   },
  mustang:       { ko:'머스탱',     kind:'blue', slot:'mustang' },
  jail:          { ko:'감옥',       kind:'blue', slot:'jail'    },
  dynamite:      { ko:'다이너마이트', kind:'blue', slot:'dynamite' },
};
const ROLE_KO = { sheriff:'보안관', deputy:'부관', outlaw:'무법자', renegade:'배신자' };

let ws = null;
let myId = null;
let state = null;
let roomState = null;
let picking = null;

// Portraits are original, locally hosted illustrations; existing icons are fallbacks.
const PORTRAITS = ['bart_cassidy','black_jack','calamity_janet','el_gringo','jesse_jones','jourdonnais','kit_carlson','lucky_duke','paul_regret','pedro_ramirez','rose_doolan','sid_ketchum','slab_the_killer','suzy_lafayette','vulture_sam','willy_the_kid'];
const CARD_HELP = {
  bang:'사거리 내 공격', missed:'공격을 회피', beer:'체력 1 회복', stagecoach:'카드 2장 뽑기',
  wells_fargo:'카드 3장 뽑기', general_store:'공개 카드 선택', indians:'다른 모두에게 Bang! 요구',
  duel:'번갈아 Bang! 내기', gatling:'다른 모두 공격', saloon:'모든 생존자 체력 +1',
  panic:'거리 1 카드 가져오기', cat_balou:'카드 1장 버리게 하기',
  volcanic:'Bang! 제한 해제', schofield:'사거리 2', remington:'사거리 3', carabine:'사거리 4', winchester:'사거리 5',
  barrel:'하트 판정으로 회피', scope:'내 사거리 계산 거리 -1', mustang:'상대가 나를 거리 +1로 봄',
  jail:'하트 판정 실패 시 턴 건너뜀', dynamite:'스페이드 2–9 판정 시 피해 3'
};
let lastVisual = null;
let logOpen = !window.matchMedia('(max-width: 900px)').matches;

function setLogOpen(open) {
  logOpen = open;
  $('#game').classList.toggle('log-collapsed', !open);
  $('#btn-log').setAttribute('aria-expanded', String(open));
}
$('#btn-log').onclick = () => setLogOpen(!logOpen);
$('#btn-close-log').onclick = () => setLogOpen(false);
setLogOpen(logOpen);

function portraitFor(p, cls) {
  const d = svgEl(p.character ? (CHAR_SVG[p.character.id] || ICONS.back) : ICONS.back, cls);
  const i = PORTRAITS.indexOf(p.character?.id);
  if (i >= 0) {
    d.classList.add('portrait-art');
    d.style.setProperty('--portrait-x', ((i % 4) * 100 / 3) + '%');
    d.style.setProperty('--portrait-y', (Math.floor(i / 4) * 100 / 3) + '%');
  }
  if (p.character) d.title = p.character.name + ' — ' + (p.character.ability || '');
  return d;
}

function renderHealth(p) {
  const hp = el('div', 'hp-bar');
  hp.setAttribute('aria-label', '체력 ' + Math.max(0,p.hp) + ' / ' + p.maxHp);
  hp.title = '체력 ' + Math.max(0,p.hp) + ' / ' + p.maxHp;
  for (let i = 0; i < p.maxHp; i++) {
    // A stylized cartridge token, not the heart suit used for card checks.
    const bullet = el('span', 'hp-bullet' + (i < p.hp ? '' : ' gone'));
    bullet.setAttribute('aria-hidden','true');
    hp.appendChild(bullet);
  }
  hp.appendChild(el('span','hp-text',Math.max(0,p.hp) + '/' + p.maxHp));
  return hp;
}

function makeInteractive(node, label) {
  node.tabIndex = 0;
  node.setAttribute('role','button');
  if (label) node.setAttribute('aria-label',label);
  node.onkeydown = e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === node) {
      e.preventDefault(); node.click();
    }
  };
}

// ---------- connect ----------
function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}`);
  ws.onopen = () => ws.send(JSON.stringify({ t:'hello' }));
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.t === 'hello_ack') { myId = m.id; }
    else if (m.t === 'joined') { show('game', false); }
    else if (m.t === 'state') { roomState = m.room; state = m.game; picking = null; render(); }
    else if (m.t === 'error') { toast(m.msg); }
  };
  ws.onclose = () => { toast('연결 끊김. 진행 중인 자리는 봇이 이어받습니다.'); };
}

function send(obj) { if (ws?.readyState !== WebSocket.OPEN) return toast('서버 연결이 끊겼습니다.'); ws.send(JSON.stringify(obj)); }
function act(a)    { if(state) send({ t:'action', revision:state.revision, action:a }); }

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 2500);
}

function $(sel) { return document.querySelector(sel); }
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function svgEl(svgString, cls) {
  const d = el('div', cls || '');
  d.innerHTML = svgString;
  return d;
}
function show(_which, lobby) {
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
    const li = el('li', p.id === roomState.hostId ? 'host' : '', `${p.id === myId ? '👉 ' : ''}${p.name}`);
    ul.appendChild(li);
  });
  const amHost = roomState.hostId === myId;
  const n = roomState.players.length;
  const botCount = roomState.players.filter(p => p.isBot).length;
  const canStart = amHost && n >= 4 && n <= 7;
  $('#btn-start').classList.toggle('hidden', !amHost);
  $('#btn-start').disabled = !canStart;
  let botBtn = $('#btn-add-bot');
  if (amHost && !botBtn) {
    botBtn = el('button', '', '봇 추가');
    botBtn.id = 'btn-add-bot';
    botBtn.onclick = () => send({ t:'add_bot' });
    $('#btn-start').parentElement.insertBefore(botBtn, $('#btn-start'));
    const rmBtn = el('button', '', '봇 빼기');
    rmBtn.id = 'btn-rm-bot';
    rmBtn.onclick = () => send({ t:'remove_bot' });
    $('#btn-start').parentElement.insertBefore(rmBtn, $('#btn-start'));
  }
  if (botBtn) {
    botBtn.disabled = n >= 7;
    const rm = $('#btn-rm-bot');
    if (rm) rm.disabled = botCount === 0;
  }
  const hint = n < 4
    ? `4명 이상 필요 — 지금 ${n}명 (봇 ${botCount}). 봇 추가로 채우기`
    : n > 7 ? '7명 초과'
    : amHost ? `준비 완료 (${n}명, 봇 ${botCount})` : '호스트가 시작을 기다리는 중...';
  $('#start-hint').textContent = hint;
}

function renderGame() {
  renderOpponents();
  renderMe();
  renderCenter();
  renderChoiceModal();
  renderLog();
  renderEndOverlay();
  positionOpponents();
  updateVisualState();
  document.querySelectorAll('.card.playable').forEach(c => makeInteractive(c, c.title || c.textContent.trim()));
  document.querySelectorAll('.deck-pile.clickable').forEach(c => makeInteractive(c,'판정 카드 뽑기'));
}

function renderChoiceModal() {
  const modal = $('#choice-modal');
  modal.innerHTML = '';
  if (!state.pending || state.pending.responder !== myId) return;
  const p = state.pending;
  const me = state.players.find(pl => pl.id === myId);

  if (p.type === 'death_discard' && p.cards) {
    modal.appendChild(el('div','choice-title','폐기 순서를 선택하세요 (마지막 선택 카드가 더미 맨 위)'));
    const ordered=[];
    const row=el('div','choice-cards');
    const confirm=el('button','primary','선택 순서 확정'); confirm.disabled=true;
    const redraw=()=>{
      row.innerHTML='';
      p.cards.forEach(c=>{
        const cd=renderCard(c,'hand-card');
        const i=ordered.indexOf(c.id);
        cd.classList.add('playable');
        if(i>=0){cd.classList.add('selected');cd.appendChild(el('div','order-number',String(i+1)));}
        cd.onclick=()=>{if(i>=0) ordered.splice(i,1);else ordered.push(c.id);redraw();};
        makeInteractive(cd,cd.title);
        row.appendChild(cd);
      });
      confirm.disabled=ordered.length!==p.cards.length;
    };
    confirm.onclick=()=>act({type:'order_discard',cardIds:ordered});
    modal.append(row,confirm);redraw();return;
  }
  if (p.type === 'general_store') {
    modal.appendChild(el('div', 'choice-title', '🏪 잡화점 — 카드 하나 선택'));
    const row = el('div', 'choice-cards');
    p.cards.forEach(c => {
      const cd = renderCard(c, 'hand-card');
      cd.classList.add('playable');
      cd.onclick = () => act({ type: 'pick_card', cardId: c.id });
      row.appendChild(cd);
    });
    modal.appendChild(row);
    return;
  }
  if (p.type === 'kit_carlson_pick') {
    modal.appendChild(el('div', 'choice-title', '🔍 키트 칼슨 — 3장 중 2장 선택 (나머진 덱 위로)'));
    if (!p.cards) return;
    const selected = new Set();
    const row = el('div', 'choice-cards');
    p.cards.forEach(c => {
      const cd = renderCard(c, 'hand-card');
      cd.classList.add('playable');
      cd.onclick = () => {
        if (selected.has(c.id)) { selected.delete(c.id); cd.classList.remove('selected'); }
        else if (selected.size < 2) { selected.add(c.id); cd.classList.add('selected'); }
      };
      row.appendChild(cd);
    });
    modal.appendChild(row);
    const confirm = el('button', 'primary', '2장 선택 확정');
    confirm.onclick = () => { if (selected.size !== 2) return toast('2장 선택'); act({ type: 'pick_cards', cardIds: [...selected] }); };
    modal.appendChild(confirm);
    return;
  }
  if (p.type === 'draw_check' && me?.character?.id === 'lucky_duke' && p.flips && p.flips.length >= 1 && !p.resolved) {
    modal.appendChild(el('div', 'choice-title', `🍀 러키 듀크 — 유리한 결과 선택 (${p.label})`));
    const row = el('div', 'choice-cards');
    p.flips.forEach(c => {
      const cd = renderCard(c, 'hand-card');
      cd.classList.add('playable');
      cd.onclick = () => act({ type: 'lucky_duke_pick', cardId: c.id });
      row.appendChild(cd);
    });
    modal.appendChild(row);
    return;
  }
}

// ---------- opponents: seats arranged clockwise around the central table ----------
function renderOpponents() {
  const box = $('#opponents'); box.innerHTML = '';
  const me = state.players.find(p => p.id === myId);
  const mySeat = me ? me.seat : 0;
  const n = state.players.length;
  const others = state.players.filter(p => p.id !== myId).sort((a,b) =>
    ((a.seat - mySeat + n) % n) - ((b.seat - mySeat + n) % n));
  for (const p of others) box.appendChild(renderPlayerCard(p));
}

function positionOpponents() {
  const opps = $('#opponents').children;
  // Reading clockwise from the local player at the bottom.
  const seats = {
    1:['1 / 2 / 2 / 4'],
    2:['2 / 1 / 3 / 2','2 / 4 / 3 / 5'],
    3:['2 / 1 / 3 / 2','1 / 2 / 2 / 4','2 / 4 / 3 / 5'],
    4:['2 / 1 / 3 / 2','1 / 2 / 2 / 3','1 / 3 / 2 / 4','2 / 4 / 3 / 5'],
    5:['3 / 1 / 4 / 2','1 / 1 / 2 / 2','1 / 2 / 2 / 4','1 / 4 / 2 / 5','3 / 4 / 4 / 5'],
    6:['3 / 1 / 4 / 2','2 / 1 / 3 / 2','1 / 2 / 2 / 3','1 / 3 / 2 / 4','2 / 4 / 3 / 5','3 / 4 / 4 / 5'],
  };
  const arena = $('#arena');
  arena.dataset.seats = String(opps.length);
  for (let i=0; i<opps.length; i++) opps[i].style.setProperty('--seat', seats[opps.length]?.[i] || 'auto');
}

function updateVisualState() {
  const turn = state.turnPlayerId===myId;
  $('#game-room').textContent = roomState?.code ? '방 '+roomState.code : '';
  $('#me-panel').classList.toggle('my-turn',turn && !state.ended);
  $('#hand-count').textContent = state.me ? state.me.hand.length+'장' : '';
  const hint = $('#hand-hint');
  hint.textContent = picking?.needs==='player' ? '대상 플레이어 선택' :
    picking?.needs==='card' ? '대상 카드 선택' :
    picking?.needs==='ownHand2' ? '손패 두 장 선택' :
    state.pending?.responder===myId ? '내 응답 차례' :
    turn && state.turnPhase==='play' && !state.pending ? '카드를 선택해 사용' :
    turn && state.turnPhase==='discard' && !state.pending ? '버릴 카드 선택' : '';
  if (picking) {
    const cancel = el('button','cancel-pick','선택 취소');
    cancel.onclick = () => { picking=null; render(); };
    $('#me-actions').appendChild(cancel);
  }
  const hp = Object.fromEntries(state.players.map(p=>[p.id,p.hp]));
  if (lastVisual) {
    for (const d of document.querySelectorAll('.player')) {
      if (lastVisual.hp[d.dataset.playerId] > hp[d.dataset.playerId]) d.classList.add('damage-flash');
    }
    if (lastVisual.hp[myId] > hp[myId]) $('#me-panel').classList.add('damage-flash');
    else $('#me-panel').classList.remove('damage-flash');
    if (state.me?.hand.length > lastVisual.hand) $('#me-hand').classList.add('hand-arrival');
    else $('#me-hand').classList.remove('hand-arrival');
  }
  lastVisual = {hp,hand:state.me?.hand.length||0};
}

function renderPlayerCard(p) {
  const d = el('div', 'player');
  d.dataset.playerId = p.id;
  if (state.pending?.responder === p.id) d.classList.add('responding');
  if (p.id === state.turnPlayerId) d.classList.add('turn');
  if (!p.alive) d.classList.add('dead');
  if (picking && picking.needs === 'player' && picking.filter(p)) {
    d.classList.add('selectable');
    d.onclick = () => chooseTarget(p);
    makeInteractive(d, p.name + ' 선택');
  }

  // Head: portrait + name + role shield
  const head = el('div', 'player-head');
  const portrait = portraitFor(p, 'player-portrait');
  head.appendChild(portrait);
  const nameWrap = el('div','player-identity');
  const displayName = el('div','player-name',p.name);
  displayName.title = p.name; nameWrap.appendChild(displayName);
  if(p.character) nameWrap.appendChild(el('div','player-char',p.character.name));
  head.appendChild(nameWrap);
  if (p.role) {
    head.appendChild(svgEl(ROLE_SVG[p.role], 'role-shield ' + p.role));
  }
  d.appendChild(head);

  d.appendChild(renderHealth(p));
  if (!p.alive) d.appendChild(el('div','seat-status','탈락'));
  else if (state.pending?.responder === p.id) d.appendChild(el('div','seat-status','응답 중'));
  else if (p.id === state.turnPlayerId) d.appendChild(el('div','seat-status','현재 턴'));
  else if (d.classList.contains('selectable')) d.appendChild(el('div','seat-status','선택 가능'));

  const stats = el('div', 'stats-row');
  stats.innerHTML = `<span>손패 <b>${p.handCount}</b></span><span>사거리 <b>${rangeOf(p)}</b></span>`;
  d.appendChild(stats);

  // Equipment (inPlay)
  const ip = el('div', 'inplay-row');
  (p.inPlay || []).forEach(c => {
    const miniC = renderCard(c, 'mini');
    if (picking && picking.needs === 'card' && picking.ownerFilter && picking.ownerFilter(p)) {
      miniC.classList.add('playable');
      miniC.onclick = ev => { ev.stopPropagation(); chooseCardTarget(p, c); };
    }
    ip.appendChild(miniC);
  });
  if (picking && picking.needs === 'card' && picking.ownerFilter && picking.ownerFilter(p) && p.handCount > 0 && picking.allowHand) {
    const h = el('div', 'card mini playable');
    h.innerHTML = `<div class="card-illus">${ICONS.back}</div><div class="card-name">손 ×${p.handCount}</div>`;
    h.onclick = ev => { ev.stopPropagation(); chooseCardTarget(p, { id:'hand' }); };
    ip.appendChild(h);
  }
  d.appendChild(ip);

  return d;
}

// ---------- me panel ----------
function renderMe() {
  const me = state.players.find(p => p.id === myId);
  const myPriv = state.me;
  if (!me || !myPriv) return;

  const badge = $('#me-badge'); badge.innerHTML = '';
  badge.appendChild(portraitFor(me, 'me-portrait'));
  const nameWrap = el('div', 'me-nameline');
  const nameLine = el('div', 'me-name', me.name);
  nameLine.appendChild(svgEl(ROLE_SVG[myPriv.role], 'role-shield ' + myPriv.role));
  nameLine.appendChild(el('span', 'muted', ROLE_KO[myPriv.role]));
  nameWrap.appendChild(nameLine);
  if (me.character) nameWrap.appendChild(el('div', 'me-char', me.character.name));
  badge.appendChild(nameWrap);

  const stats = $('#me-stats'); stats.innerHTML = '';
  stats.appendChild(renderHealth(me));
  stats.appendChild(el('div', '', `사거리 ${rangeOf(me)}  |  손패 ${myPriv.hand.length}`));
  if (me.character?.ability) stats.appendChild(el('div', 'ability', me.character.ability));

  const ip = $('#me-inplay'); ip.innerHTML = '';
  me.inPlay.forEach(c => {
    const cd=renderCard(c,'mini');
    if(picking?.needs==='card' && picking.ownerFilter(me)){
      cd.classList.add('playable');cd.onclick=()=>chooseCardTarget(me,c);
    }
    ip.appendChild(cd);
  });
  if(picking?.needs==='card' && picking.ownerFilter(me) && picking.allowHand && myPriv.hand.length>1){
    const b=el('button','','내 손패 무작위 1장');b.onclick=()=>chooseCardTarget(me,{id:'hand'});ip.appendChild(b);
  }

  const hand = $('#me-hand'); const handScroll=hand.scrollLeft; hand.innerHTML = '';
  myPriv.hand.forEach(c => {
    const cd = renderCard(c, 'hand-card');
    if (canSelectHand(c)) { cd.classList.add('playable'); cd.onclick = () => tryPlay(c); }
    if(picking?.needs==='ownHand2' && picking.picked.includes(c.id)) cd.classList.add('selected');
    hand.appendChild(cd);
  });

  hand.scrollLeft=handScroll;
  renderActions(me, myPriv);
}

function renderActions(me, myPriv) {
  const box = $('#me-actions'); box.innerHTML = '';
  if(state.ended) return;
  if (state.pending) {
    if(state.pending.responder===myId) return renderPendingPrompt(me,myPriv,box);
    box.append(el('div','muted','다른 플레이어 응답 대기 중'));return;
  }
  if(!me.alive){box.append(el('div','muted','사망 — 게임 관전 중'));return;}
  if(me.character?.id==='sid_ketchum' && me.hp<me.maxHp && myPriv.hand.length>=2){
    const b=el('button','','시드: 2장 버리고 HP+1');b.onclick=()=>sidHeal();box.appendChild(b);
  }
  const myTurn = state.turnPlayerId === myId;
  if (!myTurn) {
    const t = state.players.find(p => p.id === state.turnPlayerId);
    box.append(el('div', 'muted', `${t?.name || '???'} 턴`));
    return;
  }
  if (state.turnPhase === 'draw') {
    if (me.character?.id === 'kit_carlson') {
      box.append(el('div','','키트: 3장 중 2장 선택'));
      const b = el('button', 'primary', '3장 보기'); b.onclick = () => act({type:'draw'}); box.appendChild(b);
      return;
    }
    if (me.character?.id === 'jesse_jones') {
      box.append(el('div','','제시: 첫 장 어디서?'));
      const b1 = el('button','','덱에서 2장'); b1.onclick = () => act({type:'draw'});
      const b2 = el('button','primary','다른 사람 손에서'); b2.onclick = () => { picking = {
        needs:'player', filter: p => p.id !== myId && p.alive && p.handCount > 0,
        onPick: p => { picking=null; act({type:'draw', jesseTarget: p.id}); render(); }
      }; render(); };
      box.append(b1, b2);
      return;
    }
    if (me.character?.id === 'pedro_ramirez' && state.discardTop) {
      box.append(el('div','','페드로: 첫 장 어디서?'));
      const b1 = el('button','','덱에서 2장'); b1.onclick = () => act({type:'draw'});
      const b2 = el('button','primary','버린 더미에서 + 덱 1장'); b2.onclick = () => act({type:'draw', pedroDiscard:true});
      box.append(b1, b2);
      return;
    }
    const b = el('button', 'primary', '2장 드로우'); b.onclick = () => act({type:'draw'}); box.appendChild(b);
    return;
  }
  if (state.turnPhase === 'play') {
    const end = el('button', 'primary', '턴 종료'); end.onclick = () => act({type:'end_turn'}); box.appendChild(end);
    return;
  }
  if (state.turnPhase === 'discard') {
    const over = Math.max(0,myPriv.hand.length - me.hp);
    box.append(el('div', '', `${over}장 버려야 함 — 카드 클릭`));
    const end = el('button', 'primary', '턴 종료'); end.disabled = over > 0; end.onclick = () => act({type:'end_turn'}); box.appendChild(end);
  }
}

function renderPendingPrompt(me, myPriv, box) {
  const p = state.pending;
  if (p.type==='rescue') {
    box.append(el('div','',`생존하려면 체력 ${p.needed} 회복 필요`));
    if(state.players.filter(x=>x.alive).length>2){
      myPriv.hand.filter(c=>c.type==='beer').forEach(c=>{
        const b=el('button','primary','맥주 사용');b.onclick=()=>act({type:'rescue_beer',cardId:c.id});box.appendChild(b);
      });
    }
    if(me.character?.id==='sid_ketchum' && myPriv.hand.length>=2){const b=el('button','primary','시드 능력으로 회복');b.onclick=()=>sidHeal();box.appendChild(b);}
    const decline=el('button','','회복하지 않고 사망');decline.onclick=()=>act({type:'accept_death'});box.appendChild(decline);return;
  }
  if(p.type==='death_discard'){box.append(el('div','','중앙에서 카드 폐기 순서를 선택'));return;}
  if (p.type === 'bang_reaction') {
    box.append(el('div','',`Bang! 응답 (${p.missedGot}/${p.missedNeeded})`));
    if (!p.barrelUsed && me.inPlay.some(c=>c.type==='barrel')) {const b=el('button','','배럴 뽑기');b.onclick=()=>act({type:'barrel_flip',which:'physical'});box.appendChild(b);}
    if (!p.jourdonnaisUsed && me.character?.id==='jourdonnais') {const b=el('button','','주르도네 능력 판정');b.onclick=()=>act({type:'barrel_flip',which:'innate'});box.appendChild(b);}
    myPriv.hand.filter(c => c.type === 'missed' || (me.character?.id === 'calamity_janet' && c.type === 'bang'))
      .forEach(c => { const b = el('button','primary', `${META[c.type].ko} 내기`); b.onclick = () => act({type:'play_missed', cardId:c.id}); box.appendChild(b); });
    const hit = el('button','','맞음 (HP-1)'); hit.onclick = () => act({type:'take_hit'}); box.appendChild(hit);
    return;
  }
  if (p.type === 'gatling_reaction') {
    box.append(el('div','','개틀링 응답'));
    if (!p.barrelUsed && me.inPlay.some(c=>c.type==='barrel')) {const b=el('button','','배럴 뽑기');b.onclick=()=>act({type:'barrel_flip',which:'physical'});box.appendChild(b);}
    if (!p.jourdonnaisUsed && me.character?.id==='jourdonnais') {const b=el('button','','주르도네 능력 판정');b.onclick=()=>act({type:'barrel_flip',which:'innate'});box.appendChild(b);}
    myPriv.hand.filter(c => c.type === 'missed' || (me.character?.id === 'calamity_janet' && c.type === 'bang'))
      .forEach(c => { const b = el('button','primary', `${META[c.type].ko} 내기`); b.onclick = () => act({type:'play_missed', cardId:c.id}); box.appendChild(b); });
    const hit = el('button','','맞음 (HP-1)'); hit.onclick = () => act({type:'take_hit'}); box.appendChild(hit);
    return;
  }
  if (p.type === 'indians_reaction') {
    box.append(el('div','','인디언 — Bang! 아니면 HP-1'));
    myPriv.hand.filter(c => c.type === 'bang' || (me.character?.id === 'calamity_janet' && c.type === 'missed'))
      .forEach(c => { const b = el('button','primary', `${META[c.type].ko} 내기`); b.onclick = () => act({type:'play_bang', cardId:c.id}); box.appendChild(b); });
    const hit = el('button','','맞음 (HP-1)'); hit.onclick = () => act({type:'take_hit'}); box.appendChild(hit);
    return;
  }
  if (p.type === 'duel_reaction') {
    box.append(el('div','','결투 — Bang! 아니면 HP-1'));
    myPriv.hand.filter(c => c.type === 'bang' || (me.character?.id === 'calamity_janet' && c.type === 'missed'))
      .forEach(c => { const b = el('button','primary', `${META[c.type].ko} 내기`); b.onclick = () => act({type:'play_bang', cardId:c.id}); box.appendChild(b); });
    const hit = el('button','','패배 (HP-1)'); hit.onclick = () => act({type:'take_hit'}); box.appendChild(hit);
    return;
  }
  if (p.type === 'general_store') {
    box.append(el('div','','🏪 잡화점 — 중앙 모달에서 하나 선택'));
    return;
  }
  if (p.type === 'kit_carlson_pick') {
    box.append(el('div','','🔍 키트 — 중앙 모달에서 2장 선택'));
    return;
  }
  if (p.type === 'black_jack_choice') {
    if (!p.secondCard) { box.append(el('div','','블랙잭 선택 대기 중...')); return; }
    const lbl = el('div','','블랙잭 — 2번째 카드 공개');
    box.appendChild(lbl);
    const cardPreview = renderCard(p.secondCard, 'hand-card');
    box.appendChild(cardPreview);
    const red = p.secondCard.suit === 'hearts' || p.secondCard.suit === 'diamonds';
    const b1 = el('button','primary', red ? '공개 (♥/♦ 보너스 받기)' : '공개 (보너스 없음, 정보만 노출)');
    b1.onclick = () => act({type:'bj_reveal'});
    box.appendChild(b1);
    return;
  }
  if (p.type === 'draw_check') {
    const isLucky = me.character?.id === 'lucky_duke';
    if (isLucky && p.flips && p.flips.length >= 1 && !p.resolved) {
      box.append(el('div','','🍀 러키 듀크 — 중앙 모달에서 1장 선택'));
      return;
    }
    const flipsStr = p.flipsAllowed > 1 ? ` (${p.flipCount + 1}/${p.flipsAllowed}회차)` : '';
    box.append(el('div','',`🎯 ${p.label} — 덱 클릭!${flipsStr}`));
    return;
  }
}

function sidHeal() {
  picking = { needs: 'ownHand2', picked: [] };
  toast('손패 2장 선택');
  render();
}

// ---------- center table ----------
function renderCenter() {
  $('#deck-count').textContent = state.deckCount;

  // Make deck pile clickable during draw_check
  const deckPile = document.querySelector('.deck-pile');
  deckPile.classList.remove('clickable');
  deckPile.onclick = null;
  deckPile.removeAttribute('tabindex'); deckPile.removeAttribute('role'); deckPile.removeAttribute('aria-label'); deckPile.onkeydown=null;
  if (state.pending && state.pending.type === 'draw_check' && state.pending.responder === myId) {
    const isLucky = state.me && state.players.find(p => p.id === myId)?.character?.id === 'lucky_duke';
    const needClick = !isLucky || !state.pending.flips || state.pending.flips.length === 0;
    if (needClick && !state.pending.resolved) {
      deckPile.classList.add('clickable');
      deckPile.onclick = () => act({ type: 'click_draw' });
    }
  }

  const playedPile = $('#played-pile');
  playedPile.innerHTML = '<div class="pile-label">최근 플레이</div>';
  if (state.lastPlay) {
    const who = state.players.find(p => p.id === state.lastPlay.by);
    const target = state.lastPlay.target ? state.players.find(p => p.id === state.lastPlay.target) : null;
    const cd = renderCard(state.lastPlay.card, 'big');
    const key = JSON.stringify(state.lastPlay);
    if (playedPile.dataset.play !== key) cd.classList.add('new-play');
    playedPile.dataset.play = key;
    playedPile.appendChild(cd);
    const lbl = el('div', '', `${who?.name || '?'}${target ? ' → ' + target.name : ''}`);
    lbl.className = 'played-by';
    playedPile.appendChild(lbl);
  }

  const discardPile = $('#discard-pile');
  discardPile.innerHTML = '<div class="pile-label">버린 더미</div>';
  if (state.discardTop) discardPile.appendChild(renderCard(state.discardTop, 'mini'));

  const reveal = $('#reveal-slot');
  reveal.innerHTML = '';
  if (state.lastReveal) {
    const who = state.players.find(p => p.id === state.lastReveal.by);
    reveal.appendChild(document.createTextNode(`${who?.name || '?'} — ${state.lastReveal.label}: `));
    reveal.appendChild(renderCard(state.lastReveal.card, 'mini'));
    if (state.lastReveal.extraCard) {
      reveal.appendChild(document.createTextNode(state.lastReveal.awaitingChoice?' (선택 후보:':' (버린:'));
      reveal.appendChild(renderCard(state.lastReveal.extraCard, 'mini'));
      reveal.appendChild(document.createTextNode(')'));
    }
  }

  const t = state.players.find(p => p.id === state.turnPlayerId);
  const phaseKo = { draw:'드로우', play:'플레이', discard:'버리기' }[state.turnPhase] || state.turnPhase;
  const myTurn = state.turnPlayerId === myId;
  const turnBanner = $('#turn-banner');
  turnBanner.classList.toggle('active', myTurn);
  turnBanner.replaceChildren(el('span','turn-name',myTurn ? '내 턴' : (t?.name || '?')+' 턴'), el('span','turn-phase',phaseKo));

  const pb = $('#pending-banner'); pb.innerHTML = '';
  if (state.pending) {
    const r = state.players.find(p => p.id === state.pending.responder);
    const label = {
      bang_reaction:     'Bang! 응답 대기',
      gatling_reaction:  '개틀링 응답 대기',
      indians_reaction:  '인디언 응답 대기',
      duel_reaction:     '결투 진행 중',
      general_store:     '잡화점 선택',
      kit_carlson_pick:  '키트 선택',
      black_jack_choice: '블랙잭 선택',
      draw_check:        '🎯 ' + (state.pending.label || '뽑기'),
      rescue: '생존 방법 선택',
      death_discard: '폐기 순서 선택',
    }[state.pending.type] || state.pending.type;
    pb.textContent = state.pending.responder===myId ? '내 응답 · '+label : label+' — '+(r?.name || '?');
    pb.classList.toggle('needs-response',state.pending.responder===myId);
  }
}

// ---------- end game ----------
let endShown = false;
function renderEndOverlay() {
  if (!state.ended) { endShown = false; const ex = document.querySelector('.end-overlay'); if (ex) ex.remove(); return; }
  if (endShown) return;
  endShown = true;
  const winText = state.winner === 'sheriff' ? '보안관/부관 승' : state.winner === 'outlaws' ? '무법자 승' : state.winner === 'renegade' ? '배신자 승' : '무승부';
  const overlay = el('div', 'end-overlay');
  const panel = el('div', 'end-panel');
  panel.appendChild(el('h2', '', winText));
  state.players.forEach(p => {
    const line = el('div', 'end-reveal-line');
    line.appendChild(portraitFor(p, 'player-portrait'));
    line.appendChild(document.createTextNode(` ${p.name} — `));
    line.appendChild(svgEl(ROLE_SVG[p.role] || ICONS.back, 'role-shield ' + p.role));
    line.appendChild(document.createTextNode(` ${ROLE_KO[p.role] || '?'}`));
    panel.appendChild(line);
  });
  const btn = el('button', 'primary', '새로고침');
  btn.onclick = () => location.reload();
  btn.style.marginTop = '20px';
  panel.appendChild(btn);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}

// ---------- card rendering ----------
function renderCard(c, size) {
  const m = META[c.type] || { ko:c.type, kind:'brown' };
  const kindCls = m.kind === 'weapon' ? 'weapon' : m.kind;
  const d = el('div', `card ${size || ''} ${kindCls}`);
  const red = c.suit === 'hearts' || c.suit === 'diamonds';
  const sch = c.suit === 'hearts' ? '♥' : c.suit === 'diamonds' ? '♦' : c.suit === 'clubs' ? '♣' : '♠';
  d.classList.add(red ? 'suit-red' : 'suit-black');

  const top = el('div', 'card-top');
  top.innerHTML = `<span>${c.rank}</span><span class="card-suit">${sch}</span>`;
  d.appendChild(top);

  const illus = el('div', 'card-illus');
  illus.innerHTML = ICONS[c.type] || ICONS.back;
  d.appendChild(illus);

  let name = m.ko;
  if (m.range) name = `${m.ko} (${m.range})`;
  d.appendChild(el('div', 'card-name', name));

  if (size === 'hand-card') d.appendChild(el('div','card-help',CARD_HELP[c.type] || ''));
  d.title = name + (CARD_HELP[c.type] ? ' — '+CARD_HELP[c.type] : '') + ' ('+c.rank+sch+')';

  d.dataset.id = c.id;
  return d;
}

// ---------- play dispatch ----------
function canPlayNow(c) {
  if (!state || state.ended) return false;
  const me = state.players.find(p => p.id === myId);
  if(!me?.alive) return false;
  if (state.pending) return false;
  if (state.turnPlayerId !== myId) return false;
  if (state.turnPhase === 'discard') return state.me.hand.length > me.hp;
  if (state.turnPhase !== 'play') return false;
  if (c.type === 'bang') {
    const w = me.inPlay.find(x => META[x.type].slot === 'weapon');
    const unlimited = (w && w.type === 'volcanic') || me.character?.id === 'willy_the_kid';
    if (state.bangsPlayed >= 1 && !unlimited) return false;
  }
  if (c.type === 'missed') {
    if (me.character?.id !== 'calamity_janet') return false;
    const w = me.inPlay.find(x => META[x.type].slot === 'weapon');
    const unlimited = (w && w.type === 'volcanic') || me.character?.id === 'willy_the_kid';
    if (state.bangsPlayed >= 1 && !unlimited) return false;
  }
  const m = META[c.type];
  // A different weapon can replace the old one; duplicate names cannot.
  if (m.slot==='weapon' && me.inPlay.some(x=>x.type===c.type)) return false;
  if (m.kind === 'blue' && m.slot !== 'weapon' && m.slot !== 'jail' && me.inPlay.some(x => META[x.type].slot === m.slot)) return false;
  return true;
}

function canSelectHand(c) {
  const me=state?.players.find(p=>p.id===myId);
  const rescue=state?.pending?.type==='rescue' && state.pending.responder===myId;
  if(picking?.needs==='ownHand2' && me?.alive && !state.ended && me.character?.id==='sid_ketchum' && (!state.pending || rescue)) return true;
  return canPlayNow(c);
}

function tryPlay(c) {
  const me = state.players.find(p => p.id === myId);
  if (picking && picking.needs === 'ownHand2') {
    if(!canSelectHand(c)) return;
    if(picking.picked.includes(c.id)){picking.picked=picking.picked.filter(id=>id!==c.id);render();return;}
    picking.picked.push(c.id);
    if (picking.picked.length === 2) {
      act({type:'sid_heal', card1:picking.picked[0], card2:picking.picked[1]});
      picking = null; render();
    } else {toast('1장 더');render();}
    return;
  }
  if (!canPlayNow(c)) return;
  if (state.turnPhase === 'discard') { act({type:'discard', cardId:c.id}); return; }

  const t = c.type;
  const needsPlayerTarget = ['bang','panic','cat_balou','duel','jail'];
  const needsCardTarget   = ['panic','cat_balou'];
  const effType = (me.character?.id === 'calamity_janet' && t === 'missed') ? 'bang' : t;

  if (effType === 'bang' || needsPlayerTarget.includes(t)) {
    picking = {
      needs: 'player',
      filter: p => {
        if (!p.alive) return false;
        if(p.id===myId && !needsCardTarget.includes(t)) return false;
        if(needsCardTarget.includes(t) && p.handCount<=(p.id===myId?1:0) && !p.inPlay.length) return false;
        if (effType === 'bang') return dist(me, p) <= rangeOf(me);
        if (t === 'panic') return p.id===myId || dist(me, p) <= 1;
        if (t === 'jail') return p.role !== 'sheriff' && !p.inPlay.some(x => x.type === 'jail');
        return true;
      },
      onPick: tp => {
        picking = null;
        if (needsCardTarget.includes(t)) {
          picking = {
            needs: 'card',
            ownerFilter: pp => pp.id === tp.id,
            allowHand: true,
            onPick: (pp, cc) => {
              picking = null;
              act({ type:'play', cardId:c.id, target:tp.id, cardTarget: cc.id, asBang: t==='missed' && me.character?.id==='calamity_janet' });
              render();
            }
          };
          toast(`${tp.name} 카드 선택 (ESC 취소)`);
          render();
        } else {
          act({ type:'play', cardId:c.id, target:tp.id, asBang: t==='missed' && me.character?.id==='calamity_janet' });
          render();
        }
      }
    };
    toast('대상 선택 (ESC 취소)');
    render();
    if(needsCardTarget.includes(t) && picking.filter(me)){
      const b=el('button','','내 카드 대상 선택');b.onclick=()=>chooseTarget(me);$('#me-actions').appendChild(b);
    }
    return;
  }

  act({ type:'play', cardId:c.id });
}

function chooseTarget(p) { if (picking && picking.needs === 'player') picking.onPick(p); }
function chooseCardTarget(p, c) { if (picking && picking.needs === 'card') picking.onPick(p, c); }

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && picking) { picking = null; toast('취소'); render(); }
});

function dist(from, to) {
  const alive = state.players.filter(p => p.alive).sort((a,b) => a.seat - b.seat);
  const fi = alive.indexOf(from), ti = alive.indexOf(to);
  const n = alive.length;
  let d = Math.min(Math.abs(fi - ti), n - Math.abs(fi - ti));
  if (to.inPlay.some(c => c.type === 'mustang')) d++;
  if (to.character?.id === 'paul_regret') d++;
  if (from.inPlay.some(c => c.type === 'scope')) d--;
  if (from.character?.id === 'rose_doolan') d--;
  return Math.max(1, d);
}
function rangeOf(p) {
  const w = p.inPlay.find(c => META[c.type].slot === 'weapon');
  if (w) return { volcanic:1, schofield:2, remington:3, carabine:4, winchester:5 }[w.type];
  return 1;
}

function renderLog() {
  const lg = $('#log'); const nearBottom=lg.scrollHeight-lg.scrollTop-lg.clientHeight<40; const oldTop=lg.scrollTop; lg.innerHTML = '';
  (state.log || []).forEach(line => lg.appendChild(el('div', 'entry', line)));
  lg.scrollTop = nearBottom ? lg.scrollHeight : oldTop;
}

window.act = act;
connect();
