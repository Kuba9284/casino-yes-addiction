// Minimal Realtime Database rules simulator (NOT the official emulator, which cannot be downloaded in this sandbox).
// Implements .read/.write cascading, .validate on every written node, $wildcards, auth, root, data, newData.
const fs=require('fs'); const RULES=JSON.parse(fs.readFileSync(process.argv[2]||__dirname+'/../database.rules.json','utf8')).rules;
let DB={};
const getAt=(t,parts)=>{ let o=t; for(const k of parts){ if(o==null||typeof o!=='object') return null; o=o[k]; } return o===undefined?null:o; };
const clone=x=>x===undefined?null:JSON.parse(JSON.stringify(x));
const snap=v=>{ const s={ val:()=>v===undefined?null:v, exists:()=>v!==null&&v!==undefined, child:k=>snap(v&&typeof v==='object'&&String(k).split('/').reduce((o,p)=>o==null?null:o[p],v)!==undefined?String(k).split('/').reduce((o,p)=>o==null?null:o[p],v):null),
  hasChild:k=>v!=null&&typeof v==='object'&&k in v, hasChildren:ks=>{ if(v==null||typeof v!=='object') return false; return ks?ks.every(k=>k in v):Object.keys(v).length>0; },
  isString:()=>typeof v==='string', isNumber:()=>typeof v==='number', isBoolean:()=>typeof v==='boolean' }; return s; };
function ev(expr,ctx){ if(typeof expr==='boolean') return expr; const keys=Object.keys(ctx); try{ return !!new Function(...keys,'return ('+expr+')')(...keys.map(k=>ctx[k])); }catch(e){ return false; } }
function ctxFor(parts,vars,auth,newRoot){ const pv=getAt(DB,parts), nv=newRoot?getAt(newRoot,parts):pv; return {auth,now:Date.now(),root:snap(DB),data:snap(pv),newData:snap(nv),...vars}; }
function walk(parts){ // returns chain of rule nodes with vars
  let node=RULES, vars={}, chain=[{node,vars:{},path:[]}];
  for(let i=0;i<parts.length;i++){ const k=parts[i]; let nx=null; if(node[k]&&typeof node[k]==='object') nx=node[k]; else { const w=Object.keys(node).find(x=>x[0]==='$'); if(w){ nx=node[w]; vars={...vars,[w]:k}; } } if(!nx){ chain.push({node:null,vars,path:parts.slice(0,i+1)}); break; } node=nx; chain.push({node,vars,path:parts.slice(0,i+1)}); }
  return chain; }
function canRead(path,auth){ const parts=path.split('/').filter(Boolean); for(const c of walk(parts)){ if(c.node&&c.node['.read']!==undefined&&ev(c.node['.read'],ctxFor(c.path,c.vars,auth))) return true; } return false; }
function validateTree(node,vars,parts,newRoot,auth){ // node: rules node, validates subtree of newRoot at parts
  const nv=getAt(newRoot,parts); if(nv===null) { if(node&&node['.validate']!==undefined&&!ev(node['.validate'],ctxFor(parts,vars,auth,newRoot))) return false; return true; }
  if(node&&node['.validate']!==undefined&&!ev(node['.validate'],ctxFor(parts,vars,auth,newRoot))) return false;
  if(typeof nv==='object'&&node){ for(const k of Object.keys(nv)){ let cn=null,cv=vars; if(node[k]&&typeof node[k]==='object') cn=node[k]; else { const w=Object.keys(node).find(x=>x[0]==='$'); if(w){ cn=node[w]; cv={...vars,[w]:k}; } } if(cn&&!validateTree(cn,cv,[...parts,k],newRoot,auth)) return false; } }
  // children with required-validate that are now missing
  if(node&&nv!==null&&typeof nv==='object'){ for(const k of Object.keys(node)){ if(k[0]==='.'||k[0]==='$') continue; if(!(k in nv)&&node[k]['.validate']!==undefined){ /* absent child: validate runs on null; most rules allow via hasChildren on parent */ } } }
  return true; }
function write(path,value,auth,merge){ const parts=path.split('/').filter(Boolean); const newRoot=clone(DB)||{}; let o=newRoot; if(!parts.length) return {ok:false};
  for(let i=0;i<parts.length-1;i++){ if(o[parts[i]]==null||typeof o[parts[i]]!=='object') o[parts[i]]={}; o=o[parts[i]]; }
  const last=parts[parts.length-1]; if(value===null) delete o[last]; else if(merge&&typeof value==='object'&&o[last]&&typeof o[last]==='object') Object.assign(o[last],value); else o[last]=clone(value);
  // cleanup empty objects
  const prune=(x)=>{ if(x&&typeof x==='object'){ for(const k of Object.keys(x)){ prune(x[k]); if(x[k]&&typeof x[k]==='object'&&!Object.keys(x[k]).length) delete x[k]; } } }; prune(newRoot);
  let granted=false; for(const c of walk(parts)){ if(c.node&&c.node['.write']!==undefined&&ev(c.node['.write'],ctxFor(c.path,c.vars,auth,newRoot))){ granted=true; break; } }
  if(!granted) return {ok:false,why:'write denied'};
  const chain=walk(parts); for(const c of chain){ if(!c.node) continue; if(c.path.length<parts.length){ if(c.node['.validate']!==undefined&&!ev(c.node['.validate'],ctxFor(c.path,c.vars,auth,newRoot))) return {ok:false,why:'validate '+c.path.join('/')}; } }
  const last2=chain[chain.length-1]; if(last2.node&&last2.path.length===parts.length){ if(!validateTree(last2.node,last2.vars,parts,newRoot,auth)) return {ok:false,why:'validate'}; }
  else if(!last2.node) { /* unlisted path under a node: allowed only if a wildcard/other validate false */ const parent=chain[chain.length-2]; if(parent&&parent.node){ const w=Object.keys(parent.node).find(x=>x==='$other'); if(w&&parent.node.$other['.validate']===false) return {ok:false,why:'unknown child'}; } }
  DB=newRoot; return {ok:true}; }
module.exports={get DB(){return DB;},set DB(v){DB=v;},canRead,write,reset:()=>{DB={};}};
