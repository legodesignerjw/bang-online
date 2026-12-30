// Card type keys
export const C = {
  BANG: 'bang', MISSED: 'missed', BEER: 'beer',
  STAGECOACH: 'stagecoach', WELLS_FARGO: 'wells_fargo',
  GENERAL_STORE: 'general_store', INDIANS: 'indians',
  DUEL: 'duel', GATLING: 'gatling', SALOON: 'saloon',
  PANIC: 'panic', CAT_BALOU: 'cat_balou',
  VOLCANIC: 'volcanic', SCHOFIELD: 'schofield', REMINGTON: 'remington',
  CARABINE: 'carabine', WINCHESTER: 'winchester',
  BARREL: 'barrel', SCOPE: 'scope', MUSTANG: 'mustang',
  JAIL: 'jail', DYNAMITE: 'dynamite',
};

export const META = {
  [C.BANG]:          { kind:'brown', label:'Bang!',         ko:'뱅!' },
  [C.MISSED]:        { kind:'brown', label:'Missed!',       ko:'빗나감!',   reactive:true },
  [C.BEER]:          { kind:'brown', label:'Beer',          ko:'맥주' },
  [C.STAGECOACH]:    { kind:'brown', label:'Stagecoach',    ko:'역마차' },
  [C.WELLS_FARGO]:   { kind:'brown', label:'Wells Fargo',   ko:'웰스파고' },
  [C.GENERAL_STORE]: { kind:'brown', label:'General Store', ko:'잡화점' },
  [C.INDIANS]:       { kind:'brown', label:'Indians',       ko:'인디언 습격' },
  [C.DUEL]:          { kind:'brown', label:'Duel',          ko:'결투' },
  [C.GATLING]:       { kind:'brown', label:'Gatling',       ko:'개틀링' },
  [C.SALOON]:        { kind:'brown', label:'Saloon',        ko:'살롱' },
  [C.PANIC]:         { kind:'brown', label:'Panic!',        ko:'공포!' },
  [C.CAT_BALOU]:     { kind:'brown', label:'Cat Balou',     ko:'캣 벨루' },

  [C.VOLCANIC]:   { kind:'blue', slot:'weapon', range:1, unlimited:true, label:'Volcanic',   ko:'볼카닉' },
  [C.SCHOFIELD]:  { kind:'blue', slot:'weapon', range:2,                 label:'Schofield',  ko:'스코필드' },
  [C.REMINGTON]:  { kind:'blue', slot:'weapon', range:3,                 label:'Remington',  ko:'레밍턴' },
  [C.CARABINE]:   { kind:'blue', slot:'weapon', range:4,                 label:'Carabine',   ko:'카빈' },
  [C.WINCHESTER]: { kind:'blue', slot:'weapon', range:5,                 label:'Winchester', ko:'윈체스터' },

  [C.BARREL]:   { kind:'blue', slot:'barrel',   label:'Barrel',   ko:'배럴' },
  [C.SCOPE]:    { kind:'blue', slot:'scope',    label:'Scope',    ko:'조준경' },
  [C.MUSTANG]:  { kind:'blue', slot:'mustang',  label:'Mustang',  ko:'머스탱' },
  [C.JAIL]:     { kind:'blue', slot:'jail',     label:'Jail',     ko:'감옥' },
  [C.DYNAMITE]: { kind:'blue', slot:'dynamite', label:'Dynamite', ko:'다이너마이트' },
};

const COUNTS = {
  [C.BANG]:25, [C.MISSED]:12, [C.BEER]:6, [C.STAGECOACH]:2, [C.WELLS_FARGO]:1,
  [C.GENERAL_STORE]:2, [C.INDIANS]:2, [C.DUEL]:3, [C.GATLING]:1, [C.SALOON]:1,
  [C.PANIC]:4, [C.CAT_BALOU]:4, [C.VOLCANIC]:2, [C.SCHOFIELD]:3,
  [C.REMINGTON]:1, [C.CARABINE]:1, [C.WINCHESTER]:1, [C.BARREL]:2,
  [C.SCOPE]:1, [C.MUSTANG]:2, [C.JAIL]:3, [C.DYNAMITE]:1,
};

const SUITS = ['hearts','diamonds','clubs','spades'];
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

// Prototype deck: generate metadata once deterministically. Only the order is
// randomized per game. This is NOT a transcription of the commercial deck.
// A project owner can supply their own authorized card-definition array.
function prototypeDefinitions() {
  let seed = 0x13c77b31;
  const next = n => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return Math.floor((seed/4294967296)*n); };
  const definitions=[];
  for (const [type,n] of Object.entries(COUNTS)) {
    for(let i=0;i<n;i++) definitions.push(Object.freeze({type,suit:SUITS[next(4)],rank:RANKS[next(13)]}));
  }
  return Object.freeze(definitions);
}
const DEFAULT_DEFINITIONS=prototypeDefinitions();
let nextId=1;
export function buildDeck(definitions=DEFAULT_DEFINITIONS) {
  if (!Array.isArray(definitions) || definitions.length!==80 || !definitions.every(c=>c && Object.hasOwn(META,c.type) && SUITS.includes(c.suit) && RANKS.includes(c.rank))) throw new Error('올바른 카드 정의 80장이 필요합니다');
  for(const [type,count] of Object.entries(COUNTS)) if(definitions.filter(c=>c.type===type).length!==count) throw new Error('카드 종류별 개수가 맞지 않습니다: '+type);
  return shuffle(definitions.map(c=>({id:'c'+nextId++,type:c.type,suit:c.suit,rank:c.rank})));
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const CHARACTERS = [
  { id:'bart_cassidy',    name:'Bart Cassidy',    hp:4, ability:'피해를 입을 때마다 즉시 1장 드로우' },
  { id:'black_jack',      name:'Black Jack',      hp:4, ability:'드로우 2번째 카드를 공개하고 ♥/♦ 면 1장 추가' },
  { id:'calamity_janet',  name:'Calamity Janet',  hp:4, ability:'Bang! ↔ Missed! 상호 치환' },
  { id:'el_gringo',       name:'El Gringo',       hp:3, ability:'플레이어 공격으로 피해 입으면 가해자 손패 1장 뺏음' },
  { id:'jesse_jones',     name:'Jesse Jones',     hp:4, ability:'드로우 첫 장을 다른 사람 손에서 뽑을 수 있음' },
  { id:'jourdonnais',     name:'Jourdonnais',     hp:4, ability:'상시 배럴 (장착한 배럴과 별개로 각각 판정, 성공마다 방어 1회)' },
  { id:'kit_carlson',     name:'Kit Carlson',     hp:4, ability:'드로우 시 덱 위 3장 중 2장 선택' },
  { id:'lucky_duke',      name:'Lucky Duke',      hp:4, ability:'"뽑기" 효과 시 2장 뒤집고 선택' },
  { id:'paul_regret',     name:'Paul Regret',     hp:3, ability:'다른 사람이 자신을 거리 +1 로 봄' },
  { id:'pedro_ramirez',   name:'Pedro Ramirez',   hp:4, ability:'드로우 첫 장을 버린 더미에서 뽑을 수 있음' },
  { id:'rose_doolan',     name:'Rose Doolan',     hp:4, ability:'다른 사람을 거리 -1 로 봄' },
  { id:'sid_ketchum',     name:'Sid Ketchum',     hp:4, ability:'아무 때나 손패 2장 버리고 HP+1' },
  { id:'slab_the_killer', name:'Slab the Killer', hp:4, ability:'자신의 Bang! 은 Missed! 2장으로만 막음' },
  { id:'suzy_lafayette',  name:'Suzy Lafayette',  hp:4, ability:'손패 0 이 되면 즉시 1장 드로우' },
  { id:'vulture_sam',     name:'Vulture Sam',     hp:4, ability:'다른 사람 사망 시 손/장비 모두 흡수' },
  { id:'willy_the_kid',   name:'Willy the Kid',   hp:4, ability:'턴당 Bang! 무제한' },
];
