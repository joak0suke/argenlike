const UI = (() => {
  let speed = 1;

  function qs(s){ return document.querySelector(s); }
  function qsa(s){ return [...document.querySelectorAll(s)]; }

  function showTitle(){ qs('#title-screen').classList.add('active'); qs('#game-screen').classList.remove('active'); }
  function showGame(){ qs('#title-screen').classList.remove('active'); qs('#game-screen').classList.add('active'); }
  function setLastEvent(text){ qs('#last-event').textContent = text; }

  function avatarHtml(u, cls='portrait-img', mode='portrait'){
    const path = mode==='full'
      ? (u?.fullSpritePath || u?.spritePath || u?.portraitPath)
      : mode==='battle'
        ? (u?.fullSpritePath || u?.battleSpritePath || u?.spritePath || u?.portraitPath)
        : (u?.portraitPath || u?.fullSpritePath || u?.spritePath);
    if(path) return `<img class="${cls}" src="${path}" alt="${u.name}" onerror="this.style.display='none';this.parentElement?.classList.add('fallback-avatar')">`;
    const initials = (u?.name||'?').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
    return `<span class="letter-avatar">${initials}</span>`;
  }

  function equippedLabel(p){
    const it = p?.equipment?.item;
    return it ? `${it.icon} ${it.name}` : 'Sin objeto';
  }

  function renderAll(state){
    showGame();
    const city = CITIES[state.cityIndex];
    qs('#city-label').textContent = city.name;
    qs('#run-label').textContent = `${MODE_LABEL[state.mode]} · ${city.subtitle}`;
    qs('#gold-label').textContent = state.gold;
    renderParty(state);
    renderBag(state);
    renderSynergies(state);
    renderMap(state.map);
  }

  function renderParty(state){
    const el = qs('#party-list');
    el.innerHTML = '';
    for(let i=0;i<6;i++){
      const p = state.party[i];
      const slot = document.createElement('div');
      slot.className = `party-slot ${i<3?'front':'back'} ${p?.dead?'dead':''}`;
      if(p){
        const pct = Math.max(0, Math.floor((p.hp / maxHp(p))*100));
        slot.innerHTML = `<div class="slot-tags">${AFFINITIES[p.affinity].icon}</div><div class="party-portrait">${avatarHtml(p)}</div><div class="party-name">${p.name}</div><div class="party-lvl">Lv ${p.level||1}</div><div class="party-class">${p.className} · ${p.affinity}</div><div class="party-item" title="${equippedLabel(p)}">${equippedLabel(p)}</div><div class="mini-hp"><span style="width:${pct}%"></span></div>`;
        slot.onclick = () => game.openHeroSheet(i);
      } else {
        slot.innerHTML = `<div class="party-portrait empty">＋</div><div class="party-name">Vacío</div><div class="party-lvl">—</div><div class="party-class">${i<3?'front':'back'}</div>`;
      }
      el.appendChild(slot);
    }
  }

  function renderBag(state){
    const el = qs('#bag-list');
    el.innerHTML = '';
    const counts = {};
    state.bag.forEach(it=>{ counts[it.id]=(counts[it.id]||0)+1; });
    const unique = Object.values(state.bag.reduce((acc,it)=>{ acc[it.id]=it; return acc; },{}));
    if(!unique.length) el.innerHTML = `<div class="meta" style="text-align:center;padding:6px">Vacía</div>`;
    unique.slice(0,8).forEach(it=>{
      const div=document.createElement('div');
      div.className='bag-item';
      div.innerHTML=`<div class="ico">${it.icon}</div><div class="qty">x${counts[it.id]}</div>`;
      div.title=`${it.name}: ${it.lore||''}`;
      if(game.state?.gameOver || game.state?.busy){ div.classList.add('disabled'); }
      else div.onclick=()=>game.openBagItem(it.id);
      el.appendChild(div);
    });
  }

  function renderSynergies(state){
    const tiers = game.getAffinityTiers();
    const counts = game.getAffinityCounts();
    const el = qs('#synergy-bar');
    const entries = Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
    if(!entries.length){ el.innerHTML = `<span class="meta">Sinergias: recluta héroes para activar afinidades.</span>`; return; }
    el.innerHTML = entries.map(a=>{
      const aff = AFFINITIES[a], tier = tiers[a]||0, next = counts[a]<2?2:counts[a]<4?4:counts[a]<6?6:'MAX';
      return `<div class="syn-pill ${tier?'active':''}" title="${tier?aff['t'+tier]:aff.t1}">${aff.icon} ${a} <span class="tier">${tier?`T${tier}`:`${counts[a]}/${next}`}</span></div>`;
    }).join('');
  }

  function renderMap(map){
    const wrap=qs('#map-wrap');
    wrap.innerHTML = '';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','map-svg only-svg-map');
    svg.setAttribute('viewBox','0 0 100 100');
    wrap.appendChild(svg);

    const positions = {};
    const L = map.layers.length;
    map.layers.forEach((layer,li)=>{
      const y = 8 + li*(84/(L-1));
      layer.forEach((node,ci)=>{
        const x = layer.length===1 ? 50 : 20 + ci*(60/(layer.length-1));
        positions[node.id]={x,y};
      });
    });

    map.edges.forEach(e=>{
      const a=positions[e.from], b=positions[e.to];
      const from=map.nodes[e.from], to=map.nodes[e.to];
      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1',a.x); line.setAttribute('y1',a.y); line.setAttribute('x2',b.x); line.setAttribute('y2',b.y);
      const activePath = (from.visited || from.accessible) && (to.visited || to.accessible);
      line.setAttribute('class', activePath ? 'map-edge active' : 'map-edge');
      svg.appendChild(line);
    });

    Object.values(map.nodes).forEach(n=>{
      const p=positions[n.id], meta=NODE_META[n.type];
      const lockedByState = game.state?.busy || game.state?.gameOver;
      const clickable = !lockedByState && n.accessible && !n.visited;
      const g=document.createElementNS('http://www.w3.org/2000/svg','g');
      g.setAttribute('transform',`translate(${p.x},${p.y})`);
      g.setAttribute('class',`map-node-svg ${n.type} ${clickable?'accessible':n.visited?'visited':'locked'} ${n.type==='boss'?'boss':''}`);
      if(clickable){
        g.style.cursor='pointer';
        g.addEventListener('click',()=>game.handleNode(n.id));
      }

      const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');
      ring.setAttribute('r', n.type==='boss' ? 6.4 : 5.7);
      ring.setAttribute('class','node-ring');
      g.appendChild(ring);

      const icon=document.createElementNS('http://www.w3.org/2000/svg','text');
      icon.setAttribute('text-anchor','middle'); icon.setAttribute('dominant-baseline','central');
      icon.setAttribute('y','-0.8'); icon.setAttribute('class','node-icon');
      icon.textContent=meta.icon;
      g.appendChild(icon);

      const label=document.createElementNS('http://www.w3.org/2000/svg','text');
      label.setAttribute('text-anchor','middle'); label.setAttribute('y','8.8'); label.setAttribute('class','node-label');
      label.textContent=meta.label;
      g.appendChild(label);
      svg.appendChild(g);
    });
  }

  function openModal(html){
    const root=qs('#modal-root');
    root.innerHTML=`<div class="modal">${html}</div>`;
    root.classList.remove('hidden');
  }
  function closeModal(){ qs('#modal-root').classList.add('hidden'); qs('#modal-root').innerHTML=''; }

  function heroCard(hero, actionLabel='Elegir'){
    return `<div class="choice-card" data-id="${hero.id}">
      <div class="hero-title"><div class="hero-ico hero-sprite">${avatarHtml(hero,'choice-sprite','full')}</div><div><div class="hname">${hero.name}</div><div class="meta">Lv${hero.level||1} · ${hero.race} ${hero.className} · ${AFFINITIES[hero.affinity].icon} ${hero.affinity}</div></div></div>
      <div class="stat-row"><span class="stat">HP ${hero.maxHp||hero.hp}</span><span class="stat">DMG ${hero.dmg}</span><span class="stat">ARM ${hero.arm}</span><span class="stat">SPD ${hero.spd}</span></div>
      <div class="skill-box"><b>${SKILLS[hero.skill]?.name || 'Golpe'}</b><span>${skillSummary(hero.skill)}</span>${hero.mastery ? `<em>Maestría: ${SKILLS[hero.mastery]?.name || hero.mastery}</em>` : ''}</div>
      <p class="flavor">${hero.recruit||hero.passive||''}</p>
      <button class="primary" style="width:100%">${actionLabel}</button>
    </div>`;
  }

  function skillSummary(skillId){
    const sk = SKILLS[skillId] || SKILLS.strike;
    const kind = {damage:'Daño', aoe:'Daño en área', heal:'Cura', revive:'Resucita', guard:'Tanquea', guardAlly:'Protege', buff:'Buffa', execute:'Ejecuta', poison:'Veneno', slow:'Control', berserk:'Berserk'}[sk.kind] || 'Acción';
    return `${kind} · ${sk.name}${sk.power ? ` (${sk.power})` : ''}`;
  }


  function itemEffect(item){
    if(item.slot) return 'Objeto equipable';
    if(item.type==='heal') return `Cura ${item.power} HP a un héroe`;
    if(item.type==='healAll') return `Cura ${item.power} HP a toda la party`;
    if(item.type==='revive') return `Revive con ${Math.round(item.power*100)}% HP`;
    if(item.type==='levelOne') return `+${item.power} niveles a un héroe`;
    if(item.type==='levelAll') return `+${item.power} nivel a toda la party`;
    return item.type || 'Consumible';
  }

  function itemCard(item, actionLabel='Elegir'){
    return `<div class="choice-card" data-id="${item.id}">
      <div class="hero-title"><div class="hero-ico">${item.icon}</div><div><div class="hname">${item.name}</div><div class="meta">${item.slot?'Equipable':'Consumible'} ${item.affinity?`· ${AFFINITIES[item.affinity].icon} ${item.affinity}`:''}</div></div></div>
      <div class="stat-row">${Object.entries(item.stats||{}).map(([k,v])=>`<span class="stat">${statName(k)} ${v>0?'+':''}${v}</span>`).join('') || `<span class="stat">${itemEffect(item)}</span>`}</div>
      <p class="flavor">${item.lore||''}</p>
      <button class="primary" style="width:100%">${actionLabel}</button>
    </div>`;
  }

  function openChoice(title, subtitle, cardsHtml, onPick){
    openModal(`<h2>${title}</h2><p>${subtitle}</p><div class="choice-grid">${cardsHtml}</div><div class="close-row"><button class="secondary" data-close>Cerrar</button></div>`);
    qsa('.choice-card').forEach(c=>c.onclick=()=>onPick(c.dataset.id));
    qs('[data-close]').onclick=closeModal;
  }

  function openInfo(title, html){
    openModal(`<h2>${title}</h2>${html}<div class="close-row"><button class="primary" data-close>Cerrar</button></div>`);
    qs('[data-close]').onclick=closeModal;
  }

  function statName(k){ return ({hp:'HP',dmg:'DMG',arm:'ARM',spd:'SPD'})[k]||k.toUpperCase(); }
  function slotName(s){ return ({weapon:'Arma',armor:'Armadura',relic:'Reliquia',item:'Objeto'})[s]||s; }

  function maxHp(u){ return game.computedStats(u).hp; }

  function showBattle(title, subtitle){
    qs('#battle-title').textContent=title;
    qs('#battle-subtitle').textContent=subtitle;
    qs('#battle-status').textContent='Los aventureros toman posiciones.';
    qs('#narrator').innerHTML='<b>El aire se tensa.</b><br>Los golpes normales se leen en el campo; aquí solo queda lo importante.';
    qs('#narrator').classList.remove('hidden');
    qs('#battle-continue').classList.add('hidden');
    qs('#battle-overlay').classList.remove('hidden');
  }
  function closeBattle(){ qs('#battle-overlay').classList.add('hidden'); }

  function renderBattle(party,enemies,activeUid=null){
    renderUnits(qs('#battle-party'), party, activeUid, false);
    renderUnits(qs('#battle-enemies'), enemies, activeUid, true);
  }
  function renderUnits(container, units, activeUid, enemy){
    container.innerHTML='';
    for(let i=0;i<6;i++){
      const u=units[i];
      const div=document.createElement('div');
      if(!u){ div.className='unit dead'; div.innerHTML='<div class="avatar">·</div><div class="uname">—</div>'; container.appendChild(div); continue; }
      const pct=clamp(Math.floor(u.hp/game.computedStats(u).hp*100),0,100);
      div.className=`unit ${enemy?'enemy enemy-facing':'hero-facing'} ${i<3?'front':'back'} ${u.hp<=0?'dead':''} ${u.uid===activeUid?'active':''}`;
      div.dataset.uid=u.uid;
      div.innerHTML=`<div class="unit-badge">${AFFINITIES[u.affinity]?.icon||''}</div><div class="avatar">${avatarHtml(u,'battle-sprite','battle')}</div><div class="uname">${u.name}</div><div class="uclass">${u.className||u.role} · Lv${u.level||1}</div><div class="hpbar"><div class="hpfill" style="width:${pct}%"></div></div>`;
      container.appendChild(div);
    }
  }

  function updateUnit(u){
    const el = document.querySelector(`[data-uid="${u.uid}"]`);
    if(!el) return;
    const pct=clamp(Math.floor(u.hp/game.computedStats(u).hp*100),0,100);
    const fill=el.querySelector('.hpfill');
    if(fill) fill.style.width = pct+'%';
    if(u.hp<=0) el.classList.add('dead');
  }

  function unitCenter(uid){
    const el=document.querySelector(`[data-uid="${uid}"]`);
    if(!el) return {x:window.innerWidth/2,y:window.innerHeight/2};
    const r=el.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  }

  async function projectile(fromUid,toUid,type='Arcano',visual='orb'){
    const from=unitCenter(fromUid), to=unitCenter(toUid);
    const p=document.createElement('div');
    p.className=`projectile ${visual==='slash'?'slash':''}`;
    const color = colorForVisual(type,visual);
    p.style.color=color; p.style.background=color;
    p.style.left=(from.x-6)+'px'; p.style.top=(from.y-6)+'px';
    document.body.appendChild(p);
    await wait(20);
    p.style.transform=`translate(${to.x-from.x}px,${to.y-from.y}px) scale(${visual==='slash'?1.7:1.15})`;
    await wait(560/speed);
    p.style.opacity='0';
    await wait(80);
    p.remove();
  }

  function colorForVisual(type,visual){
    if(visual==='heal') return '#fff089';
    if(visual==='arrow') return '#d6c08a';
    if(visual==='shadow') return '#b189ff';
    if(visual==='fire') return '#ff7043';
    if(visual==='ice') return '#aee8ff';
    if(visual==='poison') return '#a7e06a';
    if(visual==='metal') return '#c2cbd1';
    return AFFINITIES[type]?.color || '#e0b84d';
  }

  function float(uid, value, kind='damage', label=null){
    const el=document.querySelector(`[data-uid="${uid}"]`);
    if(!el) return;
    const f=document.createElement('div');
    f.className=`float-num ${kind}`;
    f.textContent=label || (kind==='damage'?`-${value}`:`+${value}`);
    el.appendChild(f);
    setTimeout(()=>f.remove(), 1000/speed);
  }

  async function narrate(title, body){
    const n=qs('#narrator');
    n.innerHTML=`<b>${title}</b><br>${body}`;
    n.classList.remove('hidden');
    qs('#battle-status').textContent = title.replace(/<[^>]*>/g,'');
    await wait(1650/speed);
  }

  function setBattleStatus(text){ qs('#battle-status').textContent=text; }
  function showBattleContinue(onClick){ const b=qs('#battle-continue'); b.classList.remove('hidden'); b.onclick=onClick; }
  function wait(ms){ return new Promise(r=>setTimeout(r,ms)); }
  function getSpeed(){ return speed; }
  function setSpeed(v){ speed=v; qsa('.speed-box .mini-btn').forEach(b=>b.classList.remove('active')); if(v===1)qs('#speed-normal').classList.add('active'); else if(v===2)qs('#speed-fast').classList.add('active'); else qs('#speed-skip').classList.add('active'); }

  return {showTitle,showGame,renderAll,renderParty,renderBag,renderSynergies,renderMap,setLastEvent,openChoice,openInfo,closeModal,heroCard,itemCard,showBattle,closeBattle,renderBattle,updateUnit,projectile,float,narrate,setBattleStatus,showBattleContinue,wait,getSpeed,setSpeed,statName,slotName};
})();


// === v8 final polish UI override ===
(() => {
  function qs(s){ return document.querySelector(s); }
  function qsa(s){ return [...document.querySelectorAll(s)]; }
  function safePath(u, mode='portrait'){
    if(!u) return '';
    if(mode==='battle') return u.battleSpritePath || u.fullSpritePath || u.spritePath || u.portraitPath || '';
    if(mode==='full') return u.fullSpritePath || u.spritePath || u.portraitPath || '';
    return u.portraitPath || u.fullSpritePath || u.spritePath || '';
  }
  function avatarHtml(u, cls='portrait-img', mode='portrait'){
    const path = safePath(u, mode);
    if(path) return `<img class="${cls}" src="${path}" alt="${u.name}" onerror="this.style.display='none';this.parentElement?.classList.add('fallback-avatar')">`;
    const initials = (u?.name||'?').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
    return `<span class="letter-avatar">${initials}</span>`;
  }
  function equippedLabel(p){ const it=p?.equipment?.item; return it ? `${it.icon} ${it.name}` : 'Sin objeto'; }
  function maxHp(u){ return game.computedStats(u).hp; }
  function renderParty(state){
    const el = qs('#party-list'); if(!el) return; el.innerHTML='';
    for(let i=0;i<6;i++){
      const p=state.party[i]; const slot=document.createElement('div');
      slot.className=`party-slot ${i<3?'front':'back'} ${p?.dead?'dead':''}`;
      if(p){
        const pct=Math.max(0, Math.floor((p.hp / maxHp(p))*100));
        slot.innerHTML = `<div class="slot-tags">${AFFINITIES[p.affinity]?.icon||''}</div><div class="party-portrait">${avatarHtml(p,'portrait-img','portrait')}</div><div class="party-name">${p.name}</div><div class="party-lvl">Lv ${p.level||1}</div><div class="party-class">${p.className} · ${p.affinity}</div><div class="party-item" title="${equippedLabel(p)}">${equippedLabel(p)}</div><div class="mini-hp"><span style="width:${pct}%"></span></div>`;
        slot.onclick=()=>game.openHeroSheet(i);
      } else {
        slot.innerHTML = `<div class="party-portrait empty">＋</div><div class="party-name">Vacío</div><div class="party-lvl">—</div><div class="party-class">${i<3?'front':'back'}</div>`;
      }
      el.appendChild(slot);
    }
  }
  function renderBag(state){
    const el=qs('#bag-list'); if(!el) return; el.innerHTML='';
    const counts = {}; state.bag.forEach(it=>{ counts[it.id]=(counts[it.id]||0)+1; });
    const unique = Object.values(state.bag.reduce((acc,it)=>{ acc[it.id]=it; return acc; },{}));
    if(!unique.length){ el.innerHTML = `<div class="meta" style="text-align:center;padding:6px">Vacía</div>`; return; }
    unique.slice(0,8).forEach(it=>{ const div=document.createElement('div'); div.className='bag-item'; div.innerHTML=`<div class="ico">${it.icon}</div><div class="qty">x${counts[it.id]}</div>`; div.title=`${it.name}: ${it.lore||''}`; if(game.state?.gameOver || game.state?.busy) div.classList.add('disabled'); else div.onclick=()=>game.openBagItem(it.id); el.appendChild(div); });
  }
  function renderSynergies(state){
    const tiers = game.getAffinityTiers(); const counts = game.getAffinityCounts(); const el = qs('#synergy-bar'); if(!el) return;
    const entries = Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
    if(!entries.length){ el.innerHTML = `<span class="meta">Sinergias: recluta héroes para activar afinidades.</span>`; return; }
    el.innerHTML = entries.map(a=>{ const aff = AFFINITIES[a], tier = tiers[a]||0, next = counts[a]<2?2:counts[a]<4?4:counts[a]<6?6:'MAX'; return `<div class="syn-pill ${tier?'active':''}" title="${tier?aff['t'+tier]:aff.t1}">${aff.icon} ${a} <span class="tier">${tier?`T${tier}`:`${counts[a]}/${next}`}</span></div>`; }).join('');
  }
  function renderMap(map){
    const wrap=qs('#map-wrap'); if(!wrap) return; wrap.innerHTML='';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('class','map-svg only-svg-map'); svg.setAttribute('viewBox','0 0 100 100'); wrap.appendChild(svg);
    const positions={}; const L=map.layers.length;
    map.layers.forEach((layer,li)=>{ const y = 8 + li*(84/(L-1)); layer.forEach((node,ci)=>{ const x = layer.length===1 ? 50 : 20 + ci*(60/(layer.length-1)); positions[node.id]={x,y}; }); });
    map.edges.forEach(e=>{ const a=positions[e.from], b=positions[e.to]; const from=map.nodes[e.from], to=map.nodes[e.to]; const line=document.createElementNS('http://www.w3.org/2000/svg','line'); line.setAttribute('x1',a.x); line.setAttribute('y1',a.y); line.setAttribute('x2',b.x); line.setAttribute('y2',b.y); const activePath = (from.visited || from.accessible) && (to.visited || to.accessible); line.setAttribute('class', activePath ? 'map-edge active' : 'map-edge'); svg.appendChild(line); });
    Object.values(map.nodes).forEach(n=>{ const p=positions[n.id], meta=NODE_META[n.type]; const lockedByState=game.state?.busy || game.state?.gameOver; const clickable=!lockedByState && n.accessible && !n.visited; const g=document.createElementNS('http://www.w3.org/2000/svg','g'); g.setAttribute('transform',`translate(${p.x},${p.y})`); g.setAttribute('class',`map-node-svg ${n.type} ${clickable?'accessible':n.visited?'visited':'locked'} ${n.type==='boss'?'boss':''}`); if(clickable){ g.style.cursor='pointer'; g.addEventListener('click',()=>game.handleNode(n.id)); } const ring=document.createElementNS('http://www.w3.org/2000/svg','circle'); ring.setAttribute('r', n.type==='boss' ? 6.4 : 5.7); ring.setAttribute('class','node-ring'); g.appendChild(ring); const icon=document.createElementNS('http://www.w3.org/2000/svg','text'); icon.setAttribute('text-anchor','middle'); icon.setAttribute('dominant-baseline','central'); icon.setAttribute('y','-0.8'); icon.setAttribute('class','node-icon'); icon.textContent=meta.icon; g.appendChild(icon); const label=document.createElementNS('http://www.w3.org/2000/svg','text'); label.setAttribute('text-anchor','middle'); label.setAttribute('y','8.8'); label.setAttribute('class','node-label'); label.textContent=meta.label; g.appendChild(label); svg.appendChild(g); });
  }
  function renderAll(state){
    UI.showGame();
    const city = CITIES[state.cityIndex];
    qs('#city-label').textContent = city.name;
    qs('#run-label').textContent = `${MODE_LABEL[state.mode]} · ${city.subtitle}`;
    qs('#gold-label').textContent = state.gold;
    renderParty(state); renderBag(state); renderSynergies(state); renderMap(state.map);
  }
  function heroCard(hero, actionLabel='Elegir'){
    return `<div class="choice-card" data-id="${hero.id}"><div class="hero-title"><div class="hero-ico hero-sprite">${avatarHtml(hero,'choice-sprite','full')}</div><div><div class="hname">${hero.name}</div><div class="meta">Lv${hero.level||1} · ${hero.race} ${hero.className} · ${AFFINITIES[hero.affinity].icon} ${hero.affinity}</div></div></div><div class="stat-row"><span class="stat">HP ${hero.maxHp||hero.hp}</span><span class="stat">DMG ${hero.dmg}</span><span class="stat">ARM ${hero.arm}</span><span class="stat">SPD ${hero.spd}</span></div><div class="skill-box"><b>${SKILLS[hero.skill]?.name || 'Golpe'}</b><span>${({damage:'Daño', aoe:'Daño en área', heal:'Cura', revive:'Resucita', guard:'Tanquea', guardAlly:'Protege', buff:'Buffa', execute:'Ejecuta', poison:'Veneno', slow:'Control', berserk:'Berserk'})[(SKILLS[hero.skill]||SKILLS.strike).kind] || 'Acción'} · ${(SKILLS[hero.skill]||SKILLS.strike).name}${(SKILLS[hero.skill]||SKILLS.strike).power ? ` (${(SKILLS[hero.skill]||SKILLS.strike).power})` : ''}</span>${hero.mastery ? `<em>Maestría: ${SKILLS[hero.mastery]?.name || hero.mastery}</em>` : ''}</div><p class="flavor">${hero.recruit||hero.passive||''}</p><button class="primary" style="width:100%">${actionLabel}</button></div>`;
  }
  function renderBattle(party,enemies,activeUid=null){ renderUnits(qs('#battle-party'), party, activeUid, false); renderUnits(qs('#battle-enemies'), enemies, activeUid, true); }
  function renderUnits(container, units, activeUid, enemy){
    if(!container) return; container.innerHTML='';
    for(let i=0;i<6;i++){
      const u=units[i]; const div=document.createElement('div');
      if(!u){ div.className='unit dead'; div.innerHTML='<div class="avatar">·</div><div class="uname">—</div>'; container.appendChild(div); continue; }
      const pct=clamp(Math.floor(u.hp/game.computedStats(u).hp*100),0,100);
      div.className=`unit ${enemy?'enemy enemy-facing':'hero-facing'} ${i<3?'front':'back'} ${u.hp<=0?'dead':''} ${u.uid===activeUid?'active':''}`;
      div.dataset.uid=u.uid;
      div.innerHTML = `<div class="unit-badge">${AFFINITIES[u.affinity]?.icon||''}</div><div class="avatar">${avatarHtml(u,'battle-sprite','battle')}</div><div class="uname">${u.name}</div><div class="uclass">${u.className||u.role} · Lv${u.level||1}</div><div class="hpbar"><div class="hpfill" style="width:${pct}%"></div></div>`;
      container.appendChild(div);
    }
  }
  function updateUnit(u){ const el=document.querySelector(`[data-uid="${u.uid}"]`); if(!el) return; const pct=clamp(Math.floor(u.hp/game.computedStats(u).hp*100),0,100); const fill=el.querySelector('.hpfill'); if(fill) fill.style.width=pct+'%'; if(u.hp<=0) el.classList.add('dead'); }
  function wait(ms){ return new Promise(r=>setTimeout(r,ms)); }
  function center(uid){ const el=document.querySelector(`[data-uid="${uid}"]`); if(!el) return {x:window.innerWidth/2,y:window.innerHeight/2}; const r=el.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; }
  function colorForVisual(type,visual){ if(visual==='heal') return '#fff089'; if(visual==='arrow') return '#d6c08a'; if(visual==='shadow') return '#b189ff'; if(visual==='fire') return '#ff7043'; if(visual==='ice') return '#aee8ff'; if(visual==='poison') return '#a7e06a'; if(visual==='metal') return '#c2cbd1'; return AFFINITIES[type]?.color || '#e0b84d'; }
  function burst(targetUid, visual='orb', type='Arcano'){ const target=document.querySelector(`[data-uid="${targetUid}"] .avatar`); if(!target) return; const b=document.createElement('div'); b.className=`spell-burst ${visual}`; b.style.setProperty('--burst', colorForVisual(type,visual)); target.appendChild(b); setTimeout(()=>b.remove(), 520); }
  async function projectile(fromUid,toUid,type='Arcano',visual='orb'){
    const from=center(fromUid), to=center(toUid); const src=document.querySelector(`[data-uid="${fromUid}"]`), dst=document.querySelector(`[data-uid="${toUid}"]`);
    if(src){ src.classList.add('attacking'); setTimeout(()=>src.classList.remove('attacking'), 340); }
    const p=document.createElement('div'); p.className=`projectile ${visual==='slash'?'slash':''} ${visual}`; const color=colorForVisual(type,visual); p.style.color=color; p.style.background=color; p.style.left=(from.x-6)+'px'; p.style.top=(from.y-6)+'px'; document.body.appendChild(p); await wait(20); p.style.transform=`translate(${to.x-from.x}px,${to.y-from.y}px) scale(${visual==='slash'?1.7:1.15})`; await wait(430/(UI.getSpeed?UI.getSpeed():1)); p.style.opacity='0'; if(dst){ dst.classList.add('hit'); setTimeout(()=>dst.classList.remove('hit'), 280); } burst(toUid,visual,type); await wait(90); p.remove();
  }
  function float(uid, value, kind='damage', label=null){ const el=document.querySelector(`[data-uid="${uid}"]`); if(!el) return; const f=document.createElement('div'); f.className=`float-num ${kind}`; f.textContent=label || (kind==='damage'?`-${value}`:`+${value}`); el.appendChild(f); setTimeout(()=>f.remove(), 900/Math.max(1,UI.getSpeed?UI.getSpeed():1)); }
  async function narrate(title, body){ const n=qs('#narrator'); n.innerHTML=`<b>${title}</b><br>${body}`; n.classList.remove('hidden'); qs('#battle-status').textContent = title.replace(/<[^>]*>/g,''); await wait(1200/Math.max(1,UI.getSpeed?UI.getSpeed():1)); }
  let _speed = 1;
  function getSpeed(){ return _speed; }
  function setSpeed(v){ _speed=v; qsa('.speed-box .mini-btn').forEach(b=>b.classList.remove('active')); if(v===1) qs('#speed-normal')?.classList.add('active'); else if(v<2) qs('#speed-fast')?.classList.add('active'); else qs('#speed-skip')?.classList.add('active'); }
  UI.renderAll = renderAll; UI.renderParty = renderParty; UI.renderBag = renderBag; UI.renderSynergies = renderSynergies; UI.renderMap = renderMap; UI.heroCard = heroCard; UI.renderBattle = renderBattle; UI.updateUnit = updateUnit; UI.projectile = projectile; UI.float = float; UI.narrate = narrate; UI.getSpeed = getSpeed; UI.setSpeed = setSpeed;
})();


// === v9 niquelado city backdrop pass ===
(() => {
  function cityBgStyle(cityId){
    return `linear-gradient(180deg, rgba(17,12,8,.42), rgba(8,6,4,.28)), url('assets/city_maps/${cityId}.png') center/cover, url('assets/theme/papiro.png') center/cover`;
  }
  function applyCityBackdrop(cityId){
    const wrap = document.querySelector('#map-wrap');
    if(wrap) wrap.style.background = cityBgStyle(cityId);
    const battleCard = document.querySelector('.battle-card');
    if(battleCard) battleCard.style.background = cityBgStyle(cityId);
  }
  const oldRenderAll = UI.renderAll.bind(UI);
  UI.renderAll = function(state){
    oldRenderAll(state);
    const city = CITIES[state.cityIndex];
    if(city) applyCityBackdrop(city.id);
  };
  const oldShowBattle = UI.showBattle.bind(UI);
  UI.showBattle = function(title, subtitle){
    oldShowBattle(title, subtitle);
    const city = CITIES[game.state?.cityIndex || 0];
    if(city) applyCityBackdrop(city.id);
  };
})();

// === v10 ghostfix UI: ghosts for dead humanoids, vanish for monsters ===
(() => {
  function qs(s){ return document.querySelector(s); }
  function getPath(u, mode='portrait'){
    if(!u) return '';
    const deadish = !!(u.dead || u.hp<=0);
    if(deadish){
      if(u.deathMode === 'ghost') return mode==='portrait' ? (u.deathPortraitPath || u.deathSpritePath || u.portraitPath) : (u.deathSpritePath || u.deathPortraitPath || u.fullSpritePath || u.battleSpritePath || u.spritePath);
      if(u.deathMode === 'vanish') return '';
    }
    if(mode==='battle') return u.battleSpritePath || u.fullSpritePath || u.spritePath || u.portraitPath || '';
    if(mode==='full') return u.fullSpritePath || u.spritePath || u.portraitPath || '';
    return u.portraitPath || u.fullSpritePath || u.spritePath || '';
  }
  function avatarHtml(u, cls='portrait-img', mode='portrait'){
    const path = getPath(u, mode);
    if(path) return `<img class="${cls}" src="${path}" alt="${u?.name||'unidad'}" onerror="this.style.display='none';this.parentElement?.classList.add('fallback-avatar')">`;
    if(u && (u.deathMode === 'vanish') && (u.dead || u.hp<=0)) return `<span class="letter-avatar">✖</span>`;
    const initials = (u?.name||'?').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
    return `<span class="letter-avatar">${initials||'?'}</span>`;
  }
  function equippedLabel(p){ const it=p?.equipment?.item; return it ? `${it.icon} ${it.name}` : 'Sin objeto'; }
  function maxHp(u){ return game.computedStats(u).hp; }

  UI.renderParty = function(state){
    const el = qs('#party-list'); if(!el) return; el.innerHTML='';
    for(let i=0;i<6;i++){
      const p=state.party[i]; const slot=document.createElement('div');
      slot.className=`party-slot ${i<3?'front':'back'} ${p?.dead?'dead':''}`;
      if(p){
        const pct = Math.max(0, Math.floor((Math.max(0,p.hp) / maxHp(p))*100));
        slot.innerHTML = `<div class="slot-tags">${AFFINITIES[p.affinity]?.icon||''}</div><div class="party-portrait">${avatarHtml(p,'portrait-img','portrait')}</div><div class="party-name">${p.name}</div><div class="party-lvl">Lv ${p.level||1}</div><div class="party-class">${p.className} · ${p.affinity}</div><div class="party-item" title="${equippedLabel(p)}">${equippedLabel(p)}</div><div class="mini-hp"><span style="width:${pct}%"></span></div>`;
        slot.onclick=()=>game.openHeroSheet(i);
      } else slot.innerHTML = `<div class="party-portrait empty">＋</div><div class="party-name">Vacío</div><div class="party-lvl">—</div><div class="party-class">${i<3?'front':'back'}</div>`;
      el.appendChild(slot);
    }
  };

  UI.renderBattle = function(party,enemies,activeUid=null){
    const renderUnits = (container, units, enemy) => {
      container.innerHTML='';
      for(let i=0;i<6;i++){
        const u=units[i]; const div=document.createElement('div');
        if(!u){ div.className='unit dead'; div.innerHTML='<div class="avatar">·</div><div class="uname">—</div>'; container.appendChild(div); continue; }
        const pct = Math.max(0, Math.min(100, Math.floor((Math.max(0,u.hp)/game.computedStats(u).hp)*100)));
        const deadish = u.hp<=0 || u.dead;
        div.className = `unit ${enemy?'enemy enemy-facing':'hero-facing'} ${i<3?'front':'back'} ${deadish?'dead':''} ${u.uid===activeUid?'active':''} ${deadish && u.deathMode==='vanish' ? 'vanished' : ''}`;
        div.dataset.uid=u.uid;
        div.innerHTML = `<div class="unit-badge">${AFFINITIES[u.affinity]?.icon||''}</div><div class="avatar">${avatarHtml(u,'battle-sprite','battle')}</div><div class="uname">${u.name}</div><div class="uclass">${u.className||u.role} · Lv${u.level||1}</div><div class="hpbar"><div class="hpfill" style="width:${pct}%"></div></div>`;
        if(deadish && u.deathMode==='vanish'){
          const av=div.querySelector('.avatar');
          if(av) av.style.opacity='0.10';
        }
        container.appendChild(div);
      }
    };
    renderUnits(qs('#battle-party'), party, false);
    renderUnits(qs('#battle-enemies'), enemies, true);
  };

  UI.updateUnit = function(u){
    const el = document.querySelector(`[data-uid="${u.uid}"]`); if(!el) return;
    const pct = Math.max(0, Math.min(100, Math.floor((Math.max(0,u.hp)/game.computedStats(u).hp)*100)));
    const fill = el.querySelector('.hpfill'); if(fill) fill.style.width = pct+'%';
    if(u.hp<=0 || u.dead){
      el.classList.add('dead');
      const av = el.querySelector('.avatar');
      if(av){
        av.innerHTML = avatarHtml(u,'battle-sprite','battle');
        if(u.deathMode==='vanish') av.style.opacity='0.10';
      }
    }
  };
})();


// === v11 FINAL UI ghosts/vanish + stable sprite paths ===
(() => {
  function qs(s){return document.querySelector(s);}
  function deadish(u){return !!(u && (u.dead || u.hp<=0));}
  function pathFor(u,mode='portrait'){
    if(!u) return '';
    if(deadish(u)){
      if(u.deathMode==='vanish') return '';
      if(u.deathMode==='ghost') return mode==='portrait' ? (u.deathPortraitPath||u.portraitPath) : (u.deathSpritePath||u.fullSpritePath||u.battleSpritePath||u.spritePath);
    }
    if(mode==='battle') return u.battleSpritePath||u.fullSpritePath||u.spritePath||u.portraitPath||'';
    if(mode==='full') return u.fullSpritePath||u.spritePath||u.portraitPath||'';
    return u.portraitPath||u.fullSpritePath||u.spritePath||'';
  }
  function avatarHtml(u,cls='portrait-img',mode='portrait'){
    const p=pathFor(u,mode);
    if(p) return `<img class="${cls}" src="${p}" alt="${u?.name||'unit'}" onerror="this.style.display='none'">`;
    if(deadish(u) && u.deathMode==='vanish') return `<span class="letter-avatar">✖</span>`;
    const initials=(u?.name||'?').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
    return `<span class="letter-avatar">${initials}</span>`;
  }
  function equippedLabel(p){const it=p?.equipment?.item;return it?`${it.icon} ${it.name}`:'Sin objeto';}
  UI.renderParty=function(state){const el=qs('#party-list'); if(!el) return; el.innerHTML=''; for(let i=0;i<6;i++){const p=state.party[i]; const slot=document.createElement('div'); slot.className=`party-slot ${i<3?'front':'back'} ${p?.dead?'dead ghost-slot':''}`; if(p){const max=game.computedStats(p).hp; const pct=Math.max(0,Math.floor((Math.max(0,p.hp)/max)*100)); slot.innerHTML=`<div class="slot-tags">${AFFINITIES[p.affinity]?.icon||''}</div><div class="party-portrait">${avatarHtml(p,'portrait-img','portrait')}</div><div class="party-name">${p.name}</div><div class="party-lvl">Lv ${p.level||1}</div><div class="party-class">${p.dead?'Fantasma':p.className+' · '+p.affinity}</div><div class="party-item" title="${equippedLabel(p)}">${equippedLabel(p)}</div><div class="mini-hp"><span style="width:${pct}%"></span></div>`; slot.onclick=()=>game.openHeroSheet(i);} else slot.innerHTML=`<div class="party-portrait empty">＋</div><div class="party-name">Vacío</div><div class="party-lvl">—</div><div class="party-class">${i<3?'front':'back'}</div>`; el.appendChild(slot);}}
  UI.heroCard=function(hero,actionLabel='Elegir'){return `<div class="choice-card" data-id="${hero.id}"><div class="hero-title"><div class="hero-ico hero-sprite">${avatarHtml(hero,'choice-sprite','full')}</div><div><div class="hname">${hero.name}</div><div class="meta">Lv${hero.level||1} · ${hero.race} ${hero.className} · ${AFFINITIES[hero.affinity].icon} ${hero.affinity}</div></div></div><div class="stat-row"><span class="stat">HP ${hero.maxHp||hero.hp}</span><span class="stat">DMG ${hero.dmg}</span><span class="stat">ARM ${hero.arm}</span><span class="stat">SPD ${hero.spd}</span></div><div class="skill-box"><b>${SKILLS[hero.skill]?.name||'Golpe'}</b><span>${(SKILLS[hero.skill]||SKILLS.strike).name} (${(SKILLS[hero.skill]||SKILLS.strike).power||''})</span></div><p class="flavor">${hero.recruit||hero.passive||''}</p><button class="primary" style="width:100%">${actionLabel}</button></div>`;}
  UI.renderBattle=function(party,enemies,activeUid=null){function render(container,units,enemy){if(!container) return; container.innerHTML=''; for(let i=0;i<6;i++){const u=units[i]; const div=document.createElement('div'); if(!u){div.className='unit dead'; div.innerHTML='<div class="avatar">·</div><div class="uname">—</div>'; container.appendChild(div); continue;} const max=game.computedStats(u).hp; const pct=Math.max(0,Math.min(100,Math.floor(Math.max(0,u.hp)/max*100))); const dead=deadish(u); div.className=`unit ${enemy?'enemy enemy-facing':'hero-facing'} ${i<3?'front':'back'} ${dead?'dead':''} ${dead&&u.deathMode==='vanish'?'vanished':''} ${u.uid===activeUid?'active':''}`; div.dataset.uid=u.uid; div.innerHTML=`<div class="unit-badge">${AFFINITIES[u.affinity]?.icon||''}</div><div class="avatar">${avatarHtml(u,'battle-sprite','battle')}</div><div class="uname">${u.name}</div><div class="uclass">${dead&&u.deathMode==='ghost'?'Fantasma':(u.className||u.role)} · Lv${u.level||1}</div><div class="hpbar"><div class="hpfill" style="width:${pct}%"></div></div>`; container.appendChild(div);}}
    render(qs('#battle-party'),party,false); render(qs('#battle-enemies'),enemies,true);}
  UI.updateUnit=function(u){const el=document.querySelector(`[data-uid="${u.uid}"]`); if(!el) return; const max=game.computedStats(u).hp; const pct=Math.max(0,Math.min(100,Math.floor(Math.max(0,u.hp)/max*100))); const fill=el.querySelector('.hpfill'); if(fill) fill.style.width=pct+'%'; if(deadish(u)){el.classList.add('dead'); if(u.deathMode==='vanish') el.classList.add('vanished'); const av=el.querySelector('.avatar'); if(av) av.innerHTML=avatarHtml(u,'battle-sprite','battle');}}
})();
