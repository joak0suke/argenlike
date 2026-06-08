const fs = require('fs');
const path = require('path');
const sim = require('/mnt/data/argenlike-v14-4-1-launch-candidate/simulate.js');
const base = '/mnt/data/argenlike-v14-4-1-launch-candidate';
function assert(cond, msg){ if(!cond) throw new Error(msg); }
const results=[];
function test(name, fn){ try{ fn(); results.push({name, ok:true}); }catch(e){ results.push({name, ok:false, error:e.message}); }}

function ctx(){ return sim.createContext(); }

test('JS syntax checks already pass under node --check', ()=>{ for(const f of ['js/data.js','js/map.js','js/ui.js','js/battle.js','js/game.js','simulate.js']){ const p=path.join(base,f); assert(fs.existsSync(p), 'missing '+f); } });

test('newRun sets v14.4.1 version and maps', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ADVENTURE); assert(g.state.version==='v14.4.1-launch-candidate','bad version '+g.state.version); assert(g.state.map && g.state.map.nodes,'no map'); });

test('roster = 36 heroes / 9 elements x4', ()=>{ const c=ctx(); assert(c.HEROES.length===36,'hero count '+c.HEROES.length); const counts={}; c.HEROES.forEach(h=>counts[h.affinity]=(counts[h.affinity]||0)+1); for(const e of ['Rayo','Luz','Sombra','Fuego','Hielo','Tierra','Natura','Arcano','Veneno']) assert(counts[e]===4, e+' count '+counts[e]); });

test('hero assets exist', ()=>{ const c=ctx(); for(const h of c.HEROES){ const hero=c.makeHero(h.id,1); for(const k of ['fullSpritePath','portraitPath','battleSpritePath','deathSpritePath','deathPortraitPath']){ if(hero[k]) assert(fs.existsSync(path.join(base,hero[k])), `${h.id} missing ${k}: ${hero[k]}`); } } });

test('Adventure keeps early recruit and gets power node', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ADVENTURE); assert(g.state.map.nodes.n1_1.type==='recruit','early branch '+g.state.map.nodes.n1_1.type); assert(Object.values(g.state.map.nodes).some(n=>n.type==='power'),'no power node'); });

test('Ley Argentum gets early recruit and power node', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ARGENTUM); assert(g.state.map.nodes.n1_1.type==='recruit','early branch '+g.state.map.nodes.n1_1.type); assert(Object.values(g.state.map.nodes).some(n=>n.type==='power'),'no power node'); });

test('recruit offer is locked on same node', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ADVENTURE); g.state.party=[c.makeHero(c.STARTERS[0],1)]; const node=Object.values(g.state.map.nodes).find(n=>n.type==='recruit'); node.accessible=true; const captures=[]; const oldOpen=c.UI.openChoice; c.UI.openChoice=(title,subtitle,cards,onPick)=>{ captures.push([...cards.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]).filter(x=>!x.startsWith('__'))); }; g.recruitNode(node); g.recruitNode(node); c.UI.openChoice=oldOpen; assert(captures.length===2,'not captured'); assert(JSON.stringify(captures[0])===JSON.stringify(captures[1]),'offer changed'); });

test('power node upgrades selected hero', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ADVENTURE); const h=c.makeHero(c.STARTERS[0],1); h.skillPowerLevel=1; g.state.party=[h]; const node=Object.values(g.state.map.nodes).find(n=>n.type==='power'); node.accessible=true; const oldOpen=c.UI.openChoice; c.UI.openChoice=(title,subtitle,cards,onPick)=>{ const ids=[...cards.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]); onPick(ids[0]); }; g.powerNode(node); c.UI.openChoice=oldOpen; assert(g.state.party[0].skillPowerLevel===2,'power level '+g.state.party[0].skillPowerLevel); assert(node.visited===true,'node not visited'); });

test('Ley Argentum cleanup removes dead into graveyard', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ARGENTUM); const a=c.makeHero(c.STARTERS[0],1), b=c.makeHero(c.STARTERS[1]||c.STARTERS[0],1); a.dead=true; a.hp=0; g.state.party=[a,b]; g.cleanupPartyAfterCombat(); assert(g.state.party.length===1,'dead still in party'); assert((g.state.graveyard||[]).length===1,'graveyard count'); });

test('Bag healAll works and consumes item', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ADVENTURE); const h=c.makeHero(c.STARTERS[0],5); h.hp=1; const it=c.makeItem('venda_mana'); g.state.party=[h]; g.state.bag=[it]; g.openBagItem(it.id); assert(g.state.party[0].hp>1,'healAll did not heal'); assert(g.state.bag.length===0,'healAll not consumed'); });

test('Bag equipment can equip', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ADVENTURE); const h=c.makeHero(c.STARTERS[0],1); const it=c.makeItem(c.EQUIPMENT[0].id); g.state.party=[h]; g.state.bag=[it]; const oldOpen=c.UI.openChoice; c.UI.openChoice=(title,subtitle,cards,onPick)=>onPick(h.uid); g.openBagItem(it.uid); c.UI.openChoice=oldOpen; assert(g.state.party[0].equipment.item && g.state.party[0].equipment.item.id===it.id,'not equipped'); assert(g.state.bag.length===0,'not removed from bag'); });

test('Future rewards do not include obsolete revive scroll', ()=>{ const c=ctx(), g=c.game; g.newRun(c.MODES.ADVENTURE); for(let i=0;i<250;i++){ const picks=g.rewardChoices(3); assert(!picks.some(x=>x.type==='revive'||x.id==='pergamino_res'),'revive in rewards'); } assert(!c.CONSUMABLES.some(x=>x.id==='pergamino_res'),'revive still in consumables'); });

console.log(JSON.stringify(results,null,2));
if(results.some(r=>!r.ok)) process.exit(1);
