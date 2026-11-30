// Local stand-in for Firebase Auth (REST) + Realtime Database that enforces database.rules.json via rules_sim.js
const http=require('http'); const sim=require('./rules_sim.js');
const users=new Map(), byTok=new Map(), byRt=new Map(); let n=0;
const issue=(u)=>{ const tok='tok_'+u.uid+'_'+(++n), rt='rt_'+u.uid; byTok.set(tok,u.uid); byRt.set(rt,u.uid); return {idToken:tok,refreshToken:rt,localId:u.uid,expiresIn:'3600'}; };
sim.DB={admins:{boss:true}};
http.createServer((req,res)=>{ res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','*'); res.setHeader('Access-Control-Allow-Methods','*'); if(req.method==='OPTIONS'){ res.writeHead(204); return res.end(); }
 const u=new URL(req.url,'http://x'); let body=''; req.on('data',d=>body+=d); req.on('end',()=>{ const send=(c,o)=>{ res.writeHead(c,{'Content-Type':'application/json'}); res.end(JSON.stringify(o)); };
  const j=()=>{ try{ return JSON.parse(body); }catch(e){ return null; } };
  if(u.pathname==='/__db'){ return send(200,sim.DB); }
  if(u.pathname==='/__set'){ sim.DB=j(); return send(200,1); }
  if(u.pathname.startsWith('/idt/')){ const ep=u.pathname.slice(5), b=j()||{};
    if(ep==='accounts:signUp'){ if(b.email){ if(users.has(b.email)) return send(400,{error:{message:'EMAIL_EXISTS'}}); const us={uid:'u'+(users.size+1)+'_'+Math.random().toString(36).slice(2,6),email:b.email,pw:b.password}; users.set(b.email,us); return send(200,issue(us)); } const us={uid:'anon_'+Math.random().toString(36).slice(2,8)}; return send(200,issue(us)); }
    if(ep==='accounts:signInWithPassword'){ const us=users.get(b.email); if(!us||us.pw!==b.password) return send(400,{error:{message:'INVALID_LOGIN_CREDENTIALS'}}); return send(200,issue(us)); }
    if(ep==='accounts:delete'){ return send(200,{}); } return send(404,{}); }
  if(u.pathname==='/tk'){ const p=new URLSearchParams(body); const uid=byRt.get(p.get('refresh_token')); if(!uid) return send(400,{error:{message:'INVALID_REFRESH_TOKEN'}}); const x=issue({uid}); return send(200,{id_token:x.idToken,refresh_token:x.refreshToken,user_id:uid,expires_in:'3600'}); }
  const tok=u.searchParams.get('auth'); const uid=tok&&byTok.get(tok); const auth=uid?{uid}:null; const path=u.pathname.replace(/\.json$/,'');
  if(req.method==='GET'){ if((req.headers.accept||'').includes('text/event-stream')){ res.writeHead(200,{'Content-Type':'text/event-stream'}); if(!sim.canRead(path,auth)){ res.write('event: cancel\ndata: "Permission denied"\n\n'); return res.end(); } const parts=path.split('/').filter(Boolean); let o=sim.DB; for(const k of parts){ o=o==null?null:o[k]; } return res.write('event: put\ndata: '+JSON.stringify({path:'/',data:o==null?null:o})+'\n\n'); }
    if(!sim.canRead(path,auth)) return send(401,{error:'Permission denied'}); const parts=path.split('/').filter(Boolean); let o=sim.DB; for(const k of parts){ o=o==null?null:o[k]; } return send(200,o===undefined?null:o); }
  let v=j(); let r;
  if(req.method==='PUT') r=sim.write(path,v,auth,false); else if(req.method==='PATCH') r=sim.write(path,v,auth,true); else if(req.method==='DELETE') r=sim.write(path,null,auth,false);
  else if(req.method==='POST'){ const id='-p'+(++n); r=sim.write(path+'/'+id,v,auth,false); if(r.ok) return send(200,{name:id}); }
  if(!r||!r.ok) return send(401,{error:'Permission denied'}); send(200,v); }); }).listen(9913,'127.0.0.1',()=>console.log('mock2 up'));
