import {Game} from '../server/game.js';
const res={games:0,ended:0,actions:0,stalled:0,exceptions:0,conservationFailures:0,limit:0,byWinner:{},characters:{},reasons:{}};
const record=(key)=>res.reasons[key]=(res.reasons[key]||0)+1;
let seed=3773724;
Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<200;i++){
 const n=4+i%4;
 const g=new Game(Array.from({length:n},(_,j)=>({id:'p'+j,name:'P'+j,isBot:true})));
 res.games++;for(const p of g.players) res.characters[p.character.id]=(res.characters[p.character.id]||0)+1;
 for(let a=0;a<5000;a++){
  const cards=[...g.deck,...g.discard,...g.players.flatMap(p=>[...p.hand,...p.inPlay]),...g.pending.filter(x=>['general_store','kit_carlson_pick'].includes(x.type)).flatMap(x=>x.cards),...g.pending.filter(x=>x.type==='draw_check' && x.flips && !x.resolved).flatMap(x=>x.flips)];
  if(cards.length!==80||cards.some(x=>!x)||new Set(cards.map(x=>x.id)).size!==80){res.conservationFailures++;record('card conservation '+cards.length);break}
  if(g.ended){res.ended++;res.byWinner[g.winner]=(res.byWinner[g.winner]||0)+1;break}
  const actor=g.currentActorId(),act=g.botAction(actor);
  if(!act){res.stalled++;record('no bot action: '+(g.pending[0]?.type||g.phase));break}
  try{g.action(actor,act);res.actions++}catch(e){res.exceptions++;record(e.message);break}
  if(a===4999){res.limit++;record('action limit')}
 }
}
console.log(JSON.stringify(res,null,2))

if(res.ended!==res.games || res.exceptions || res.stalled || res.conservationFailures || res.limit) process.exitCode=1;
