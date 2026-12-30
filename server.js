const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws'),E=require('./engine.js');
const files={'/':['index.html','text/html'],'/engine.js':['engine.js','text/javascript']},rooms={};
const server=http.createServer((q,r)=>{const f=files[q.url.split('?')[0]];if(!f){r.writeHead(404);return r.end()}
 r.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8'});fs.createReadStream(path.join(__dirname,f[0])).pipe(r)});
const wss=new WebSocketServer({server,maxPayload:2000});
function send(R){R.players.forEach((p,i)=>{if(p.ws.readyState!==1)return;let m={code:R.code,you:p.name,avs:R.players.map(x=>x.av)};
 if(R.state){E.set(R.state);m.view=E.view(i)}else{m.lobby=R.players.map(x=>x.name);m.owner=i===0}p.ws.send(JSON.stringify(m))})}
wss.on('connection',ws=>{let R,me;ws.alive=true;ws.on('pong',()=>ws.alive=true);
 ws.on('message',raw=>{try{const d=JSON.parse(raw),fail=error=>ws.send(JSON.stringify({error}));
  if(d.t==='create'||d.t==='join'){if(R)return;let name=String(d.name).slice(0,12),room;
   if(d.t==='create'){let code;do code=''+(1000+Math.random()*9000|0);while(rooms[code]);room=rooms[code]={code,players:[],state:null}}
   else if(!(room=rooms[d.code]))return fail('الروم ده مش موجود');
   me=room.players.find(p=>p.name===name&&p.ws.readyState!==1);
   if(!me){if(room.state||room.players.length>=6)return fail('اللعبة بدأت أو الروم مليان');
    while(room.players.some(p=>p.name===name))name+=' 2';room.players.push(me={name})}
   me.ws=ws;me.av=String(d.av||'🦊').slice(0,4);R=room;R.used=Date.now();return send(R)}
  if(!R)return;const i=R.players.indexOf(me);R.used=Date.now();
  if(d.t==='start'&&i===0&&!R.state&&R.players.length>1){E.newGame(R.players.map(p=>p.name));R.state=E.get()}
  else if(d.t==='act'&&R.state){E.set(R.state);E.act(i,d.a,d.pl,d.i);R.state=E.get()}
  send(R)}catch(e){console.error(e.message)}});
});
setInterval(()=>{wss.clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()});
 for(const c in rooms)if(Date.now()-rooms[c].used>36e5)delete rooms[c]},30000);
server.listen(process.env.PORT||3000,()=>console.log('screw is running'));
