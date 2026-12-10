/* ============================== INTRO (scroll-driven landing) ============================== */
/* A full-screen story shown before the welcome screen. The wheel / swipe / arrow keys do not scroll, they change the scene.
   "Enter the casino" (top right, always visible) removes it and reveals the normal home page (#welcome) underneath. */
(function introInit(){
  const skip=(navigator.webdriver&&location.hash!=='#intro')||location.hash==='#nointro'; if(skip||document.getElementById('intro')) return;
  const sym=n=>`<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#s-${n}"/></svg>`;
  const SYMS=['SEVEN','DIAMOND','BELL','BAR','LEMON','CHERRY','PLUM'];
  const strip=(o)=>{ const a=[]; for(let i=0;i<7;i++) a.push(SYMS[(i*3+o)%7]); return a.concat(a).map(s=>`<b>${sym(s)}</b>`).join(''); };
  const wheelBg=(()=>{ const red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]); const seg=360/37; let g=['#0b7a3a 0 '+seg+'deg']; for(let i=1;i<37;i++) g.push((red.has(i)?'#c4232c':'#14100c')+' '+(i*seg)+'deg '+((i+1)*seg)+'deg'); return 'conic-gradient('+g.join(',')+')'; })();
  const lanes=[['#ff8a5c',3.6],['#7bd0ff',3.1],['#c79cff',3.9],['#ffd45e',3.3]].map((l,i)=>`<div class="inLane"><i style="--c:${l[0]};animation-duration:${l[1]}s;animation-delay:-${i*.7}s">&#x1F408;</i></div>`).join('');
  const cells=Array.from({length:520},(_,i)=>`<i style="--d:${(Math.random()*3).toFixed(2)}s;--h:${[48,48,48,330,200,12,285,160][Math.floor(Math.random()*8)]}"></i>`).join('');
  const SC=[
   {t:'Play-money casino',h:'99G1C',p:'Slots, tables, cats, plinko and a few machines that should not exist. Every dollar is pretend. The thrill is not.',hero:1,
    v:`<div class="inHero"><div class="inFloat a">${sym('SEVEN')}</div><div class="inFloat b">${sym('DIAMOND')}</div><div class="inFloat c">${sym('SEVEN')}</div><div class="inFloat d">${sym('BELL')}</div><div class="inFloat e">${sym('CHERRY')}</div><div class="inCoin"></div></div>`},
   {t:'Slots',h:'Five reels. Twenty lines.',p:'Wilds, scatters, free spins, a lucky wheel and a five tier progressive jackpot. Every spin starts with a coin in the slot and a big win ends in a tray full of them.',
    v:`<div class="inSlots">${[0,1,2,3,4].map(i=>`<div class="inReel"><div class="inStrip" style="animation-duration:${1.1+i*.28}s">${strip(i*2)}</div></div>`).join('')}<div class="inPayline"></div></div>`},
   {t:'Blackjack and roulette',h:'Take a seat',p:'Blackjack with splits, doubles, insurance and surrender. European roulette with the full table, a real wheel and a ball you can watch settle.',
    v:`<div class="inTables"><div class="inCards"><div class="inCard c1"><b>A</b><span>&spades;</span></div><div class="inCard c2 red"><b>K</b><span>&hearts;</span></div><div class="inBadge">21</div></div><div class="inWheel" style="background:${wheelBg}"><i class="inBall"></i><u></u></div></div>`},
   {t:'Cats and plinko',h:'Back a cat. Drop a ball.',p:'Pick your cat and watch the race unfold. Or let a ball fall through the pegs and hope it lands on the big multipliers.',
    v:`<div class="inTables"><div class="inTrack">${lanes}<div class="inFinish"></div></div><div class="inPlinko" id="inPl"></div></div>`},
   {t:'Classic 777',h:'Pull the lever',p:'One coin, one pull, three reels. It costs a fortune and pays like one: three sevens return 7,777 times your coin.',
    v:`<div class="inCab"><div class="inCabWin">${[0,1,2].map(i=>`<div class="inReel s"><div class="inStrip" style="animation-duration:${.9+i*.22}s">${strip(i*3+1)}</div></div>`).join('')}</div><div class="inLever"><i></i></div><div class="inSlotPlate"></div></div>`},
   {t:'The mega machine',h:'520 symbols per spin',p:'A twenty reel by twenty six row monster, handed out as a gift. Chains pay from the first reel and a single spin can change everything.',
    v:`<div class="inMega">${cells}</div>`},
   {t:'Ready?',h:'The house is open',p:'Everything is play money and the bankroll is generous. Climb the leaderboard, chase the jackpots, and never pay a cent.',cta:1,
    v:`<div class="inBigCoin"><b>$</b></div>`}
  ];
  const ov=document.createElement('div'); ov.id='intro'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Welcome to 99G1C');
  ov.innerHTML=`<div class="inBg"></div><div class="inDust">${Array.from({length:22},(_,i)=>`<i style="left:${(i*37)%100}%;animation-duration:${6+(i%7)*1.7}s;animation-delay:-${(i*1.3)%9}s;--s:${.4+(i%5)*.25}"></i>`).join('')}</div>
   <header class="inH"><div class="inLogo">99G1C</div><button type="button" class="inEnter" id="inEnterTop">Enter the casino <span>&rarr;</span></button></header>
   <div class="inScenes">${SC.map((s,i)=>`<section class="inSc${i===0?' cur':' after'}" data-i="${i}"><div class="inVis" data-a style="--i:0">${s.v}</div><div class="inTxt"><small data-a style="--i:1">${String(i+1).padStart(2,'0')} / ${String(SC.length).padStart(2,'0')} &middot; ${s.t}</small>${s.hero?`<h1 data-a style="--i:2">${s.h}</h1>`:`<h2 data-a style="--i:2">${s.h}</h2>`}<p data-a style="--i:3">${s.p}</p>${s.cta?`<button type="button" class="inEnter big" data-a style="--i:4" id="inEnterBig">Enter the casino <span>&rarr;</span></button>`:''}</div></section>`).join('')}</div>
   <nav class="inDots" aria-label="Scenes">${SC.map((s,i)=>`<button type="button" data-i="${i}" aria-label="${s.t}" class="${i===0?'on':''}"></button>`).join('')}</nav>
   <div class="inHint" id="inHint"><span>Scroll</span><i></i></div><div class="inProg"><b id="inProg"></b></div>`;
  document.body.appendChild(ov); document.body.classList.add('introOn');
  /* plinko: pegs + dropping balls */
  const pl=ov.querySelector('#inPl'); { let h=''; for(let r=0;r<7;r++){ for(let c=0;c<=r+1;c++) h+=`<i class="pg" style="left:${50+(c-(r+1)/2)*15}%;top:${12+r*11.5}%"></i>`; } pl.innerHTML=h; }
  const scenes=[...ov.querySelectorAll('.inSc')], dots=[...ov.querySelectorAll('.inDots button')], N=scenes.length; let cur=0, unlock=0, ended=false;
  const snd=f=>{ try{ if(typeof Snd!=='undefined'&&!ended) Snd[f](); }catch(_){} };
  function ball(){ if(cur!==3||ended||document.hidden) return; const b=document.createElement('i'); b.className='pb'; pl.appendChild(b); let x=50, k=[{left:'50%',top:'-4%'}]; for(let r=0;r<7;r++){ x+=(Math.random()<.5?-1:1)*7.5; x=Math.max(14,Math.min(86,x)); k.push({left:x+'%',top:(12+r*11.5+6)+'%'}); } k.push({left:x+'%',top:'104%'}); const a=b.animate(k.map((f,i)=>Object.assign(f,{offset:i/(k.length-1)})),{duration:2300,easing:'linear'}); a.onfinish=()=>b.remove(); }
  const tm=setInterval(ball,650);
  function go(n,fromUser){ n=Math.max(0,Math.min(N-1,n)); if(n===cur||ended) return; cur=n; scenes.forEach((s,i)=>{ s.classList.toggle('cur',i===n); s.classList.toggle('before',i<n); s.classList.toggle('after',i>n); s.style.removeProperty('--dy'); }); dots.forEach((d,i)=>d.classList.toggle('on',i===n)); ov.querySelector('#inProg').style.transform='scaleX('+((n+1)/N)+')'; ov.classList.toggle('last',n===N-1); ov.dataset.s=n; snd('whoosh'); try{ Hap.go(12); }catch(_){} }
  ov.querySelector('#inProg').style.transform='scaleX('+(1/N)+')';
  const step=d=>{ const now=performance.now(); if(now<unlock) return; unlock=now+900; go(cur+d,true); };
  ov.addEventListener('wheel',e=>{ e.preventDefault(); const now=performance.now(); if(now<unlock){ if(Math.abs(e.deltaY)>2) unlock=Math.max(unlock,now+140); return; } if(Math.abs(e.deltaY)<6) return; step(e.deltaY>0?1:-1); unlock=Math.max(unlock,now+900); },{passive:false});
  let ty=null, dy=0; ov.addEventListener('touchstart',e=>{ if(e.target.closest('button')) return; ty=e.touches[0].clientY; dy=0; },{passive:true});
  ov.addEventListener('touchmove',e=>{ if(ty==null) return; e.preventDefault(); dy=e.touches[0].clientY-ty; const s=scenes[cur]; s.classList.add('drag'); s.style.setProperty('--dy',Math.max(-70,Math.min(70,dy*.35))+'px'); },{passive:false});
  const tEnd=()=>{ if(ty==null) return; const s=scenes[cur]; s.classList.remove('drag'); s.style.removeProperty('--dy'); const d=dy; ty=null; if(Math.abs(d)>38) step(d<0?1:-1); try{ if(typeof Snd!=='undefined') Snd.init(); }catch(_){} };
  ov.addEventListener('touchend',tEnd); ov.addEventListener('touchcancel',tEnd);
  let mdy=null; ov.addEventListener('mousedown',e=>{ if(e.target.closest('button')) return; mdy=e.clientY; }); window.addEventListener('mouseup',e=>{ if(mdy==null) return; const d=e.clientY-mdy; mdy=null; if(Math.abs(d)>50) step(d<0?1:-1); });
  const key=e=>{ if(ended) return; if(['ArrowDown','PageDown',' ','ArrowRight'].includes(e.key)){ e.preventDefault(); step(1); } else if(['ArrowUp','PageUp','ArrowLeft'].includes(e.key)){ e.preventDefault(); step(-1); } else if(e.key==='Home') go(0); else if(e.key==='End') go(N-1); else if(e.key==='Enter'&&!e.target.closest('button')){ enter(); } };
  document.addEventListener('keydown',key);
  dots.forEach(d=>d.onclick=()=>{ unlock=performance.now()+700; go(+d.dataset.i,true); });
  function enter(){ if(ended) return; ended=true; clearInterval(tm); document.removeEventListener('keydown',key); try{ Snd.init(); Snd.click(); Snd.chaching&&Snd.chaching(false); Hap.go([18,30,18]); }catch(_){}
    const r=ov.querySelector('.inEnter.big')?.getBoundingClientRect(); ov.classList.add('leaving');
    for(let i=0;i<18;i++){ const c=document.createElement('i'); c.className='inSpark'; c.style.cssText='left:'+(50+(Math.random()-.5)*20)+'%;top:'+(50+(Math.random()-.5)*10)+'%;--x:'+((Math.random()-.5)*160)+'vw;--y:'+((Math.random()-.5)*120)+'vh;animation-delay:'+(i*12)+'ms'; ov.appendChild(c); }
    setTimeout(()=>{ ov.remove(); document.body.classList.remove('introOn'); },950); }
  ov.querySelectorAll('.inEnter').forEach(b=>b.onclick=e=>{ e.stopPropagation(); enter(); });
  window.__introEnter=enter;
})();
