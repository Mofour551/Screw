let S;
// value,label,color,copies,command,hint
const K={m:[-1,'-1','#0e9f6e',1],g:[0,'سكرو','#14a44d',2],r:[25,'سكرو','#c4161c',2],p:[20,'+20','#222',4]};
for(let i=1;i<=6;i++)K[i]=[i,''+i,'#2563eb',4];
for(let i=7;i<=10;i++)K[i]=[i,''+i,i<9?'#7c3aed':'#db2777',4,i<9?'own':'other',i<9?'بص في ورقتك':'بص في ورقة غيرك'];
Object.assign(K,{kh:[10,'خد وهات','#ea580c',4,'swap'],kb:[10,'خد بس','#b45309',2,'give'],kd:[10,'كعب داير','#0891b2',2,'all'],bs:[10,'بصرة','#be123c',2,'basra'],ss:[10,'شوف وبدّل','#4f46e5',2,'see']});
const HELP={own:'دوس على ورقة من ورقك تشوفها',other:'دوس على ورقة لاعب تاني تشوفها',swap:'اختار ورقتك وبعدين ورقة لاعب تاني',give:'اختار ورقتك وبعدين دوس على أي ورقة للاعب تديهاله',all:'شوف ورقتين من ورقك، أو ورقة من كل لاعب',basra:'ارمي أي ورقة من ورقك',see:'دوس على ورقة لاعب تشوفها',see2:'بدّلها: دوس على ورقتك، أو ورقة لاعب تالت تديهاله'};
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ROUNDS=5;

function deal(players,round){
 const deck=mix(Object.keys(K).flatMap(k=>Array(K[k][3]).fill(k)));
 players.forEach(p=>{p.h=deck.splice(0,4);p.ready=false});
 S={players,round,deck,pile:[deck.pop()],turn:(round-1)%players.length,phase:'peek',count:0,caller:null,held:null,cmd:null,sel:null,show:[],match:false,msg:'كل واحد يبص على ورقتين'};
}
const newGame=n=>deal(n.map(name=>({name,total:0})),1);
function end(){
 const n=S.players.length;S.held=S.cmd=S.sel=null;S.show=[];S.match=false;S.count++;
 S.turn=(S.turn+1)%n;
 if(S.turn===S.caller||S.players.some(p=>!p.h.length))score();
}
function score(){
 const sums=S.players.map(p=>p.h.reduce((a,k)=>a+K[k][0],0)),low=Math.min(...sums),x=S.round===ROUNDS?2:1;
 S.players.forEach((p,i)=>{p.add=(sums[i]===low?0:sums[i]*(i===S.caller?2:1))*x;p.total+=p.add});
 S.phase='end';S.msg=S.caller===null?'في لاعب خلّص ورقه':sums[S.caller]===low?'السكرو طلع صح':'السكرو لبس! نقطه اتضاعفت';
}
function act(p,a,pl,i){
 const P=S.players[p];
 if(a==='ready'){if(S.phase!=='peek')return;P.ready=true;if(S.players.every(q=>q.ready)){S.phase='play';S.msg='يلا نلعب'}return}
 if(a==='next'){if(S.phase==='end')S.round<ROUNDS?deal(S.players,S.round+1):newGame(S.players.map(q=>q.name));return}
 if(S.phase!=='play'||p!==S.turn)return;
 const idle=!S.held&&!S.cmd;
 if(!S.deck.length){const t=S.pile.pop();S.deck=mix(S.pile);S.pile=t?[t]:[]}
 if(a==='draw'&&idle){S.held=S.deck.pop();S.from='deck';S.match=false}
 else if(a==='take'&&idle&&S.pile.length){S.held=S.pile.pop();S.from='pile';S.match=false}
 else if(a==='toss'&&S.held&&S.from==='deck'){
  const k=S.held;S.pile.push(k);S.held=null;S.msg=P.name+' رمى '+K[k][1];
  if(K[k][4])S.cmd=K[k][4];else end();
 }
 else if(a==='match'&&idle)S.match=!S.match;
 else if(a==='screw'&&idle&&S.caller===null&&S.count>=3*S.players.length){S.caller=p;S.msg=P.name+' قال سكرو! 🔩 لفة أخيرة';end()}
 else if((a==='skip'&&S.cmd)||(a==='done'&&S.show.length))end();
 else if(a==='card')card(p,pl,i);
}
function card(p,pl,i){
 const P=S.players[p],Q=S.players[pl];if(!Q||Q.h[i]===undefined)return;
 const mine=pl===p,c=S.cmd;
 if(S.held){if(!mine)return;S.pile.push(Q.h[i]);Q.h[i]=S.held;S.msg=P.name+' بدّل ورقة';return end()}
 if(S.match&&mine){
  if(Q.h[i]===S.pile[S.pile.length-1]||K[Q.h[i]][1]===K[S.pile[S.pile.length-1]]?.[1]){S.pile.push(Q.h.splice(i,1)[0]);S.msg=P.name+' بصّر صح ✅'}
  else{if(S.pile.length)Q.h.push(S.pile.pop());S.msg=P.name+' بصّر غلط وشال ورقة الأرض ❌'}
  return end();
 }
 if(c==='basra'&&mine){S.pile.push(Q.h.splice(i,1)[0]);return end()}
 if((c==='own'&&mine||c==='other'&&!mine)&&!S.show.length)S.show=[[pl,i]];
 else if(c==='all'){
  const s=S.show,own=s.length?s[0][0]===p:mine,need=own?Math.min(2,P.h.length):S.players.filter((q,j)=>j!==p&&q.h.length).length;
  if(s.length<need&&mine===own&&!s.some(x=>x[0]===pl&&(!own||x[1]===i)))s.push([pl,i]);
 }
 else if(c==='see'&&!mine){S.show=[[pl,i]];S.cmd='see2'}
 else if(c==='see2'){
  const [a,b]=S.show[0];if(pl===a)return;
  const T=S.players[a];[T.h[b],Q.h[i]]=[Q.h[i],T.h[b]];S.msg=P.name+' شاف وبدّل';end();
 }
 else if(c==='swap'||c==='give'){
  if(mine)S.sel=i;
  else if(S.sel!==null){
   if(c==='swap')[P.h[S.sel],Q.h[i]]=[Q.h[i],P.h[S.sel]];else Q.h.push(P.h.splice(S.sel,1)[0]);
   S.msg=P.name+(c==='swap'?' خد وهات مع ':' إدى ورقة لـ ')+Q.name;end();
  }
 }
}
// what player v is allowed to see
function view(v){
 const turn=v===S.turn;
 return{me:v,phase:S.phase,round:S.round,turn:S.turn,msg:S.msg,caller:S.caller,cmd:S.cmd,match:S.match,from:S.from,sel:turn?S.sel:null,
  held:S.held?(turn||S.from==='pile'?S.held:'?'):null,top:S.pile[S.pile.length-1],left:S.deck.length,shown:turn&&S.show.length,ready:S.players[v].ready,
  canScrew:S.caller===null&&S.count>=3*S.players.length,
  players:S.players.map((p,pl)=>({name:p.name,total:p.total,add:p.add,h:p.h.map((k,i)=>S.phase==='end'||(S.phase==='peek'&&pl===v&&!p.ready&&i>1)||(turn&&S.show.some(x=>x[0]===pl&&x[1]===i))?k:null)}))};
}

if(typeof module!=='undefined')module.exports={newGame,act,view,get:()=>S,set:x=>S=x};
