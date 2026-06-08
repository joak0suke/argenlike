const SAVE_KEY = 'argenlike_v72_launch_save';

const game = {
  state:null,

  init(){
    document.querySelector('#btn-adventure').onclick = () => this.newRun(MODES.ADVENTURE);
    document.querySelector('#btn-argentum').onclick = () => this.newRun(MODES.ARGENTUM);
    document.querySelector('#btn-codex').onclick = () => this.openCodex();
    document.querySelector('#btn-continue').onclick = () => this.loadRun();
    document.querySelector('#btn-save-exit').onclick = () => { if(!this.canInteract({allowBusy:true})) return; this.save(); UI.setLastEvent('Run guardada en este navegador.'); };
    document.querySelector('#btn-team').onclick = () => this.openTeamMenu();
    document.querySelector('#speed-normal').onclick = () => UI.setSpeed(1);
    document.querySelector('#speed-fast').onclick = () => UI.setSpeed(2.15);
    document.querySelector('#speed-skip').onclick = () => UI.setSpeed(2.55);
    if(localStorage.getItem(SAVE_KEY)) document.querySelector('#btn-continue').classList.remove('hidden');
  },

  newRun(mode){
    this.state = {
      version:'v14-6-launch-simple', mode, cityIndex:0, map:null, party:[], bag:[], gold:20,
      completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false,
    };
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('venda_mana'), makeItem('pergamino_res'));
    this.chooseStarter();
  },

  chooseStarter(){
    const cards = STARTERS.map(id=>UI.heroCard(makeHero(id,1),'Empezar con este héroe')).join('');
    UI.openChoice('Elige tu primer héroe', 'Una run se recuerda por quién aparece al principio.', cards, id=>{
      this.state.party=[makeHero(id,1)];
      UI.closeModal();
      UI.renderAll(this.state);
      UI.setLastEvent(`${this.state.party[0].name} se une a la compañía. El camino a Nix se abre.`);
      this.save();
    });
  },

  loadRun(){
    try{
      const raw=localStorage.getItem(SAVE_KEY);
      if(!raw) return;
      this.state=JSON.parse(raw);
      UI.renderAll(this.state);
      UI.setLastEvent('Run cargada. Nadie promete que siga siendo buena idea.');
    }catch(e){ console.error(e); }
  },

  save(){
    if(!this.state || this.state.gameOver) return;
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    document.querySelector('#btn-continue').classList.remove('hidden');
  },

  canInteract({allowBusy=false} = {}){
    return !!(this.state && !this.state.gameOver && (allowBusy || !this.state.busy));
  },

  hasLivingParty(){
    return !!(this.state?.party||[]).some(p=>p && p.hp>0 && !p.dead);
  },

  computedStats(u){
    if(!u) return {hp:1,dmg:1,arm:0,spd:1};
    const base = {hp:u.maxHp || u.hp || 1, dmg:u.dmg||1, arm:u.arm||0, spd:u.spd||1};
    for(const item of Object.values(u.equipment||{})){
      if(!item) continue;
      for(const [k,v] of Object.entries(item.stats||{})) base[k]=(base[k]||0)+v;
    }
    base.dmg += u.temp?.atk || 0;
    base.arm += u.temp?.arm || 0;
    base.spd += u.temp?.spd || 0;
    base.hp = Math.max(1, base.hp);
    base.dmg = Math.max(1, base.dmg);
    base.arm = Math.max(0, base.arm);
    base.spd = Math.max(1, base.spd);
    return base;
  },

  enemyScale(){
    // v5: enemies scale, but not so hard that Stronghold becomes a wall.
    const idx = this.state?.cityIndex || 0;
    return 1 + idx * 0.02 + (this.state?.mode===MODES.ARGENTUM ? 0.01 : 0);
  },

  getAffinityCounts(){
    const counts={};
    (this.state?.party||[]).filter(p=>p && !p.dead).forEach(p=>{ counts[p.affinity]=(counts[p.affinity]||0)+1; });
    return counts;
  },

  getAffinityTiers(){
    const counts=this.getAffinityCounts();
    const tiers={};
    for(const [a,c] of Object.entries(counts)){
      const t = c>=6?3:c>=4?2:c>=2?1:0;
      if(t) tiers[a]=t;
    }
    return tiers;
  },

  handleNode(nodeId){
    if(!this.state || this.state.gameOver || this.state.busy) return;
    if(!this.state.party.some(p=>p && p.hp>0 && !p.dead)) return this.gameOver('La compañía no puede continuar. No queda nadie en pie.');
    const node = this.state.map.nodes[nodeId];
    if(!node || !node.accessible || node.visited) return;
    const city = CITIES[this.state.cityIndex];
    if(node.type===NODE_TYPES.BATTLE) return this.battleNode(node,false);
    if(node.type===NODE_TYPES.ELITE) return this.battleNode(node,true);
    if(node.type===NODE_TYPES.BOSS) return this.bossNode(node);
    if(node.type===NODE_TYPES.RECRUIT) return this.recruitNode(node);
    if(node.type===NODE_TYPES.ITEM) return this.itemNode(node);
    if(node.type===NODE_TYPES.REST) return this.restNode(node);
    if(node.type===NODE_TYPES.EVENT) return this.eventNode(node);
  },

  async battleNode(node,elite=false){
    if(this.state.busy || this.state.gameOver) return;
    this.state.busy = true;
    try{
      const city = CITIES[this.state.cityIndex];
      const enemies = this.makeEnemyWave(city, elite);
      const text = elite ? 'Una presencia seria bloquea el camino.' : encounterIntro(city);
      UI.setLastEvent(text);
      UI.renderAll(this.state);
      const won = await Battle.run({title:elite?'Combate Élite':'Combate', subtitle:text, enemies, elite, levelReward: elite ? 2 : 1});
      this.afterBattle(node,won,elite);
    } finally {
      if(this.state && !this.state.gameOver) this.state.busy = false;
    }
  },

  async bossNode(node){
    if(this.state.busy || this.state.gameOver) return;
    this.state.busy = true;
    const city = CITIES[this.state.cityIndex];
    let enemies;
    let title = `Jefe de ${city.name}`;
    if(city.final){
      UI.setLastEvent('El dungeon no tiene salida lateral. Solo profundidad.');
      const rush = [
        ['Avatar del Caos', [makeBoss('avatar_caos',city.level+1)]],
      ];
      let won = true;
      for(const [rushTitle,wave] of rush){
        won = await Battle.run({title:`Dungeon del Caos: ${rushTitle}`, subtitle:'Boss final. La puerta ya no ofrece escape.', enemies:wave, elite:true, boss:true, levelReward:2});
        this.cleanupPartyAfterCombat();
        this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*.3)); }});
        if(!this.hasLivingParty()) won = false;
        if(!won) break;
      }
      this.afterBoss(node,won);
      if(this.state && !this.state.gameOver) this.state.busy = false;
      return;
    } else enemies=[makeBoss(city.boss,city.level+4)];
    UI.setLastEvent(`La ciudad de ${city.name} contiene la respiración.`);
    const won = await Battle.run({title, subtitle:'La última puerta de la ciudad.', enemies, elite:true, boss:true, levelReward:2});
    this.afterBoss(node,won);
    if(this.state && !this.state.gameOver) this.state.busy = false;
  },

  makeEnemyWave(city,elite=false){
    const pool = ENEMY_ARCHETYPES.filter(e => (elite ? e.type==='elite' : e.type!=='elite') && (e.city.includes(city.id) || (city.id==='caos' && e.city.includes('caos'))));
    const fallback = ENEMY_ARCHETYPES.filter(e => elite ? e.type==='elite' : e.type!=='elite');
    const partySize = Math.max(1, (this.state.party||[]).filter(p=>p && p.hp>0 && !p.dead).length);
    let size;
    if(elite) {
      size = Math.min(3, Math.max(1, Math.ceil(partySize/3) + (this.state.cityIndex>=2 ? 1 : 0)));
      if(this.state.cityIndex===0) size = 1;
    } else {
      size = Math.min(3, Math.max(1, Math.ceil(partySize/2)));
      if(this.state.cityIndex===0 && partySize<=1) size = 1;
      if(this.state.cityIndex===0 && partySize<=2) size = Math.min(size,2);
    }
    const wave = [];
    for(let i=0;i<size;i++){
      const cityBump = elite ? (i===size-1 ? 2 : 1) : (i===size-1 ? 1 : 0);
      const lvl = Math.max(1, city.level + roll(0, elite ? 2 : 1) + cityBump);
      wave.push(makeEnemy(pick(pool.length?pool:fallback), lvl, elite));
    }
    return wave.slice(0,6);
  },

  afterBattle(node,won,elite=false){
    this.state.busy = false;
    this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite?.18:.12))); }});
    this.state.gold += elite ? roll(18,35) : roll(6,14);
    this.dropMaybe(elite ? .8 : .35);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. La compañía recoge aire y algunas monedas.' : 'Victoria. Una ruta queda atrás.');
    UI.renderAll(this.state); this.save();
  },

  afterBoss(node,won){
    this.state.busy = false;
    this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
    this.grantLevels(2, 'Jefe derrotado');
    const city = CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El Avatar del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
      localStorage.removeItem(SAVE_KEY);
      return;
    }
    this.state.cityIndex++;
    this.state.map = MapGen.generate(this.state.cityIndex);
    this.state._lightDeathPrevented=false;
    this.state.party.forEach(p=>{
      if(p.hp>0){
        const max=this.computedStats(p).hp;
        p.hp = this.state.mode===MODES.ADVENTURE ? max : Math.min(max, p.hp + Math.ceil(max*.8));
        p.wounded=false;
      }
    });
    const next=CITIES[this.state.cityIndex];
    UI.renderAll(this.state);
    UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`);
    this.rewardAfterCity(city);
    this.save();
  },

  cleanupPartyAfterCombat(){
    if(this.state.mode===MODES.ARGENTUM){
      const dead = this.state.party.filter(p=>p.dead);
      if(dead.length && this.hasLivingParty()){
        const lines = dead.map(p=>`${p.name} ha muerto${p.lostEquipment?.length?` y pierde ${p.lostEquipment.map(i=>i.name).join(', ')}`:''}.`).join('<br>');
        setTimeout(()=>{ if(this.state && !this.state.gameOver) UI.openInfo('Ley de Argentum', `<p>${lines}</p><p class="flavor">Permanece en la party como hueco muerto: reemplázalo en una taberna o usa un Pergamino de Resurrección.</p>`); },250);
      }
      // v5: los muertos NO desaparecen automáticamente; así el jugador puede sentir la pérdida,
      // reemplazarlos al reclutar o gastar un pergamino de resurrección.
    } else {
      this.state.party.forEach(p=>{ if(p.wounded){ p.hp=1; } });
    }
  },

  recruitNode(node){
    const city=CITIES[this.state.cityIndex];
    const pool = this.recruitPool(city).filter(h=>!this.state.party.some(p=>p.id===h.id));
    const choices = shuffle(pool).slice(0,3).map(h=>makeHero(h.id, Math.max(1,city.level+roll(-1,2))));
    const cards = choices.map(h=>UI.heroCard(h, this.state.party.length<6?'Reclutar':'Reemplazar')).join('');
    UI.openChoice(`Taberna de ${city.name}`, 'Tres nombres aparecen entre humo, cerveza y deuda.', cards, id=>{
      const h = choices.find(x=>x.id===id);
      if(this.state.party.length<6){ this.state.party.push(h); UI.closeModal(); this.finishNode(node,`${h.name} se une a la compañía. ${h.recruit}`); }
      else this.openSwapFor(h,node);
    });
  },

  recruitPool(city){
    return HEROES.filter(h=>h.tags?.some(t=>city.pools.includes(t)) || h.tags?.includes(city.id));
  },

  openSwapFor(newHero,node){
    const cards = this.state.party.map((p,i)=>`<div class="choice-card" data-id="${i}">
      <div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">${p.race} ${p.className} · ${AFFINITIES[p.affinity].icon} ${p.affinity}</div></div></div>
      <p class="flavor">Sale de la compañía y conserva su equipo si está vivo.</p>
      <button class="primary" style="width:100%">Sustituir</button>
    </div>`).join('');
    UI.openChoice('Party llena', `Elige a quién deja atrás ${newHero.name}.`, cards, idx=>{
      const old = this.state.party[Number(idx)];
      if(old && !old.dead && old.equipment?.item) this.state.bag.push(old.equipment.item);
      this.state.party[Number(idx)] = newHero;
      UI.closeModal(); this.finishNode(node,`${newHero.name} ocupa un hueco en la compañía.`);
    });
  },

  itemNode(node){
    const choices = this.rewardChoices(3);
    const cards=choices.map(i=>UI.itemCard(i,'Tomar')).join('');
    UI.openChoice('Botín encontrado', 'Elige una recompensa. No todo lo brillante merece mochila.', cards, id=>{
      const it=choices.find(x=>x.uid===id || x.id===id);
      if(!it) return;
      this.state.bag.push(it);
      UI.closeModal(); this.finishNode(node,`Obtienes ${it.name}. ${it.lore}`);
    });
  },

  restNode(node){
    UI.openChoice('Campamento', 'La noche cae. Alguien vigila. Alguien sangra.', `
      <div class="choice-card" data-id="heal"><div class="hname">🔥 Descansar</div><p class="flavor">Cura 45% de la vida máxima. En Modo Aventura elimina heridas.</p></div>
      <div class="choice-card" data-id="recruit"><div class="hname">🍺 Buscar rumor</div><p class="flavor">Obtienes un recluta aleatorio, si hay hueco.</p></div>
    `, choice=>{
      if(choice==='heal'){
        this.state.party.forEach(p=>{ p.hp=Math.min(this.computedStats(p).hp,p.hp+Math.floor(this.computedStats(p).hp*.45)); p.wounded=false; });
        UI.closeModal(); this.finishNode(node,'El fuego aguanta. La compañía también.');
      } else {
        UI.closeModal(); this.recruitNode(node);
      }
    });
  },

  eventNode(node){
    const r=Math.random();
    if(r<.35){
      const gold=roll(15,35); this.state.gold+=gold; this.finishNode(node,`Un mercader herido paga ${gold} monedas por escolta que no puedes darle.`);
    } else if(r<.7){
      const c=makeItem(pick(CONSUMABLES).id); this.state.bag.push(c); this.finishNode(node,`Encuentras ${c.name}. ${c.lore}`);
    } else {
      const p=pick(this.state.party); if(p){ p.hp=Math.max(1,p.hp-roll(8,18)); this.finishNode(node,`Una trampa vieja muerde a ${p.name}. Nadie la vio venir.`); }
      else this.finishNode(node,'No había nadie para activar la trampa. Qué triste.');
    }
  },

  finishNode(node,text){
    if(!this.canInteract({allowBusy:true})) return;
    MapGen.advance(this.state.map,node.id);
    UI.renderAll(this.state); UI.setLastEvent(text); this.save();
  },

  rewardAfterCity(city){
    const choices = this.rewardChoices(3, {cityReward:true});
    const cards = choices.map(i=>UI.itemCard(i,'Recompensa')).join('');
    UI.openChoice(`Recompensa de ${city.name}`, 'La ciudad no sabe agradecer, pero sí pagar. Elige una.', cards, id=>{
      const it=choices.find(x=>x.uid===id || x.id===id);
      if(!it) return;
      this.state.bag.push(it); UI.closeModal(); UI.renderAll(this.state); this.save();
    });
  },


  rewardChoices(count=3, opts={}){
    const out=[];
    const used=new Set();
    const weights = opts.cityReward
      ? [
          ['pocion_mayor',16], ['venda_mana',18], ['manual_entrenamiento',28], ['tomo_antiguo',18], ['pergamino_res',8], ['__equipment',12]
        ]
      : [
          ['pocion_roja',26], ['pocion_mayor',18], ['venda_mana',18], ['manual_entrenamiento',22], ['tomo_antiguo',8], ['pergamino_res',4], ['__equipment',4]
        ];
    while(out.length<count){
      let pickId=this.weightedReward(weights);
      if(pickId==='__equipment'){
        const eq=pick(EQUIPMENT);
        pickId=eq.id;
      }
      if(used.has(pickId) && used.size < CONSUMABLES.length + EQUIPMENT.length) continue;
      used.add(pickId);
      const it=makeItem(pickId);
      if(it) out.push(it);
    }
    return out;
  },

  weightedReward(weights){
    const total=weights.reduce((a,[,w])=>a+w,0);
    let r=Math.random()*total;
    for(const [id,w] of weights){ r-=w; if(r<=0) return id; }
    return weights[0][0];
  },

  grantLevels(amount=1, reason='Experiencia'){
    if(!this.state || this.state.gameOver) return;
    const aliveMembers = this.state.party.filter(p=>p && p.hp>0 && !p.dead);
    for(const p of aliveMembers){
      this.levelHero(p, amount);
    }
    if(aliveMembers.length) UI.setLastEvent(`${reason}: los supervivientes ganan +${amount} nivel${amount>1?'es':''}.`);
  },

  dropMaybe(chance){
    if(Math.random()<chance){
      const it=this.rewardChoices(1)[0];
      this.state.bag.push(it);
      UI.setLastEvent(`Entre los restos aparece ${it.name}.`);
    }
  },

  gameOver(reason){
    if(!this.state) return;
    this.state.gameOver = true;
    this.state.busy = false;
    try { UI.closeBattle(); } catch(e) {}
    try { UI.closeModal(); } catch(e) {}
    localStorage.removeItem(SAVE_KEY);
    document.querySelector('#btn-continue')?.classList.add('hidden');
    UI.renderAll(this.state);
    document.body.classList.add('game-over');
    UI.setLastEvent(reason || 'La run termina.');
    UI.openInfo('GAME OVER', `<p>${reason || 'La compañía ha caído.'}</p><p class="flavor">Nueva run, otra taberna, otros nombres.</p><button class="primary" onclick="location.reload()">Volver al título</button><button class="secondary" onclick="location.reload()">Nueva run</button>`);
  },

  openHeroSheet(idx){
    if(!this.canInteract()) return;
    const p=this.state.party[idx]; if(!p) return;
    const st=this.computedStats(p);
    const it=p.equipment?.item;
    const eq = `<div class="equip-slot single"><b>Objeto equipado</b><br>${it?`${it.icon} ${it.name}<br><span class="meta">${it.lore}</span>`:'<span class="meta">Vacío</span>'}<br><button class="mini-btn" data-equip="item">Cambiar</button></div>`;
    const portrait = `<div class="hero-sheet-top"><div class="hero-sheet-sprite"><img src="${p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><p><b>${p.title}</b><br>Lv${p.level||1} · ${p.race} ${p.className} · ${AFFINITIES[p.affinity].icon} ${p.affinity} · ${p.role}</p><p class="flavor">${p.recruit||p.passive||''}</p></div></div>`;
    UI.openInfo(`${p.name}`, `${portrait}
      <div class="stat-row"><span class="stat">HP ${Math.max(0,p.hp)}/${st.hp}</span><span class="stat">DMG ${st.dmg}</span><span class="stat">ARM ${st.arm}</span><span class="stat">SPD ${st.spd}</span></div>
      <div class="skill-box"><b>${SKILLS[p.skill]?.name || 'Golpe'}</b><span>${SKILLS[p.skill]?.text ? SKILLS[p.skill].text.replaceAll('{actor}', p.name).replaceAll('{target}', 'un enemigo') : p.passive}</span>${p.mastery ? `<em>Maestría: ${SKILLS[p.mastery]?.name || p.mastery}</em>` : ''}</div>
      <p class="flavor">${p.passive}</p><div class="equip-grid one-slot">${eq}</div>`);
    document.querySelectorAll('[data-equip]').forEach(btn=>btn.onclick=()=>this.openEquipChoice(idx));
  },

  openEquipChoice(heroIdx){
    if(!this.canInteract()) return;
    const p=this.state.party[heroIdx];
    const items=this.state.bag.filter(it=>it.slot && this.canEquip(p,it));
    const current=p.equipment?.item;
    const unequip = current ? `<div class="choice-card" data-id="__unequip"><div class="hname">Quitar ${current.name}</div><p class="flavor">Devuelve el objeto a la bolsa.</p></div>` : '';
    const cards=unequip + (items.map(i=>UI.itemCard(i,'Equipar')).join('') || `<p>No hay objetos compatibles.</p>`);
    UI.openChoice(`Equipar objeto`, `${p.name} solo puede llevar un objeto importante. Que cuente.`, cards, id=>{
      if(id==='__unequip'){
        this.state.bag.push(p.equipment.item); p.equipment.item=null;
      } else {
        const pos=this.state.bag.findIndex(i=>i.uid===id || i.id===id);
        const it=this.state.bag[pos];
        if(!it) return;
        if(p.equipment.item) this.state.bag.push(p.equipment.item);
        p.equipment.item=it; this.state.bag.splice(pos,1);
      }
      UI.closeModal(); UI.renderAll(this.state); this.save(); this.openHeroSheet(heroIdx);
    });
  },


  canEquip(hero,item){
    return !!item.slot && (!item.className || item.className===hero.className) && (!item.affinity || item.affinity===hero.affinity);
  },

  openTeamMenu(){
    if(!this.canInteract()) return;
    const cards=this.state.party.map((p,i)=>`<div class="choice-card" data-id="${i}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">${i<3?'Frontline':'Backline'} · Lv${p.level||1} · ${p.className} · ${p.affinity}</div></div></div><button class="primary" style="width:100%;margin-top:8px">Ficha</button></div>`).join('');
    UI.openChoice('Equipo', 'Toca un héroe para ver equipo, stats y moverlo.', cards, idx=>{ UI.closeModal(); this.openHeroSheet(Number(idx)); });
  },

  openBagItem(itemId){
    if(!this.canInteract()) return;
    const it=this.state.bag.find(i=>i.id===itemId); if(!it) return;
    if(it.slot){
      const compatible=this.state.party.filter(p=>p && !p.dead && this.canEquip(p,it));
      const cards=compatible.map(p=>`<div class="choice-card" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · ${p.className} · ${p.affinity}</div></div></div></div>`).join('') || '<p>Nadie puede equiparlo.</p>';
      UI.openChoice(`${it.icon} ${it.name}`, `${it.lore}<br><br>Un héroe solo puede llevar un objeto.`, cards, uid=>{
        const p=this.state.party.find(x=>x.uid===uid); if(!p) return;
        const pos=this.state.bag.findIndex(x=>x.uid===it.uid);
        if(p.equipment.item) this.state.bag.push(p.equipment.item);
        p.equipment.item=it; this.state.bag.splice(pos,1);
        UI.closeModal(); UI.renderAll(this.state); this.save();
      });
    } else {
      this.useConsumable(it);
    }
  },


  useConsumable(it){
    if(!this.canInteract()) return;
    if(it.type==='levelAll'){
      this.state.party.filter(p=>p && p.hp>0 && !p.dead).forEach(p=>this.levelHero(p,it.power||1));
      this.consumeItem(it);
      UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party viva gana +${it.power||1} nivel.`); this.save();
      return;
    }
    if(it.type==='healAll'){
      this.state.party.forEach(x=>{ if(x && x.hp>0 && !x.dead) x.hp=Math.min(this.computedStats(x).hp,x.hp+it.power); });
      this.consumeItem(it);
      UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party recupera ${it.power} HP.`); this.save();
      return;
    }
    let targets=[];
    if(it.type==='revive') targets=this.state.party.filter(p=>p && (p.hp<=0||p.wounded||p.dead));
    else if(it.type==='levelOne') targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
    else targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
    const cards=targets.map(p=>`<div class="choice-card" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · HP ${p.hp}/${this.computedStats(p).hp}</div></div></div></div>`).join('') || '<p>No hay objetivo válido.</p>';
    UI.openChoice(`${it.icon} ${it.name}`, it.lore, cards, uid=>{
      const p=this.state.party.find(x=>x.uid===uid); if(!p) return;
      if(it.type==='heal') p.hp=Math.min(this.computedStats(p).hp,p.hp+it.power);
      if(it.type==='revive'){ p.dead=false; p.wounded=false; p.hp=Math.max(1,Math.floor(this.computedStats(p).hp*it.power)); }
      if(it.type==='levelOne') this.levelHero(p,it.power||3);
      this.consumeItem(it);
      UI.closeModal(); UI.renderAll(this.state); this.save();
    });
  },

  consumeItem(it){
    const pos=this.state.bag.findIndex(x=>x.uid===it.uid); if(pos>=0)this.state.bag.splice(pos,1);
  },

  levelHero(p, amount=1){
    for(let i=0;i<amount;i++){
      p.level = (p.level||1) + 1;
      p.maxHp = (p.maxHp||p.hp||1) + 6;
      p.hp = Math.min(this.computedStats(p).hp, p.hp + 12);
    }
  },


  openCodex(){
    const cards=HEROES.map(h=>UI.heroCard(makeHero(h.id,1),'Ver')).join('');
    UI.openChoice('Codex de héroes', 'Pool de 36 héroes: 4 por afinidad para activar pasivas de forma clara.', cards, id=>{
      const h=makeHero(id,1);
      UI.openInfo(`${h.icon} ${h.name}`, `<p><b>${h.title}</b><br>${h.race} ${h.className} · ${AFFINITIES[h.affinity].icon} ${h.affinity}</p><p class="flavor">${h.recruit}</p><p>${h.passive}</p><p class="meta">Skill: ${SKILLS[h.skill].name}${h.mastery?` · Maestría: ${SKILLS[h.mastery].name}`:''}</p>`);
    });
  },

  openArtbook(){
    const html = `
      <div class="artbook-wrap">
        <div class="artbook-block">
          <h3>Vista integrada de selección + combate</h3>
          <p>Mockup visual del tono buscado para el juego: marcos oscuros, acentos dorados y sprites más legibles.</p>
          <img class="artbook-img" src="assets/showcase/choose_and_battle.png" alt="Mockup de selección y combate">
        </div>
        <div class="artbook-block">
          <h3>Roster heroico</h3>
          <p>Hoja de referencia del estilo final para héroes. Aquí está la dirección visual que se ha metido como pase de showcase.</p>
          <img class="artbook-img" src="assets/showcase/hero_roster.png" alt="Hero roster final style">
        </div>
        <div class="artbook-block">
          <h3>Enemigos, jefes y botín</h3>
          <p>Resumen del bestiario y de los ítems del pase visual final.</p>
          <img class="artbook-img" src="assets/showcase/enemy_item_board.png" alt="Enemigos, jefes y objetos">
        </div>
        <div class="artbook-block">
          <h3>Guía de interfaz y FX</h3>
          <p>Mini bible visual para UI, tipografía, efectos y sensación general del proyecto.</p>
          <img class="artbook-img" src="assets/showcase/ui_guide.png" alt="Guía de estilo">
          <p class="artbook-note">Además, el combate ahora va con velocidades ajustadas: 1x normal, 2x al ritmo del antiguo auto y AUTO un pelín más rápido para el late game.</p>
        </div>
      </div>`;
    UI.openInfo('Galería / arte integrado', html);
  }
};

function encounterIntro(city){
  const lines = {
    nix:['Algo chapotea bajo el muelle. No parece pez.','Una mesa se rompe en la taberna. Nadie pregunta por qué.'],
    ullathorpe:['El bosque se queda demasiado quieto. Luego corre.','Una flecha vieja marca el camino. La siguiente es nueva.'],
    banderbill:['Un guardia cierra la visera. La ley llega tarde y armada.','El callejón no tiene testigos. Solo acero.'],
    lindos:['Las ruinas cantan bajo los pies. La canción responde.','Un cristal flota donde debería haber aire.'],
    arghal:['La tierra está blanda. Demasiado reciente.','Una voz sin garganta promete compañía.'],
    stronghold:['El hierro golpea hierro. Luego mira hacia ti.','Un orco sonríe como si ya hubierais perdido.'],
    caos:['La pared parpadea. El dungeon no sabe ser pared.','La oscuridad cambia de sitio para quedar más cerca.'],
  };
  return pick(lines[city.id]||['El camino enseña los dientes.']);
}

function shuffle(arr){ return [...arr].sort(()=>Math.random()-.5); }

document.addEventListener('DOMContentLoaded',()=>game.init());


// === v6.3 recruit skip / swap UX ===
game.recruitNode = function(node){
  const city=CITIES[this.state.cityIndex];
  const pool = this.recruitPool(city).filter(h=>!this.state.party.some(p=>p.id===h.id));
  const choices = shuffle(pool).slice(0,3).map(h=>makeHero(h.id, Math.max(1,city.level+roll(-1,2))));
  const full = this.state.party.length>=6;
  const cards = choices.map(h=>UI.heroCard(h, full?'Reemplazar':'Reclutar')).join('') + (full?`<div class="choice-card" data-id="__skip"><div class="hname">Seguir camino</div><p class="flavor">La party ya está completa. Ignoras la taberna y conservas el ritmo de la run.</p><button class="secondary" style="width:100%">Saltar recluta</button></div>`:'');
  UI.openChoice(`Taberna de ${city.name}`, full ? 'La compañía ya va completa. Puedes reemplazar a alguien o ignorar la oferta.' : 'Tres nombres aparecen entre humo, cerveza y deuda.', cards, id=>{
    if(id==='__skip'){ UI.closeModal(); this.finishNode(node,'Ignoras la taberna: seis nombres bastan por ahora.'); return; }
    const h = choices.find(x=>x.id===id);
    if(!h) return;
    if(this.state.party.length<6){ this.state.party.push(h); UI.closeModal(); this.finishNode(node,`${h.name} se une a la compañía. ${h.recruit}`); }
    else this.openSwapFor(h,node);
  });
};

game.openSwapFor = function(newHero,node){
  const cards = this.state.party.map((p,i)=>`<div class="choice-card" data-id="${i}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · ${p.race} ${p.className} · ${AFFINITIES[p.affinity].icon} ${p.affinity}</div></div></div><p class="flavor">Sale de la compañía y conserva su equipo si estaba vivo.</p><button class="primary" style="width:100%">Sustituir</button></div>`).join('') + `<div class="choice-card" data-id="__skip"><div class="hname">Cancelar</div><p class="flavor">Prefieres seguir con tu grupo actual.</p><button class="secondary" style="width:100%">No reemplazar</button></div>`;
  UI.openChoice('Party llena', `Elige a quién deja atrás ${newHero.name}.`, cards, idx=>{
    if(idx==='__skip'){ UI.closeModal(); this.finishNode(node,'Nadie cambia de sitio. La compañía sigue igual.'); return; }
    const old = this.state.party[Number(idx)];
    if(old && !old.dead && old.equipment?.item) this.state.bag.push(old.equipment.item);
    this.state.party[Number(idx)] = newHero;
    UI.closeModal(); this.finishNode(node,`${newHero.name} ocupa un hueco en la compañía.`);
  });
};


// === v7.2 launch balance + boss parties ===
game.enemyScale = function(){
  const idx = this.state?.cityIndex || 0;
  return 1.16 + idx * 0.075 + (this.state?.mode===MODES.ARGENTUM ? 0.08 : 0);
};

game.newRun = function(mode){
  this.state = {version:'v7.2-launch', mode, cityIndex:0, map:null, party:[], bag:[], gold:20, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
  this.state.map = MapGen.generate(0);
  // Less generous start: still fair, not free.
  this.state.bag.push(makeItem('pocion_roja'), makeItem('venda_mana'));
  this.chooseStarter();
};

game.rewardChoices = function(count=3, opts={}){
  const out=[]; const used=new Set();
  const weights = opts.cityReward
    ? [['pocion_mayor',18], ['venda_mana',16], ['manual_entrenamiento',14], ['tomo_antiguo',9], ['pergamino_res',4], ['__equipment',25], ['pocion_roja',14]]
    : [['pocion_roja',24], ['pocion_mayor',13], ['venda_mana',13], ['manual_entrenamiento',10], ['tomo_antiguo',4], ['pergamino_res',2], ['__equipment',34]];
  while(out.length<count){
    let pickId=this.weightedReward(weights);
    if(pickId==='__equipment') pickId=pick(EQUIPMENT).id;
    if(used.has(pickId) && used.size < CONSUMABLES.length + EQUIPMENT.length) continue;
    used.add(pickId);
    const it=makeItem(pickId); if(it) out.push(it);
  }
  return out;
};

game.bossWave = function(city){
  const L = city.level;
  const boss = city.boss;
  if(city.id==='nix') return [makeBoss('sargento_rata',L+4), makeEnemy(byId(ENEMY_ARCHETYPES,'rata_nix')||V72_NORMAL_MONSTERS[0],L+1,false), makeEnemy(byId(ENEMY_ARCHETYPES,'serpiente_cobra')||V72_NORMAL_MONSTERS[1],L+1,false)];
  if(city.id==='ullathorpe') return [makeBoss('ciervo_de_raiz',L+4), makeEnemy(byId(ENEMY_ARCHETYPES,'lobo_negro')||V72_NORMAL_MONSTERS[3],L+2,false), makeEnemy(byId(ENEMY_ARCHETYPES,'oso_pardo')||V72_NORMAL_MONSTERS[6],L+1,false)];
  if(city.id==='banderbill') return [makeBoss('capitan_corrupto',L+4), makeEnemy(byId(ELITE_ENEMIES,'guardia_corrupto')||ELITE_ENEMIES[2],L+2,true), makeEnemy(byId(ELITE_ENEMIES,'cazador_banderbill')||ELITE_ENEMIES[3],L+2,true)];
  if(city.id==='lindos') return [makeBoss('archimaga_vidrio',L+4), makeEnemy(byId(ELITE_ENEMIES,'mago_oscuro')||ELITE_ENEMIES[5],L+2,true), makeEnemy(byId(ENEMY_ARCHETYPES,'arbol_viviente')||V72_NORMAL_MONSTERS[8],L+2,false)];
  if(city.id==='arghal') return [makeBoss('lich_menor',L+4), makeEnemy(byId(ELITE_ENEMIES,'nigromante_arghal')||ELITE_ENEMIES[7],L+2,true), makeEnemy(byId(ENEMY_ARCHETYPES,'arana_negra')||V72_NORMAL_MONSTERS[4],L+2,false)];
  if(city.id==='stronghold') return [makeBoss('rey_de_hierro',L+4), makeEnemy(byId(ENEMY_ARCHETYPES,'dragon_juvenil')||V72_NORMAL_MONSTERS[10],L+2,false), makeEnemy(byId(ELITE_ENEMIES,'orco_guerrero')||ELITE_ENEMIES[9],L+2,true)];
  return [makeBoss(boss,L+4)];
};

game.bossNode = async function(node){
  if(this.state.busy || this.state.gameOver) return;
  this.state.busy = true;
  const city = CITIES[this.state.cityIndex];
  if(city.final){
    UI.setLastEvent('El dungeon no tiene salida lateral. Solo profundidad.');
    const waves = [
      ['Guardia del Caos', [makeEnemy(byId(ELITE_ENEMIES,'brujo_caos')||ELITE_ENEMIES[10],city.level+2,true), makeEnemy(byId(ENEMY_ARCHETYPES,'dragon_juvenil')||V72_NORMAL_MONSTERS[10],city.level+2,false)]],
      ['Dragón del Caos', [makeBoss('avatar_caos',city.level+5), makeEnemy(byId(ENEMY_ARCHETYPES,'demonio_menor')||V72_NORMAL_MONSTERS[9],city.level+2,false), makeEnemy(byId(ELITE_ENEMIES,'asesino_arghal')||ELITE_ENEMIES[8],city.level+2,true)]],
    ];
    let won = true;
    for(const [rushTitle,wave] of waves){
      won = await Battle.run({title:`Dungeon del Caos: ${rushTitle}`, subtitle:'Boss final. No hay ruta lateral.', enemies:wave, elite:true, boss:true, levelReward:2});
      this.cleanupPartyAfterCombat();
      this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*.16)); }});
      if(!this.hasLivingParty()) won = false;
      if(!won) break;
    }
    this.afterBoss(node,won);
    if(this.state && !this.state.gameOver) this.state.busy = false;
    return;
  }
  const enemies = this.bossWave(city);
  UI.setLastEvent(`La ciudad de ${city.name} contiene la respiración.`);
  const won = await Battle.run({title:`Jefe de ${city.name}`, subtitle:'MVP o escolta tocha. La última puerta de la ciudad.', enemies, elite:true, boss:true, levelReward:2});
  this.afterBoss(node,won);
  if(this.state && !this.state.gameOver) this.state.busy = false;
};

game.afterBattle = function(node,won,elite=false){
  this.state.busy = false;
  this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
  if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
  this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
  this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite?.10:.06))); }});
  this.state.gold += elite ? roll(16,30) : roll(5,12);
  this.dropMaybe(elite ? .58 : .24);
  MapGen.advance(this.state.map,node.id);
  UI.setLastEvent(elite ? 'El élite cae. La compañía respira, pero no sale gratis.' : 'Victoria. Una ruta queda atrás.');
  UI.renderAll(this.state); this.save();
};

game.afterBoss = function(node,won){
  this.state.busy = false;
  this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
  if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
  this.grantLevels(2, 'Jefe derrotado');
  const city = CITIES[this.state.cityIndex];
  if(city.final){
    UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
    localStorage.removeItem(SAVE_KEY);
    return;
  }
  this.state.cityIndex++;
  this.state.map = MapGen.generate(this.state.cityIndex);
  this.state._lightDeathPrevented=false;
  this.state.party.forEach(p=>{
    if(p.hp>0){
      const max=this.computedStats(p).hp;
      p.hp = Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .62 : .45)));
      p.wounded=false;
    }
  });
  const next=CITIES[this.state.cityIndex];
  UI.renderAll(this.state);
  UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`);
  this.rewardAfterCity(city);
  this.save();
};

game.openBagItem = function(itemId){
  if(!this.canInteract()) return;
  const it=this.state.bag.find(i=>i.id===itemId); if(!it) return;
  if(it.slot){
    const compatible=this.state.party.filter(p=>p && !p.dead && this.canEquip(p,it));
    const cards=compatible.map(p=>`<div class="choice-card compact-target" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · ${p.className} · ${p.affinity}</div></div></div></div>`).join('') || '<p>Nadie puede equiparlo.</p>';
    UI.openChoice(`${it.icon} ${it.name}`, `${it.lore}<br><br>Un héroe solo puede llevar un objeto.`, cards, uid=>{
      const p=this.state.party.find(x=>x.uid===uid); if(!p) return;
      const pos=this.state.bag.findIndex(x=>x.uid===it.uid);
      if(p.equipment.item) this.state.bag.push(p.equipment.item);
      p.equipment.item=it; this.state.bag.splice(pos,1);
      UI.closeModal(); UI.renderAll(this.state); this.save();
    });
  } else this.useConsumable(it);
};

game.useConsumable = function(it){
  if(!this.canInteract()) return;
  if(it.type==='levelAll'){
    this.state.party.filter(p=>p && p.hp>0 && !p.dead).forEach(p=>this.levelHero(p,it.power||1));
    this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party viva gana +${it.power||1} nivel.`); this.save(); return;
  }
  if(it.type==='healAll'){
    this.state.party.forEach(x=>{ if(x && x.hp>0 && !x.dead) x.hp=Math.min(this.computedStats(x).hp,x.hp+it.power); });
    this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party recupera ${it.power} HP.`); this.save(); return;
  }
  let targets=[];
  if(it.type==='revive') targets=this.state.party.filter(p=>p && (p.hp<=0||p.wounded||p.dead));
  else if(it.type==='levelOne') targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
  else targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
  const cards=targets.map(p=>`<div class="choice-card compact-target" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · HP ${p.hp}/${this.computedStats(p).hp}</div></div></div></div>`).join('') || '<p>No hay objetivo válido.</p>';
  UI.openChoice(`${it.icon} ${it.name}`, it.lore, cards, uid=>{
    const p=this.state.party.find(x=>x.uid===uid); if(!p) return;
    if(it.type==='heal') p.hp=Math.min(this.computedStats(p).hp,p.hp+it.power);
    if(it.type==='revive'){ p.dead=false; p.wounded=false; p.hp=Math.max(1,Math.floor(this.computedStats(p).hp*it.power)); }
    if(it.type==='levelOne') this.levelHero(p,it.power||3);
    this.consumeItem(it); UI.closeModal(); UI.renderAll(this.state); this.save();
  });
};

// === v7.2 balance calibration pass A ===
game.enemyScale = function(){
  const idx = this.state?.cityIndex || 0;
  return 1.06 + idx * 0.045 + (this.state?.mode===MODES.ARGENTUM ? 0.06 : 0);
};

game.newRun = function(mode){
  this.state = {version:'v7.2-launch', mode, cityIndex:0, map:null, party:[], bag:[], gold:20, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
  this.state.map = MapGen.generate(0);
  this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('venda_mana'));
  this.chooseStarter();
};

game.rewardChoices = function(count=3, opts={}){
  const out=[]; const used=new Set();
  const weights = opts.cityReward
    ? [['pocion_mayor',20], ['venda_mana',18], ['manual_entrenamiento',18], ['tomo_antiguo',10], ['pergamino_res',4], ['__equipment',20], ['pocion_roja',10]]
    : [['pocion_roja',26], ['pocion_mayor',14], ['venda_mana',14], ['manual_entrenamiento',14], ['tomo_antiguo',5], ['pergamino_res',2], ['__equipment',25]];
  while(out.length<count){
    let pickId=this.weightedReward(weights);
    if(pickId==='__equipment') pickId=pick(EQUIPMENT).id;
    if(used.has(pickId) && used.size < CONSUMABLES.length + EQUIPMENT.length) continue;
    used.add(pickId); const it=makeItem(pickId); if(it) out.push(it);
  }
  return out;
};

game.bossWave = function(city){
  const L=city.level;
  if(city.id==='nix') return [makeBoss('sargento_rata',L+3)];
  if(city.id==='ullathorpe') return [makeBoss('ciervo_de_raiz',L+3), makeEnemy(byId(ENEMY_ARCHETYPES,'lobo_negro')||ENEMY_ARCHETYPES[3],L+1,false)];
  if(city.id==='banderbill') return [makeBoss('capitan_corrupto',L+3), makeEnemy(byId(ELITE_ENEMIES,'guardia_corrupto')||ELITE_ENEMIES[2],L+1,true)];
  if(city.id==='lindos') return [makeBoss('archimaga_vidrio',L+3), makeEnemy(byId(ELITE_ENEMIES,'mago_oscuro')||ELITE_ENEMIES[5],L+1,true)];
  if(city.id==='arghal') return [makeBoss('lich_menor',L+3), makeEnemy(byId(ELITE_ENEMIES,'nigromante_arghal')||ELITE_ENEMIES[7],L+1,true)];
  if(city.id==='stronghold') return [makeBoss('rey_de_hierro',L+3), makeEnemy(byId(ENEMY_ARCHETYPES,'dragon_juvenil')||ENEMY_ARCHETYPES[10],L+1,false)];
  return [makeBoss(city.boss,L+3)];
};

game.bossNode = async function(node){
  if(this.state.busy || this.state.gameOver) return;
  this.state.busy = true;
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.setLastEvent('El dungeon no tiene salida lateral. Solo profundidad.');
    const wave=[makeBoss('avatar_caos',city.level+4), makeEnemy(byId(ENEMY_ARCHETYPES,'demonio_menor')||ENEMY_ARCHETYPES[9],city.level+1,false)];
    const won=await Battle.run({title:'Dungeon del Caos: Dragón del Caos', subtitle:'Boss final. No hay ruta lateral.', enemies:wave, elite:true, boss:true, levelReward:2});
    this.afterBoss(node,won); if(this.state && !this.state.gameOver) this.state.busy=false; return;
  }
  const enemies=this.bossWave(city);
  UI.setLastEvent(`La ciudad de ${city.name} contiene la respiración.`);
  const won=await Battle.run({title:`Jefe de ${city.name}`, subtitle:'MVP o escolta tocha. La última puerta de la ciudad.', enemies, elite:true, boss:true, levelReward:2});
  this.afterBoss(node,won); if(this.state && !this.state.gameOver) this.state.busy=false;
};

game.afterBattle = function(node,won,elite=false){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
  if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
  this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
  this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite?.14:.08))); }});
  this.state.gold += elite ? roll(16,32) : roll(5,12);
  this.dropMaybe(elite ? .62 : .28);
  MapGen.advance(this.state.map,node.id);
  UI.setLastEvent(elite ? 'El élite cae. La compañía respira, pero no sale gratis.' : 'Victoria. Una ruta queda atrás.');
  UI.renderAll(this.state); this.save();
};

game.afterBoss = function(node,won){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
  if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
  this.grantLevels(2,'Jefe derrotado');
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
    localStorage.removeItem(SAVE_KEY); return;
  }
  this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
  this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .72 : .50))); p.wounded=false; }});
  const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
};

// === v7.2 balance calibration pass B ===
game.enemyScale = function(){
  const idx = this.state?.cityIndex || 0;
  return 1.00 + idx * 0.03 + (this.state?.mode===MODES.ARGENTUM ? 0.05 : 0);
};

game.newRun = function(mode){
  this.state = {version:'v7.2-launch', mode, cityIndex:0, map:null, party:[], bag:[], gold:20, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
  this.state.map = MapGen.generate(0);
  this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('venda_mana'), makeItem('pergamino_res'));
  this.chooseStarter();
};

game.bossNode = async function(node){
  if(this.state.busy || this.state.gameOver) return;
  this.state.busy = true;
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.setLastEvent('El dungeon no tiene salida lateral. Solo profundidad.');
    const wave=[makeBoss('avatar_caos',city.level+3)];
    const won=await Battle.run({title:'Dungeon del Caos: Dragón del Caos', subtitle:'MVP final. No hay ruta lateral.', enemies:wave, elite:true, boss:true, levelReward:2});
    this.afterBoss(node,won); if(this.state && !this.state.gameOver) this.state.busy=false; return;
  }
  const enemies=this.bossWave(city);
  UI.setLastEvent(`La ciudad de ${city.name} contiene la respiración.`);
  const won=await Battle.run({title:`Jefe de ${city.name}`, subtitle:'MVP o escolta tocha. La última puerta de la ciudad.', enemies, elite:true, boss:true, levelReward:2});
  this.afterBoss(node,won); if(this.state && !this.state.gameOver) this.state.busy=false;
};

game.afterBattle = function(node,won,elite=false){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
  if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
  this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
  this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite?.18:.12))); }});
  this.state.gold += elite ? roll(18,35) : roll(6,14);
  this.dropMaybe(elite ? .75 : .34);
  MapGen.advance(this.state.map,node.id);
  UI.setLastEvent(elite ? 'El élite cae. La compañía recoge aire y algunas monedas.' : 'Victoria. Una ruta queda atrás.');
  UI.renderAll(this.state); this.save();
};

game.afterBoss = function(node,won){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
  if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
  this.grantLevels(2,'Jefe derrotado');
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
    localStorage.removeItem(SAVE_KEY); return;
  }
  this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
  this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .85 : .60))); p.wounded=false; }});
  const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
};

// === v7.2 final calibration target ~60% ===
game.enemyScale = function(){
  const idx = this.state?.cityIndex || 0;
  return 1.05 + idx * 0.04 + (this.state?.mode===MODES.ARGENTUM ? 0.06 : 0);
};

game.newRun = function(mode){
  this.state = {version:'v7.2-launch', mode, cityIndex:0, map:null, party:[], bag:[], gold:20, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
  this.state.map = MapGen.generate(0);
  this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('venda_mana'));
  this.chooseStarter();
};

game.afterBattle = function(node,won,elite=false){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
  if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
  this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
  this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite?.15:.10))); }});
  this.state.gold += elite ? roll(18,35) : roll(6,14);
  this.dropMaybe(elite ? .70 : .30);
  MapGen.advance(this.state.map,node.id);
  UI.setLastEvent(elite ? 'El élite cae. La compañía recoge aire y algunas monedas.' : 'Victoria. Una ruta queda atrás.');
  UI.renderAll(this.state); this.save();
};

game.afterBoss = function(node,won){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
  if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
  this.grantLevels(2,'Jefe derrotado');
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
    localStorage.removeItem(SAVE_KEY); return;
  }
  this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
  this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .75 : .50))); p.wounded=false; }});
  const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
};

// === v7.2 final micro-calibration ===
game.enemyScale = function(){
  const idx = this.state?.cityIndex || 0;
  return 1.06 + idx * 0.042 + (this.state?.mode===MODES.ARGENTUM ? 0.06 : 0);
};
game.afterBoss = function(node,won){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
  if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
  this.grantLevels(2,'Jefe derrotado');
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
    localStorage.removeItem(SAVE_KEY); return;
  }
  this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
  this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .72 : .48))); p.wounded=false; }});
  const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
};

// === v7.2 launch final calibration locked ===
game.enemyScale = function(){
  const idx = this.state?.cityIndex || 0;
  return 1.05 + idx * 0.04 + (this.state?.mode===MODES.ARGENTUM ? 0.06 : 0);
};
game.afterBoss = function(node,won){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
  if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
  this.grantLevels(2,'Jefe derrotado');
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
    localStorage.removeItem(SAVE_KEY); return;
  }
  this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
  this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .73 : .50))); p.wounded=false; }});
  const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
};

// === v7.2 launch final calibration locked B (~60%) ===
game.enemyScale = function(){
  const idx = this.state?.cityIndex || 0;
  return 1.045 + idx * 0.038 + (this.state?.mode===MODES.ARGENTUM ? 0.06 : 0);
};
game.afterBoss = function(node,won){
  this.state.busy=false; this.cleanupPartyAfterCombat();
  if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
  if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
  this.grantLevels(2,'Jefe derrotado');
  const city=CITIES[this.state.cityIndex];
  if(city.final){
    UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v72_launch_save');location.reload()">Nueva run</button>`);
    localStorage.removeItem(SAVE_KEY); return;
  }
  this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
  this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .75 : .50))); p.wounded=false; }});
  const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
};


// === v8 final gameplay polish ===
(() => {
  const V8_SAVE_KEY = 'argenlike_v8_final_save';
  if(typeof SAVE_KEY !== 'undefined'){
    try { window.SAVE_KEY = V8_SAVE_KEY; } catch(e){}
  }

  game.newRun = function(mode){
    this.state = {version:'v8-final-pass', mode, cityIndex:0, map:null, party:[], bag:[], gold:18, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('venda_mana'));
    this.chooseStarter();
  };

  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    return 1.05 + idx * 0.04 + (this.state?.mode===MODES.ARGENTUM ? 0.06 : 0);
  };

  game.bossWave = function(city){
    const L=city.level;
    const normal = id => byId(ENEMY_ARCHETYPES,id) || ENEMY_ARCHETYPES[0];
    const elite = key => byId(ELITE_ENEMIES,key) || ELITE_ENEMIES[0];
    if(city.id==='nix') return [makeBoss('sargento_rata',L+2), makeEnemy(normal('rata_nix'),L+1,false), makeEnemy(normal('serpiente_cobra'),L+1,false)];
    if(city.id==='ullathorpe') return [makeBoss('ciervo_de_raiz',L+2), makeEnemy(normal('lobo_gris'),L+1,false), makeEnemy(normal('arana_negra'),L+1,false)];
    if(city.id==='banderbill') return [makeBoss('capitan_corrupto',L+2), makeEnemy(elite('guardia_corrupto'),L+1,true), makeEnemy(elite('bandido_camino'),L+1,true)];
    if(city.id==='lindos') return [makeBoss('archimaga_vidrio',L+2), makeEnemy(elite('paladin_caido'),L+1,true)];
    if(city.id==='arghal') return [makeBoss('lich_menor',L+2), makeEnemy(elite('nigromante_arghal'),L+1,true), makeEnemy(normal('esqueleto_errante'),L+1,false)];
    if(city.id==='stronghold') return [makeBoss('rey_de_hierro',L+2), makeEnemy(normal('dragon_juvenil'),L+1,false), makeEnemy(elite('orco_guerrero'),L+1,true)];
    return [makeBoss(city.boss,L+3), makeEnemy(normal('demonio_menor'),L+1,false), makeEnemy(normal('dragon_juvenil'),L+1,false)];
  };

  game.bossNode = async function(node){
    if(this.state.busy || this.state.gameOver) return;
    this.state.busy = true;
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.setLastEvent('El dungeon no tiene salida lateral. Solo profundidad.');
      const wave=[makeBoss('avatar_caos',city.level+3), makeEnemy(byId(ENEMY_ARCHETYPES,'demonio_menor'),city.level+1,false), makeEnemy(byId(ENEMY_ARCHETYPES,'dragon_juvenil'),city.level+1,false)];
      const won=await Battle.run({title:'Dungeon del Caos: Dragón del Caos', subtitle:'MVP final con escolta. No hay ruta lateral.', enemies:wave, elite:true, boss:true, levelReward:2});
      this.afterBoss(node,won); if(this.state && !this.state.gameOver) this.state.busy=false; return;
    }
    const enemies=this.bossWave(city);
    UI.setLastEvent(`La ciudad de ${city.name} contiene la respiración.`);
    const won=await Battle.run({title:`Jefe de ${city.name}`, subtitle:'Boss serio: party tocha o monstruo grande con escolta.', enemies, elite:true, boss:true, levelReward:2});
    this.afterBoss(node,won); if(this.state && !this.state.gameOver) this.state.busy=false;
  };

  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite ? .10 : .06))); }});
    this.state.gold += elite ? roll(18,35) : roll(6,14);
    this.dropMaybe(elite ? .66 : .28);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. La compañía sigue adelante, magullada pero viva.' : 'Victoria. Una ruta queda atrás.');
    UI.renderAll(this.state); this.save();
  };

  game.afterBoss = function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
    this.grantLevels(2,'Jefe derrotado');
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('${V8_SAVE_KEY}');location.reload()">Nueva run</button>`);
      localStorage.removeItem(V8_SAVE_KEY); return;
    }
    this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
    this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .58 : .36))); p.wounded=false; }});
    const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
  };

  game.openBagItem = function(itemId){
    if(!this.canInteract()) return;
    const it=this.state.bag.find(i=>i.id===itemId); if(!it) return;
    const targetCard = (p, meta) => `<div class="choice-card compact-target" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">${meta}</div></div></div></div>`;
    if(it.slot){
      const compatible=this.state.party.filter(p=>p && !p.dead && this.canEquip(p,it));
      const cards=compatible.map(p=>targetCard(p, `Lv${p.level||1} · ${p.className} · ${p.affinity}`)).join('') || '<p>Nadie puede equiparlo.</p>';
      UI.openChoice(`${it.icon} ${it.name}`, `${it.lore}<br><br>Un héroe solo puede llevar un objeto.`, cards, uid=>{ const p=this.state.party.find(x=>x.uid===uid); if(!p) return; const pos=this.state.bag.findIndex(x=>x.uid===it.uid); if(p.equipment.item) this.state.bag.push(p.equipment.item); p.equipment.item=it; this.state.bag.splice(pos,1); UI.closeModal(); UI.renderAll(this.state); this.save(); });
      return;
    }
    this.useConsumable(it);
  };

  game.useConsumable = function(it){
    if(!this.canInteract()) return;
    if(it.type==='levelAll'){
      this.state.party.filter(p=>p && p.hp>0 && !p.dead).forEach(p=>this.levelHero(p,it.power||1));
      this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party viva gana +${it.power||1} nivel.`); this.save(); return;
    }
    if(it.type==='healAll'){
      this.state.party.forEach(x=>{ if(x && x.hp>0 && !x.dead) x.hp=Math.min(this.computedStats(x).hp,x.hp+it.power); });
      this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party recupera ${it.power} HP.`); this.save(); return;
    }
    let targets=[];
    if(it.type==='revive') targets=this.state.party.filter(p=>p && (p.hp<=0||p.wounded||p.dead));
    else if(it.type==='levelOne') targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
    else targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
    const cards=targets.map(p=>`<div class="choice-card compact-target" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · HP ${p.hp}/${this.computedStats(p).hp}</div></div></div></div>`).join('') || '<p>No hay objetivo válido.</p>';
    UI.openChoice(`${it.icon} ${it.name}`, it.lore, cards, uid=>{ const p=this.state.party.find(x=>x.uid===uid); if(!p) return; if(it.type==='heal') p.hp=Math.min(this.computedStats(p).hp,p.hp+it.power); if(it.type==='revive'){ p.dead=false; p.wounded=false; p.hp=Math.max(1,Math.floor(this.computedStats(p).hp*it.power)); } if(it.type==='levelOne') this.levelHero(p,it.power||3); this.consumeItem(it); UI.closeModal(); UI.renderAll(this.state); this.save(); });
  };

  const loadOld = game.load?.bind(game);
  game.load = function(){
    const raw = localStorage.getItem(V8_SAVE_KEY);
    if(raw){ try { this.state = JSON.parse(raw); UI.renderAll(this.state); return true; } catch(e){} }
    if(loadOld) return loadOld();
    return false;
  };
  game.save = function(){ localStorage.setItem(V8_SAVE_KEY, JSON.stringify(this.state)); };

  // slower auto / fast pace without being absurd
  document.addEventListener('DOMContentLoaded', ()=>{
    const n=document.querySelector('#speed-normal'), f=document.querySelector('#speed-fast'), a=document.querySelector('#speed-skip');
    if(n) n.onclick=()=>UI.setSpeed(1);
    if(f) f.onclick=()=>UI.setSpeed(2.15);
    if(a) a.onclick=()=>UI.setSpeed(2.55);
    UI.setSpeed(1);
  });
})();


// === v9 niquelado balance + boss party pass ===
(() => {
  const V9_SAVE_KEY = 'argenlike_v9_niquelado_save';
  game.newRun = function(mode){
    this.state = {version:'v9-niquelado', mode, cityIndex:0, map:null, party:[], bag:[], gold:22, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('pocion_mayor'), makeItem('venda_mana'), makeItem('pergamino_res'));
    this.chooseStarter();
  };

  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    return 0.96 + idx * 0.028 + (this.state?.mode===MODES.ARGENTUM ? 0.02 : 0);
  };

  game.bossWave = function(city){
    const L=city.level;
    const normal = id => byId(ENEMY_ARCHETYPES,id) || ENEMY_ARCHETYPES[0];
    const elite = key => byId(ELITE_ENEMIES,key) || ELITE_ENEMIES[0];
    if(city.id==='nix') return [makeBoss('sargento_rata',L+1), makeEnemy(normal('rata_nix'),L,false), makeEnemy(normal('serpiente_cobra'),L,false)];
    if(city.id==='ullathorpe') return [makeBoss('ciervo_de_raiz',L+1), makeEnemy(normal('lobo_gris'),L,false), makeEnemy(normal('arana_negra'),L,false)];
    if(city.id==='banderbill') return [makeBoss('capitan_corrupto',L+1), makeEnemy(elite('guardia_corrupto'),L,true), makeEnemy(elite('bandido_camino'),L,true)];
    if(city.id==='lindos') return [makeBoss('archimaga_vidrio',L+1), makeEnemy(elite('mago_oscuro'),L,true), makeEnemy(normal('titan_de_raiz'),L,false)];
    if(city.id==='arghal') return [makeBoss('lich_menor',L+1), makeEnemy(elite('nigromante_arghal'),L,true), makeEnemy(normal('esqueleto_errante'),L,false)];
    if(city.id==='stronghold') return [makeBoss('rey_de_hierro',L+1), makeEnemy(normal('dragon_juvenil'),L,false), makeEnemy(elite('orco_guerrero'),L,true)];
    return [makeBoss(city.boss,L+2), makeEnemy(normal('demonio_menor'),L,false), makeEnemy(normal('dragon_juvenil'),L,false)];
  };

  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite ? .18 : .10))); }});
    this.state.gold += elite ? roll(20,38) : roll(9,16);
    this.dropMaybe(elite ? .78 : .42);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. La compañía sigue adelante, magullada pero viva.' : 'Victoria. Una ruta queda atrás.');
    UI.renderAll(this.state); this.save();
  };

  game.afterBoss = function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
    this.grantLevels(2,'Jefe derrotado');
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('${V9_SAVE_KEY}');location.reload()">Nueva run</button>`);
      localStorage.removeItem(V9_SAVE_KEY); return;
    }
    this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
    this.state.party.forEach(p=>{ if(p.hp>0){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .72 : .52))); p.wounded=false; }});
    const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
  };

  // reward choice bias: more sustain + progression
  const oldRewardChoices = game.rewardChoices.bind(game);
  game.rewardChoices = function(n=3, opts={}){
    const picks = oldRewardChoices(n, opts);
    if((this.state?.cityIndex||0) <= 1 && Math.random() < 0.65) picks.push(makeItem('pocion_mayor'));
    if((this.state?.cityIndex||0) >= 2 && Math.random() < 0.45) picks.push(makeItem('manual_entrenamiento'));
    return picks.sort(()=>Math.random()-.5).slice(0,n);
  };

  const loadOld = game.load?.bind(game);
  game.load = function(){
    const raw = localStorage.getItem(V9_SAVE_KEY);
    if(raw){ try { this.state = JSON.parse(raw); UI.renderAll(this.state); return true; } catch(e){} }
    if(loadOld) return loadOld();
    return false;
  };
  game.save = function(){ localStorage.setItem(V9_SAVE_KEY, JSON.stringify(this.state)); };
})();

// === v9.1 revival + accessibility pass ===
(() => {
  function reviveParty(self, ratio=0.35){
    self.state.party.forEach(p=>{
      if(!p) return;
      if(p.dead || p.wounded || p.hp<=0){
        p.dead=false; p.wounded=false;
        const max=self.computedStats(p).hp;
        p.hp=Math.max(1, Math.floor(max*ratio));
      }
    });
  }
  game.newRun = function(mode){
    this.state = {version:'v9.1-niquelado', mode, cityIndex:0, map:null, party:[], bag:[], gold:26, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('pocion_mayor'), makeItem('venda_mana'), makeItem('pergamino_res'), makeItem('manual_entrenamiento'));
    this.chooseStarter();
  };
  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    return 0.84 + idx * 0.018 + (this.state?.mode===MODES.ARGENTUM ? 0.01 : 0);
  };
  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    reviveParty(this, elite ? 0.42 : 0.35);
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite ? .22 : .16))); }});
    this.state.gold += elite ? roll(22,42) : roll(10,18);
    this.dropMaybe(elite ? .84 : .55);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. Los caídos vuelven al carro y la marcha continúa.' : 'Victoria. Los heridos se levantan y la ruta sigue abierta.');
    UI.renderAll(this.state); this.save();
  };
  game.afterBoss = function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
    reviveParty(this, 0.55);
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
    this.grantLevels(2,'Jefe derrotado');
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v9_niquelado_save');location.reload()">Nueva run</button>`);
      localStorage.removeItem('argenlike_v9_niquelado_save'); return;
    }
    this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
    this.state.party.forEach(p=>{ if(p){ const max=this.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=Math.max(p.hp||1, Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .82 : .72))); } });
    const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
  };
})();

// === v9.2 balance retune ===
(() => {
  function reviveParty(self, ratio=0.26){
    self.state.party.forEach(p=>{
      if(!p) return;
      if(p.dead || p.wounded || p.hp<=0){
        p.dead=false; p.wounded=false;
        const max=self.computedStats(p).hp;
        p.hp=Math.max(1, Math.floor(max*ratio));
      }
    });
  }
  game.newRun = function(mode){
    this.state = {version:'v9.2-niquelado', mode, cityIndex:0, map:null, party:[], bag:[], gold:22, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('venda_mana'), makeItem('manual_entrenamiento'));
    this.chooseStarter();
  };
  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    return 0.90 + idx * 0.024 + (this.state?.mode===MODES.ARGENTUM ? 0.015 : 0);
  };
  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    reviveParty(this, elite ? 0.28 : 0.22);
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite ? .13 : .08))); }});
    this.state.gold += elite ? roll(18,34) : roll(8,15);
    this.dropMaybe(elite ? .72 : .40);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. Los heridos vuelven al carro y la marcha continúa.' : 'Victoria. Los caídos son puestos en pie y la ruta sigue abierta.');
    UI.renderAll(this.state); this.save();
  };
  game.afterBoss = function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
    reviveParty(this, 0.40);
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
    this.grantLevels(2,'Jefe derrotado');
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v9_niquelado_save');location.reload()">Nueva run</button>`);
      localStorage.removeItem('argenlike_v9_niquelado_save'); return;
    }
    this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
    this.state.party.forEach(p=>{ if(p){ const max=this.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=Math.max(p.hp||1, Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .66 : .56))); } });
    const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
  };
})();

// === v9.3 final balance target ===
(() => {
  function reviveParty(self, ratio=0.30){
    self.state.party.forEach(p=>{
      if(!p) return;
      if(p.dead || p.wounded || p.hp<=0){
        p.dead=false; p.wounded=false;
        const max=self.computedStats(p).hp;
        p.hp=Math.max(1, Math.floor(max*ratio));
      }
    });
  }
  game.newRun = function(mode){
    this.state = {version:'v9.3-niquelado', mode, cityIndex:0, map:null, party:[], bag:[], gold:24, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('pocion_mayor'), makeItem('venda_mana'), makeItem('pergamino_res'));
    this.chooseStarter();
  };
  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    return 0.87 + idx * 0.020 + (this.state?.mode===MODES.ARGENTUM ? 0.012 : 0);
  };
  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    reviveParty(this, elite ? 0.34 : 0.28);
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite ? .18 : .11))); }});
    this.state.gold += elite ? roll(20,38) : roll(9,16);
    this.dropMaybe(elite ? .78 : .48);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. Los heridos vuelven al carro y la marcha continúa.' : 'Victoria. Los caídos se levantan y la ruta sigue abierta.');
    UI.renderAll(this.state); this.save();
  };
  game.afterBoss = function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
    reviveParty(this, 0.48);
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
    this.grantLevels(2,'Jefe derrotado');
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Nadie habla al principio.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('argenlike_v9_niquelado_save');location.reload()">Nueva run</button>`);
      localStorage.removeItem('argenlike_v9_niquelado_save'); return;
    }
    this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
    this.state.party.forEach(p=>{ if(p){ const max=this.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=Math.max(p.hp||1, Math.ceil(max*(this.state.mode===MODES.ADVENTURE ? .74 : .62))); } });
    const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();
  };
})();

// === v9.35 tiny nudge upward ===
(() => {
  function reviveParty(self, ratio=0.30){
    self.state.party.forEach(p=>{
      if(!p) return;
      if(p.dead || p.wounded || p.hp<=0){
        p.dead=false; p.wounded=false;
        const max=self.computedStats(p).hp;
        p.hp=Math.max(1, Math.floor(max*ratio));
      }
    });
  }
  game.newRun = function(mode){
    this.state = {version:'v9.35-niquelado', mode, cityIndex:0, map:null, party:[], bag:[], gold:24, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('pocion_mayor'), makeItem('venda_mana'), makeItem('pergamino_res'), makeItem('manual_entrenamiento'));
    this.chooseStarter();
  };
  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    return 0.86 + idx * 0.019 + (this.state?.mode===MODES.ARGENTUM ? 0.010 : 0);
  };
  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    reviveParty(this, elite ? 0.36 : 0.30);
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie para contarla.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite ? .19 : .12))); }});
    this.state.gold += elite ? roll(20,38) : roll(9,16);
    this.dropMaybe(elite ? .80 : .50);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. Los heridos vuelven al carro y la marcha continúa.' : 'Victoria. Los caídos se levantan y la ruta sigue abierta.');
    UI.renderAll(this.state); this.save();
  };
})();

// === v10 ghostfix gameplay: dead stay ghosts until bonfire or city boss ===
(() => {
  const SAVE_KEY = 'argenlike_v9_niquelado_save';
  function restoreFully(self, reason=''){
    (self.state.party||[]).forEach(p => {
      if(!p) return;
      const max = self.computedStats(p).hp;
      p.dead = false;
      p.wounded = false;
      p.hp = max;
    });
    if(reason) UI.setLastEvent(reason);
  }
  game.newRun = function(mode){
    this.state = {version:'v10-ghostfix', mode, cityIndex:0, map:null, party:[], bag:[], gold:24, completedCities:0, _lightDeathPrevented:false, busy:false, gameOver:false};
    this.state.map = MapGen.generate(0);
    this.state.bag.push(makeItem('pocion_roja'), makeItem('pocion_roja'), makeItem('pocion_mayor'), makeItem('venda_mana'), makeItem('manual_entrenamiento'));
    this.chooseStarter();
  };
  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    return 0.84 + idx * 0.018 + (this.state?.mode===MODES.ARGENTUM ? 0.010 : 0);
  };
  game.cleanupPartyAfterCombat = function(){
    if(this.state.mode===MODES.ARGENTUM){
      const dead = this.state.party.filter(p=>p && p.dead);
      if(dead.length && this.hasLivingParty()){
        const lines = dead.map(p=>`${p.name} cae y queda como fantasma${p.lostEquipment?.length ? `; pierde ${p.lostEquipment.map(i=>i.name).join(', ')}` : ''}.`).join('<br>');
        setTimeout(()=>{
          if(this.state && !this.state.gameOver) UI.openInfo('Almas atadas', `<p>${lines}</p><p class="flavor">Solo regresan por completo al descansar en una fogata o al derrotar al jefe final del mapa.</p>`);
        }, 250);
      }
    } else this.state.party.forEach(p=>{ if(p?.wounded) p.hp=1; });
  };
  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate. El camino se queda con sus nombres.');
    if(!this.hasLivingParty()) return this.gameOver('La victoria llegó demasiado tarde. No queda nadie en pie para seguir la ruta.');
    this.grantLevels(elite ? 2 : 1, elite ? 'Élite superado' : 'Combate ganado');
    this.state.party.forEach(p=>{ if(p && p.hp>0 && !p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max, p.hp + Math.ceil(max*(elite ? .14 : .09))); }});
    this.state.gold += elite ? roll(20,36) : roll(9,16);
    this.dropMaybe(elite ? .72 : .48);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(elite ? 'El élite cae. Los fantasmas siguen a la compañía hasta la próxima fogata.' : 'Victoria. Los caídos quedan como espectros hasta encontrar descanso.');
    UI.renderAll(this.state); this.save();
  };
  game.afterBoss = function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae. La run termina en una sala demasiado silenciosa.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero la compañía también. Nadie abandona la sala.');
    this.grantLevels(2,'Jefe derrotado');
    restoreFully(this);
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El Dragón del Caos cae. Las almas vuelven a sus cuerpos.</p><p class="flavor">La compañía sobrevive con nombres, cicatrices y equipo que no debería existir.</p><button class="secondary" onclick="localStorage.removeItem('${SAVE_KEY}');location.reload()">Nueva run</button>`);
      localStorage.removeItem(SAVE_KEY); return;
    }
    this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
    const next=CITIES[this.state.cityIndex];
    UI.renderAll(this.state);
    UI.setLastEvent(`${city.name} queda atrás. La compañía marcha hacia ${next.name}, restaurada al 100%.`);
    this.rewardAfterCity(city); this.save();
  };
  game.restNode = function(node){
    UI.openChoice('Fogata', 'El fuego llama a los vivos… y también a los muertos.', `
      <div class="choice-card" data-id="heal"><div class="hname">🔥 Descansar</div><p class="flavor">Recupera el 100% de la vida de toda la party y devuelve a los fantasmas a su cuerpo.</p></div>
      <div class="choice-card" data-id="recruit"><div class="hname">🍺 Buscar rumor</div><p class="flavor">Obtienes un recluta aleatorio, si hay hueco.</p></div>
    `, choice => {
      if(choice==='heal'){
        restoreFully(this, 'La fogata devuelve a toda la compañía al 100%, incluso a los fantasmas.');
        UI.closeModal(); this.finishNode(node,'La fogata devuelve a toda la compañía al 100%, incluso a los fantasmas.');
      } else { UI.closeModal(); this.recruitNode(node); }
    });
  };
  game.openBagItem = function(itemId){
    if(!this.canInteract()) return;
    const it = this.state.bag.find(x=>x.id===itemId); if(!it) return;
    if(it.type==='revive'){
      UI.openInfo(`${it.icon} ${it.name}`, `<p>En esta versión los fantasmas no pueden volver por objeto.</p><p class="flavor">Solo una fogata o el jefe final del mapa restauran a la compañía al 100%.</p>`);
      return;
    }
    // fallback to latest behavior copied from current build
    let targets=[];
    if(it.type==='levelAll'){
      this.state.party.filter(p=>p && p.hp>0 && !p.dead).forEach(p=>this.levelHero(p,it.power||1));
      this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party viva gana +${it.power||1} nivel.`); this.save(); return;
    }
    if(it.type==='partyHeal'){
      this.state.party.forEach(x=>{ if(x && x.hp>0 && !x.dead) x.hp=Math.min(this.computedStats(x).hp,x.hp+it.power); });
      this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party viva recupera ${it.power} HP.`); this.save(); return;
    }
    if(it.type==='levelOne') targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
    else targets=this.state.party.filter(p=>p && p.hp>0 && !p.dead);
    if(!targets.length){ UI.openInfo(`${it.icon} ${it.name}`, '<p>No hay objetivos válidos.</p>'); return; }
    const cards=targets.map(p=>`<div class="choice-card hero-card" data-id="${p.uid}"><div class="portrait">${UI.heroCard ? '' : ''}</div><div class="hname">${p.name}</div><p>Lv${p.level||1} · HP ${p.hp}/${this.computedStats(p).hp}</p></div>`).join('');
    UI.openChoice(`${it.icon} ${it.name}`, it.lore, cards, uid=>{
      const p=this.state.party.find(x=>x.uid===uid); if(!p) return;
      if(it.type==='heal') p.hp=Math.min(this.computedStats(p).hp,p.hp+it.power);
      if(it.type==='levelOne') this.levelHero(p,it.power||3);
      this.consumeItem(it); UI.closeModal(); UI.renderAll(this.state); this.save();
    });
  };
})();


// === v11 FINAL gameplay: 36 roster, ghosts until fogata/boss, 60ish tuning ===
(() => {
  const V11_SAVE='argenlike_v11_final_roster_save';
  function restoreAll(self,msg){(self.state.party||[]).forEach(p=>{if(!p) return; const max=self.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=max;}); if(msg) UI.setLastEvent(msg);}
  game.save=function(){localStorage.setItem(V11_SAVE,JSON.stringify(this.state));};
  game.load=function(){const raw=localStorage.getItem(V11_SAVE); if(!raw) return false; try{this.state=JSON.parse(raw); UI.renderAll(this.state); return true;}catch(e){return false;}};
  game.newRun=function(mode){this.state={version:'v11-final-roster',mode,cityIndex:0,map:null,party:[],bag:[],gold:24,completedCities:0,_lightDeathPrevented:false,busy:false,gameOver:false}; this.state.map=MapGen.generate(0); this.state.bag.push(makeItem('pocion_roja'),makeItem('pocion_roja'),makeItem('pocion_mayor'),makeItem('venda_mana'),makeItem('manual_entrenamiento')); this.chooseStarter();};
  game.enemyScale=function(){const idx=this.state?.cityIndex||0; return 0.86+idx*0.02+(this.state?.mode===MODES.ARGENTUM?0.02:0);};
  game.recruitPool=function(city){return HEROES.filter(h=>!this.state.party.some(p=>p&&p.id===h.id) && (h.tags?.some(t=>city.pools.includes(t))||h.tags?.includes(city.id)||h.tags?.includes('common')));};
  game.cleanupPartyAfterCombat=function(){const dead=this.state.party.filter(p=>p&&p.dead); if(dead.length&&this.hasLivingParty()){setTimeout(()=>{if(this.state&&!this.state.gameOver) UI.openInfo('Fantasmas en la compañía',`<p>${dead.map(p=>`${p.name} queda como fantasma.`).join('<br>')}</p><p class="flavor">Solo vuelven al 100% en una fogata o al derrotar al jefe final del mapa.</p>`);},200);}};
  game.afterBattle=function(node,won,elite=false){this.state.busy=false; this.cleanupPartyAfterCombat(); if(!won) return this.gameOver('La compañía cae antes de terminar el combate.'); if(!this.hasLivingParty()) return this.gameOver('Victoria amarga: no queda nadie vivo para seguir.'); this.grantLevels(elite?2:1,elite?'Élite superado':'Combate ganado'); this.state.party.forEach(p=>{if(p&&p.hp>0&&!p.dead){const max=this.computedStats(p).hp; p.hp=Math.min(max,p.hp+Math.ceil(max*(elite?.16:.10)));}}); this.state.gold+=elite?roll(20,36):roll(9,16); this.dropMaybe(elite?.74:.48); MapGen.advance(this.state.map,node.id); UI.setLastEvent(elite?'El élite cae. Los fantasmas siguen hasta la próxima fogata.':'Victoria. Los caídos quedan como fantasmas.'); UI.renderAll(this.state); this.save();};
  game.bossWave=function(city){const L=city.level; const n=id=>byId(ENEMY_ARCHETYPES,id)||ENEMY_ARCHETYPES[0]; const e=id=>byId(ELITE_ENEMIES,id)||ELITE_ENEMIES[0]; if(city.id==='nix') return [makeBoss('sargento_rata',L+1),makeEnemy(n('rata_nix'),L,false),makeEnemy(n('serpiente_cobra'),L,false)]; if(city.id==='ullathorpe') return [makeBoss('ciervo_de_raiz',L+1),makeEnemy(n('lobo_gris'),L,false),makeEnemy(n('arana_caverna'),L,false)]; if(city.id==='banderbill') return [makeBoss('capitan_corrupto',L+1),makeEnemy(e('guardia_corrupto'),L,true),makeEnemy(e('bandido_camino'),L,true)]; if(city.id==='lindos') return [makeBoss('archimaga_vidrio',L+1),makeEnemy(e('mago_oscuro'),L,true),makeEnemy(n('slime_dorado'),L,false)]; if(city.id==='arghal') return [makeBoss('lich_menor',L+1),makeEnemy(e('nigromante_arghal'),L,true),makeEnemy(n('demonio_menor'),L,false)]; if(city.id==='stronghold') return [makeBoss('rey_de_hierro',L+1),makeEnemy(n('dragon_juvenil'),L,false),makeEnemy(e('orco_guerrero'),L,true)]; return [makeBoss('avatar_caos',L+2),makeEnemy(n('dragon_rojo'),L,false),makeEnemy(e('brujo_caos'),L,true)];};
  game.bossNode=async function(node){if(this.state.busy||this.state.gameOver) return; this.state.busy=true; const city=CITIES[this.state.cityIndex]; const enemies=this.bossWave(city); UI.setLastEvent(`Jefe de ${city.name}: MVP o party tocha.`); const won=await Battle.run({title:`Jefe de ${city.name}`,subtitle:'Derrotarlo restaura al 100% y devuelve fantasmas.',enemies,elite:true,boss:true,levelReward:2}); this.afterBoss(node,won); if(this.state&&!this.state.gameOver) this.state.busy=false;};
  game.afterBoss=function(node,won){this.state.busy=false; if(!won) return this.gameOver('El jefe no cae.'); if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero no queda nadie vivo.'); this.grantLevels(2,'Jefe derrotado'); restoreAll(this); const city=CITIES[this.state.cityIndex]; if(city.final){UI.openInfo('VICTORIA',`<p>El Dragón del Caos cae. Las almas vuelven a sus cuerpos.</p><p class="flavor">La compañía sobrevive.</p><button class="secondary" onclick="localStorage.removeItem('${V11_SAVE}');location.reload()">Nueva run</button>`); localStorage.removeItem(V11_SAVE); return;} this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false; const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. Toda la party vuelve al 100% y marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();};
  game.restNode=function(node){UI.openChoice('Fogata','El fuego llama a vivos y fantasmas.',`<div class="choice-card" data-id="heal"><div class="hname">🔥 Descansar</div><p class="flavor">Revive fantasmas y cura al 100%.</p></div><div class="choice-card" data-id="recruit"><div class="hname">🍺 Buscar rumor</div><p class="flavor">Busca un recluta aleatorio.</p></div>`,choice=>{if(choice==='heal'){restoreAll(this,'La fogata devuelve a toda la compañía al 100%.'); UI.closeModal(); this.finishNode(node,'La fogata devuelve a toda la compañía al 100%.');} else {UI.closeModal(); this.recruitNode(node);}});};
  const oldOpenBag=game.openBagItem?.bind(game); game.openBagItem=function(itemId){const it=this.state.bag.find(x=>x.id===itemId); if(it&&it.type==='revive'){UI.openInfo(`${it.icon} ${it.name}`,`<p>Los fantasmas ahora solo vuelven con una fogata o al derrotar al jefe final del mapa.</p>`); return;} return oldOpenBag?oldOpenBag(itemId):undefined;};
})();

// === v11.1 balance tuning after ghost rules ===
(() => {
  const V11_SAVE='argenlike_v11_final_roster_save';
  function restoreAll(self,msg){(self.state.party||[]).forEach(p=>{if(!p) return; const max=self.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=max;}); if(msg) UI.setLastEvent(msg);}
  game.enemyScale=function(){const idx=this.state?.cityIndex||0; return 0.62+idx*0.012+(this.state?.mode===MODES.ARGENTUM?0.03:0);};
  game.newRun=function(mode){this.state={version:'v11.1-final-roster',mode,cityIndex:0,map:null,party:[],bag:[],gold:32,completedCities:0,_lightDeathPrevented:false,busy:false,gameOver:false}; this.state.map=MapGen.generate(0); this.state.bag.push(makeItem('pocion_roja'),makeItem('pocion_roja'),makeItem('pocion_mayor'),makeItem('pocion_mayor'),makeItem('venda_mana'),makeItem('manual_entrenamiento'),makeItem('tomo_antiguo')); this.chooseStarter();};
  game.grantLevels=function(amount=1,reason='Experiencia'){if(!this.state||this.state.gameOver) return; for(const p of this.state.party.filter(p=>p)){this.levelHero(p,amount); if(p.hp>0&&!p.dead) UI.float(p.uid,0,'buff',`+${amount} NIV`);}};
  game.afterBattle=function(node,won,elite=false){this.state.busy=false; this.cleanupPartyAfterCombat(); if(!won) return this.gameOver('La compañía cae antes de terminar el combate.'); if(!this.hasLivingParty()) return this.gameOver('Victoria amarga: no queda nadie vivo para seguir.'); this.grantLevels(elite?2:1,elite?'Élite superado':'Combate ganado'); this.state.party.forEach(p=>{if(p&&p.hp>0&&!p.dead){const max=this.computedStats(p).hp; p.hp=Math.min(max,p.hp+Math.ceil(max*(elite?.28:.20)));}}); this.state.gold+=elite?roll(24,42):roll(12,22); this.dropMaybe(elite?.88:.64); MapGen.advance(this.state.map,node.id); UI.setLastEvent(elite?'El élite cae. Los fantasmas siguen hasta la próxima fogata.':'Victoria. Los caídos quedan como fantasmas.'); UI.renderAll(this.state); this.save();};
  game.afterBoss=function(node,won){this.state.busy=false; if(!won) return this.gameOver('El jefe no cae.'); if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero no queda nadie vivo.'); this.grantLevels(2,'Jefe derrotado'); restoreAll(this); const city=CITIES[this.state.cityIndex]; if(city.final){UI.openInfo('VICTORIA',`<p>El Dragón del Caos cae. Las almas vuelven a sus cuerpos.</p><p class="flavor">La compañía sobrevive.</p><button class="secondary" onclick="localStorage.removeItem('${V11_SAVE}');location.reload()">Nueva run</button>`); localStorage.removeItem(V11_SAVE); return;} this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false; const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. Toda la party vuelve al 100% y marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();};
})();

// === v11.2 final balance correction: no runaway scaling ===
(() => {
  const V11_SAVE='argenlike_v11_final_roster_save';
  function restoreAll(self,msg){(self.state.party||[]).forEach(p=>{if(!p) return; const max=self.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=max;}); if(msg) UI.setLastEvent(msg);}
  game.enemyScale=function(){const idx=this.state?.cityIndex||0; return 0.74+idx*0.018+(this.state?.mode===MODES.ARGENTUM?0.03:0);};
  game.newRun=function(mode){this.state={version:'v11.2-final-roster',mode,cityIndex:0,map:null,party:[],bag:[],gold:26,completedCities:0,_lightDeathPrevented:false,busy:false,gameOver:false}; this.state.map=MapGen.generate(0); this.state.bag.push(makeItem('pocion_roja'),makeItem('pocion_roja'),makeItem('pocion_mayor'),makeItem('venda_mana'),makeItem('manual_entrenamiento')); this.chooseStarter();};
  game.grantLevels=function(amount=1,reason='Experiencia'){if(!this.state||this.state.gameOver) return; for(const p of this.state.party.filter(p=>p&&p.hp>0&&!p.dead)){this.levelHero(p,amount); UI.float(p.uid,0,'buff',`+${amount} NIV`);}};
  game.afterBattle=function(node,won,elite=false){this.state.busy=false; this.cleanupPartyAfterCombat(); if(!won) return this.gameOver('La compañía cae antes de terminar el combate.'); if(!this.hasLivingParty()) return this.gameOver('Victoria amarga: no queda nadie vivo para seguir.'); this.grantLevels(elite?2:1,elite?'Élite superado':'Combate ganado'); this.state.party.forEach(p=>{if(p&&p.hp>0&&!p.dead){const max=this.computedStats(p).hp; p.hp=Math.min(max,p.hp+Math.ceil(max*(elite?.22:.14)));}}); this.state.gold+=elite?roll(20,38):roll(10,18); this.dropMaybe(elite?.80:.54); MapGen.advance(this.state.map,node.id); UI.setLastEvent(elite?'El élite cae. Los fantasmas siguen hasta la próxima fogata.':'Victoria. Los caídos quedan como fantasmas.'); UI.renderAll(this.state); this.save();};
  game.afterBoss=function(node,won){this.state.busy=false; if(!won) return this.gameOver('El jefe no cae.'); if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero no queda nadie vivo.'); this.grantLevels(2,'Jefe derrotado'); restoreAll(this); const city=CITIES[this.state.cityIndex]; if(city.final){UI.openInfo('VICTORIA',`<p>El Dragón del Caos cae. Las almas vuelven a sus cuerpos.</p><p class="flavor">La compañía sobrevive.</p><button class="secondary" onclick="localStorage.removeItem('${V11_SAVE}');location.reload()">Nueva run</button>`); localStorage.removeItem(V11_SAVE); return;} this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false; const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state); UI.setLastEvent(`${city.name} queda atrás. Toda la party vuelve al 100% y marcha hacia ${next.name}.`); this.rewardAfterCity(city); this.save();};
})();


// === v12 speed tuning + save key ===
(() => {
  const V12_SAVE = 'argenlike_v12_real_sprites_save';
  const oldNewRun = game.newRun.bind(game);
  game.newRun = function(mode){
    oldNewRun(mode);
    this.state.version = 'v12-real-sprites';
    this.save();
  };
  game.save = function(){ localStorage.setItem(V12_SAVE, JSON.stringify(this.state)); };
  const oldLoad = game.load?.bind(game);
  game.load = function(){
    const raw = localStorage.getItem(V12_SAVE);
    if(raw){ try{ this.state=JSON.parse(raw); UI.renderAll(this.state); return true; } catch(e){} }
    return oldLoad ? oldLoad() : false;
  };
  document.addEventListener('DOMContentLoaded', () => {
    const n=document.querySelector('#speed-normal'), f=document.querySelector('#speed-fast'), a=document.querySelector('#speed-skip');
    if(n) n.onclick=()=>UI.setSpeed(1);       // x1 igual
    if(f) f.onclick=()=>UI.setSpeed(2.15);    // x2 = antiguo AUTO
    if(a) a.onclick=()=>UI.setSpeed(2.85);    // AUTO un poco más rápido
    UI.setSpeed(1);
  });
})();


// === v14.2 FINAL POLISH: Ley Argentum nuzlocke deaths ===
(() => {
  const V14_2_SAVE='argenlike_v14_2_final_polish_save';
  const oldSave=game.save?.bind(game);
  game.save=function(){localStorage.setItem(V14_2_SAVE,JSON.stringify(this.state));};
  const oldLoad=game.load?.bind(game);
  game.load=function(){const raw=localStorage.getItem(V14_2_SAVE); if(raw){try{this.state=JSON.parse(raw); UI.renderAll(this.state); return true;}catch(e){}} return oldLoad?oldLoad():false;};
  const oldNewRun=game.newRun.bind(game);
  game.newRun=function(mode){oldNewRun(mode); this.state.version='v14.2-final-polish'; this.save();};

  function restoreAll(self,msg){
    (self.state.party||[]).forEach(p=>{if(!p) return; const max=self.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=max;});
    if(msg) UI.setLastEvent(msg);
  }
  game.cleanupPartyAfterCombat=function(){
    const dead=(this.state.party||[]).filter(p=>p&&p.dead);
    if(!dead.length) return;
    if(this.state.mode===MODES.ARGENTUM){
      this.state.graveyard=this.state.graveyard||[];
      dead.forEach(p=>this.state.graveyard.push({id:p.id,name:p.name,level:p.level||1,cityIndex:this.state.cityIndex,mode:this.state.mode}));
      this.state.party=this.state.party.filter(p=>p && !p.dead);
      if(this.hasLivingParty()){
        const lines=dead.map(p=>`${p.name} muere y abandona la party.`).join('<br>');
        setTimeout(()=>{if(this.state&&!this.state.gameOver) UI.openInfo('Ley Argentum',`<p>${lines}</p><p class="flavor">Modo nuzlocke: en Ley Argentum los caídos no siguen como fantasmas; se pierden de la compañía.</p>`);},220);
      }
    } else {
      if(this.hasLivingParty()) setTimeout(()=>{if(this.state&&!this.state.gameOver) UI.openInfo('Fantasmas en la compañía',`<p>${dead.map(p=>`${p.name} queda como fantasma.`).join('<br>')}</p><p class="flavor">Solo vuelven al 100% en una fogata o al derrotar el jefe del mapa.</p>`);},220);
    }
  };
  game.afterBattle=function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate.');
    if(!this.hasLivingParty()) return this.gameOver('Victoria amarga: no queda nadie vivo para seguir.');
    this.grantLevels(elite?2:1,elite?'Élite superado':'Combate ganado');
    this.state.party.forEach(p=>{if(p&&p.hp>0&&!p.dead){const max=this.computedStats(p).hp; p.hp=Math.min(max,p.hp+Math.ceil(max*(elite?.22:.14)));}});
    this.state.gold+=elite?roll(20,38):roll(10,18); this.dropMaybe(elite?.80:.54);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(this.state.mode===MODES.ARGENTUM ? 'Victoria. En Ley Argentum los caídos se pierden para siempre.' : (elite?'El élite cae. Los fantasmas siguen hasta la próxima fogata.':'Victoria. Los caídos quedan como fantasmas.'));
    UI.renderAll(this.state); this.save();
  };
  game.afterBoss=function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero no queda nadie vivo.');
    this.grantLevels(2,'Jefe derrotado');
    if(this.state.mode!==MODES.ARGENTUM) restoreAll(this);
    const city=CITIES[this.state.cityIndex];
    if(city.final){UI.openInfo('VICTORIA',`<p>El jefe final cae.</p><p class="flavor">${this.state.mode===MODES.ARGENTUM?'Los supervivientes conservan la ley dura de Argentum.':'Las almas vuelven a sus cuerpos.'}</p><button class="secondary" onclick="localStorage.removeItem('${V14_2_SAVE}');location.reload()">Nueva run</button>`); localStorage.removeItem(V14_2_SAVE); return;}
    this.state.cityIndex++; this.state.map=MapGen.generate(this.state.cityIndex); this.state._lightDeathPrevented=false;
    const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state);
    UI.setLastEvent(this.state.mode===MODES.ARGENTUM ? `${city.name} queda atrás. Los supervivientes marchan hacia ${next.name}.` : `${city.name} queda atrás. Toda la party vuelve al 100% y marcha hacia ${next.name}.`);
    this.rewardAfterCity(city); this.save();
  };
  game.restNode=function(node){
    const hard=this.state.mode===MODES.ARGENTUM;
    UI.openChoice('Fogata',hard?'El fuego cura a los vivos. Los muertos de Ley Argentum no regresan.':'El fuego llama a vivos y fantasmas.',`<div class="choice-card" data-id="heal"><div class="hname">🔥 Descansar</div><p class="flavor">${hard?'Cura al 100% a los supervivientes.':'Revive fantasmas y cura al 100%.'}</p></div><div class="choice-card" data-id="recruit"><div class="hname">🍺 Buscar rumor</div><p class="flavor">Busca un recluta aleatorio.</p></div>`,choice=>{if(choice==='heal'){if(hard){this.state.party.forEach(p=>{if(p&&p.hp>0&&!p.dead){p.hp=this.computedStats(p).hp;p.wounded=false;}}); UI.closeModal(); this.finishNode(node,'La fogata cura al 100% a los supervivientes.');} else {restoreAll(this,'La fogata devuelve a toda la compañía al 100%.'); UI.closeModal(); this.finishNode(node,'La fogata devuelve a toda la compañía al 100%.');}} else {UI.closeModal(); this.recruitNode(node);}});
  };
})();

// === v14.3 ARGENTUM GHOSTS + LOCKED RECRUIT + HARDER ARGENTUM MAP ===
(() => {
  const V14_3_SAVE = 'argenlike_v14_3_argentum_ghosts_save';
  const V14_2_SAVE = 'argenlike_v14_2_final_polish_save';

  // Save/load on its own key, with fallback to the previous v14.2 key.
  game.save = function(){ if(this.state && !this.state.gameOver) localStorage.setItem(V14_3_SAVE, JSON.stringify(this.state)); };
  game.load = function(){
    const raw = localStorage.getItem(V14_3_SAVE) || localStorage.getItem(V14_2_SAVE);
    if(!raw) return false;
    try{ this.state = JSON.parse(raw); UI.renderAll(this.state); return true; }catch(e){ console.error(e); return false; }
  };

  // Ley Argentum map: fewer taverns/recruits; more fights, elites, rests and occasional items.
  const oldGenerate = MapGen.generate.bind(MapGen);
  function connect(fromLayer, toLayer){
    const N=fromLayer.length, M=toLayer.length, edges=[];
    if(N===1) return toLayer.map(t=>({from:fromLayer[0].id,to:t.id}));
    for(let i=0;i<N;i++){
      const pos = M===1 ? 0 : i*(M-1)/(N-1);
      const left = Math.max(0, Math.floor(pos));
      const right = Math.min(M-1, Math.ceil(pos));
      edges.push({from:fromLayer[i].id,to:toLayer[left].id});
      if(right!==left) edges.push({from:fromLayer[i].id,to:toLayer[right].id});
      if(M>2){
        const extra = Math.min(M-1, Math.max(0, Math.round(pos + (i%2===0 ? 1 : -1))));
        if(extra!==left && extra!==right) edges.push({from:fromLayer[i].id,to:toLayer[extra].id});
      }
    }
    for(let j=0;j<M;j++){
      if(!edges.some(e=>e.to===toLayer[j].id)){
        const sourceIdx = N===1 ? 0 : Math.round(j*(N-1)/Math.max(1,M-1));
        edges.push({from:fromLayer[sourceIdx].id,to:toLayer[j].id});
      }
    }
    const seen=new Set();
    return edges.filter(e=>{const k=e.from+'->'+e.to; if(seen.has(k)) return false; seen.add(k); return true;});
  }
  function argentumType(city, layerIndex, col){
    if(city.final){
      const table = [NODE_TYPES.ELITE, NODE_TYPES.BATTLE, NODE_TYPES.REST, NODE_TYPES.ELITE, NODE_TYPES.ITEM, NODE_TYPES.BATTLE];
      return table[(layerIndex*2+col)%table.length];
    }
    // One rare recruitment opportunity near the middle/end; no tavern reroll spam.
    const tables = [
      [NODE_TYPES.BATTLE, NODE_TYPES.REST, NODE_TYPES.BATTLE],
      [NODE_TYPES.BATTLE, NODE_TYPES.ELITE, NODE_TYPES.ITEM],
      [NODE_TYPES.BATTLE, NODE_TYPES.REST, NODE_TYPES.ELITE],
      [NODE_TYPES.ELITE, NODE_TYPES.BATTLE, NODE_TYPES.ITEM, NODE_TYPES.RECRUIT],
    ];
    const t = tables[layerIndex] || tables[0];
    return t[(col + layerIndex) % t.length];
  }
  function generateArgentum(cityIndex){
    const city = CITIES[cityIndex];
    const layers=[];
    layers.push([{id:'n0_0', type:NODE_TYPES.START, layer:0, col:0, visited:true, accessible:false}]);
    // First choice: fight now or use a strict rest/camp route, not free recruitment.
    layers.push([
      {id:'n1_0', type:NODE_TYPES.BATTLE, layer:1, col:0},
      {id:'n1_1', type:NODE_TYPES.REST, layer:1, col:1},
    ]);
    const sizes = city.final ? [2,3,2,3] : [3,3,3,3];
    for(let i=0;i<sizes.length;i++){
      const layer=i+2;
      layers.push(Array.from({length:sizes[i]},(_,col)=>({id:`n${layer}_${col}`, type:argentumType(city,i,col), layer, col})));
    }
    const bossLayer=layers.length;
    layers.push([{id:`n${bossLayer}_0`, type:NODE_TYPES.BOSS, layer:bossLayer, col:0, boss:city.boss}]);
    const edges=[];
    for(let i=0;i<layers.length-1;i++) edges.push(...connect(layers[i], layers[i+1]));
    const nodes={}; layers.flat().forEach(n=>{n.visited=!!n.visited; n.accessible=false; nodes[n.id]=n;});
    edges.filter(e=>e.from==='n0_0').forEach(e=>{ if(nodes[e.to]) nodes[e.to].accessible=true; });
    return {cityIndex, nodes, edges, layers, hardMode:'argentum'};
  }
  MapGen.generate = function(cityIndex){
    return (game.state?.mode===MODES.ARGENTUM) ? generateArgentum(cityIndex) : oldGenerate(cityIndex);
  };

  const oldNewRun = game.newRun.bind(game);
  game.newRun = function(mode){
    oldNewRun(mode);
    this.state.version = 'v14.3-argentum-ghosts-polish';
    this.state._recruitLocks = this.state._recruitLocks || {};
    this.save();
  };

  // Stable recruitment offers: opening/closing the same recruitment node no longer rerolls heroes.
  function lockedRecruitChoices(self, node, city){
    self.state._recruitLocks = self.state._recruitLocks || {};
    const key = `${self.state.cityIndex}:${node.id}`;
    if(!self.state._recruitLocks[key]){
      const pool = self.recruitPool(city).filter(h=>!self.state.party.some(p=>p && p.id===h.id));
      const size = self.state.mode===MODES.ARGENTUM ? 2 : 3;
      self.state._recruitLocks[key] = shuffle(pool).slice(0,size).map(h=>({id:h.id, level:Math.max(1, city.level + roll(-1,2))}));
      self.save();
    }
    return self.state._recruitLocks[key].filter(x=>!self.state.party.some(p=>p && p.id===x.id)).map(x=>makeHero(x.id,x.level));
  }
  game.recruitNode = function(node){
    const city = CITIES[this.state.cityIndex];
    const choices = lockedRecruitChoices(this, node, city);
    const full = this.state.party.length>=6;
    if(!choices.length){
      UI.openInfo(`Taberna de ${city.name}`, '<p>No quedan nombres nuevos para esta oferta.</p><p class="flavor">La puerta no cambia de rumor por cerrarla y abrirla otra vez.</p>');
      return;
    }
    const cards = choices.map(h=>UI.heroCard(h, full?'Reemplazar':'Reclutar')).join('') + (full?`<div class="choice-card" data-id="__skip"><div class="hname">Seguir camino</div><p class="flavor">La party ya está completa. Ignoras la oferta y conservas el ritmo de la run.</p><button class="secondary" style="width:100%">Saltar recluta</button></div>`:'');
    const subtitle = this.state.mode===MODES.ARGENTUM
      ? 'Ley Argentum no ofrece segundas rondas: estos nombres se mantienen aunque cierres la ventana.'
      : 'Estos nombres se mantienen aunque cierres y vuelvas a abrir la taberna.';
    UI.openChoice(`Taberna de ${city.name}`, subtitle, cards, id=>{
      if(id==='__skip'){ UI.closeModal(); this.finishNode(node,'Ignoras la taberna: seis nombres bastan por ahora.'); return; }
      const h = choices.find(x=>x.id===id);
      if(!h) return;
      if(this.state.party.length<6){ this.state.party.push(h); UI.closeModal(); this.finishNode(node,`${h.name} se une a la compañía. ${h.recruit}`); }
      else this.openSwapFor(h,node);
    });
  };

  function restoreAll(self,msg){
    (self.state.party||[]).forEach(p=>{ if(!p) return; const max=self.computedStats(p).hp; p.dead=false; p.wounded=false; p.hp=max; });
    if(msg) UI.setLastEvent(msg);
  }

  // New death text and Ley Argentum handling: fallen heroes leave the party as souls going back to town.
  game.cleanupPartyAfterCombat = function(){
    const dead=(this.state.party||[]).filter(p=>p && p.dead);
    if(!dead.length) return;
    if(this.state.mode===MODES.ARGENTUM){
      this.state.graveyard=this.state.graveyard||[];
      dead.forEach(p=>this.state.graveyard.push({id:p.id,name:p.name,level:p.level||1,cityIndex:this.state.cityIndex,mode:this.state.mode,reason:'priest'}));
      this.state.party=this.state.party.filter(p=>p && !p.dead);
      if(this.hasLivingParty()){
        const lines=dead.map(p=>`${p.name} se convierte en fantasma y abandona la compañía.`).join('<br>');
        setTimeout(()=>{ if(this.state&&!this.state.gameOver) UI.openInfo('Ley Argentum', `<p>${lines}</p><p class="flavor">Ley Argentum: los fantasmas tienen que volver a la ciudad a hablar con el sacerdote.</p>`); }, 220);
      }
    } else {
      if(this.hasLivingParty()) setTimeout(()=>{ if(this.state&&!this.state.gameOver) UI.openInfo('Fantasmas en la compañía', `<p>${dead.map(p=>`${p.name} queda como fantasma.`).join('<br>')}</p><p class="flavor">Solo vuelven al 100% en una fogata o al derrotar el jefe del mapa.</p>`); }, 220);
    }
  };

  // Ley Argentum rest = rest only. No free rumor/recruit from campfire.
  game.restNode = function(node){
    const hard=this.state.mode===MODES.ARGENTUM;
    if(hard){
      UI.openChoice('Descanso de Ley Argentum','El fuego ayuda, pero no trae nuevos nombres.',
        `<div class="choice-card" data-id="heal"><div class="hname">🔥 Descansar</div><p class="flavor">Cura al 100% a los supervivientes. Los fantasmas deben volver a la ciudad a hablar con el sacerdote.</p></div>`,
        choice=>{ if(choice==='heal'){ this.state.party.forEach(p=>{ if(p&&p.hp>0&&!p.dead){p.hp=this.computedStats(p).hp;p.wounded=false;} }); UI.closeModal(); this.finishNode(node,'La fogata cura al 100% a los supervivientes.'); } }
      );
      return;
    }
    UI.openChoice('Fogata','El fuego llama a vivos y fantasmas.',`<div class="choice-card" data-id="heal"><div class="hname">🔥 Descansar</div><p class="flavor">Revive fantasmas y cura al 100%.</p></div><div class="choice-card" data-id="recruit"><div class="hname">🍺 Buscar rumor</div><p class="flavor">Busca un recluta aleatorio.</p></div>`,choice=>{if(choice==='heal'){restoreAll(this,'La fogata devuelve a toda la compañía al 100%.'); UI.closeModal(); this.finishNode(node,'La fogata devuelve a toda la compañía al 100%.');} else {UI.closeModal(); this.recruitNode(node);}});
  };

  // Slightly harder Ley Argentum combat/economy tuning.
  game.enemyScale = function(){
    const idx=this.state?.cityIndex||0;
    return 0.86 + idx*0.020 + (this.state?.mode===MODES.ARGENTUM ? 0.055 : 0);
  };
  game.afterBattle = function(node,won,elite=false){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate.');
    if(!this.hasLivingParty()) return this.gameOver('Victoria amarga: no queda nadie vivo para seguir.');
    this.grantLevels(elite?2:1,elite?'Élite superado':'Combate ganado');
    const hard=this.state.mode===MODES.ARGENTUM;
    this.state.party.forEach(p=>{ if(p&&p.hp>0&&!p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max,p.hp+Math.ceil(max*(elite ? (hard?.15:.22) : (hard?.08:.14)))); }});
    this.state.gold += elite ? roll(hard?14:20, hard?30:38) : roll(hard?5:10, hard?13:18);
    this.dropMaybe(elite ? (hard?.62:.80) : (hard?.34:.54));
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent(hard ? 'Victoria. En Ley Argentum los fantasmas vuelven a la ciudad a buscar sacerdote.' : (elite?'El élite cae. Los fantasmas siguen hasta la próxima fogata.':'Victoria. Los caídos quedan como fantasmas.'));
    UI.renderAll(this.state); this.save();
  };
  game.afterBoss = function(node,won){
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('El jefe no cae.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero no queda nadie vivo.');
    this.grantLevels(2,'Jefe derrotado');
    if(this.state.mode!==MODES.ARGENTUM) restoreAll(this);
    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA',`<p>El jefe final cae.</p><p class="flavor">${this.state.mode===MODES.ARGENTUM?'Los supervivientes llegan a la ciudad. Los fantasmas buscan sacerdote.':'Las almas vuelven a sus cuerpos.'}</p><button class="secondary" onclick="localStorage.removeItem('${V14_3_SAVE}');location.reload()">Nueva run</button>`);
      localStorage.removeItem(V14_3_SAVE); return;
    }
    this.state.cityIndex++;
    this.state._recruitLocks={};
    this.state.map=MapGen.generate(this.state.cityIndex);
    this.state._lightDeathPrevented=false;
    const next=CITIES[this.state.cityIndex]; UI.renderAll(this.state);
    UI.setLastEvent(this.state.mode===MODES.ARGENTUM ? `${city.name} queda atrás. Los supervivientes marchan hacia ${next.name}.` : `${city.name} queda atrás. Toda la party vuelve al 100% y marcha hacia ${next.name}.`);
    this.rewardAfterCity(city); this.save();
  };
})();

// === v14.3 continue button compatibility ===
(() => {
  const V14_3_SAVE = 'argenlike_v14_3_argentum_ghosts_save';
  const oldInit = game.init.bind(game);
  game.loadRun = function(){ return this.load ? this.load() : false; };
  game.init = function(){
    oldInit();
    if(localStorage.getItem(V14_3_SAVE)) document.querySelector('#btn-continue')?.classList.remove('hidden');
    const btn=document.querySelector('#btn-continue'); if(btn) btn.onclick=()=>this.loadRun();
  };
})();


// === v14.4 POWER UPGRADE + LEY ARGENTUM UX BALANCE ===
(() => {
  // Lightweight node addition: no enemy/UI redesign, just a new map action using existing choice modal.
  NODE_TYPES.POWER = 'power';
  NODE_META.power = { icon:'⬆️', label:'Poder' };

  const POWER_VALUES = [0,45,70,120];
  const OFFENSIVE_KINDS = new Set(['damage','aoe','execute','poison','slow','berserk']);
  function offensiveSkillOf(hero){
    const sk = SKILLS[hero?.skill];
    return sk && OFFENSIVE_KINDS.has(sk.kind) ? sk : null;
  }
  function powerLevel(hero){ return Math.max(1, Math.min(3, hero?.skillPowerLevel || 1)); }
  function powerScore(hero){
    const roleBonus = hero.role===ROLE.MAGE ? 8 : hero.role===ROLE.ASSASSIN ? 7 : hero.role===ROLE.ARCHER ? 6 : hero.role===ROLE.FIGHTER ? 5 : 0;
    return (hero.dmg||0)*2 + (hero.spd||0) + roleBonus - powerLevel(hero)*5;
  }

  const oldHandleNode_v144 = game.handleNode.bind(game);
  game.handleNode = function(nodeId){
    if(!this.state || this.state.gameOver || this.state.busy) return;
    const node = this.state.map?.nodes?.[nodeId];
    if(node && node.type===NODE_TYPES.POWER){
      if(!this.state.party.some(p=>p && p.hp>0 && !p.dead)) return this.gameOver('La compañía no puede continuar. No queda nadie en pie.');
      if(!node.accessible || node.visited) return;
      return this.powerNode(node);
    }
    return oldHandleNode_v144(nodeId);
  };

  game.powerNode = function(node){
    const party = (this.state.party||[])
      .filter(p=>p && p.hp>0 && !p.dead && offensiveSkillOf(p) && powerLevel(p)<3)
      .sort((a,b)=>powerScore(b)-powerScore(a));
    if(!party.length){
      this.finishNode(node,'No hay ataques ofensivos que mejorar ahora mismo. La compañía sigue adelante.');
      return;
    }
    const cards = party.map(p=>{
      const sk = offensiveSkillOf(p);
      const lvl = powerLevel(p), next = Math.min(3,lvl+1);
      const img = p.portraitPath || p.fullSpritePath || p.spritePath || '';
      return `<div class="choice-card" data-id="${p.uid}">
        <div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${img}" alt="${p.name}"></div>
        <div><div class="hname">${p.name}</div><div class="meta">${sk.name} · Poder ${lvl} → ${next}</div></div></div>
        <div class="stat-row"><span class="stat">${POWER_VALUES[lvl]}</span><span class="stat">→</span><span class="stat">${POWER_VALUES[next]}</span></div>
        <p class="flavor">Mejora el poder base de su ataque principal. Máximo Poder III.</p>
        <button class="primary" style="width:100%">Mejorar poder</button>
      </div>`;
    }).join('');
    UI.openChoice('⬆️ Mejorar poder', 'Los ataques principales tienen tres niveles: 45 / 70 / 120.', cards, uid=>{
      const h = this.state.party.find(p=>p && p.uid===uid);
      if(!h || !offensiveSkillOf(h)) return;
      const before = powerLevel(h);
      h.skillPowerLevel = Math.min(3, before+1);
      const sk = offensiveSkillOf(h);
      UI.closeModal();
      this.finishNode(node, `${h.name} mejora ${sk.name}: Poder ${before} → ${h.skillPowerLevel} (${POWER_VALUES[h.skillPowerLevel]}).`);
    });
  };

  // Inject one Power node per city without reducing recruitment in Adventure.
  // Ley Argentum also gets an early recruit branch back, because 0% winrate was too punishing.
  const oldGenerate_v144 = MapGen.generate.bind(MapGen);
  function injectPowerNode(map, mode){
    if(!map || !map.nodes) return map;
    if(mode===MODES.ARGENTUM && map.nodes.n1_1 && map.nodes.n1_1.type===NODE_TYPES.REST) map.nodes.n1_1.type = NODE_TYPES.RECRUIT;
    if(Object.values(map.nodes).some(n=>n.type===NODE_TYPES.POWER)) return map;
    const nodes = Object.values(map.nodes).filter(n=>!n.visited && n.type!==NODE_TYPES.START && n.type!==NODE_TYPES.BOSS && n.layer>=2);
    const preferred = mode===MODES.ARGENTUM
      ? (nodes.find(n=>n.type===NODE_TYPES.BATTLE && n.layer>=3) || nodes.find(n=>n.type===NODE_TYPES.ITEM) || nodes[0])
      : (nodes.find(n=>n.type===NODE_TYPES.EVENT) || nodes.find(n=>n.type===NODE_TYPES.ITEM) || nodes.find(n=>n.type===NODE_TYPES.BATTLE) || nodes[0]);
    if(preferred) preferred.type = NODE_TYPES.POWER;
    return map;
  }
  MapGen.generate = function(cityIndex){
    const map = oldGenerate_v144(cityIndex);
    return injectPowerNode(map, game.state?.mode);
  };

  // Small Ley Argentum tuning: still hard, but not mathematically hopeless.
  const previousEnemyScale_v144 = game.enemyScale.bind(game);
  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    if(this.state?.mode===MODES.ARGENTUM) return 0.86 + idx*0.020 + 0.025;
    return previousEnemyScale_v144();
  };

  const previousAfterBattle_v144 = game.afterBattle.bind(game);
  game.afterBattle = function(node,won,elite=false){
    // Keep the v14.3 death/fantasma flow, but slightly improve Ley sustain and drops.
    if(this.state?.mode!==MODES.ARGENTUM) return previousAfterBattle_v144(node,won,elite);
    this.state.busy=false; this.cleanupPartyAfterCombat();
    if(!won) return this.gameOver('La compañía cae antes de terminar el combate.');
    if(!this.hasLivingParty()) return this.gameOver('Victoria amarga: no queda nadie vivo para seguir.');
    this.grantLevels(elite?2:1,elite?'Élite superado':'Combate ganado');
    this.state.party.forEach(p=>{ if(p&&p.hp>0&&!p.dead){ const max=this.computedStats(p).hp; p.hp=Math.min(max,p.hp+Math.ceil(max*(elite ? .20 : .12))); }});
    this.state.gold += elite ? roll(14,30) : roll(5,13);
    this.dropMaybe(elite ? .70 : .42);
    MapGen.advance(this.state.map,node.id);
    UI.setLastEvent('Victoria. En Ley Argentum cada mejora de poder cuenta y los fantasmas vuelven a la ciudad a buscar sacerdote.');
    UI.renderAll(this.state); this.save();
  };
})();

// === v14.4.1 LAUNCH QA FIXES ===
(() => {
  const V14_4_1_SAVE = 'argenlike_v14_6_launch_simple_save';
  const V14_3_SAVE_KEY = 'argenlike_v14_3_argentum_ghosts_save';
  const V14_2_SAVE_KEY = 'argenlike_v14_2_final_polish_save';

  // New save key for launch candidate, with fallback to recent dev saves.
  game.save = function(){
    if(this.state && !this.state.gameOver){
      localStorage.setItem(V14_4_1_SAVE, JSON.stringify(this.state));
    }
  };
  game.load = function(){
    const raw = localStorage.getItem(V14_4_1_SAVE) || localStorage.getItem(V14_3_SAVE_KEY) || localStorage.getItem(V14_2_SAVE_KEY);
    if(!raw) return false;
    try{ this.state = JSON.parse(raw); UI.renderAll(this.state); return true; }
    catch(e){ console.error(e); return false; }
  };

  const previousInit_v1441 = game.init?.bind(game);
  game.init = function(){
    if(previousInit_v1441) previousInit_v1441();
    if(localStorage.getItem(V14_4_1_SAVE) || localStorage.getItem(V14_3_SAVE_KEY)){
      document.querySelector('#btn-continue')?.classList.remove('hidden');
    }
    const btn = document.querySelector('#btn-continue');
    if(btn) btn.onclick = () => this.loadRun ? this.loadRun() : this.load();
  };

  const previousNewRun_v1441 = game.newRun.bind(game);
  game.newRun = function(mode){
    previousNewRun_v1441(mode);
    if(this.state){
      this.state.version = 'v14.6.2-landing-refresh';
      this.state._recruitLocks = this.state._recruitLocks || {};
      this.save();
    }
  };

  const previousGameOver_v1441 = game.gameOver.bind(game);
  game.gameOver = function(reason){
    localStorage.removeItem(V14_4_1_SAVE);
    localStorage.removeItem(V14_3_SAVE_KEY);
    return previousGameOver_v1441(reason);
  };

  const previousAfterBoss_v1441 = game.afterBoss.bind(game);
  game.afterBoss = function(node, won){
    const cityBefore = this.state ? this.state.cityIndex : -1;
    const isFinal = cityBefore >= 0 && CITIES[cityBefore]?.final;
    const out = previousAfterBoss_v1441(node, won);
    if(won && isFinal){
      localStorage.removeItem(V14_4_1_SAVE);
      localStorage.removeItem(V14_3_SAVE_KEY);
    }
    return out;
  };

  // Pergamino de Resurrección was obsolete after the ghost/fogata/priest rules.
  // Remove it from future rewards/events so the player never receives a disabled item.
  const resIdx = CONSUMABLES.findIndex(x => x.id === 'pergamino_res');
  if(resIdx >= 0) CONSUMABLES.splice(resIdx, 1);

  game.rewardChoices = function(count=3, opts={}){
    const out = [];
    const used = new Set();
    const weights = opts.cityReward
      ? [
          ['pocion_mayor',18], ['venda_mana',20], ['manual_entrenamiento',30], ['tomo_antiguo',20], ['__equipment',14]
        ]
      : [
          ['pocion_roja',26], ['pocion_mayor',20], ['venda_mana',20], ['manual_entrenamiento',24], ['tomo_antiguo',8], ['__equipment',6]
        ];
    let safety = 0;
    while(out.length < count && safety++ < 80){
      let pickId = this.weightedReward(weights);
      if(pickId === '__equipment') pickId = pick(EQUIPMENT).id;
      if(used.has(pickId) && used.size < CONSUMABLES.length + EQUIPMENT.length) continue;
      used.add(pickId);
      const it = makeItem(pickId);
      if(it && it.type !== 'revive') out.push(it);
    }
    while(out.length < count) out.push(makeItem('pocion_mayor'));
    return out.slice(0,count);
  };

  // Final bag handler: equipment, heal, healAll, levelOne and levelAll all work.
  // Revive scrolls from old saves are shown as obsolete instead of silently failing.
  game.openBagItem = function(itemId){
    if(!this.canInteract()) return;
    const it = this.state.bag.find(x => x.id === itemId || x.uid === itemId);
    if(!it) return;

    if(it.type === 'revive'){
      UI.openInfo(`${it.icon || '📜'} ${it.name || 'Objeto antiguo'}`, `<p>Este objeto pertenece a una regla antigua.</p><p class="flavor">Ahora los fantasmas vuelven en una fogata o al derrotar al jefe del mapa. En Ley Argentum deben volver a la ciudad a hablar con el sacerdote.</p>`);
      return;
    }

    if(it.slot){
      const compatible = this.state.party.filter(p => p && p.hp > 0 && !p.dead && this.canEquip(p,it));
      const cards = compatible.map(p => `<div class="choice-card compact-target" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · ${p.className} · ${p.affinity}</div></div></div></div>`).join('') || '<p>Nadie puede equiparlo.</p>';
      UI.openChoice(`${it.icon} ${it.name}`, `${it.lore}<br><br>Un héroe solo puede llevar un objeto.`, cards, uid => {
        const p = this.state.party.find(x => x.uid === uid);
        if(!p) return;
        const pos = this.state.bag.findIndex(x => x.uid === it.uid);
        if(pos < 0) return;
        if(p.equipment.item) this.state.bag.push(p.equipment.item);
        p.equipment.item = it;
        this.state.bag.splice(pos,1);
        UI.closeModal(); UI.renderAll(this.state); this.save();
      });
      return;
    }

    if(it.type === 'levelAll'){
      this.state.party.filter(p => p && p.hp > 0 && !p.dead).forEach(p => this.levelHero(p,it.power||1));
      this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party viva gana +${it.power||1} nivel.`); this.save(); return;
    }
    if(it.type === 'healAll'){
      this.state.party.forEach(p => { if(p && p.hp > 0 && !p.dead) p.hp = Math.min(this.computedStats(p).hp, p.hp + it.power); });
      this.consumeItem(it); UI.renderAll(this.state); UI.setLastEvent(`${it.name}: toda la party viva recupera ${it.power} HP.`); this.save(); return;
    }

    let targets = [];
    if(it.type === 'levelOne') targets = this.state.party.filter(p => p && p.hp > 0 && !p.dead);
    else if(it.type === 'heal') targets = this.state.party.filter(p => p && p.hp > 0 && !p.dead && p.hp < this.computedStats(p).hp);
    else targets = this.state.party.filter(p => p && p.hp > 0 && !p.dead);

    if(!targets.length){ UI.openInfo(`${it.icon || '🎒'} ${it.name}`, '<p>No hay objetivos válidos.</p>'); return; }
    const cards = targets.map(p => `<div class="choice-card compact-target" data-id="${p.uid}"><div class="hero-title"><div class="hero-ico hero-sprite"><img class="choice-sprite" src="${p.portraitPath||p.fullSpritePath||p.spritePath||''}" alt="${p.name}"></div><div><div class="hname">${p.name}</div><div class="meta">Lv${p.level||1} · HP ${p.hp}/${this.computedStats(p).hp}</div></div></div></div>`).join('');
    UI.openChoice(`${it.icon} ${it.name}`, it.lore, cards, uid => {
      const p = this.state.party.find(x => x.uid === uid);
      if(!p) return;
      if(it.type === 'heal') p.hp = Math.min(this.computedStats(p).hp, p.hp + it.power);
      if(it.type === 'levelOne') this.levelHero(p,it.power||3);
      this.consumeItem(it); UI.closeModal(); UI.renderAll(this.state); this.save();
    });
  };
})();


// === v14.6.1 PRE-LAUNCH FIXES: boss reward modal + fair recruit levels ===
(() => {
  const LAUNCH_SAVE_KEY = 'argenlike_v14_6_launch_simple_save';

  function restoreAllNoModal(self){
    (self.state.party||[]).forEach(p=>{
      if(!p) return;
      const max=self.computedStats(p).hp;
      p.dead=false;
      p.wounded=false;
      p.hp=max;
    });
  }

  function silentBossCleanup(self){
    const dead=(self.state.party||[]).filter(p=>p && p.dead);
    if(!dead.length) return dead;
    if(self.state.mode===MODES.ARGENTUM){
      self.state.graveyard=self.state.graveyard||[];
      dead.forEach(p=>self.state.graveyard.push({
        id:p.id, name:p.name, level:p.level||1,
        cityIndex:self.state.cityIndex, mode:self.state.mode, reason:'priest'
      }));
      self.state.party=self.state.party.filter(p=>p && !p.dead);
    }
    // In Adventure we do not open a ghost modal after boss; the boss restore below handles them.
    return dead;
  }

  // Boss completion must never be interrupted by the delayed ghost/death modal.
  // The reward choice after a city boss now remains the active modal.
  game.afterBoss = function(node, won){
    this.state.busy=false;

    const deadBeforeReward = silentBossCleanup(this);

    if(!won) return this.gameOver('El jefe no cae.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero no queda nadie vivo.');

    this.grantLevels(2,'Jefe derrotado');

    if(this.state.mode!==MODES.ARGENTUM){
      restoreAllNoModal(this);
    }

    const city=CITIES[this.state.cityIndex];
    if(city.final){
      UI.openInfo('VICTORIA', `<p>El jefe final cae.</p><p class="flavor">${this.state.mode===MODES.ARGENTUM?'Los supervivientes llegan a la ciudad. Los fantasmas buscan sacerdote.':'Las almas vuelven a sus cuerpos.'}</p><button class="secondary" onclick="localStorage.removeItem('${LAUNCH_SAVE_KEY}');localStorage.removeItem('argenlike_v14_3_argentum_ghosts_save');localStorage.removeItem('argenlike_v14_2_final_polish_save');location.reload()">Nueva run</button>`);
      localStorage.removeItem(LAUNCH_SAVE_KEY);
      localStorage.removeItem('argenlike_v14_3_argentum_ghosts_save');
      localStorage.removeItem('argenlike_v14_2_final_polish_save');
      return;
    }

    this.state.cityIndex++;
    this.state._recruitLocks={};
    this.state.map=MapGen.generate(this.state.cityIndex);
    this.state._lightDeathPrevented=false;

    const next=CITIES[this.state.cityIndex];
    UI.renderAll(this.state);

    if(this.state.mode===MODES.ARGENTUM && deadBeforeReward.length){
      UI.setLastEvent(`${city.name} queda atrás. ${deadBeforeReward.length} fantasma${deadBeforeReward.length>1?'s':''} vuelve${deadBeforeReward.length>1?'n':''} a la ciudad a hablar con el sacerdote. Los supervivientes marchan hacia ${next.name}.`);
    } else {
      UI.setLastEvent(this.state.mode===MODES.ARGENTUM
        ? `${city.name} queda atrás. Los supervivientes marchan hacia ${next.name}.`
        : `${city.name} queda atrás. Toda la party vuelve al 100% y marcha hacia ${next.name}.`);
    }

    this.rewardAfterCity(city);
    this.save();
  };

  function avgLevel(self){
    const living=(self.state.party||[]).filter(p=>p && p.hp>0 && !p.dead);
    if(!living.length) return 1;
    return living.reduce((a,p)=>a+(p.level||1),0)/living.length;
  }

  function maxLevel(self){
    const living=(self.state.party||[]).filter(p=>p && p.hp>0 && !p.dead);
    return living.length ? Math.max(...living.map(p=>p.level||1)) : 1;
  }

  function fairRecruitLevel(self, city){
    const living=(self.state.party||[]).filter(p=>p && p.hp>0 && !p.dead);
    if(!living.length) return Math.max(1, city.level||1);

    const avg=avgLevel(self);
    const max=maxLevel(self);

    // Recruits should help a weak run, but not invalidate your trained party.
    // Example: party around 20 reaching Arghal no longer gets automatic Lv32 replacements.
    const raw = Math.round(avg + roll(-1, living.length<4 ? 4 : 3));
    const cap = Math.max(1, Math.floor(Math.min((city.level||1)+1, max+2, avg+5)));
    const floor = Math.max(1, Math.floor(Math.min(avg-2, (city.level||1)-5)));
    return clamp(raw, floor, cap);
  }

  function localShuffle(arr){
    const a=[...arr];
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }

  function lockedRecruitChoices(self, node, city){
    self.state._recruitLocks = self.state._recruitLocks || {};
    const key = `${self.state.cityIndex}:${node.id}`;
    if(!self.state._recruitLocks[key]){
      const pool = self.recruitPool(city).filter(h=>!self.state.party.some(p=>p && p.id===h.id));
      const size = self.state.mode===MODES.ARGENTUM ? 2 : 3;
      self.state._recruitLocks[key] = localShuffle(pool).slice(0,size).map(h=>({
        id:h.id,
        level:fairRecruitLevel(self, city)
      }));
      self.save();
    }
    return self.state._recruitLocks[key]
      .filter(x=>!self.state.party.some(p=>p && p.id===x.id))
      .map(x=>makeHero(x.id,x.level));
  }

  game.recruitNode = function(node){
    const city = CITIES[this.state.cityIndex];
    const choices = lockedRecruitChoices(this, node, city);
    const full = this.state.party.length>=6;

    if(!choices.length){
      UI.openInfo(`Taberna de ${city.name}`, '<p>No quedan nombres nuevos para esta oferta.</p><p class="flavor">La puerta no cambia de rumor por cerrarla y abrirla otra vez.</p>');
      return;
    }

    const cards = choices.map(h=>UI.heroCard(h, full?'Reemplazar':'Reclutar')).join('') + (full?`<div class="choice-card" data-id="__skip"><div class="hname">Seguir camino</div><p class="flavor">La party ya está completa. Ignoras la oferta y conservas el ritmo de la run.</p><button class="secondary" style="width:100%">Saltar recluta</button></div>`:'');

    const subtitle = this.state.mode===MODES.ARGENTUM
      ? 'Ley Argentum no ofrece segundas rondas: estos nombres se mantienen aunque cierres la ventana.'
      : 'Estos nombres se mantienen aunque cierres y vuelvas a abrir la taberna. Su nivel sigue el ritmo real de tu party.';

    UI.openChoice(`Taberna de ${city.name}`, subtitle, cards, id=>{
      if(id==='__skip'){
        UI.closeModal();
        this.finishNode(node,'Ignoras la taberna: seis nombres bastan por ahora.');
        return;
      }
      const h = choices.find(x=>x.id===id);
      if(!h) return;
      if(this.state.party.length<6){
        this.state.party.push(h);
        UI.closeModal();
        this.finishNode(node,`${h.name} se une a la compañía. ${h.recruit}`);
      } else {
        this.openSwapFor(h,node);
      }
    });
  };

  const previousEnemyScale_v1461 = game.enemyScale.bind(game);
  game.enemyScale = function(){
    const idx = this.state?.cityIndex || 0;
    if(this.state?.mode===MODES.ARGENTUM) return 0.84 + idx*0.017;
    return previousEnemyScale_v1461();
  };

  const previousNewRun_v1461 = game.newRun.bind(game);
  game.newRun = function(mode){
    previousNewRun_v1461(mode);
    if(this.state){
      this.state.version = 'v14.6.2-landing-refresh';
      this.save();
    }
  };
})();


// === v14.6.3 RELEASE POLISH: themed enemy waves + clean release shell ===
(() => {
  const THEME = {
    nix: {
      normal:['gato_callejero','serpiente_cobra','escorpion_arcano'],
      elite:['ladron_muelle'],
      boss:['sargento_rata','gato_callejero','serpiente_cobra']
    },
    ullathorpe: {
      normal:['lobo_gris','arana_verde','oso_blanco','arbol_viviente'],
      elite:['bandido_camino'],
      boss:['ciervo_de_raiz','lobo_gris','arana_verde']
    },
    banderbill: {
      normal:['lobo_gris','arana_verde','escorpion_arcano'],
      elite:['bandido_camino','guardia_corrupto','cazador_banderbill'],
      boss:['capitan_corrupto','guardia_corrupto','bandido_camino']
    },
    lindos: {
      normal:['arbol_viviente','arana_verde','fuego_fatuo_abismal'],
      elite:['mago_oscuro','clerigo_renegado','paladin_caido'],
      boss:['archimaga_vidrio','mago_oscuro','arbol_viviente']
    },
    arghal: {
      normal:['lobo_negro','arana_roja','abominacion_abismal','fuego_fatuo_abismal'],
      elite:['nigromante_arghal','asesino_arghal'],
      boss:['lich_menor','nigromante_arghal','abominacion_abismal']
    },
    stronghold: {
      normal:['golem_piedra','golem_dorado','escorpion_arcano'],
      elite:['orco_guerrero','paladin_caido'],
      boss:['rey_de_hierro','orco_guerrero','golem_piedra']
    },
    caos: {
      normal:['golem_dorado','golem_piedra','abominacion_abismal','fuego_fatuo_abismal','arana_roja'],
      elite:['brujo_caos','asesino_arghal','orco_guerrero'],
      boss:['avatar_caos','brujo_caos','golem_dorado']
    }
  };

  const pickOne = arr => arr[Math.floor(Math.random()*arr.length)];
  const normalById = id => byId(ENEMY_ARCHETYPES, id) || ENEMY_ARCHETYPES.find(e => e.type!=='elite') || ENEMY_ARCHETYPES[0];
  const eliteById = id => byId(ELITE_ENEMIES, id) || ELITE_ENEMIES[0];
  const uniqueDraw = (pool, count) => {
    const src = [...pool]; const out=[];
    while(src.length && out.length<count){
      const i = Math.floor(Math.random()*src.length);
      out.push(src.splice(i,1)[0]);
    }
    while(out.length<count && pool.length) out.push(pickOne(pool));
    return out;
  };

  game.makeEnemyWave = function(city, elite=false){
    const theme = THEME[city.id] || THEME.caos;
    const L = city.level || 1;
    const size = elite ? (city.id==='caos' ? 2 : 1 + (L>=20 ? 1 : 0)) : (city.id==='caos' ? 3 : L>=30 ? 3 : 2);
    const ids = uniqueDraw(elite ? theme.elite : theme.normal, size);
    return ids.map((id, idx) => makeEnemy(elite ? eliteById(id) : normalById(id), L + (elite ? 1 : 0) + (idx>0 ? 1 : 0), elite));
  };

  game.bossWave = function(city){
    const theme = THEME[city.id] || THEME.caos;
    const L = city.level || 1;
    const bossId = theme.boss[0] || city.boss;
    const a = theme.boss[1];
    const b = theme.boss[2];
    const wave = [ makeBoss(bossId, L+1) ];
    if(a){
      const addA = byId(ELITE_ENEMIES,a) ? makeEnemy(eliteById(a), L+1, true) : makeEnemy(normalById(a), L, false);
      wave.push(addA);
    }
    if(b){
      const addB = byId(ELITE_ENEMIES,b) ? makeEnemy(eliteById(b), L+1, true) : makeEnemy(normalById(b), L, false);
      wave.push(addB);
    }
    return wave;
  };

  const previousNewRun_v1463 = game.newRun.bind(game);
  game.newRun = function(mode){
    previousNewRun_v1463(mode);
    if(this.state){
      this.state.version = 'v14.6.3-release-polish';
      this.save();
    }
  };
})();


// === v14.8 RELEASE: Leyenda Épica Argenta variants + final combat fixes ===
(() => {
  const RELEASE_VERSION = 'v14.8-release-final';
  const RELEASE_SAVE_KEY = 'argenlike_v14_8_release_save';

  const variants = {
    earlyOpen: [
      f=>`Así terminó la brevísima gesta de ${f}.`,
      f=>`Los bardos de Nix pidieron una historia y ${f} les entregó un accidente.`,
      f=>`Se abrió la puerta de la taberna, salió ${f}, y el destino pidió la cuenta antes del primer brindis.`,
      f=>`La leyenda de ${f} fue corta, torpe y sospechosamente horizontal.`,
      f=>`Nix recordará a ${f}; no por valiente, sino porque bloqueó la salida al caer.`
    ],
    earlyRoast: [
      `Dicen que a la compañía la derrotaron cortándole las manos. Otros, más crueles, aseguran que eso fue después: que antes ya jugaban como si el mando lo llevara el manco legendario de turno.`,
      `La run duró menos que una poción en manos nerviosas. El tabernero todavía estaba diciendo “suerte” cuando ya estaban volviendo en formato fantasma.`,
      `Nix pidió aventureros y recibió donantes de equipo. Hay derrotas dignas; esta, por lo menos, fue rápida.`,
      `El mapa no fue cruel: fue pedagógico. Enseñó que mirar la vida de la party también es una mecánica.`,
      `La compañía salió con épica en la boca y volvió con barro en los dientes. Clásico tutorial argento.`
    ],
    midOpen: [
      f=>`Así cayó la compañía de ${f}.`,
      f=>`Esta fue la crónica rota de ${f} y los nombres que lo siguieron demasiado lejos.`,
      f=>`El camino de ${f} no acabó en gloria, pero tampoco en vergüenza barata.`,
      f=>`Los viejos de la taberna todavía discuten dónde empezó a torcerse la marcha de ${f}.`,
      f=>`No todas las compañías llegan al Caos. Algunas, como la de ${f}, sirven para marcar dónde duele el mapa.`
    ],
    midEncourage: [
      `Pero ojo: una compañía que llega hasta mitad del mundo no fracasa del todo. La próxima run ya sabe dónde duele el mapa, qué reclutas no perdonar, y cuándo dejar de hacerse el héroe antes del boss.`,
      `La siguiente compañía partirá con una ventaja invisible: la memoria de esta paliza. En Argentum, hasta perder deja experiencia si no cierras el juego jurando en arameo.`,
      `No fue final feliz, pero sí mapa aprendido. La próxima taberna tendrá mejores decisiones, menos orgullo y, con suerte, alguien que cure sin mirar al enemigo.`,
      `Quedó una ruta marcada con sangre y malas ideas. La próxima vez, esa ruta ya no será sorpresa: será venganza con inventario ordenado.`,
      `El Caos no cayó esta vez. Perfecto. Así la próxima victoria tendrá más mala leche.`
    ],
    victoryOpen: [
      f=>`Así fue cantada la marcha de ${f}.`,
      f=>`Cuando ${f} salió de Nix, nadie apostó una moneda por su regreso. Por suerte, la historia no la escriben los cobardes de la barra.`,
      f=>`Los viejos pergaminos no empiezan con héroes perfectos, sino con ${f} cruzando Nix como quien no sabe que va a molestar al Caos.`,
      f=>`Esta es la leyenda de ${f}, fundador de una compañía que se negó a morir con educación.`,
      f=>`Que se callen los mercaderes y suban las jarras: ${f} llegó al final y el Caos tuvo que escuchar.`
    ],
    victoryClose: [
      `Seis o menos nombres salieron del Caos. Ninguno volvió igual.`,
      `El Caos cayó. La taberna exageró. La leyenda empezó.`,
      `Sobrevivieron, que en Argentum ya es casi presumir.`,
      `No ganaron limpios. Ganaron vivos. Y eso vale más que cualquier estatua.`,
      `Cuando la última sombra se apagó, nadie pidió silencio: ya estaban preparando la versión exagerada.`
    ]
  };

  function choice(arr, arg){
    const pick = arr[Math.floor(Math.random()*arr.length)];
    return typeof pick === 'function' ? pick(arg) : pick;
  }

  function esc(s){
    return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function ensureLegend(){
    if(!game.state) return null;
    if(!game.state._legend){
      game.state._legend = { founder:null, recruits:[], powers:[], bosses:[], notes:[] };
    }
    const first = (game.state.party||[]).find(Boolean);
    if(first && !game.state._legend.founder){
      game.state._legend.founder = {
        id:first.id,
        name:first.name,
        affinity:first.affinity,
        className:first.className,
        skill:SKILLS[first.skill]?.name || first.skill || 'Golpe'
      };
    }
    return game.state._legend;
  }

  function modeName(state=game.state){
    return state?.mode===MODES.ARGENTUM ? 'Ley Argentum' : 'Modo Aventura';
  }

  function reachedCities(state=game.state){
    const idx = Math.max(0, Math.min(CITIES.length-1, state?.cityIndex || 0));
    return CITIES.slice(0, idx+1).map(c=>c.name);
  }

  function aliveParty(state=game.state){
    return (state?.party||[]).filter(p=>p && p.hp>0 && !p.dead);
  }

  function deadParty(state=game.state){
    return (state?.party||[]).filter(p=>p && (p.dead || p.hp<=0));
  }

  function listNames(list, max=6){
    const names = (list||[]).map(x=>x?.name).filter(Boolean);
    if(!names.length) return '';
    if(names.length<=max) return names.join(', ');
    return names.slice(0,max).join(', ') + ` y ${names.length-max} más`;
  }

  function roman(n){
    return ['', 'I', 'II', 'III'][Math.max(0, Math.min(3, Number(n)||0))] || String(n);
  }

  function classLine(party){
    if(!party.length) return 'sin nadie para levantar la copa';
    const counts = {};
    party.forEach(p => { counts[p.className||p.role||'aventurero'] = (counts[p.className||p.role||'aventurero']||0)+1; });
    return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${v} ${k}${v>1?'s':''}`).join(', ');
  }

  function buildChronicle(victory=false, reason=''){
    const state = game.state || {};
    const legend = ensureLegend() || {};
    const founder = legend.founder || (state.party||[]).find(Boolean) || {name:'la compañía', className:'fundador', affinity:'Argenta', skill:'Golpe'};
    const founderName = founder.name || 'la compañía';
    const alive = aliveParty(state);
    const deadNow = deadParty(state);
    const grave = state.graveyard || [];
    const cityIdx = state.cityIndex || 0;
    const cities = reachedCities(state);
    const currentCity = CITIES[cityIdx]?.name || 'Nix';
    const recruits = legend.recruits || [];
    const powers = legend.powers || [];
    const bosses = legend.bosses || [];
    const isArg = state.mode===MODES.ARGENTUM;
    const mode = modeName(state);
    const fallen = grave.length ? grave : deadNow;
    const finalNames = listNames(alive, 6);
    const fallenNames = listNames(fallen, 6);

    const recruitText = recruits.length
      ? `Por el camino se sumaron ${esc(listNames(recruits, 5))}, porque ninguna leyenda argenta se gana con un solo valiente y dos pociones mal contadas.`
      : `Nadie más quiso firmar aquella locura; la taberna olió la desgracia y cerró la puerta por dentro.`;

    const powerText = powers.length
      ? `Las armas aprendieron nombres nuevos: ${esc(powers.slice(-5).map(p=>`${p.name} dominó ${p.skill} ${roman(p.to)}`).join('; '))}.`
      : `Ningún poder llegó a despertar del todo; a veces la épica se queda en tutorial con botas rotas.`;

    const bossText = bosses.length
      ? `Cayeron los jefes de ${esc(bosses.map(b=>b.city).slice(0,6).join(', '))}${bosses.length>6?' y otros salones malditos':''}.`
      : `No hubo cantares de jefes vencidos; el camino pidió sangre antes de ofrecer gloria.`;

    if(!victory && cityIdx<=0){
      return `<div class="chronicle-box"><h3>📜 Leyenda Épica Argenta</h3><div id="run-chronicle-text" class="chronicle-text">
        <p><b>${esc(choice(variants.earlyOpen, founderName))}</b> Salió de Nix con cara de héroe, pero el mapa le explicó muy rápido la diferencia entre leyenda y recado.</p>
        <p>${esc(choice(variants.earlyRoast))}</p>
        <p>${esc(reason || 'La run terminó antes de que nadie aprendiera a pronunciar su nombre con respeto.')}</p>
        <p><b>Balance:</b> ${esc(mode)}, ${cities.length} ciudad visitada, ${alive.length} supervivientes. La próxima, con menos épica en la boca y más mirar la vida de la party.</p>
      </div><button class="secondary" onclick="navigator.clipboard?.writeText(document.querySelector('#run-chronicle-text')?.innerText||'')">Copiar crónica</button></div>`;
    }

    if(victory){
      return `<div class="chronicle-box"><h3>📜 Leyenda Épica Argenta</h3><div id="run-chronicle-text" class="chronicle-text">
        <p><b>${esc(choice(variants.victoryOpen, founderName))}</b> Partió desde Nix con una promesa demasiado grande para una mochila tan pequeña, y aun así la compañía siguió ciudad tras ciudad hasta que el Caos tuvo que aprender su nombre.</p>
        <p>${recruitText}</p>
        <p>${bossText} ${powerText}</p>
        <p>La ruta cruzó ${esc(cities.join(' → '))}. En cada mapa quedó algo: monedas, sangre, orgullo, y esa sensación tan argenta de que sobrevivir también cuenta como estrategia.</p>
        <p>${fallenNames ? `No todos volvieron igual. ${esc(fallenNames)} quedaron escritos entre fantasmas, heridas y rezos pendientes.` : 'Nadie importante quedó atrás; cosa rarísima, sospechosa y digna de exagerarse en la taberna.'}</p>
        <p><b>Cuando el último jefe abrió la boca para nombrar el final, respondieron ${esc(finalNames || 'los supervivientes')}.</b> ${isArg ? 'En Ley Argentum no hubo perdón gratis: solo nombres que aguantaron hasta el borde.' : 'En Modo Aventura, las almas volvieron a sus cuerpos y la compañía salió del Caos con cicatrices nuevas.'}</p>
        <p><b>Resultado:</b> victoria en ${esc(mode)}, ${alive.length} superviviente${alive.length===1?'':'s'}, compañía final de ${esc(classLine(alive))}. ${esc(choice(variants.victoryClose))}</p>
      </div><button class="secondary" onclick="navigator.clipboard?.writeText(document.querySelector('#run-chronicle-text')?.innerText||'')">Copiar crónica</button></div>`;
    }

    return `<div class="chronicle-box"><h3>📜 Leyenda Épica Argenta</h3><div id="run-chronicle-text" class="chronicle-text">
      <p><b>${esc(choice(variants.midOpen, founderName))}</b> No fue una caída pequeña: fue de esas que hacen que el tabernero baje la voz, limpie el vaso dos veces y diga “yo a esos los vi salir”.</p>
      <p>La marcha cruzó ${esc(cities.join(' → '))}. Llegaron hasta ${esc(currentCity)}, bastante más lejos que los que se quedan en Nix discutiendo builds sin mancharse las botas.</p>
      <p>${recruitText}</p>
      <p>${bossText} ${powerText}</p>
      <p>${fallenNames ? `Los nombres que más pesaron al final fueron ${esc(fallenNames)}. ${isArg ? 'Sus fantasmas todavía tienen que volver a la ciudad a hablar con el sacerdote.' : 'Sus fantasmas quedaron esperando fogata, jefe o milagro con olor a humo.'}` : 'No quedó un registro claro de los caídos; solo silencio, polvo y una bolsa demasiado vacía.'}</p>
      <p>${esc(reason || 'El camino terminó la run con una elegancia cruel.')}</p>
      <p><b>${esc(choice(variants.midEncourage))}</b></p>
    </div><button class="secondary" onclick="navigator.clipboard?.writeText(document.querySelector('#run-chronicle-text')?.innerText||'')">Copiar crónica</button></div>`;
  }

  const previousLoad_v148 = game.load?.bind(game);
  game.load = function(){
    const raw = localStorage.getItem(RELEASE_SAVE_KEY);
    if(raw){
      try{ this.state = JSON.parse(raw); UI.renderAll(this.state); return true; }
      catch(e){ console.error(e); }
    }
    return previousLoad_v148 ? previousLoad_v148() : false;
  };

  const previousNewRun_v148 = game.newRun.bind(game);
  game.newRun = function(mode){
    previousNewRun_v148(mode);
    if(this.state){
      this.state.version = RELEASE_VERSION;
      ensureLegend();
      this.save();
    }
  };

  const previousSave_v148 = game.save?.bind(game);
  game.save = function(){
    ensureLegend();
    if(this.state && !this.state.gameOver){
      localStorage.setItem(RELEASE_SAVE_KEY, JSON.stringify(this.state));
    }
    if(previousSave_v148) previousSave_v148();
  };

  const previousFinishNode_v148 = game.finishNode.bind(game);
  game.finishNode = function(node, text){
    const beforeParty = (this.state?.party||[]).map(p=>p?.name).filter(Boolean);
    const out = previousFinishNode_v148(node, text);
    const legend = ensureLegend();
    if(legend && text){
      const joined = String(text);
      const recruitMatch = joined.match(/^(.+?) se une a la compañía/);
      if(recruitMatch && !legend.recruits.some(r=>r.name===recruitMatch[1])){
        legend.recruits.push({name:recruitMatch[1], city:CITIES[this.state.cityIndex]?.name || 'Nix'});
      }
      const powerMatch = joined.match(/^(.+?) mejora (.+?): Poder (\d+) → (\d+)/);
      if(powerMatch){
        legend.powers.push({name:powerMatch[1], skill:powerMatch[2], from:Number(powerMatch[3]), to:Number(powerMatch[4]), city:CITIES[this.state.cityIndex]?.name || 'Nix'});
      }
      const afterParty = (this.state?.party||[]).map(p=>p?.name).filter(Boolean);
      afterParty.forEach(n=>{
        if(!beforeParty.includes(n) && !legend.recruits.some(r=>r.name===n)){
          legend.recruits.push({name:n, city:CITIES[this.state.cityIndex]?.name || 'Nix'});
        }
      });
    }
    this.save();
    return out;
  };

  function restoreAllNoModal(self){
    (self.state.party||[]).forEach(p=>{
      if(!p) return;
      const max=self.computedStats(p).hp;
      p.dead=false; p.wounded=false; p.hp=max;
    });
  }

  function silentBossCleanup(self){
    const dead=(self.state.party||[]).filter(p=>p && p.dead);
    if(!dead.length) return dead;
    if(self.state.mode===MODES.ARGENTUM){
      self.state.graveyard=self.state.graveyard||[];
      dead.forEach(p=>self.state.graveyard.push({id:p.id,name:p.name,level:p.level||1,cityIndex:self.state.cityIndex,mode:self.state.mode,reason:'priest'}));
      self.state.party=self.state.party.filter(p=>p && !p.dead);
    }
    return dead;
  }

  game.afterBoss = function(node, won){
    this.state.busy=false;
    const deadBeforeReward = silentBossCleanup(this);

    if(!won) return this.gameOver('El jefe no cae.');
    if(!this.hasLivingParty()) return this.gameOver('El jefe cae, pero no queda nadie vivo.');

    const city = CITIES[this.state.cityIndex];
    const legend = ensureLegend();
    if(legend && city && !legend.bosses.some(b=>b.city===city.name)){
      legend.bosses.push({city:city.name, boss:BOSSES[city.boss]?.name || city.boss || 'jefe'});
    }

    this.grantLevels(2,'Jefe derrotado');

    if(this.state.mode!==MODES.ARGENTUM){
      restoreAllNoModal(this);
    }

    if(city.final){
      UI.openInfo('VICTORIA', `${buildChronicle(true)}<button class="secondary" onclick="localStorage.removeItem('${RELEASE_SAVE_KEY}');localStorage.removeItem('argenlike_v14_7_release_save');localStorage.removeItem('argenlike_v14_6_launch_simple_save');localStorage.removeItem('argenlike_v14_3_argentum_ghosts_save');localStorage.removeItem('argenlike_v14_2_final_polish_save');location.reload()">Nueva run</button>`);
      localStorage.removeItem(RELEASE_SAVE_KEY);
      localStorage.removeItem('argenlike_v14_7_release_save');
      localStorage.removeItem('argenlike_v14_6_launch_simple_save');
      localStorage.removeItem('argenlike_v14_3_argentum_ghosts_save');
      localStorage.removeItem('argenlike_v14_2_final_polish_save');
      return;
    }

    this.state.cityIndex++;
    this.state._recruitLocks={};
    this.state.map=MapGen.generate(this.state.cityIndex);
    this.state._lightDeathPrevented=false;

    const next=CITIES[this.state.cityIndex];
    UI.renderAll(this.state);

    if(this.state.mode===MODES.ARGENTUM && deadBeforeReward.length){
      UI.setLastEvent(`${city.name} queda atrás. ${deadBeforeReward.length} fantasma${deadBeforeReward.length>1?'s':''} vuelve${deadBeforeReward.length>1?'n':''} a la ciudad a hablar con el sacerdote. Los supervivientes marchan hacia ${next.name}.`);
    } else {
      UI.setLastEvent(this.state.mode===MODES.ARGENTUM
        ? `${city.name} queda atrás. Los supervivientes marchan hacia ${next.name}.`
        : `${city.name} queda atrás. Toda la party vuelve al 100% y marcha hacia ${next.name}.`);
    }

    this.rewardAfterCity(city);
    this.save();
  };

  game.gameOver = function(reason){
    if(!this.state) return;
    ensureLegend();
    this.state.gameOver = true;
    this.state.busy = false;
    try { UI.closeBattle(); } catch(e) {}
    try { UI.closeModal(); } catch(e) {}
    localStorage.removeItem(RELEASE_SAVE_KEY);
    localStorage.removeItem('argenlike_v14_7_release_save');
    localStorage.removeItem('argenlike_v14_6_launch_simple_save');
    localStorage.removeItem('argenlike_v14_3_argentum_ghosts_save');
    localStorage.removeItem('argenlike_v14_2_final_polish_save');
    document.querySelector('#btn-continue')?.classList.add('hidden');
    UI.renderAll(this.state);
    document.body.classList.add('game-over');
    UI.setLastEvent(reason || 'La run termina.');
    UI.openInfo('GAME OVER', `${buildChronicle(false, reason)}<button class="primary" onclick="location.reload()">Nueva run</button><button class="secondary" onclick="location.reload()">Volver al título</button>`);
  };
})();
