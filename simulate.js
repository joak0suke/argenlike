const fs = require('fs');
const vm = require('vm');
const path = require('path');

const base = __dirname;
function createContext(){
  const storage = new Map();
  const dummy = () => ({
    classList:{remove(){},add(){},contains(){return false;}},
    onclick:null, textContent:'', innerHTML:'', style:{},
    appendChild(){}, querySelector(){return dummy();}, querySelectorAll(){return [];},
    addEventListener(){}, remove(){}, dataset:{}, getBoundingClientRect(){return {left:0,top:0,width:10,height:10}}
  });
  const ctx = {
    console,
    Math: Object.create(Math),
    setTimeout:(fn)=>{ if(typeof fn==='function') fn(); return 0; },
    clearTimeout(){},
    window:{innerWidth:1200, innerHeight:900},
    document:{
      querySelector(){ return dummy(); },
      querySelectorAll(){ return []; },
      addEventListener(){},
      createElement(){ return dummy(); },
      createElementNS(){ return dummy(); },
      body:{appendChild(){}, classList:{add(){},remove(){}}}
    },
    localStorage:{
      getItem:k=>storage.has(k)?storage.get(k):null,
      setItem:(k,v)=>storage.set(k,String(v)),
      removeItem:k=>storage.delete(k)
    },
    UI:{
      showTitle(){}, showGame(){}, renderAll(){}, renderParty(){}, renderBag(){}, renderSynergies(){}, renderMap(){},
      setLastEvent(){}, closeModal(){}, openInfo(){},
      heroCard(){ return ''; }, itemCard(){ return ''; },
      openChoice(title, subtitle, cardsHtml, onPick){
        // fallback naive picker for starter etc if not overridden elsewhere
        const ids = [...cardsHtml.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]);
        if(ids[0]) onPick(ids[0]);
      },
      showBattle(){}, closeBattle(){}, renderBattle(){}, updateUnit(){}, projectile: async()=>{}, float(){},
      narrate: async()=>{}, setBattleStatus(){}, showBattleContinue(onClick){ onClick(); },
      wait: async()=>{}, getSpeed(){ return 99; }, setSpeed(){}, statName(k){return k;}, slotName(s){return s;}
    },
  };
  ctx.global = ctx;
  vm.createContext(ctx);
  for(const file of ['js/data.js','js/map.js','js/battle.js','js/game.js']){
    const code = fs.readFileSync(path.join(base,file),'utf8');
    vm.runInContext(code, ctx, {filename:file});
  }
  vm.runInContext(`this.game = game; this.MODES = MODES; this.STARTERS = STARTERS; this.HEROES = HEROES; this.CITIES = CITIES; this.CONSUMABLES = CONSUMABLES; this.EQUIPMENT = EQUIPMENT; this.ROLE = ROLE; this.makeHero = makeHero; this.makeItem = makeItem; this.pick = pick; this.roll = roll;`, ctx);
  return ctx;
}

function setupSimulation(ctx, simMode="argentum"){
  const game = ctx.game;
  const pick = arr => arr[Math.floor(ctx.Math.random()*arr.length)];

  game.chooseStarter = function(){
    const priorities = ['seraphine','lyria','kael','mjolinir'];
    const id = priorities.find(x=>ctx.STARTERS.includes(x)) || ctx.STARTERS[0];
    this.state.party = [ctx.makeHero(id,1)];
    this.save();
  };

  function livingParty(){ return game.state.party.filter(p=>p && p.hp>0 && !p.dead); }
  function avgHpPct(){ const lp=livingParty(); return lp.length ? lp.reduce((a,p)=>a+p.hp/game.computedStats(p).hp,0)/lp.length : 0; }
  function deadSlots(){ return game.state.party.filter(p=>p && p.dead).length; }
  function bagById(id){ return game.state.bag.filter(x=>x.id===id); }
  function countAffinity(a){ return livingParty().filter(p=>p.affinity===a).length; }

  function recruitScore(h){
    const roleNeed = {TANK:0, HEALER:0, MAGE:0, ARCHER:0, FIGHTER:0, SUPPORT:0, ASSASSIN:0};
    const roles = livingParty().map(p=>p.role);
    if(!roles.includes(ctx.ROLE.TANK)) roleNeed.TANK += 6;
    if(!roles.includes(ctx.ROLE.HEALER)) roleNeed.HEALER += 7;
    if(!roles.includes(ctx.ROLE.MAGE)) roleNeed.MAGE += 4;
    if(livingParty().length < 3) roleNeed.FIGHTER += 1;
    let score = (h.level||1)*4 + (h.hp||0)*0.2 + (h.dmg||0) + (h.arm||0)*0.8 + (h.spd||0)*0.4;
    const roleName = Object.entries(ctx.ROLE).find(([,v])=>v===h.role)?.[0] || '';
    score += roleNeed[roleName] || 0;
    const affCount = countAffinity(h.affinity);
    if(affCount===1) score += 3; // activate tier 1
    if(affCount===3) score += 2; // push tier 2
    if(h.role===ctx.ROLE.HEALER && !roles.includes(ctx.ROLE.HEALER)) score += 10;
    if(h.role===ctx.ROLE.TANK && !roles.includes(ctx.ROLE.TANK)) score += 8;
    return score;
  }

  function autoEquipAndUse(){
    // use revive if we have dead and scroll
    let revive = game.state.bag.find(it=>it.type==='revive');
    while(revive){
      const dead = game.state.party.find(p=>p && (p.dead || p.wounded || p.hp<=0));
      if(!dead) break;
      dead.dead=false; dead.wounded=false; dead.hp=Math.max(1,Math.floor(game.computedStats(dead).hp*revive.power));
      game.consumeItem(revive);
      revive = game.state.bag.find(it=>it.type==='revive');
    }
    // heal low team members if critical
    let changed=true;
    while(changed){
      changed=false;
      const low = livingParty().sort((a,b)=>(a.hp/game.computedStats(a).hp)-(b.hp/game.computedStats(b).hp))[0];
      if(low && low.hp/game.computedStats(low).hp < 0.42){
        const heal = game.state.bag.find(it=>it.type==='heal');
        if(heal){ low.hp=Math.min(game.computedStats(low).hp, low.hp+heal.power); game.consumeItem(heal); changed=true; continue; }
      }
      if(avgHpPct() < 0.38){
        const aoe = game.state.bag.find(it=>it.type==='healAll');
        if(aoe){ livingParty().forEach(p=>p.hp=Math.min(game.computedStats(p).hp,p.hp+aoe.power)); game.consumeItem(aoe); changed=true; continue; }
      }
    }
    // training tomes
    const levelAll = game.state.bag.filter(it=>it.type==='levelAll');
    for(const it of levelAll){ livingParty().forEach(p=>game.levelHero(p,it.power||1)); game.consumeItem(it); }
    const levelOneItems = game.state.bag.filter(it=>it.type==='levelOne');
    for(const it of levelOneItems){
      const target = livingParty().sort((a,b)=>recruitScore(b)-recruitScore(a))[0];
      if(target){ game.levelHero(target,it.power||3); game.consumeItem(it); }
    }
    // equip best item per hero (one item only)
    const equip = game.state.bag.filter(it=>it.slot);
    const heroes = livingParty();
    function itemValueForHero(p,it){
      let s=0; const st=it.stats||{}; s += (st.hp||0)*0.18 + (st.dmg||0)*1.1 + (st.arm||0)*1 + (st.spd||0)*0.8;
      const ef=it.effect||{};
      s += (ef.lifesteal||0)*42 + (ef.regen||0)*40 + (ef.damageBoost||0)*38 + (ef.healingAmp||0)*40 + (ef.teamBuff||0)*28 + (ef.damageReduction||0)*35 + (ef.executeAssist||0)*20 + (ef.extraHit||0)*28 + (ef.lastStand?20:0) + (ef.startShield||0)*0.9 + (ef.autoHeal||0)*40;
      if(p.role===ctx.ROLE.HEALER) s += (ef.healingAmp||0)*55 + (st.spd||0)*1.2;
      if(p.role===ctx.ROLE.TANK) s += (st.arm||0)*1.4 + (st.hp||0)*0.25 + (ef.damageReduction||0)*50 + (ef.lastStand?15:0);
      if([ctx.ROLE.MAGE,ctx.ROLE.ARCHER,ctx.ROLE.ASSASSIN,ctx.ROLE.FIGHTER].includes(p.role)) s += (st.dmg||0)*0.8 + (ef.damageBoost||0)*30 + (ef.lifesteal||0)*20;
      if(it.affinity && it.affinity===p.affinity) s += 6;
      return s;
    }
    for(const p of heroes){
      let bestCurrent = p.equipment.item ? itemValueForHero(p,p.equipment.item) : -Infinity;
      let bestIndex = -1;
      for(let i=0;i<equip.length;i++){
        const val = itemValueForHero(p,equip[i]);
        if(val > bestCurrent + 3){ bestCurrent = val; bestIndex = i; }
      }
      if(bestIndex>=0){
        if(p.equipment.item) game.state.bag.push(p.equipment.item);
        p.equipment.item = equip[bestIndex];
        const pos = game.state.bag.findIndex(x=>x.uid===equip[bestIndex].uid);
        if(pos>=0) game.state.bag.splice(pos,1);
        equip.splice(bestIndex,1);
      }
    }
  }

  game.recruitNode = function(node){
    const city = ctx.CITIES[this.state.cityIndex];
    const pool = this.recruitPool(city).filter(h=>!this.state.party.some(p=>p.id===h.id));
    const choices = pool.sort(()=>ctx.Math.random()-.5).slice(0,3).map(h=>ctx.makeHero(h.id, Math.max(1,city.level+ctx.roll(-1,2))));
    if(!choices.length){ return this.finishNode(node,'La taberna no ofrece nombres nuevos.'); }
    choices.sort((a,b)=>recruitScore(b)-recruitScore(a));
    const h=choices[0];
    const deadIdx = this.state.party.findIndex(p=>p && p.dead);
    if(deadIdx>=0) this.state.party[deadIdx]=h;
    else if(this.state.party.length<6) this.state.party.push(h);
    else {
      const weakestIdx = this.state.party.map((p,i)=>({p,i,score:recruitScore(p)})).sort((a,b)=>a.score-b.score)[0].i;
      if(recruitScore(h) > recruitScore(this.state.party[weakestIdx]) + 6) this.state.party[weakestIdx]=h;
    }
    this.finishNode(node,`${h.name} se une a la compañía.`);
  };

  game.itemNode = function(node){
    const choices = this.rewardChoices(3);
    const scoreItem = (it)=>{
      let s = 0;
      if(it.type==='revive') s += deadSlots()?90:20;
      if(it.type==='healAll') s += avgHpPct()<0.6?60:25;
      if(it.type==='heal') s += avgHpPct()<0.75?40:15;
      if(it.type==='levelAll') s += 75;
      if(it.type==='levelOne') s += 55;
      if(it.slot) s += 50;
      return s + ((it.stats?.dmg||0)+(it.stats?.arm||0)+(it.stats?.spd||0))*2 + ((it.stats?.hp||0)||0)*0.4;
    };
    choices.sort((a,b)=>scoreItem(b)-scoreItem(a));
    this.state.bag.push(choices[0]);
    this.finishNode(node,`Obtienes ${choices[0].name}.`);
  };

  game.rewardAfterCity = function(city){
    const choices = this.rewardChoices(3,{cityReward:true});
    choices.sort((a,b)=>{
      const value = (x)=>(x.type==='levelAll'?90:0)+(x.type==='revive'?70:0)+(x.type==='levelOne'?60:0)+(x.slot?55:0)+(x.type==='healAll'?45:0)+(x.type==='heal'?20:0);
      return value(b)-value(a);
    });
    this.state.bag.push(choices[0]);
    this.save();
  };

  game.restNode = function(node){
    if(avgHpPct()<0.72 || livingParty().length<=2){
      this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ p.hp=Math.min(this.computedStats(p).hp,p.hp+Math.floor(this.computedStats(p).hp*.45)); p.wounded=false; }});
      this.finishNode(node,'La compañía descansa junto al fuego.');
    } else {
      this.recruitNode(node);
    }
  };

  game.eventNode = function(node){
    const r = ctx.Math.random();
    if(r<.28){ const gold=ctx.roll(15,35); this.state.gold += gold; this.finishNode(node,`Ganas ${gold} monedas.`); }
    else if(r<.6){ const c=ctx.makeItem(ctx.pick(ctx.CONSUMABLES).id); this.state.bag.push(c); this.finishNode(node,`Encuentras ${c.name}.`); }
    else if(r<.82){ autoEquipAndUse(); this.finishNode(node,'La compañía reorganiza mochilas y vendas.'); }
    else { const p=pick(livingParty()); if(p){ p.hp=Math.max(1,p.hp-ctx.roll(8,18)); } this.finishNode(node,'Una trampa vieja muerde el camino.'); }
  };

  function nodePriority(node){
    const living = livingParty().length;
    const hp = avgHpPct();
    const dead = deadSlots();
    const bag = game.state.bag;
    const hasRevive = bag.some(it=>it.type==='revive');
    const weights = {
      recruit: living<4 || dead>0 ? 100 : living<6 ? 80 : 45,
      item: dead>0 && !hasRevive ? 85 : hp<0.55 ? 75 : 68,
      rest: hp<0.45 ? 95 : hp<0.62 ? 70 : 30,
      battle: living<2 ? 10 : 55,
      elite: hp>0.78 && living>=4 ? 60 : 28,
      event: 42,
      power: 88,
      boss: 200,
      start:0
    };
    return weights[node.type] || 40;
  }

  async function simulateOneRun(){
    game.newRun(simMode==='adventure' ? ctx.MODES.ADVENTURE : ctx.MODES.ARGENTUM);
    let safety = 0;
    while(!game.state.gameOver && game.state.cityIndex < ctx.CITIES.length && safety++ < 250){
      autoEquipAndUse();
      const accessible = Object.values(game.state.map.nodes).filter(n=>n.accessible && !n.visited);
      if(!accessible.length){ break; }
      accessible.sort((a,b)=>nodePriority(b)-nodePriority(a));
      await game.handleNode(accessible[0].id);
      if(ctx.__victory) break;
      autoEquipAndUse();
      if(game.state.cityIndex === ctx.CITIES.length-1 && !game.state.gameOver){ /* continue */ }
      if(game.state.cityIndex >= ctx.CITIES.length) break;
      if(game.state.cityIndex===ctx.CITIES.length-1 && !Object.values(game.state.map.nodes).some(n=>n.type==='boss' && !n.visited) && !game.state.gameOver) break;
      // victory state on final boss clears save but leaves gameOver false; detect via final city and no boss accessible/visited state maybe impossible.
      if(game.state.cityIndex===ctx.CITIES.length-1 && game.state.map.nodes && Object.values(game.state.map.nodes).every(n=>n.visited || n.type==='start') && !game.state.gameOver) break;
    }
    const victory = !!ctx.__victory;
    return {
      victory,
      cityIndex: game.state.cityIndex,
      partyAlive: livingParty().length,
      gameOver: game.state.gameOver,
      levels: livingParty().map(p=>p.level),
      dead: deadSlots()
    };
  }

  return {simulateOneRun, autoEquipAndUse};
}

module.exports = { createContext, setupSimulation };

if (require.main === module) (async ()=>{
  const runs = Number(process.argv[2] || 100);
  const mode = process.argv[3] || 'argentum';
  let wins = 0;
  const cityCounts = {};
  const nodeTotals = {battle:0, elite:0, boss:0, recruit:0, power:0, rest:0, item:0, event:0};
  let samples = [];
  let partyAliveOnWin = [];
  let graveyardOnWin = [];
  for(let i=0;i<runs;i++){
    const ctx = createContext();
    ctx.__victory = false;
    ctx.UI.openInfo = function(title, body){ if(String(title).includes('VICTORIA')) ctx.__victory = true; };
    const sim = setupSimulation(ctx, mode);
    const game = ctx.game;
    const visited = [];
    const oldHandle = game.handleNode.bind(game);
    game.handleNode = async function(nodeId){
      const node = this.state?.map?.nodes?.[nodeId];
      if(node) visited.push(node.type);
      return await oldHandle(nodeId);
    };
    const res = await sim.simulateOneRun();
    res.victory = !!ctx.__victory;
    res.graveyard = (game.state?.graveyard||[]).length;
    res.powerAvg = res.partyAlive ? +(game.state.party.filter(p=>p && p.hp>0 && !p.dead).reduce((a,p)=>a+(p.skillPowerLevel||1),0)/res.partyAlive).toFixed(2) : 0;
    if(res.victory){ wins++; partyAliveOnWin.push(res.partyAlive); graveyardOnWin.push(res.graveyard); }
    cityCounts[res.cityIndex] = (cityCounts[res.cityIndex]||0)+1;
    for(const t of visited){ if(nodeTotals[t]!==undefined) nodeTotals[t]++; }
    if(samples.length<8) samples.push(res);
  }
  const avg = arr => arr.length ? +(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(2) : 0;
  const avgNodes = {}; for(const [k,v] of Object.entries(nodeTotals)) avgNodes[k]=+(v/runs).toFixed(2);
  const report = {
    mode, runs, wins, winRate:+(wins/runs*100).toFixed(1),
    avgPartyAliveOnWin:avg(partyAliveOnWin), avgGraveyardOnWin:avg(graveyardOnWin),
    cityCounts, avgNodes, samples
  };
  console.log(JSON.stringify(report,null,2));
})();
