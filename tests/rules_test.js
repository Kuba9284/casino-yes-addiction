const R=require('./rules_sim.js'); let pass=0, fail=0;
const t=(name,got,want)=>{ if(got===want){ pass++; console.log('PASS',name); } else { fail++; console.log('FAIL',name,'got',got,'want',want); } };
const A={uid:'alice'}, B={uid:'bob'}, ADM={uid:'boss'}, NO=null;
R.DB={admins:{boss:true},acct:{h1:{ph:'x',save:{bal:1}}},private:{alice:{t:1,d:'d',save:{bal:5}},bob:{t:1,d:'d',save:{bal:7}}},players:{alice:{nick:'alice',bal:10,t:1}},cmd:{},live:{alice:{nick:'alice',ts:1}},logins:{l1:{nick:'a',g:'slots',ts:1}},cfg:{v:1,json:'{}'}};
const row=n=>({nick:n,bal:100,best:5,lvl:1,t:Date.now()});
// 1/2 private data
t('anon cannot read private',R.canRead('private/alice',NO),false);
t('anon cannot list private',R.canRead('private',NO),false);
t('alice reads own private',R.canRead('private/alice',A),true);
t('bob cannot read alice private',R.canRead('private/alice',B),false);
t('bob cannot list private',R.canRead('private',B),false);
t('bob cannot overwrite alice private',R.write('private/alice',{t:2,save:{bal:9e9}},B).ok,false);
t('anon cannot overwrite alice private',R.write('private/alice',{t:2,save:{bal:1}},NO).ok,false);
t('alice writes own private',R.write('private/alice',{t:3,d:'dev',save:{bal:6}},A).ok,true);
t('bob cannot delete alice private',R.write('private/alice',null,B).ok,false);
// legacy acct
t('anon cannot read legacy acct',R.canRead('acct/h1',NO),false);
t('authed can read single legacy acct key',R.canRead('acct/h1',A),true);
t('nobody can list legacy acct',R.canRead('acct',A),false);
t('nobody can write legacy acct',R.write('acct/h1',{ph:'evil'},A).ok,false);
t('nobody can delete legacy acct',R.write('acct/h1',null,ADM).ok,false);
// leaderboard
t('anon cannot read players',R.canRead('players',NO),false);
t('authed can read players',R.canRead('players',B),true);
t('bob cannot overwrite alice row',R.write('players/alice',row('hacked'),B).ok,false);
t('bob cannot delete alice row',R.write('players/alice',null,B).ok,false);
t('bob writes own row',R.write('players/bob',row('bob'),B).ok,true);
t('row with huge nick rejected',R.write('players/bob',{...row('x'.repeat(40))},B).ok,false);
t('row with negative balance rejected',R.write('players/bob',{...row('bob'),bal:-5},B).ok,false);
t('row with extra field rejected',R.write('players/bob',{...row('bob'),evil:'<script>'},B).ok,false);
t('row missing nick rejected',R.write('players/bob',{bal:1,t:1},B).ok,false);
const C={uid:'carol'};
t('carol writes her row',R.write('players/carol',row('carol'),C).ok,true);
t('admin cannot edit a player row',R.write('players/carol',{...row('carol'),bal:9e9},ADM).ok,false);
t('non-admin cannot delete a ghost row',R.write('players/carol',null,B).ok,false);
t('admin can delete a ghost row',R.write('players/carol',null,ADM).ok,true);
t('anon cannot delete a row',R.write('players/alice',null,NO).ok,false);
const OWNER={uid:'Yj2hXD6ZNwXiwvgcNbydCymM5RE2'};
t('owner uid (written in the rules) can read /live',R.canRead('live',OWNER),true);
t('owner uid can write a command',R.write('cmd/alice/c1',{body:'x',sig:'y'},OWNER).ok,true);
t('owner uid can delete a ghost row',R.write('players/alice',null,OWNER).ok,true);
t('a random user still cannot read /live',R.canRead('live',B),false);
// feed
t('authed can post a valid feed item',R.write('feed/f1',{nick:'bob',game:'slots',amt:1000,t:Date.now()},B).ok,true);
t('feed item cannot be overwritten',R.write('feed/f1',{nick:'bob',game:'slots',amt:9e12,t:Date.now()},B).ok,false);
t('feed item cannot be deleted by user',R.write('feed/f1',null,B).ok,false);
t('anon cannot post feed',R.write('feed/f2',{nick:'x',game:'slots',amt:1,t:1},NO).ok,false);
t('feed bad type rejected',R.write('feed/f3',{nick:'bob',game:'slots',amt:'1',t:1},B).ok,false);
t('anon cannot read feed',R.canRead('feed',NO),false);
// cfg
t('non-admin cannot write cfg',R.write('cfg',{v:2,json:'{"icons":[]}'},B).ok,false);
t('anon cannot write cfg',R.write('cfg',{v:2,json:'{}'},NO).ok,false);
t('admin writes cfg',R.write('cfg',{v:2,json:'{"icons":[]}'},ADM).ok,true);
t('admin oversized cfg rejected',R.write('cfg',{v:3,json:'x'.repeat(900001)},ADM).ok,false);
t('authed can read cfg',R.canRead('cfg',B),true);
// cmd/live/logins
t('non-admin cannot send command',R.write('cmd/alice/c1',{body:'x',sig:'y'},B).ok,false);
t('admin can send command',R.write('cmd/alice/c1',{body:'x',sig:'y'},ADM).ok,true);
t('victim reads own commands',R.canRead('cmd/alice',A),true);
t('other cannot read victim commands',R.canRead('cmd/alice',B),false);
t('victim can delete processed command',R.write('cmd/alice/c1',null,A).ok,true);
t('victim cannot create commands',R.write('cmd/alice/c9',{body:'x'},A).ok,false);
t('non-admin cannot read live',R.canRead('live/alice',B),false);
t('admin reads live',R.canRead('live',ADM),true);
t('owner writes own live',R.write('live/alice',{nick:'alice',ts:5},A).ok,true);
t('bob cannot write alice live',R.write('live/alice',{nick:'x',ts:5},B).ok,false);
t('non-admin cannot read logins',R.canRead('logins',B),false);
t('admin reads logins',R.canRead('logins',ADM),true);
t('authed can append a valid login',R.write('logins/l2',{nick:'bob',g:'rl',ts:Date.now(),ev:'login',pid:'bob'},B).ok,true);
t('non-admin cannot clear logins',R.write('logins',null,B).ok,false);
t('admin can clear logins',R.write('logins',null,ADM).ok,true);
// admins list
t('user cannot make themselves admin',R.write('admins/bob',true,B).ok,false);
t('user cannot read admin list',R.canRead('admins',B),false);
t('root not readable',R.canRead('',A),false);
t('root not writable',R.write('',{x:1},A).ok,false);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
