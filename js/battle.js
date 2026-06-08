const Battle = (() => {
  async function run(encounter){
    const state = game.state;
    const party = state.party.filter(Boolean).map(p=>p);
    const enemies = encounter.enemies.map(e=>e);
    UI.showBattle(encounter.title, encounter.subtitle);
    normalizeUnits(party); normalizeUnits(enemies);
    UI.renderBattle(party,enemies);
    await UI.wait(650/UI.getSpeed());
    await applyStartSynergies(party,enemies);

    let round = 1;
    while(alive(party).length && alive(enemies).length && round <= 36){
      UI.setBattleStatus(`Ronda ${round}`);
      const order = [...alive(party),...alive(enemies)].sort((a,b)=>speedOf(b)-speedOf(a)+Math.random()-.5);
      for(const actor of order){
        if(actor.hp<=0) continue;
        const allies = actor.isEnemy ? enemies : party;
        const foes = actor.isEnemy ? party : enemies;
        if(!alive(foes).length) break;
        await turn(actor,allies,foes,party,enemies);
        tickStatus(actor);
        UI.updateUnit(actor);
        await UI.wait(360/UI.getSpeed());
      }
      await endRoundSynergies(party,enemies,round);
      round++;
    }

    if(alive(party).length && alive(enemies).length && round > 36){
      await UI.narrate('⏳ El combate se eterniza', 'La compañía no consigue cerrar la pelea a tiempo. El enemigo aguanta y la ventaja se pierde.');
    }

    const won = alive(party).length>0 && alive(enemies).length===0;
    await finish(party,enemies,won,encounter);
    await new Promise(resolve => {
      UI.showBattleContinue(() => { UI.closeBattle(); resolve(); });
    });
    return won;
  }

  function normalizeUnits(units){
    units.forEach((u,i)=>{
      // v5: absolutely no combat temp state leaks between fights.
      u.temp = { turns:0, shield:0, atk:0, arm:0, spd:0, dragon:0 };
      u.status = {};
      u.fellThisBattle = false;
      u.lostEquipment = [];
      u.position = i<3?'front':'back';
      u.preventedDeath = false;
      u.itemUsed = {};
      u.lastTargetUid = null;
      u.sameTargetCount = 0;
    });
  }

  async function applyStartSynergies(party,enemies){
    const t = game.getAffinityTiers();
    if(t.Tierra){
      party.slice(0,3).filter(Boolean).forEach(p=>{ p.temp.shield += 10*t.Tierra; p.temp.arm += 2*t.Tierra; UI.float(p.uid,10*t.Tierra,'block','ARM'); });
      await UI.narrate(`⛰️ Tierra ${tier(t.Tierra)}`, `La primera línea hunde los pies en el suelo. La compañía no avanza: se planta.`);
    }
    if(t.Metal){
      party.forEach(p=>{ p.temp.shield += 6*t.Metal; });
      await UI.narrate(`⚙️ Metal ${tier(t.Metal)}`, `Las hebillas, placas y runas vibran juntas. Algo invisible encaja en su sitio.`);
    }
    if(t.Luz>=2){
      party.forEach(p=>{ p.temp.shield += 8; });
      await UI.narrate(`✨ Luz ${tier(t.Luz)}`, `Una oración breve cruza la sala. Nadie sabe quién la dijo.`);
    }
    if(t.Rayo>=3){
      await UI.narrate(`⚡ Rayo ${tier(t.Rayo)}`, `El techo se ilumina de azul. La tormenta ha encontrado una puerta.`);
      for(const e of alive(enemies)) await rawDamage(party[0],e,10+t.Rayo*7,'Rayo','bolt',true);
    }

    for(const p of party.filter(x=>x && x.hp>0 && !x.dead)){
      const it = equipped(p), ef = effect(p);
      if(ef.startShield){ p.temp.shield += ef.startShield; UI.float(p.uid, ef.startShield, 'block', 'ESC'); }
      if(ef.teamBuff && !p.itemUsed.teamBuff){
        p.itemUsed.teamBuff = true;
        party.filter(a=>a.hp>0 && !a.dead).forEach(a=>{ a.temp.atk += Math.ceil(ef.teamBuff/2); a.temp.spd += 1; UI.float(a.uid,0,'buff','VALOR'); });
        await UI.narrate(`${it.icon} ${it.name}`, `${p.name} marca el ritmo. La compañía recuerda por qué sigue caminando.`);
      }
    }
    UI.renderBattle(party,enemies);
  }

  async function endRoundSynergies(party,enemies,round){
    const t = game.getAffinityTiers();
    if(t.Agua>=2){
      const wounded = weakestAlly(party);
      if(wounded && wounded.hp>0 && wounded.hp < stats(wounded).hp){
        const heal = 4 + t.Agua*3;
        wounded.hp = Math.min(stats(wounded).hp,wounded.hp+heal);
        UI.float(wounded.uid,heal,'heal'); UI.updateUnit(wounded);
        if(round===1 || Math.random()<.25) await UI.narrate(`💧 Agua ${tier(t.Agua)}`, `Una marea mínima recorre las botas. Las heridas más tercas ceden un poco.`);
      }
    }
    if(t.Natura>=2 && round%3===0){
      const wounded = weakestAlly(party);
      if(wounded && wounded.hp>0){
        const heal = 6 + t.Natura*2;
        wounded.hp = Math.min(stats(wounded).hp,wounded.hp+heal);
        UI.float(wounded.uid,heal,'heal'); UI.updateUnit(wounded);
      }
    }

    for(const p of party.filter(x=>x && x.hp>0 && !x.dead)){
      const it = equipped(p), ef = effect(p);
      if(ef.regen){
        const heal = Math.max(1, Math.floor(stats(p).hp * ef.regen));
        p.hp = Math.min(stats(p).hp, p.hp + heal);
        UI.float(p.uid, heal, 'heal', 'REGEN'); UI.updateUnit(p);
      }
      if(ef.autoHeal && !p.itemUsed.autoHeal){
        const wounded = weakestAlly(party);
        if(wounded && wounded.hp>0 && wounded.hp/stats(wounded).hp < .42){
          p.itemUsed.autoHeal = true;
          const heal = Math.max(8, Math.floor(stats(wounded).hp * ef.autoHeal));
          wounded.hp = Math.min(stats(wounded).hp, wounded.hp + heal);
          UI.float(wounded.uid, heal, 'heal'); UI.updateUnit(wounded);
          await UI.narrate(`${it.icon} ${it.name}`, `${it.name} se calienta contra el pecho de ${p.name}. La luz encuentra al más herido.`);
        }
      }
    }
  }

  async function turn(actor,allies,foes,party,enemies){
    actor.temp.turns++;
    const action = chooseAction(actor,allies,foes,party,enemies);
    if(!action) return;
    const sk = {...(SKILLS[action.skill] || SKILLS.strike), id:action.skill};
    const target = action.target;

    UI.renderBattle(party,enemies,actor.uid);
    if(shouldNarrateSkill(actor, sk, target)){
      await UI.narrate(sk.title || sk.name, template(sk.text||'', actor, target));
    }

    if(target && sk.kind!=='buff') await UI.projectile(actor.uid,target.uid,sk.affinity || actor.affinity,sk.visual||'orb');

    switch(sk.kind){
      case 'heal': await doHeal(actor,target,sk); break;
      case 'revive': await doRevive(actor,allies,sk); break;
      case 'guard': await doGuard(actor,sk); break;
      case 'guardAlly': await doGuardAlly(actor,allies,sk); break;
      case 'buff': await doBuff(actor,allies,sk); break;
      case 'aoe':
        for(const f of [...alive(foes)]) await doDamage(actor,f,sk,.78,party,enemies);
        break;
      case 'execute': await doExecute(actor,target,sk,party,enemies); break;
      case 'poison': await doDamage(actor,target,sk,.8,party,enemies); if(target.hp>0){ target.status.poison=3; UI.float(target.uid,0,'buff','☠'); await maybeNarrate(actor,`☠️ Veneno`,`${target.name} respira mal. Cada segundo pesa más.`); } break;
      case 'slow': await doDamage(actor,target,sk,.7,party,enemies); if(target.hp>0){ target.temp.spd -= 3; UI.float(target.uid,0,'block','SLOW'); } break;
      case 'berserk': await doDamage(actor,target,sk,actor.hp/stats(actor).hp < .5 ? 1.4 : 1,party,enemies); break;
      default: await doDamage(actor,target,sk,1,party,enemies); break;
    }
    UI.renderBattle(party,enemies,actor.uid);
  }




  // v14.4 movePower: player offensive skills can be upgraded to Pokémon-like power tiers.
  // Tier I / II / III = 45 / 70 / 120. Enemies keep their original skill powers.
  function isOffensiveSkill(sk){
    return ['damage','aoe','execute','poison','slow','berserk'].includes(sk?.kind);
  }
  function movePower(actor, sk){
    if(!sk) return 0;
    if(actor?.isEnemy || !isOffensiveSkill(sk)) return sk.power || 0;
    // Only the hero's own main skill / mastery is upgraded. Basic fallback attacks stay light.
    if(sk.id !== actor.skill && sk.id !== actor.mastery) return sk.power || 0;
    const lvl = Math.max(1, Math.min(3, actor.skillPowerLevel || 1));
    return [0,45,70,120][lvl] || (sk.power || 0);
  }

  function shouldNarrateSkill(actor, sk, target){
    if(!sk || !sk.special) return false;
    // Normal attacks and routine skills stay visual. Narrator only speaks for big D&D moments.
    if(actor.boss) return ['aoe','execute','revive','berserk'].includes(sk.kind) || actor.temp.turns===1;
    if(actor.isEnemy) return false;
    if(['revive','aoe','execute'].includes(sk.kind)) return true;
    if(sk.name && /Apoka|Apocalipsis|Resurrección/i.test(sk.name)) return true;
    if(sk.kind==='heal' && target && target.hp / stats(target).hp < .32) return true;
    return false;
  }

  function chooseAction(actor,allies,foes,party,enemies){
    const livingFoes = alive(foes);
    if(!livingFoes.length) return null;

    const skill = actor.skill || 'strike';
    const mastery = actor.mastery;
    const main = SKILLS[skill] || SKILLS.strike;
    const wounded = weakestAlly(allies);
    const dead = allies.find(a=>a.hp<=0 && !a.dead && !a.isEnemy);
    const offensiveKinds = new Set(['damage','aoe','execute','poison','slow','berserk']);
    const basic = actor.role===ROLE.ARCHER ? 'arrow' : 'strike';
    const foeTarget = () => pickTarget(actor,livingFoes);

    // AI specials only fire if they are offensive / foe-facing.
    if(actor.ai==='venom' && actor.temp.turns%3===0) return {skill:'poison', target:foeTarget()};
    if(actor.ai==='treant' && actor.temp.turns%3===1) return {skill:'roots', target:foeTarget()};
    if(actor.ai==='caster' && actor.temp.turns%3===0 && offensiveKinds.has(main.kind)) return {skill:skill, target:foeTarget()};

    // Healers can only heal their own side. If no ally needs healing, they attack.
    if(actor.role===ROLE.HEALER){
      if(dead && mastery==='resurrection' && actor.temp.turns>=4) return {skill:'resurrection', target:dead};
      if(wounded && wounded.hp/stats(wounded).hp < .58){
        if(main.kind==='heal') return {skill:skill, target:wounded};
        return {skill:'heal', target:wounded};
      }
      return {skill:basic, target:foeTarget()};
    }

    // Support buffs are allowed; guard/guardAlly is no longer chosen as an active "wasted" turn.
    if(actor.role===ROLE.SUPPORT && actor.temp.turns%3===1 && !actor.isEnemy && main.kind==='buff') return {skill:skill, target:actor};

    // Tank guard removed: tanks keep their fantasy through stats and offensive shield skills.
    if(mastery && actor.temp.turns>=5 && Math.random()<.42){
      const ms = SKILLS[mastery];
      if(ms?.kind==='heal' && wounded && wounded.hp/stats(wounded).hp < .65) return {skill:mastery, target:wounded};
      if(offensiveKinds.has(ms?.kind)) return {skill:mastery, target:foeTarget()};
    }

    if(actor.temp.turns%3===0 || (actor.boss && actor.temp.turns%2===0)){
      if(main.kind==='heal' || main.kind==='revive') return {skill:basic, target:foeTarget()};
      if(main.kind==='buff') return actor.role===ROLE.SUPPORT ? {skill, target:actor} : {skill:basic, target:foeTarget()};
      if(main.kind==='guard' || main.kind==='guardAlly') return {skill:basic, target:foeTarget()};
      return {skill, target:foeTarget()};
    }

    return {skill:basic, target:foeTarget()};
  }

  function pickTarget(actor,foes){
    if(!foes.length) return null;
    const front = foes.filter((f,i)=>i<3 && f.hp>0);
    const back = foes.filter((f,i)=>i>=3 && f.hp>0);
    const healers = foes.filter(f=>f.role===ROLE.HEALER && f.hp>0);
    const mages = foes.filter(f=>[ROLE.MAGE,ROLE.HEALER,ROLE.SUPPORT].includes(f.role) && f.hp>0);
    const wounded = foes.filter(f=>f.hp/stats(f).hp < .35);

    if(actor.ai==='pack' || actor.ai==='charge') {
      if(wounded.length) return lowestHp(wounded);
    }
    if(actor.ai==='healer' && mages.length) {
      return lowestHp(mages);
    }
    if(actor.role===ROLE.ASSASSIN || actor.className==='Ladrón'){
      if(healers.length) return lowestHp(healers);
      if(mages.length) return lowestHp(mages);
      if(wounded.length) return lowestHp(wounded);
      if(back.length) return lowestHp(back);
    }
    if(actor.role===ROLE.ARCHER){
      if(wounded.length) return lowestHp(wounded);
      if(healers.length) return lowestHp(healers);
      if(back.length && Math.random()<.55) return lowestHp(back);
    }
    if(actor.role===ROLE.MAGE){
      const dangerous = foes.filter(f=>[ROLE.MAGE,ROLE.ASSASSIN,ROLE.HEALER].includes(f.role));
      if(dangerous.length && Math.random()<.45) return lowestHp(dangerous);
    }
    return lowestHp(front.length?front:foes);
  }

  async function doDamage(actor,target,sk,mult,party,enemies){
    if(!target || target.hp<=0) return 0;
    const aItem = equipped(actor), aEff = effect(actor);
    const tItem = equipped(target), tEff = effect(target);
    if(tEff.evade && Math.random() < tEff.evade){
      UI.float(target.uid,0,'buff','ESQUIVA');
      if(!target.isEnemy) await UI.narrate(`${tItem.icon} ${tItem.name}`, `${target.name} se convierte en una mala idea y el golpe pasa de largo.`);
      return 0;
    }
    let dmg = Math.max(1, Math.round((stats(actor).dmg + movePower(actor, sk) + actor.level*1.15 - stats(target).arm*.72) * mult));
    if(aEff.damageBoost) dmg = Math.round(dmg * (1 + aEff.damageBoost));
    if(aEff.skillBoost && sk.special) dmg = Math.round(dmg * (1 + aEff.skillBoost));
    if(aEff.executeAssist && target.hp/stats(target).hp < .45) dmg = Math.round(dmg * (1 + aEff.executeAssist));
    if(aEff.duelist && actor.lastTargetUid === target.uid){ actor.sameTargetCount = (actor.sameTargetCount||0)+1; dmg = Math.round(dmg * (1 + Math.min(.45, aEff.duelist * actor.sameTargetCount))); }
    else { actor.lastTargetUid = target.uid; actor.sameTargetCount = 0; }
    if(actor.isEnemy) dmg = Math.round(dmg * game.enemyScale());
    dmg = applyAffinityDamage(actor,target,dmg,sk);

    const extraCrit = aEff.critWounded && target.hp/stats(target).hp < .5 ? aEff.critWounded : 0;
    if(Math.random()<critChance(actor,target)+extraCrit){
      dmg = Math.round(dmg*1.55); UI.float(target.uid,0,'buff','CRIT');
      if(!actor.isEnemy && actor.affinity==='Fuego' && game.getAffinityTiers().Fuego>=2){
        await maybeNarrate(actor,`🔥 Fuego ${tier(game.getAffinityTiers().Fuego)}`,`${actor.name} no golpea: prende. La chispa salta a otro enemigo.`);
      }
    }

    if(tEff.damageReduction) dmg = Math.max(1, Math.round(dmg * (1 - tEff.damageReduction)));
    if(tEff.firstBlock && !target.itemUsed.firstBlock){
      target.itemUsed.firstBlock = true;
      const cut = Math.ceil(dmg * tEff.firstBlock);
      dmg -= cut; UI.float(target.uid,cut,'block','ESCUDO');
    }

    if(target.temp.shield>0){
      const block = Math.min(target.temp.shield, Math.ceil(dmg*.7));
      target.temp.shield -= block; dmg -= block;
      if(block>0) UI.float(target.uid,block,'block','BLOCK');
    }

    target.hp = Math.max(0,target.hp-dmg);
    UI.float(target.uid,dmg,'damage');
    UI.updateUnit(target);
    await UI.wait(820/UI.getSpeed());

    if(!actor.isEnemy) await afterPlayerDamage(actor,target,dmg,party,enemies);
    if(aEff.selfCost && actor.hp>0){
      const cost=Math.max(1,Math.floor(stats(actor).hp*aEff.selfCost));
      actor.hp=Math.max(1,actor.hp-cost); UI.float(actor.uid,cost,'damage','COSTE'); UI.updateUnit(actor);
    }
    if(target.hp<=0) await handleKO(target,actor,party,enemies);
    return dmg;
  }

  function applyAffinityDamage(actor,target,dmg,sk){
    if(actor.isEnemy) return dmg;
    const t = game.getAffinityTiers();
    if(actor.affinity==='Fuego' && t.Fuego) dmg = Math.round(dmg*(1+[0,.10,.18,.30][t.Fuego]));
    if(actor.affinity==='Dragon' && actor.temp.dragon) dmg += actor.temp.dragon*3;
    if(actor.affinity==='Rayo' && t.Rayo>=2 && actor.temp.turns===1) dmg = Math.round(dmg*1.25);
    return dmg;
  }

  async function afterPlayerDamage(actor,target,dmg,party,enemies){
    const t = game.getAffinityTiers();
    const it = equipped(actor), ef = effect(actor);
    if(ef.lifesteal && dmg>0 && actor.hp>0){
      const heal = Math.max(1, Math.floor(dmg*ef.lifesteal));
      actor.hp = Math.min(stats(actor).hp, actor.hp+heal); UI.float(actor.uid,heal,'heal','ROBO'); UI.updateUnit(actor);
      if(Math.random()<.28) await UI.narrate(`${it.icon} ${it.name}`, `${it.name} bebe del golpe. ${actor.name} recupera el aliento.`);
    }
    if(ef.hitHealFlat && actor.hp>0){
      actor.hp = Math.min(stats(actor).hp, actor.hp+ef.hitHealFlat); UI.float(actor.uid,ef.hitHealFlat,'heal'); UI.updateUnit(actor);
    }
    if(ef.poisonOnHit && Math.random()<ef.poisonOnHit && target.hp>0){ target.status.poison = Math.max(target.status.poison||0,2); UI.float(target.uid,0,'buff','☠'); }
    if(ef.extraHit && target.hp>0 && Math.random()<ef.extraHit){
      await UI.narrate(`${it.icon} ${it.name}`, `${actor.name} golpea una vez. ${it.name} decide que una no basta.`);
      const extra=Math.max(1,Math.ceil(dmg*.38)); target.hp=Math.max(0,target.hp-extra); UI.float(target.uid,extra,'damage','⚡'); UI.updateUnit(target); await UI.wait(580/UI.getSpeed());
    }
    if(t.Rayo && Math.random() < [0,.15,.28,.42][t.Rayo] && target.hp>0){
      await UI.narrate(`⚡ Rayo ${tier(t.Rayo)}`, `${actor.name} golpea una vez. La tormenta decide repetir.`);
      target.hp = Math.max(0,target.hp-Math.ceil(dmg*.45));
      UI.float(target.uid,Math.ceil(dmg*.45),'damage'); UI.updateUnit(target);
      await UI.wait(620/UI.getSpeed());
    }
    if(t.Agua && actor.hp>0){
      const heal = Math.max(1,Math.floor(dmg*[0,.04,.07,.11][t.Agua]));
      if(heal>0){ actor.hp = Math.min(stats(actor).hp,actor.hp+heal); UI.float(actor.uid,heal,'heal'); UI.updateUnit(actor); }
    }
    if(t.Natura && Math.random()<[0,.18,.30,.45][t.Natura] && target.hp>0){ target.status.poison = Math.max(target.status.poison||0,2); UI.float(target.uid,0,'buff','☠'); }
    if(t.Sombra && target.hp>0 && target.hp/stats(target).hp < [0,.12,.22,.32][t.Sombra]){
      await UI.narrate(`🌑 Sombra ${tier(t.Sombra)}`, `${target.name} intenta retirarse de la oscuridad. La oscuridad no lo permite.`);
      target.hp=0; UI.float(target.uid,0,'damage','EXEC'); UI.updateUnit(target);
    }
  }

  async function doExecute(actor,target,sk,party,enemies){
    if(!target) return;
    const threshold = actor.isEnemy ? .18 : .28 + (game.getAffinityTiers().Sombra||0)*.04;
    if(target.hp/stats(target).hp <= threshold){
      target.hp=0; UI.float(target.uid,0,'damage','EXEC'); UI.updateUnit(target); await handleKO(target,actor,party,enemies);
    } else await doDamage(actor,target,sk,.92,party,enemies);
  }

  async function doHeal(actor,target,sk){
    if(!target || target.hp<=0) return;
    if(!!target.isEnemy !== !!actor.isEnemy) return;
    const t = actor.isEnemy ? 0 : (game.getAffinityTiers().Luz||0);
    let amount = Math.round(sk.power + stats(actor).dmg*.55 + t*6);
    const ef = effect(actor); if(ef.healingAmp) amount = Math.round(amount * (1 + ef.healingAmp));
    target.hp = Math.min(stats(target).hp,target.hp+amount);
    UI.float(target.uid,amount,'heal'); UI.updateUnit(target);
    await UI.wait(680/UI.getSpeed());
  }

  async function doRevive(actor,allies,sk){
    const target = allies.find(a=>a.hp<=0 && !a.dead && !a.isEnemy);
    if(!target){ const w=weakestAlly(allies); if(w) await doHeal(actor,w,SKILLS.heal); return; }
    target.hp = Math.max(1,Math.round(stats(target).hp*sk.power));
    target.wounded=false;
    UI.float(target.uid,target.hp,'heal','REVIVE'); UI.updateUnit(target);
    await UI.wait(780/UI.getSpeed());
  }

  async function doGuard(actor,sk){
    actor.temp.shield += sk.power + Math.floor(stats(actor).arm*.8);
    UI.float(actor.uid,actor.temp.shield,'block','GUARD'); UI.updateUnit(actor);
    await UI.wait(580/UI.getSpeed());
  }

  async function doGuardAlly(actor,allies,sk){
    const target = weakestAlly(allies) || actor;
    target.temp.shield += sk.power + Math.floor(stats(actor).arm*.6);
    UI.float(target.uid,sk.power,'block','ARM'); UI.updateUnit(target);
    await UI.wait(580/UI.getSpeed());
  }

  async function doBuff(actor,allies,sk){
    allies.filter(a=>a.hp>0).forEach(a=>{ a.temp.atk += sk.power; a.temp.spd += 1; UI.float(a.uid,0,'buff','BUFF'); });
    await UI.wait(620/UI.getSpeed());
  }

  async function handleKO(target,killer,party,enemies){
    if(target.hp>0) return;
    const t = game.getAffinityTiers();
    const it = equipped(target), ef = effect(target);
    if(!target.isEnemy && ef.lastStand && !target.itemUsed.lastStand){
      target.itemUsed.lastStand = true;
      target.hp = 1;
      UI.updateUnit(target);
      await UI.narrate(`${it.icon} ${it.name}`, `El golpe debía matar a ${target.name}. ${it.name} se quiebra y la muerte falla por un punto.`);
      if(ef.breakOnUse) target.equipment.item = null;
      return;
    }
    if(!target.isEnemy && t.Luz>=3 && !game.state._lightDeathPrevented){
      game.state._lightDeathPrevented = true;
      target.hp = Math.max(1,Math.floor(stats(target).hp*.25));
      UI.updateUnit(target);
      await UI.narrate(`✨ Luz ${tier(t.Luz)}`, `${target.name} cae. Una mano que nadie ve lo sujeta del cuello de la muerte.`);
      return;
    }
    if(target.isEnemy && !killer.isEnemy && killer.affinity==='Dragon'){
      killer.temp.dragon = (killer.temp.dragon||0)+1;
      await maybeNarrate(killer,`🐉 Dragón`,`${killer.name} no celebra la muerte. La respira.`);
    }
    if(!target.isEnemy){
      target.fellThisBattle = true;
      await UI.narrate(`☠️ ${target.name} cae`, target.death || `${target.name} cae al suelo.`);
    } else if(target.boss){
      await UI.narrate(`💀 ${target.name}`, `${target.name} se desploma. La sala tarda en aceptar el silencio.`);
    }
  }

  function tickStatus(actor){
    if(actor.hp<=0) return;
    if(actor.status?.poison){
      const dmg=Math.max(2,Math.floor(stats(actor).hp*.05));
      actor.hp=Math.max(0,actor.hp-dmg); actor.status.poison--;
      UI.float(actor.uid,dmg,'damage','☠'); UI.updateUnit(actor);
      if(actor.status.poison<=0) delete actor.status.poison;
    }
  }

  async function finish(party,enemies,won,encounter){
    if(won){
      UI.setBattleStatus('Victoria. La compañía respira.');
      party.filter(p=>p.hp>0).forEach(p=>UI.float(p.uid,0,'buff',`+${encounter.levelReward||1} NIV`));
    } else UI.setBattleStatus('Derrota. El camino se queda con sus nombres.');

    for(const p of party){
      if(p.hp<=0 || p.fellThisBattle){
        p.dead = true;
        p.wounded = false;
        p.hp = 0;
        if(game.state.mode===MODES.ARGENTUM){
          p.lostEquipment = Object.values(p.equipment||{}).filter(Boolean);
          p.equipment={item:null};
        }
        UI.updateUnit(p);
      }
    }
    await UI.wait(650/UI.getSpeed());
  }

  function stats(u){ return game.computedStats(u); }
  function alive(units){ return units.filter(u=>u && u.hp>0 && !u.dead); }
  function speedOf(u){ return stats(u).spd + (u.temp?.spd||0); }
  function weakestAlly(units){ return alive(units).sort((a,b)=>(a.hp/stats(a).hp)-(b.hp/stats(b).hp))[0]; }
  function lowestHp(units){ return units.sort((a,b)=>a.hp-b.hp)[0]; }
  function critChance(a,d){ return clamp((stats(a).spd-stats(d).spd)*.018 + .06, .04, .22); }
  function tier(n){ return ['','I','II','III'][n]||n; }
  function template(txt,a,t){ return txt.replaceAll('{actor}',a?.name||'Alguien').replaceAll('{target}',t?.name||'alguien'); }
  async function maybeNarrate(actor,title,body){ if(Math.random()<.65 || title.includes('III')) await UI.narrate(title,body); }

  async function rawDamage(actor,target,dmg,aff,visual,narrated=false){
    await UI.projectile(actor.uid,target.uid,aff,visual);
    target.hp=Math.max(0,target.hp-dmg); UI.float(target.uid,dmg,'damage'); UI.updateUnit(target); await UI.wait(520/UI.getSpeed());
  }

  function equipped(u){ return u?.equipment?.item || null; }
  function effect(u){ return equipped(u)?.effect || {}; }

  return {run};
})();
