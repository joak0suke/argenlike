const MODES = {
  ADVENTURE: 'adventure',
  ARGENTUM: 'argentum',
};

const MODE_LABEL = {
  adventure: 'Modo Aventura',
  argentum: 'Ley de Argentum',
};

const AFFINITIES = {
  Rayo:    { icon:'⚡', color:'#7bd7ff', t1:'15% de segundo golpe', t2:'primer ataque cargado', t3:'tormenta inicial' },
  Fuego:   { icon:'🔥', color:'#ff7a45', t1:'+10% daño', t2:'explosión al criticar', t3:'Apoka menor inicial' },
  Hielo:   { icon:'❄️', color:'#aee8ff', t1:'ralentiza', t2:'congela a veces', t3:'prisión helada' },
  Aire:    { icon:'🌪️', color:'#9bd7ff', t1:'más velocidad y remates', t2:'la backline actúa antes', t3:'vendaval inicial' },
  Sombra:  { icon:'🌑', color:'#b189ff', t1:'ejecuta <12%', t2:'asesinos buscan backline', t3:'muerte alimenta la party' },
  Luz:     { icon:'✨', color:'#fff089', t1:'+curación', t2:'escudo inicial', t3:'evita una muerte' },
  Natura:  { icon:'🌿', color:'#83dc83', t1:'veneno', t2:'regenera', t3:'raíces grupales' },
  Tierra:  { icon:'⛰️', color:'#d0aa6b', t1:'+armadura front', t2:'bloqueo al inicio', t3:'muralla viva' },
  Agua:    { icon:'💧', color:'#6ab9ff', t1:'cura al golpear', t2:'cura al más herido', t3:'marea sanadora' },
  Arcano:  { icon:'🔮', color:'#d79cff', t1:'eco mágico', t2:'skills cargan antes', t3:'doble eco' },
  Dragon:  { icon:'🐉', color:'#8fa2ff', t1:'escala al matar', t2:'furia al 50%', t3:'sangre antigua' },
  Metal:   { icon:'⚙️', color:'#c2cbd1', t1:'reduce daño', t2:'armadura rúnica', t3:'el primer muerto no cae' },
  Veneno:  { icon:'☠️', color:'#a7e06a', t1:'dotea', t2:'cura menos al enemigo', t3:'plaga' },
};

const ROLE = {
  TANK:'Tanque', FIGHTER:'Luchador', ARCHER:'Arquero', MAGE:'Mago', HEALER:'Sanador', SUPPORT:'Soporte', ASSASSIN:'Asesino', UTILITY:'Utilidad'
};

const NODE_TYPES = {
  START:'start', BATTLE:'battle', RECRUIT:'recruit', ITEM:'item', REST:'rest', EVENT:'event', ELITE:'elite', BOSS:'boss'
};

const NODE_META = {
  start:   { icon:'🏕️', label:'Inicio' },
  battle:  { icon:'⚔️', label:'Combate' },
  recruit: { icon:'🍺', label:'Recluta' },
  item:    { icon:'🎁', label:'Botín' },
  rest:    { icon:'🔥', label:'Descanso' },
  event:   { icon:'?', label:'Evento' },
  elite:   { icon:'👹', label:'Élite' },
  boss:    { icon:'💀', label:'Jefe' },
};

const CITIES = [
  { id:'nix', name:'Nix', subtitle:'tabernas húmedas, ratas grandes y magos pobres', level:1, pools:['nix','common'], boss:'sargento_rata' },
  { id:'ullathorpe', name:'Ullathorpe', subtitle:'bosques viejos, flechas limpias y lobos con hambre', level:6, pools:['ullathorpe','common'], boss:'ciervo_de_raiz' },
  { id:'banderbill', name:'Banderbill', subtitle:'murallas, mercenarios y duelos que nadie admite', level:13, pools:['banderbill','common'], boss:'capitan_corrupto' },
  { id:'lindos', name:'Lindos', subtitle:'ruinas élficas y escuelas que no figuran en mapas', level:21, pools:['lindos','rare'], boss:'archimaga_vidrio' },
  { id:'arghal', name:'Arghal', subtitle:'cementerios, pactos y puertas que respiran', level:30, pools:['arghal','rare'], boss:'lich_menor' },
  { id:'stronghold', name:'Stronghold', subtitle:'hierro, orcos, dragones y juramentos rotos', level:40, pools:['stronghold','rare'], boss:'rey_de_hierro' },
  { id:'caos', name:'Dungeon del Caos', subtitle:'sin ciudad, sin taberna, sin excusas', level:52, pools:['legendary','rare'], boss:'avatar_caos', final:true },
];

const SKILLS = {
  strike: { name:'Golpe', kind:'damage', power:7, visual:'slash', special:false },
  shieldWall: { name:'Muro Vivo', kind:'guard', power:16, visual:'block', special:true, title:'Muro Vivo', text:'{actor} clava los pies. Durante un segundo, la sala parece empujar contra una muralla.' },
  thunderHammer: { name:'Martillazo Relámpago', kind:'damage', power:18, visual:'bolt', special:true, affinity:'Rayo', title:'Martillazo Relámpago', text:'{actor} alza el martillo. El metal no brilla: amenaza.' },
  fireball: { name:'Bola de Fuego', kind:'damage', power:18, visual:'fire', special:true, affinity:'Fuego', title:'Bola de Fuego', text:'{actor} dibuja un círculo en el aire. La llama cruza la sala como una orden.' },
  apoca: { name:'Apocalipsis', kind:'aoe', power:31, visual:'arcane', special:true, affinity:'Arcano', title:'APOCALIPSIS', text:'{actor} pronuncia una palabra que nadie debería recordar. El techo responde.' },
  apokaNuclear: { name:'Apoka Nuclear', kind:'aoe', power:45, visual:'fire', special:true, affinity:'Fuego', title:'APOKA NUCLEAR', text:'{actor} sonríe con miedo. El suelo se vuelve blanco. Luego, silencio.' },
  heal: { name:'Curar Heridas', kind:'heal', power:24, visual:'heal', special:true, affinity:'Luz', title:'Curar Heridas', text:'{actor} no grita. Reza. La sangre de {target} obedece.' },
  resurrection: { name:'Resurrección', kind:'revive', power:.45, visual:'heal', special:true, affinity:'Luz', title:'RESURRECCIÓN', text:'{actor} rompe un sello de plata. La muerte retrocede un paso.' },
  arrow: { name:'Disparo Certero', kind:'damage', power:13, visual:'arrow', special:false },
  arrowRain: { name:'Lluvia de Flechas', kind:'aoe', power:20, visual:'arrow', special:true, affinity:'Aire', title:'Lluvia de Flechas', text:'{actor} mira hacia arriba. Las flechas caen como lluvia mala.' },
  shadowStep: { name:'Paso Umbrío', kind:'damage', power:22, visual:'shadow', special:true, affinity:'Sombra', title:'Paso Umbrío', text:'{actor} deja de estar donde estaba. El enemigo descubre el error demasiado tarde.' },
  execute: { name:'Ejecución', kind:'execute', power:28, visual:'shadow', special:true, affinity:'Sombra', title:'Ejecución', text:'{actor} espera al latido correcto. Solo necesita uno.' },
  bardSong: { name:'Canción de Valor', kind:'buff', power:6, visual:'song', special:true, affinity:'Arcano', title:'Canción de Valor', text:'{actor} toca tres notas. Nadie entiende la melodía, pero todos aprietan los dientes.' },
  poison: { name:'Veneno Mortal', kind:'poison', power:13, visual:'poison', special:true, affinity:'Veneno', title:'Veneno Mortal', text:'{actor} abre un frasco mínimo. La sala huele a final triste.' },
  roots: { name:'Raíces', kind:'slow', power:13, visual:'nature', special:true, affinity:'Natura', title:'Raíces', text:'{actor} susurra al suelo. Algo responde desde abajo.' },
  repair: { name:'Reparación Rúnica', kind:'guardAlly', power:14, visual:'metal', special:true, affinity:'Metal', title:'Reparación Rúnica', text:'{actor} golpea una abolladura. La armadura recuerda su forma.' },
  dragonBlood: { name:'Sangre Antigua', kind:'berserk', power:22, visual:'dragon', special:true, affinity:'Dragon', title:'Sangre Antigua', text:'{actor} respira hondo. Lo que contesta no parece humano.' },
  iceShard: { name:'Fragmento de Hielo', kind:'damage', power:17, visual:'ice', special:true, affinity:'Hielo', title:'Fragmento de Hielo', text:'{actor} cierra la mano. El frío se convierte en cuchillo.' },
  holyStrike: { name:'Golpe Sagrado', kind:'damage', power:18, visual:'light', special:true, affinity:'Luz', title:'Golpe Sagrado', text:'{actor} carga con luz en el filo. La sombra retrocede antes del golpe.' },
  dirtyHit: { name:'Golpe Sucio', kind:'damage', power:16, visual:'slash', special:true, affinity:'Sombra', title:'Golpe Sucio', text:'{actor} no gana limpio. Gana.' },
};

const HEROES = [
  {id:'mjolinir', name:'Terraske', title:'Martillo del Trueno', icon:'🧔‍♂️', race:'Enano', className:'Guerrero', role:ROLE.TANK, affinity:'Rayo', tags:['banderbill','rare'], hp:82,dmg:13,arm:11,spd:4, skill:'thunderHammer', passive:'Bloquea golpes y carga rayos.', recruit:'“Si el cielo no baja, lo bajo yo.”', death:'Terraske suelta el martillo. Aún chispea en el suelo.'},
  {id:'durgan', name:'Durgan', title:'Rompescudos', icon:'🛡️', race:'Enano', className:'Guerrero', role:ROLE.TANK, affinity:'Tierra', tags:['common','banderbill'], hp:88,dmg:11,arm:13,spd:3, skill:'shieldWall', passive:'La primera línea aguanta más.', recruit:'“No prometo vivir. Prometo caer tarde.”', death:'Durgan cae de rodillas. La muralla pierde una piedra.'},
  {id:'tharok', name:'Tharok', title:'Sangreorco', icon:'🪓', race:'Orco', className:'Guerrero', role:ROLE.FIGHTER, affinity:'Fuego', tags:['stronghold','rare'], hp:78,dmg:17,arm:7,spd:5, skill:'dragonBlood', passive:'Pega más cuando está herido.', recruit:'“¿Hay pelea? Entonces hay contrato.”', death:'Tharok ríe sangre antes de tocar el suelo.'},
  {id:'aldren', name:'Aeliat', title:'Guardia Viejo', icon:'⚔️', race:'Humano', className:'Paladín', role:ROLE.TANK, affinity:'Luz', tags:['banderbill','common'], hp:76,dmg:12,arm:10,spd:4, skill:'holyStrike', passive:'Protege al aliado más débil.', recruit:'“La ley no basta. Hace falta acero.”', death:'Aeliat mira el emblema de Banderbill una última vez.'},
  {id:'selene', name:'Selene', title:'de la Llama Azul', icon:'🧙‍♀️', race:'Elfa', className:'Mago', role:ROLE.MAGE, affinity:'Fuego', tags:['lindos','rare'], hp:44,dmg:22,arm:2,spd:7, skill:'fireball', mastery:'apokaNuclear', passive:'Sus críticos salpican fuego.', recruit:'“No soy peligrosa. Soy precisa.”', death:'La llama azul se apaga sin humo.'},
  {id:'lyria', name:'Lyria', title:'Cenizal', icon:'🧙', race:'Humana', className:'Mago', role:ROLE.MAGE, affinity:'Arcano', tags:['nix','common','lindos'], hp:42,dmg:21,arm:2,spd:6, skill:'apoca', passive:'Eco arcano en skills.', recruit:'“Aprendí magia en libros prohibidos y tabernas peores.”', death:'Lyria intenta terminar el conjuro. No llega a la última sílaba.'},
  {id:'nyxara', name:'Nyxara', title:'Mano Helada', icon:'🧝‍♀️', race:'Drow', className:'Mago', role:ROLE.MAGE, affinity:'Hielo', tags:['arghal','rare'], hp:46,dmg:20,arm:3,spd:6, skill:'iceShard', passive:'Puede ralentizar enemigos.', recruit:'“No confundas calma con bondad.”', death:'El hielo de Nyxara queda intacto. Ella no.'},
  {id:'kael', name:'Kael', title:'Tresflechas', icon:'🏹', race:'Elfo', className:'Cazador', role:ROLE.ARCHER, affinity:'Aire', tags:['ullathorpe','common'], hp:54,dmg:16,arm:4,spd:10, skill:'arrowRain', passive:'Prioriza enemigos heridos.', recruit:'“Si lo veo, sangra.”', death:'Kael busca otra flecha. El carcaj está demasiado lejos.'},
  {id:'runa', name:'Runa', title:'Ojo de Bosque', icon:'🦅', race:'Elfa', className:'Cazador', role:ROLE.ARCHER, affinity:'Natura', tags:['ullathorpe','common'], hp:56,dmg:15,arm:5,spd:9, skill:'roots', passive:'Sus flechas enredan.', recruit:'“El bosque ya decidió que sigamos.”', death:'Runa cae mirando los árboles que no pudieron cubrirla.'},
  {id:'brakka', name:'Brakka', title:'Pirata del Sur', icon:'🏴‍☠️', race:'Humano', className:'Pirata', role:ROLE.FIGHTER, affinity:'Agua', tags:['nix','common'], hp:66,dmg:15,arm:6,spd:7, skill:'dirtyHit', passive:'Se cura un poco al golpear.', recruit:'“Traigo sal, cuchillo y mala suerte.”', death:'Brakka escupe agua y sangre. No distingue cuál gana.'},
  {id:'seraphine', name:'Seraphine', title:'de Nix', icon:'✝️', race:'Humana', className:'Clérigo', role:ROLE.HEALER, affinity:'Luz', tags:['nix','common'], hp:52,dmg:11,arm:4,spd:6, skill:'heal', mastery:'resurrection', passive:'Busca salvar al más herido.', recruit:'“No prometo milagros. Prometo intentarlo.”', death:'Seraphine aprieta el medallón. Esta vez no responde.'},
  {id:'iago', name:'Iago', title:'Santo Roto', icon:'🕯️', race:'Humano', className:'Clérigo', role:ROLE.HEALER, affinity:'Agua', tags:['banderbill','rare'], hp:58,dmg:10,arm:5,spd:5, skill:'heal', passive:'Curas más constantes.', recruit:'“He fallado a muchos. No hoy.”', death:'Iago bendice el suelo que lo recibe.'},
  {id:'aurea', name:'Áurea', title:'La Última Voz', icon:'🎵', race:'Gnoma', className:'Bardo', role:ROLE.SUPPORT, affinity:'Arcano', tags:['lindos','common'], hp:48,dmg:10,arm:3,spd:8, skill:'bardSong', passive:'Acelera skills del grupo.', recruit:'“Toda tragedia mejora con ritmo.”', death:'La última nota de Áurea se queda colgada.'},
  {id:'bruma', name:'Bruma', title:'la Desafinada', icon:'🪕', race:'Gnoma', className:'Bardo', role:ROLE.SUPPORT, affinity:'Aire', tags:['nix','common','ullathorpe'], hp:50,dmg:10,arm:3,spd:9, skill:'bardSong', passive:'Buffs irregulares pero potentes.', recruit:'“No canto bien. Canto útil.”', death:'Bruma intenta bromear. No le sale aire.'},
  {id:'velkan', name:'Velkan', title:'del Umbral', icon:'🗡️', race:'Drow', className:'Asesino', role:ROLE.ASSASSIN, affinity:'Sombra', tags:['arghal','rare'], hp:48,dmg:19,arm:3,spd:12, skill:'shadowStep', mastery:'execute', passive:'Prioriza healers y backline.', recruit:'“No me mires. Cobra menos.”', death:'Velkan desaparece. Esta vez no vuelve.'},
  {id:'mora', name:'Mora', title:'Cortabolsas', icon:'🥷', race:'Humana', className:'Ladrón', role:ROLE.ASSASSIN, affinity:'Veneno', tags:['nix','common'], hp:50,dmg:15,arm:3,spd:12, skill:'poison', passive:'Puede encontrar oro extra.', recruit:'“Yo no robo. Redistribuyo con prisa.”', death:'Mora busca una salida. Todas llegan tarde.'},
  {id:'salk', name:'Salk', title:'Bandido Honrado', icon:'😈', race:'Humano', className:'Bandido', role:ROLE.FIGHTER, affinity:'Sombra', tags:['ullathorpe','common'], hp:62,dmg:16,arm:5,spd:8, skill:'dirtyHit', passive:'Más crítico contra heridos.', recruit:'“Robé a malos. Casi siempre.”', death:'Salk cae con una moneda entre los dedos.'},
  {id:'ariana', name:'Ariana', title:'Hoja Gris', icon:'🌿', race:'Elfa', className:'Druida', role:ROLE.HEALER, affinity:'Natura', tags:['ullathorpe','common'], hp:56,dmg:13,arm:4,spd:7, skill:'roots', passive:'Regeneración lenta.', recruit:'“El barro también cura.”', death:'Las raíces cubren a Ariana antes de que nadie la toque.'},
  {id:'mordek', name:'Mordek', title:'Sinluz', icon:'💀', race:'Drow', className:'Druida', role:ROLE.MAGE, affinity:'Sombra', tags:['arghal','rare'], hp:54,dmg:18,arm:3,spd:6, skill:'shadowStep', passive:'Se fortalece cuando alguien muere.', recruit:'“La muerte negocia. Yo traduzco.”', death:'Mordek sonríe. Algo sonríe detrás.'},
  {id:'grom', name:'Grom', title:'Manos de Yunque', icon:'🔨', race:'Enano', className:'Trabajador', role:ROLE.UTILITY, affinity:'Metal', tags:['banderbill','common','stronghold'], hp:70,dmg:12,arm:9,spd:4, skill:'repair', passive:'Mejora armadura aliada.', recruit:'“Si se rompe, pega mejor después.”', death:'Grom intenta reparar su propia herida. No hay remache suficiente.'},
  {id:'tarnik', name:'Tarnik', title:'Herrero Rúnico', icon:'⚙️', race:'Enano', className:'Trabajador', role:ROLE.UTILITY, affinity:'Metal', tags:['stronghold','rare'], hp:68,dmg:13,arm:10,spd:4, skill:'repair', passive:'Los escudos duran más.', recruit:'“La magia buena hace ruido de martillo.”', death:'Las runas de Tarnik se apagan de una en una.'},
  {id:'eryndor', name:'Eryndor', title:'Escama Azul', icon:'🐉', race:'Dragontino', className:'Paladín', role:ROLE.FIGHTER, affinity:'Dragon', tags:['stronghold','legendary'], hp:74,dmg:18,arm:8,spd:6, skill:'dragonBlood', passive:'Escala al matar.', recruit:'“No heredé sangre antigua. La sobreviví.”', death:'Eryndor cae. Bajo la piel, algo ruge.'},
  {id:'varka', name:'Varka', title:'Colmillo Rojo', icon:'🐺', race:'Orco', className:'Cazador', role:ROLE.ARCHER, affinity:'Veneno', tags:['stronghold','rare'], hp:60,dmg:17,arm:5,spd:9, skill:'poison', passive:'Marca objetivos peligrosos.', recruit:'“Mi flecha ya eligió por mí.”', death:'Varka rompe su arco para que nadie más lo use.'},
  {id:'noelia', name:'Noelia', title:'de Cristal', icon:'❄️', race:'Humana', className:'Clérigo', role:ROLE.HEALER, affinity:'Hielo', tags:['lindos','rare'], hp:52,dmg:12,arm:4,spd:6, skill:'heal', passive:'Cura y ralentiza al agresor.', recruit:'“El frío detiene la sangre. A veces ayuda.”', death:'Noelia queda quieta como vidrio.'},
  {id:'borek', name:'Borek', title:'Capa de Óxido', icon:'🧥', race:'Orco', className:'Pirata', role:ROLE.FIGHTER, affinity:'Metal', tags:['nix','common','stronghold'], hp:72,dmg:15,arm:8,spd:5, skill:'dirtyHit', passive:'Aguanta mejor de lo que parece.', recruit:'“Soy capitán sin barco. Menos mantenimiento.”', death:'Borek maldice una cubierta que no está allí.'},
  {id:'xalen', name:'Xalen', title:'Chispa Rota', icon:'⚡', race:'Gnomo', className:'Mago', role:ROLE.MAGE, affinity:'Rayo', tags:['lindos','rare'], hp:40,dmg:23,arm:2,spd:9, skill:'thunderHammer', passive:'Rayo extra más probable.', recruit:'“No toques mi mochila. Ni yo la toco.”', death:'Xalen chisporrotea y por fin se queda quieto.'},
  {id:'eliot', name:'Eliot', title:'Marino Manso', icon:'🌊', race:'Humano', className:'Bardo', role:ROLE.SUPPORT, affinity:'Agua', tags:['nix','common'], hp:54,dmg:11,arm:4,spd:7, skill:'bardSong', passive:'Su canción cura levemente.', recruit:'“Sé canciones de puerto. Casi todas acaban mal.”', death:'Eliot tararea hasta que el mar se calla.'},
  {id:'kaira', name:'Kaira', title:'Flor Negra', icon:'☠️', race:'Drow', className:'Asesino', role:ROLE.ASSASSIN, affinity:'Veneno', tags:['arghal','rare'], hp:46,dmg:18,arm:3,spd:13, skill:'poison', mastery:'execute', passive:'No perdona curadores.', recruit:'“La cura también puede envenenar.”', death:'Kaira cae sonriendo a alguien que no vemos.'},
  {id:'ragnar', name:'Ragnar', title:'Pie de Piedra', icon:'⛰️', race:'Enano', className:'Paladín', role:ROLE.TANK, affinity:'Tierra', tags:['banderbill','common'], hp:86,dmg:12,arm:12,spd:3, skill:'shieldWall', passive:'Protege backline.', recruit:'“Moverme cuesta. Moverme a mí, más.”', death:'Ragnar no cae: se hunde.'},
  {id:'yenna', name:'Yenna', title:'Luz Sucia', icon:'🕯️', race:'Humana', className:'Bandido', role:ROLE.UTILITY, affinity:'Luz', tags:['nix','rare'], hp:58,dmg:14,arm:4,spd:8, skill:'holyStrike', passive:'Puede salvar a un aliado por poco.', recruit:'“La luz también sabe mentir.”', death:'Yenna intenta encender una vela. La llama se niega.'},
  {id:'oran', name:'Oran', title:'El Silencioso', icon:'🌑', race:'Humano', className:'Ladrón', role:ROLE.ASSASSIN, affinity:'Sombra', tags:['arghal','common'], hp:48,dmg:16,arm:3,spd:13, skill:'shadowStep', passive:'Ataca backline.', recruit:'“...”', death:'Oran muere sin romper su costumbre.'},
  {id:'fiora', name:'Fiora', title:'Lanza Solar', icon:'☀️', race:'Elfa', className:'Cazador', role:ROLE.ARCHER, affinity:'Luz', tags:['lindos','rare'], hp:54,dmg:17,arm:4,spd:10, skill:'holyStrike', passive:'Remata no-muertos.', recruit:'“Si huye de la luz, disparo.”', death:'Fiora cae mirando al este.'},
  {id:'zael', name:'Zael', title:'Vaso Arcano', icon:'🔮', race:'Gnomo', className:'Trabajador', role:ROLE.UTILITY, affinity:'Arcano', tags:['lindos','common'], hp:55,dmg:13,arm:5,spd:7, skill:'repair', passive:'Reduce cooldowns.', recruit:'“No sé qué hace. Pero lo hace dos veces.”', death:'Zael explota poquito. Por educación.'},
  {id:'malric', name:'Malric', title:'Hijo del Caos', icon:'👁️', race:'Humano', className:'Mago', role:ROLE.MAGE, affinity:'Dragon', tags:['legendary'], hp:50,dmg:25,arm:3,spd:6, skill:'dragonBlood', mastery:'apokaNuclear', passive:'Poder enorme, poca estabilidad.', recruit:'“No me reclutas. Me retrasas.”', death:'Malric se ríe. La risa sigue sin él.'},
  {id:'isla', name:'Isla', title:'Manantial', icon:'💧', race:'Elfa', className:'Druida', role:ROLE.HEALER, affinity:'Agua', tags:['ullathorpe','rare'], hp:58,dmg:12,arm:4,spd:7, skill:'heal', passive:'Cura al final de ronda.', recruit:'“El agua siempre encuentra otra ruta.”', death:'Isla se derrama sobre la tierra.'},
  {id:'cendro', name:'Cendro', title:'Cicatriz Viva', icon:'🔥', race:'Humano', className:'Asesino', role:ROLE.ASSASSIN, affinity:'Fuego', tags:['stronghold','rare'], hp:52,dmg:20,arm:4,spd:11, skill:'shadowStep', passive:'Críticos queman.', recruit:'“Me contrataron para no volver. Aquí estoy.”', death:'Cendro se apaga mal, como todo incendio.'},
];

const EQUIPMENT = [
  {id:'anillo_vampirico', name:'Anillo Vampírico', icon:'🩸', slot:'item', effect:{lifesteal:.22}, stats:{}, lore:'Cura un 22% del daño causado. El anillo siempre cobra en rojo.'},
  {id:'corazon_troll', name:'Corazón de Troll', icon:'💚', slot:'item', effect:{regen:.07}, stats:{hp:10}, lore:'Regenera 7% de la vida máxima al final de cada ronda.'},
  {id:'amuleto_ultimo_aliento', name:'Amuleto de Último Aliento', icon:'💠', slot:'item', effect:{lastStand:true, breakOnUse:true}, stats:{}, lore:'La primera vez que el héroe moriría, queda a 1 HP. Se rompe.'},
  {id:'medallon_luz', name:'Medallón de Luz', icon:'✨', slot:'item', affinity:'Luz', effect:{autoHeal:.18}, stats:{hp:6}, lore:'Una vez por combate, cura al aliado más herido.'},
  {id:'cruz_plata', name:'Cruz de Plata', icon:'✝️', slot:'item', className:'Clérigo', effect:{healingAmp:.35}, stats:{hp:8}, lore:'Las curaciones realizadas por este héroe son 35% más fuertes.'},
  {id:'martillo_tormenta', name:'Martillo de Tormenta', icon:'⚡', slot:'item', affinity:'Rayo', effect:{extraHit:.28}, stats:{dmg:4}, lore:'Los héroes de Rayo tienen 28% de lanzar un segundo impacto.'},
  {id:'baculo_apoka', name:'Báculo del Apoka', icon:'☄️', slot:'item', className:'Mago', effect:{skillBoost:.22, earlyMastery:true}, stats:{dmg:6, hp:-6}, lore:'Los magos pegan más fuerte. A veces el Apoka llega demasiado pronto.'},
  {id:'orbe_maldito', name:'Orbe Maldito', icon:'🧿', slot:'item', effect:{damageBoost:.32, selfCost:.05}, stats:{dmg:3}, lore:'+32% daño, pero el portador pierde 5% HP al atacar.'},
  {id:'capa_sombras', name:'Capa de Sombras', icon:'🌑', slot:'item', effect:{evade:.18}, stats:{spd:2}, lore:'18% de esquivar ataques. Los cobardes lo llaman milagro.'},
  {id:'daga_traidor', name:'Daga del Traidor', icon:'🗡️', slot:'item', effect:{critWounded:.30}, stats:{dmg:3, spd:2}, lore:'+30% crítico contra enemigos heridos.'},
  {id:'escudo_banderbill', name:'Escudo de Banderbill', icon:'🛡️', slot:'item', effect:{startShield:18, firstBlock:.35}, stats:{arm:4}, lore:'Empieza con escudo. Reduce el primer golpe serio recibido.'},
  {id:'arco_ullathorpe', name:'Arco de Ullathorpe', icon:'🏹', slot:'item', className:'Cazador', effect:{executeAssist:.18}, stats:{dmg:4, spd:2}, lore:'Los disparos contra enemigos débiles duelen más.'},
  {id:'piedra_runica', name:'Piedra Rúnica', icon:'🪨', slot:'item', affinity:'Tierra', effect:{startShield:12}, stats:{arm:3, hp:8}, lore:'Un trozo de muralla que se niega a caer.'},
  {id:'laud_valor', name:'Laúd del Valor', icon:'🎵', slot:'item', className:'Bardo', effect:{teamBuff:4}, stats:{spd:2, hp:5}, lore:'Al inicio del combate, inspira a la compañía.'},
  {id:'frasco_veneno', name:'Frasco de Viuda', icon:'☠️', slot:'item', affinity:'Veneno', effect:{poisonOnHit:.30}, stats:{dmg:2, spd:1}, lore:'30% de aplicar veneno al golpear.'},
  {id:'guantes_duelista', name:'Guantes del Duelista', icon:'🥊', slot:'item', effect:{duelist:.25}, stats:{dmg:2, spd:1}, lore:'Si repite objetivo, gana daño acumulado.'},
  {id:'cota_muralla', name:'Cota de Muralla', icon:'🧱', slot:'item', effect:{damageReduction:.12}, stats:{arm:5, spd:-1}, lore:'Reduce todo daño recibido un 12%.'},
  {id:'talisman_marea', name:'Talismán de Marea', icon:'💧', slot:'item', affinity:'Agua', effect:{hitHealFlat:4}, stats:{hp:6}, lore:'Cada golpe cura un poco al portador.'},
];

const CONSUMABLES = [
  {id:'pocion_roja', name:'Poción Roja', icon:'🧪', type:'heal', power:45, lore:'Cura 45 HP a un héroe. Sabe fatal. Funciona.'},
  {id:'pocion_mayor', name:'Poción Mayor', icon:'🍷', type:'heal', power:90, lore:'Cura 90 HP a un héroe. Un lujo en mitad del barro.'},
  {id:'venda_mana', name:'Venda de Maná', icon:'🩹', type:'healAll', power:24, lore:'Cura 24 HP a toda la party. Los clérigos la odian porque les quita trabajo.'},
  {id:'manual_entrenamiento', name:'Manual de Entrenamiento', icon:'📘', type:'levelOne', power:3, lore:'Un héroe gana +3 niveles. Perfecto para convertir un fichaje mediocre en titular.'},
  {id:'tomo_antiguo', name:'Tomo Antiguo', icon:'📚', type:'levelAll', power:1, lore:'Toda la party viva gana +1 nivel. Huele a sótano y a ventaja injusta.'},
  {id:'pergamino_res', name:'Pergamino de Resurrección', icon:'📜', type:'revive', power:.45, lore:'Caro, raro y bastante discutible. Devuelve a un caído con 45% HP.'},
];

const ENEMY_ARCHETYPES = [
  {name:'Rata Gigante', icon:'🐀', role:ROLE.FIGHTER, affinity:'Veneno', hp:32,dmg:6,arm:1,spd:7, city:['nix'], skill:'strike'},
  {name:'Ladrón de Muelle', icon:'🔪', role:ROLE.ASSASSIN, affinity:'Sombra', hp:38,dmg:9,arm:1,spd:9, city:['nix'], skill:'dirtyHit'},
  {name:'Lobo Gris', icon:'🐺', role:ROLE.FIGHTER, affinity:'Natura', hp:44,dmg:10,arm:2,spd:9, city:['ullathorpe'], skill:'strike'},
  {name:'Bandido del Camino', icon:'😈', role:ROLE.FIGHTER, affinity:'Sombra', hp:52,dmg:13,arm:4,spd:8, city:['ullathorpe','banderbill'], skill:'dirtyHit'},
  {name:'Guardia Corrupto', icon:'🛡️', role:ROLE.TANK, affinity:'Metal', hp:68,dmg:12,arm:8,spd:4, city:['banderbill'], skill:'shieldWall'},
  {name:'Duelista Rojo', icon:'⚔️', role:ROLE.FIGHTER, affinity:'Fuego', hp:58,dmg:16,arm:5,spd:8, city:['banderbill'], skill:'strike'},
  {name:'Aprendiz Arcano', icon:'🔮', role:ROLE.MAGE, affinity:'Arcano', hp:42,dmg:18,arm:2,spd:6, city:['lindos'], skill:'apoca'},
  {name:'Espíritu de Vidrio', icon:'👻', role:ROLE.MAGE, affinity:'Hielo', hp:48,dmg:17,arm:2,spd:7, city:['lindos'], skill:'iceShard'},
  {name:'No-Muerto', icon:'🧟', role:ROLE.TANK, affinity:'Sombra', hp:70,dmg:13,arm:6,spd:3, city:['arghal'], skill:'strike'},
  {name:'Cultista Sanador', icon:'🕯️', role:ROLE.HEALER, affinity:'Luz', hp:46,dmg:11,arm:3,spd:6, city:['arghal'], skill:'heal'},
  {name:'Orco de Hierro', icon:'👹', role:ROLE.TANK, affinity:'Metal', hp:76,dmg:14,arm:7,spd:3, city:['stronghold'], skill:'shieldWall'},
  {name:'Draconiano Joven', icon:'🐉', role:ROLE.FIGHTER, affinity:'Dragon', hp:70,dmg:17,arm:5,spd:6, city:['stronghold','caos'], skill:'dragonBlood'},
  {name:'Mago del Caos', icon:'👁️', role:ROLE.MAGE, affinity:'Arcano', hp:60,dmg:24,arm:3,spd:7, city:['caos'], skill:'apoca'},
  {name:'Sombra Ejecutora', icon:'🌑', role:ROLE.ASSASSIN, affinity:'Sombra', hp:56,dmg:22,arm:2,spd:12, city:['caos'], skill:'execute'},
];

const BOSSES = {
  sargento_rata:{name:'Sargento Rata', icon:'🐀', role:ROLE.TANK, affinity:'Veneno', hp:84,dmg:9,arm:3,spd:5, skill:'poison'},
  ciervo_de_raiz:{name:'Ciervo de Raíz', icon:'🦌', role:ROLE.MAGE, affinity:'Natura', hp:128,dmg:14,arm:4,spd:6, skill:'roots'},
  capitan_corrupto:{name:'Capitán Corrupto', icon:'🛡️', role:ROLE.TANK, affinity:'Metal', hp:152,dmg:16,arm:9,spd:4, skill:'shieldWall'},
  archimaga_vidrio:{name:'Archimaga de Vidrio', icon:'🔮', role:ROLE.MAGE, affinity:'Hielo', hp:146,dmg:21,arm:3,spd:8, skill:'iceShard'},
  lich_menor:{name:'Lich Menor', icon:'💀', role:ROLE.MAGE, affinity:'Sombra', hp:174,dmg:22,arm:4,spd:6, skill:'shadowStep'},
  rey_de_hierro:{name:'Rey de Hierro', icon:'👑', role:ROLE.TANK, affinity:'Metal', hp:188,dmg:18,arm:9,spd:4, skill:'repair'},
  avatar_caos:{name:'Avatar del Caos', icon:'👁️', role:ROLE.MAGE, affinity:'Arcano', hp:260,dmg:28,arm:6,spd:7, skill:'apokaNuclear'},
};

const FAN_DEMO_SPRITES = [
  {sheet:'ao_1001.PNG', x:0, y:0}, {sheet:'ao_1001.PNG', x:256, y:0}, {sheet:'ao_1001.PNG', x:512, y:0}, {sheet:'ao_1001.PNG', x:768, y:0},
  {sheet:'ao_1001.PNG', x:0, y:256}, {sheet:'ao_1001.PNG', x:256, y:256}, {sheet:'ao_1001.PNG', x:512, y:256}, {sheet:'ao_1001.PNG', x:768, y:256},
  {sheet:'ao_1001.PNG', x:0, y:512}, {sheet:'ao_1001.PNG', x:256, y:512}, {sheet:'ao_1001.PNG', x:512, y:512}, {sheet:'ao_1001.PNG', x:768, y:512},
  {sheet:'ao_1000.PNG', x:0, y:0}, {sheet:'ao_1000.PNG', x:256, y:0}, {sheet:'ao_1000.PNG', x:512, y:0}, {sheet:'ao_1000.PNG', x:768, y:0},
  {sheet:'ao_1000.PNG', x:0, y:256}, {sheet:'ao_1000.PNG', x:256, y:256}, {sheet:'ao_1000.PNG', x:512, y:256}, {sheet:'ao_1000.PNG', x:768, y:256},
  {sheet:'ao_1001.PNG', x:0, y:768}, {sheet:'ao_1001.PNG', x:256, y:768}, {sheet:'ao_1001.PNG', x:512, y:768}, {sheet:'ao_1001.PNG', x:768, y:768},
];

const FAN_ENEMY_SPRITES = [
  {sheet:'ao_1000.PNG', x:512, y:0}, {sheet:'ao_1000.PNG', x:768, y:0}, {sheet:'ao_1000.PNG', x:512, y:256}, {sheet:'ao_1001.PNG', x:512, y:512},
  {sheet:'ao_1001.PNG', x:768, y:512}, {sheet:'ao_1000.PNG', x:0, y:512}, {sheet:'ao_1000.PNG', x:256, y:512}, {sheet:'ao_1001.PNG', x:0, y:512}
];

const STARTERS = ['mjolinir','aelion','aldren'];
const FAN_UNIT_COUNT = 30;
function fanUnitPath(i){ return `assets/units/unit_${String(Math.abs(i)%FAN_UNIT_COUNT).padStart(2,'0')}.png`; }
function characterBodyPath(id){ return `assets/characters/${id}_body.png`; }
function characterFacePath(id){ return `assets/characters/${id}_face.png`; }
function enemyBodyPath(i){ return `assets/characters/enemy_${String(Math.abs(i)%18).padStart(2,'0')}_body.png`; }
function enemyFacePath(i){ return `assets/characters/enemy_${String(Math.abs(i)%18).padStart(2,'0')}_face.png`; }

function clone(obj){ return JSON.parse(JSON.stringify(obj)); }
function byId(list,id){ return list.find(x=>x.id===id); }
function uid(prefix='u'){ return prefix+'_'+Math.random().toString(36).slice(2,9); }
function clamp(n,min,max){ return Math.max(min, Math.min(max,n)); }
function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function roll(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }

function makeHero(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  return {
    ...base,
    uid: uid('h'),
    sprite: FAN_DEMO_SPRITES[Math.abs(HEROES.findIndex(h=>h.id===id)) % FAN_DEMO_SPRITES.length],
    fullSpritePath: characterBodyPath(base.id),
    portraitPath: characterFacePath(base.id),
    spritePath: characterBodyPath(base.id),
    level,
    xp:0,
    maxHp: base.hp + scale*6,
    hp: base.hp + scale*6,
    equipment:{ item:null },
    status:{},
    temp:{},
    wounded:false,
    dead:false,
    isEnemy:false,
  };
}

function makeEnemy(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.35 : 1;
  const hp = Math.round((t.hp + level*7) * mult);
  const spriteRoll = Math.floor(Math.random()*18);
  return {
    ...t,
    uid:uid('e'),
    sprite:FAN_ENEMY_SPRITES[Math.floor(Math.random()*FAN_ENEMY_SPRITES.length)],
    _spriteRoll: spriteRoll,
    fullSpritePath: enemyBodyPath(spriteRoll),
    portraitPath: enemyFacePath(spriteRoll),
    spritePath: enemyBodyPath(spriteRoll),
    level,
    maxHp:hp,
    hp,
    equipment:{ item:null },
    status:{},
    temp:{},
    isEnemy:true,
    elite,
  };
}

function makeBoss(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  return {
    ...b,
    uid:uid('b'),
    sprite:{sheet:'ao_1001.PNG', x:768, y:256},
    spritePath: fanUnitPath(8 + Math.floor(Math.random()*8)),
    level,
    maxHp:hp,
    hp,
    equipment:{},
    status:{},
    temp:{},
    isEnemy:true,
    boss:true,
  };
}

function makeItem(id){
  const eq = byId(EQUIPMENT,id);
  if(eq) return {...clone(eq), uid:uid('it')};
  const c = byId(CONSUMABLES,id);
  if(c) return {...clone(c), uid:uid('co')};
  return null;
}


// === v5.5 coherent pass ===
const HERO_VISUAL_INDEX = {"mjolinir": 0, "durgan": 1, "tharok": 2, "aldren": 3, "selene": 4, "lyria": 5, "nyxara": 6, "kael": 7, "runa": 8, "brakka": 9, "seraphine": 10, "iago": 11, "aurea": 12, "bruma": 13, "velkan": 14, "mora": 15, "salk": 16, "ariana": 17, "mordek": 18, "grom": 19, "tarnik": 20, "eryndor": 21, "varka": 22, "noelia": 23, "borek": 24, "xalen": 25, "eliot": 26, "kaira": 27, "ragnar": 28, "yenna": 29, "oran": 0, "fiora": 1, "zael": 2, "malric": 3, "isla": 4, "cendro": 5};
function heroFullPath(id){ return `assets/full/${id}.png`; }
function heroPortraitPath(id){ return `assets/portraits/${id}.png`; }
function enemyFullPath(key, elite=false){ return elite ? `assets/elites/full/${key}.png` : `assets/enemies/full/${key}.png`; }
function enemyPortraitPath(key, elite=false){ return elite ? `assets/elites/portraits/${key}.png` : `assets/enemies/portraits/${key}.png`; }
const NORMAL_ENEMIES = [
  {id:'rata_nix', name:'Rata de Alcantarilla', key:'rat', role:ROLE.FIGHTER, affinity:'Veneno', ai:'pack', city:['nix','banderbill'], hp:24,dmg:5,arm:0,spd:8, skill:'strike', type:'normal'},
  {id:'murcielago_humedo', name:'Murciélago Húmedo', key:'bat', role:ROLE.ASSASSIN, affinity:'Sombra', ai:'swarm', city:['nix'], hp:20,dmg:6,arm:0,spd:10, skill:'strike', type:'normal'},
  {id:'lobo_gris', name:'Lobo Gris', key:'wolf', role:ROLE.FIGHTER, affinity:'Natura', ai:'pack', city:['ullathorpe','banderbill'], hp:40,dmg:10,arm:2,spd:9, skill:'strike', type:'normal'},
  {id:'arana_negra', name:'Araña Negra', key:'spider', role:ROLE.ASSASSIN, affinity:'Veneno', ai:'venom', city:['ullathorpe','arghal'], hp:34,dmg:9,arm:1,spd:8, skill:'poison', type:'normal'},
  {id:'jabali_bravo', name:'Jabalí Bravo', key:'boar', role:ROLE.FIGHTER, affinity:'Tierra', ai:'charge', city:['ullathorpe'], hp:46,dmg:11,arm:3,spd:6, skill:'strike', type:'normal'},
  {id:'arbol_viviente', name:'Árbol Viviente', key:'treant', role:ROLE.TANK, affinity:'Natura', ai:'treant', city:['lindos','ullathorpe'], hp:70,dmg:12,arm:7,spd:3, skill:'roots', type:'normal'},
  {id:'esqueleto_errante', name:'Esqueleto Errante', key:'skeleton', role:ROLE.FIGHTER, affinity:'Sombra', ai:'undead', city:['arghal'], hp:54,dmg:12,arm:4,spd:5, skill:'strike', type:'normal'},
  {id:'zombi_podrido', name:'Zombie Podrido', key:'zombie', role:ROLE.TANK, affinity:'Veneno', ai:'undead', city:['arghal'], hp:68,dmg:11,arm:5,spd:3, skill:'strike', type:'normal'},
  {id:'orco_menor', name:'Orco Menor', key:'orc', role:ROLE.FIGHTER, affinity:'Metal', ai:'brute', city:['stronghold'], hp:72,dmg:15,arm:5,spd:4, skill:'strike', type:'normal'},
  {id:'demonio_menor', name:'Demonio Menor', key:'demon', role:ROLE.MAGE, affinity:'Fuego', ai:'caster', city:['stronghold','caos'], hp:60,dmg:18,arm:3,spd:6, skill:'fireball', type:'normal'},
  {id:'dragon_juvenil', name:'Dragón Juvenil', key:'dragon', role:ROLE.FIGHTER, affinity:'Dragon', ai:'brute', city:['caos','stronghold'], hp:84,dmg:19,arm:6,spd:5, skill:'dragonBlood', type:'normal'},
];
const ELITE_ENEMIES = [
  {id:'ladron_muelle', name:'Ladrón de Muelle', key:'ladron_muelle', role:ROLE.ASSASSIN, affinity:'Sombra', ai:'assassin', city:['nix'], hp:42,dmg:10,arm:1,spd:11, skill:'dirtyHit', type:'elite'},
  {id:'bandido_camino', name:'Bandido del Camino', key:'bandido_camino', role:ROLE.FIGHTER, affinity:'Sombra', ai:'fighter', city:['ullathorpe','banderbill'], hp:58,dmg:14,arm:4,spd:7, skill:'dirtyHit', type:'elite'},
  {id:'guardia_corrupto', name:'Guardia Corrupto', key:'guardia_corrupto', role:ROLE.TANK, affinity:'Metal', ai:'tank', city:['banderbill'], hp:74,dmg:13,arm:9,spd:4, skill:'shieldWall', type:'elite'},
  {id:'cazador_banderbill', name:'Cazador de Banderbill', key:'cazador_banderbill', role:ROLE.ARCHER, affinity:'Aire', ai:'archer', city:['banderbill'], hp:56,dmg:16,arm:4,spd:9, skill:'arrowRain', type:'elite'},
  {id:'paladin_caido', name:'Paladín Caído', key:'paladin_caido', role:ROLE.TANK, affinity:'Luz', ai:'tank', city:['lindos','stronghold'], hp:82,dmg:14,arm:10,spd:4, skill:'holyStrike', type:'elite'},
  {id:'mago_oscuro', name:'Mago Oscuro', key:'mago_oscuro', role:ROLE.MAGE, affinity:'Arcano', ai:'caster', city:['lindos','caos'], hp:48,dmg:21,arm:2,spd:7, skill:'apoca', type:'elite'},
  {id:'clerigo_renegado', name:'Clérigo Renegado', key:'clerigo_renegado', role:ROLE.HEALER, affinity:'Luz', ai:'healer', city:['lindos','arghal'], hp:52,dmg:11,arm:4,spd:6, skill:'heal', mastery:'resurrection', type:'elite'},
  {id:'nigromante_arghal', name:'Nigromante de Arghal', key:'nigromante_arghal', role:ROLE.MAGE, affinity:'Sombra', ai:'caster', city:['arghal'], hp:58,dmg:22,arm:3,spd:6, skill:'shadowStep', type:'elite'},
  {id:'asesino_arghal', name:'Asesino de Arghal', key:'asesino_arghal', role:ROLE.ASSASSIN, affinity:'Sombra', ai:'assassin', city:['arghal'], hp:56,dmg:20,arm:2,spd:12, skill:'execute', type:'elite'},
  {id:'orco_guerrero', name:'Guerrero Orco', key:'orco_guerrero', role:ROLE.FIGHTER, affinity:'Metal', ai:'brute', city:['stronghold'], hp:86,dmg:18,arm:6,spd:5, skill:'strike', type:'elite'},
  {id:'brujo_caos', name:'Brujo del Caos', key:'brujo_caos', role:ROLE.MAGE, affinity:'Arcano', ai:'caster', city:['caos'], hp:66,dmg:25,arm:3,spd:8, skill:'apokaNuclear', type:'elite'},
];
ENEMY_ARCHETYPES.splice(0, ENEMY_ARCHETYPES.length, ...NORMAL_ENEMIES, ...ELITE_ENEMIES);
BOSSES.sargento_rata = {...BOSSES.sargento_rata, spritePath:'assets/enemies/full/rat.png', portraitPath:'assets/enemies/portraits/rat.png'};
BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, spritePath:'assets/enemies/full/treant.png', portraitPath:'assets/enemies/portraits/treant.png'};
BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, spritePath:'assets/elites/full/capitan_corrupto.png', portraitPath:'assets/elites/portraits/capitan_corrupto.png'};
BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, spritePath:'assets/elites/full/mago_oscuro.png', portraitPath:'assets/elites/portraits/mago_oscuro.png'};
BOSSES.lich_menor = {...BOSSES.lich_menor, spritePath:'assets/enemies/full/skeleton.png', portraitPath:'assets/enemies/portraits/skeleton.png'};
BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, spritePath:'assets/elites/full/paladin_caido.png', portraitPath:'assets/elites/portraits/paladin_caido.png'};
BOSSES.avatar_caos = {...BOSSES.avatar_caos, spritePath:'assets/enemies/full/demon.png', portraitPath:'assets/enemies/portraits/demon.png'};
makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  return {
    ...base,
    uid: uid('h'),
    fullSpritePath: heroFullPath(base.id),
    portraitPath: characterFacePath(base.id),
    spritePath: heroFullPath(base.id),
    level,
    xp:0,
    maxHp: base.hp + scale*6,
    hp: base.hp + scale*6,
    equipment:{ item:null },
    status:{}, temp:{}, wounded:false, dead:false, isEnemy:false,
  };
};
makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.08 : 0.96;
  const hp = Math.round((t.hp + level*5) * mult);
  return {
    ...t, uid:uid('e'),
    fullSpritePath: enemyFullPath(t.key, elite),
    portraitPath: elite ? enemyFacePath((Math.abs(ELITE_ENEMIES.findIndex(e=>e.key===t.key))+8)%18) : enemyPortraitPath(t.key, elite),
    spritePath: enemyFullPath(t.key, elite),
    level, maxHp:hp, hp,
    equipment:{ item:null }, status:{}, temp:{}, isEnemy:true, elite,
  };
};
makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  return {...b, uid:uid('b'), className:b.className || 'Boss', boss:true, spritePath:b.spritePath || enemyFullPath('dragon'), fullSpritePath:b.spritePath || enemyFullPath('dragon'), portraitPath:b.portraitPath || enemyPortraitPath('dragon'), level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite:true };
};


// === v6 REAL AO VISUAL PASS ===
function aoHeroFullPath(id){ return `assets/ao/heroes/full/${id}.png`; }
function aoHeroPortraitPath(id){ return `assets/ao/heroes/portraits/${id}.png`; }
function aoEliteFullPath(key){ return `assets/ao/elites/full/${key}.png`; }
function aoElitePortraitPath(key){ return `assets/ao/elites/portraits/${key}.png`; }
function aoBossFullPath(id){ return `assets/ao/bosses/full/${id}.png`; }
function aoBossPortraitPath(id){ return `assets/ao/bosses/portraits/${id}.png`; }

BOSSES.sargento_rata = {...BOSSES.sargento_rata, spritePath:aoBossFullPath('sargento_rata'), fullSpritePath:aoBossFullPath('sargento_rata'), portraitPath:aoBossPortraitPath('sargento_rata')};
BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, spritePath:aoBossFullPath('ciervo_de_raiz'), fullSpritePath:aoBossFullPath('ciervo_de_raiz'), portraitPath:aoBossPortraitPath('ciervo_de_raiz')};
BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, spritePath:aoBossFullPath('capitan_corrupto'), fullSpritePath:aoBossFullPath('capitan_corrupto'), portraitPath:aoBossPortraitPath('capitan_corrupto')};
BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, spritePath:aoBossFullPath('archimaga_vidrio'), fullSpritePath:aoBossFullPath('archimaga_vidrio'), portraitPath:aoBossPortraitPath('archimaga_vidrio')};
BOSSES.lich_menor = {...BOSSES.lich_menor, spritePath:aoBossFullPath('lich_menor'), fullSpritePath:aoBossFullPath('lich_menor'), portraitPath:aoBossPortraitPath('lich_menor')};
BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, spritePath:aoBossFullPath('rey_de_hierro'), fullSpritePath:aoBossFullPath('rey_de_hierro'), portraitPath:aoBossPortraitPath('rey_de_hierro')};
BOSSES.avatar_caos = {...BOSSES.avatar_caos, spritePath:aoBossFullPath('avatar_caos'), fullSpritePath:aoBossFullPath('avatar_caos'), portraitPath:aoBossPortraitPath('avatar_caos')};

makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  return {
    ...base,
    uid: uid('h'),
    fullSpritePath: aoHeroFullPath(base.id),
    portraitPath: aoHeroPortraitPath(base.id),
    spritePath: aoHeroFullPath(base.id),
    level,
    xp:0,
    maxHp: base.hp + scale*6,
    hp: base.hp + scale*6,
    equipment:{ item:null },
    status:{}, temp:{}, wounded:false, dead:false, isEnemy:false,
  };
};

makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.08 : 0.96;
  const hp = Math.round((t.hp + level*5) * mult);
  const full = elite ? aoEliteFullPath(t.key) : enemyFullPath(t.key, false);
  const portrait = elite ? aoElitePortraitPath(t.key) : enemyPortraitPath(t.key, false);
  return {
    ...t, uid:uid('e'),
    fullSpritePath: full,
    portraitPath: portrait,
    spritePath: full,
    level, maxHp:hp, hp,
    equipment:{ item:null }, status:{}, temp:{}, isEnemy:true, elite,
  };
};

makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  return {...b, uid:uid('b'), className:b.className || 'Boss', boss:true, spritePath:b.spritePath || aoBossFullPath(id), fullSpritePath:b.fullSpritePath || b.spritePath || aoBossFullPath(id), portraitPath:b.portraitPath || aoBossPortraitPath(id), level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite:true };
};


// === v6.2 CONSISTENCY + AO NORMAL ENEMIES ===
function aoNormalEnemyFullPath(key){ return `assets/ao/normal_enemies/full/${key}.png`; }

makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  const full = aoHeroFullPath(base.id);
  return {
    ...base,
    uid: uid('h'),
    fullSpritePath: full,
    portraitPath: full,
    spritePath: full,
    level,
    xp:0,
    maxHp: base.hp + scale*6,
    hp: base.hp + scale*6,
    equipment:{ item:null },
    status:{}, temp:{}, wounded:false, dead:false, isEnemy:false,
  };
};

makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.08 : 0.96;
  const hp = Math.round((t.hp + level*5) * mult);
  const full = elite ? aoEliteFullPath(t.key) : aoNormalEnemyFullPath(t.key);
  return {
    ...t, uid:uid('e'),
    fullSpritePath: full,
    portraitPath: full,
    spritePath: full,
    level, maxHp:hp, hp,
    equipment:{ item:null }, status:{}, temp:{}, isEnemy:true, elite,
  };
};

makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  const full = b.fullSpritePath || b.spritePath || aoBossFullPath(id);
  return {...b, uid:uid('b'), className:b.className || 'Boss', boss:true, spritePath:full, fullSpritePath:full, portraitPath:full, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite:true };
};


// === v6.3 MEDIEVAL DEFINITIVE PASS ===
function aoHeroFacePath(id){ return `assets/characters/${id}_face.png`; }
function aoHeroCombatRightPath(id){ return `assets/ao/heroes/combat_right/${id}.png`; }
function aoEliteCombatLeftPath(key){ return `assets/ao/elites/combat_left/${key}.png`; }
function aoBossCombatLeftPath(id){ return `assets/ao/bosses/combat_left/${id}.png`; }
function aoNormalEnemyCombatLeftPath(key){ return `assets/ao/normal_enemies/combat_left/${key}.png`; }

makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  const full = aoHeroFullPath(base.id);
  return {
    ...base,
    uid: uid('h'),
    fullSpritePath: full,
    portraitPath: aoHeroFacePath(base.id),
    battleSpritePath: aoHeroCombatRightPath(base.id),
    spritePath: full,
    level,
    xp:0,
    maxHp: base.hp + scale*6,
    hp: base.hp + scale*6,
    equipment:{ item:null },
    status:{}, temp:{}, wounded:false, dead:false, isEnemy:false,
  };
};

makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.08 : 0.96;
  const hp = Math.round((t.hp + level*5) * mult);
  const full = elite ? aoEliteFullPath(t.key) : aoNormalEnemyFullPath(t.key);
  return {
    ...t, uid:uid('e'),
    fullSpritePath: full,
    portraitPath: full,
    battleSpritePath: elite ? aoEliteCombatLeftPath(t.key) : aoNormalEnemyCombatLeftPath(t.key),
    spritePath: full,
    level, maxHp:hp, hp,
    equipment:{ item:null }, status:{}, temp:{}, isEnemy:true, elite,
  };
};

makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  const full = b.fullSpritePath || b.spritePath || aoBossFullPath(id);
  return {...b, uid:uid('b'), className:b.className || 'Boss', boss:true, spritePath:full, fullSpritePath:full, portraitPath:full, battleSpritePath:aoBossCombatLeftPath(id), level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite:true };
};


// === v7 launch definitive asset mapping ===
makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  const full = aoHeroFullPath(base.id);
  return {
    ...base,
    uid: uid('h'),
    fullSpritePath: full,
    portraitPath: `assets/characters/${base.id}_face.png`,
    battleSpritePath: full,
    spritePath: full,
    level,
    xp:0,
    maxHp: base.hp + scale*6,
    hp: base.hp + scale*6,
    equipment:{ item:null },
    status:{}, temp:{}, wounded:false, dead:false, isEnemy:false,
  };
};

makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.08 : 0.96;
  const hp = Math.round((t.hp + level*5) * mult);
  const full = elite ? aoEliteFullPath(t.key) : aoNormalEnemyFullPath(t.key);
  return {
    ...t, uid:uid('e'),
    fullSpritePath: full,
    portraitPath: full,
    battleSpritePath: full,
    spritePath: full,
    level, maxHp:hp, hp,
    equipment:{ item:null }, status:{}, temp:{}, isEnemy:true, elite,
  };
};

makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  const full = aoBossFullPath(id);
  return {...b, uid:uid('b'), className:b.className || 'Boss', boss:true, spritePath:full, fullSpritePath:full, portraitPath:full, battleSpritePath:full, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite:true };
};


// === v7.2 launch: real creatures + clean portrait mapping ===
function aoHeroPortraitCleanPath(id){ return `assets/ao/heroes/portraits/${id}.png`; }
function aoMonsterFullPath(key){ return `assets/ao/monsters/full/${key}.png`; }
function aoMonsterPortraitPath(key){ return `assets/ao/monsters/portraits/${key}.png`; }

const V72_NORMAL_MONSTERS = [
  {id:'rata_nix', name:'Rata de Alcantarilla', key:'rat', role:ROLE.FIGHTER, affinity:'Veneno', ai:'pack', city:['nix','banderbill'], hp:28,dmg:7,arm:1,spd:8, skill:'strike', type:'normal'},
  {id:'serpiente_cobra', name:'Serpiente Cobra', key:'snake', role:ROLE.ASSASSIN, affinity:'Veneno', ai:'venom', city:['nix','ullathorpe'], hp:30,dmg:9,arm:0,spd:10, skill:'poison', type:'normal'},
  {id:'lobo_gris', name:'Lobo Gris', key:'wolf', role:ROLE.FIGHTER, affinity:'Natura', ai:'pack', city:['ullathorpe','banderbill'], hp:44,dmg:12,arm:2,spd:9, skill:'strike', type:'normal'},
  {id:'lobo_negro', name:'Lobo Negro', key:'blackwolf', role:ROLE.ASSASSIN, affinity:'Sombra', ai:'pack', city:['ullathorpe','arghal'], hp:52,dmg:15,arm:2,spd:10, skill:'dirtyHit', type:'normal'},
  {id:'arana_negra', name:'Araña Negra', key:'spider', role:ROLE.ASSASSIN, affinity:'Veneno', ai:'venom', city:['ullathorpe','arghal'], hp:48,dmg:13,arm:2,spd:8, skill:'poison', type:'normal'},
  {id:'escorpion_califa', name:'Escorpión Califa', key:'scorpion', role:ROLE.FIGHTER, affinity:'Tierra', ai:'charge', city:['nix','stronghold'], hp:46,dmg:12,arm:4,spd:6, skill:'strike', type:'normal'},
  {id:'oso_pardo', name:'Gólem de Hielo', key:'bear', role:ROLE.TANK, affinity:'Tierra', ai:'brute', city:['ullathorpe','stronghold'], hp:78,dmg:16,arm:6,spd:4, skill:'strike', type:'normal'},
  {id:'escarabajo_gigante', name:'Ogro de Piedra', key:'beetle', role:ROLE.TANK, affinity:'Metal', ai:'brute', city:['banderbill','stronghold'], hp:76,dmg:14,arm:8,spd:3, skill:'shieldWall', type:'normal'},
  {id:'arbol_viviente', name:'Titán de Raíz', key:'treant', role:ROLE.TANK, affinity:'Natura', ai:'treant', city:['lindos','ullathorpe'], hp:86,dmg:14,arm:8,spd:3, skill:'roots', type:'normal'},
  {id:'demonio_menor', name:'Demonio Menor', key:'demon', role:ROLE.MAGE, affinity:'Fuego', ai:'caster', city:['arghal','caos'], hp:72,dmg:22,arm:4,spd:6, skill:'fireball', type:'normal'},
  {id:'dragon_juvenil', name:'Dragón Juvenil', key:'small_dragon', role:ROLE.FIGHTER, affinity:'Dragon', ai:'brute', city:['stronghold','caos'], hp:96,dmg:23,arm:8,spd:5, skill:'dragonBlood', type:'normal'},
];
ENEMY_ARCHETYPES.splice(0, ENEMY_ARCHETYPES.length, ...V72_NORMAL_MONSTERS, ...ELITE_ENEMIES);

BOSSES.sargento_rata = {...BOSSES.sargento_rata, name:'Rata Gigante de Nix', role:ROLE.TANK, affinity:'Veneno', hp:128,dmg:15,arm:5,spd:5, skill:'poison', spritePath:aoBossFullPath('sargento_rata'), fullSpritePath:aoBossFullPath('sargento_rata'), portraitPath:aoBossFullPath('sargento_rata')};
BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, name:'Titán de Raíz', role:ROLE.TANK, affinity:'Natura', hp:170,dmg:18,arm:9,spd:4, skill:'roots', spritePath:aoBossFullPath('ciervo_de_raiz'), fullSpritePath:aoBossFullPath('ciervo_de_raiz'), portraitPath:aoBossFullPath('ciervo_de_raiz')};
BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, hp:168,dmg:19,arm:10,spd:5};
BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, hp:162,dmg:25,arm:4,spd:8};
BOSSES.lich_menor = {...BOSSES.lich_menor, name:'Lich Demoníaco', hp:190,dmg:27,arm:5,spd:7, spritePath:aoBossFullPath('lich_menor'), fullSpritePath:aoBossFullPath('lich_menor'), portraitPath:aoBossFullPath('lich_menor')};
BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, name:'Dragón de Hierro', role:ROLE.TANK, affinity:'Dragon', hp:230,dmg:25,arm:11,spd:5, skill:'dragonBlood', spritePath:aoBossFullPath('rey_de_hierro'), fullSpritePath:aoBossFullPath('rey_de_hierro'), portraitPath:aoBossFullPath('rey_de_hierro')};
BOSSES.avatar_caos = {...BOSSES.avatar_caos, name:'Dragón del Caos', role:ROLE.MAGE, affinity:'Arcano', hp:310,dmg:32,arm:8,spd:7, spritePath:aoBossFullPath('avatar_caos'), fullSpritePath:aoBossFullPath('avatar_caos'), portraitPath:aoBossFullPath('avatar_caos')};

makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  const full = aoHeroFullPath(base.id);
  return {...base, uid:uid('h'), fullSpritePath:full, portraitPath:aoHeroPortraitCleanPath(base.id), battleSpritePath:full, spritePath:full, level, xp:0, maxHp:base.hp+scale*6, hp:base.hp+scale*6, equipment:{item:null}, status:{}, temp:{}, wounded:false, dead:false, isEnemy:false};
};

makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.18 : 1.06;
  const hp = Math.round((t.hp + level*6) * mult);
  const full = elite ? aoEliteFullPath(t.key) : aoMonsterFullPath(t.key);
  const portrait = elite ? aoElitePortraitPath(t.key) : aoMonsterPortraitPath(t.key);
  return {...t, uid:uid('e'), fullSpritePath:full, portraitPath:portrait, battleSpritePath:full, spritePath:full, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite};
};

makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*12;
  const full = b.fullSpritePath || b.spritePath || aoBossFullPath(id);
  return {...b, uid:uid('b'), className:b.className || 'MVP', boss:true, spritePath:full, fullSpritePath:full, portraitPath:full, battleSpritePath:full, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite:true};
};

// === v7.2 balance calibration pass A ===
BOSSES.sargento_rata = {...BOSSES.sargento_rata, hp:108,dmg:12,arm:4};
BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, hp:148,dmg:15,arm:8};
BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, hp:148,dmg:17,arm:9};
BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, hp:142,dmg:22,arm:4};
BOSSES.lich_menor = {...BOSSES.lich_menor, hp:166,dmg:23,arm:5};
BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, hp:198,dmg:22,arm:10};
BOSSES.avatar_caos = {...BOSSES.avatar_caos, hp:260,dmg:28,arm:8};

// === v7.2 balance calibration pass B ===
BOSSES.sargento_rata = {...BOSSES.sargento_rata, hp:94,dmg:10,arm:3};
BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, hp:126,dmg:13,arm:7};
BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, hp:130,dmg:15,arm:8};
BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, hp:126,dmg:19,arm:3};
BOSSES.lich_menor = {...BOSSES.lich_menor, hp:144,dmg:20,arm:4};
BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, hp:170,dmg:20,arm:9};
BOSSES.avatar_caos = {...BOSSES.avatar_caos, hp:220,dmg:24,arm:6};

makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.05 : 0.92;
  const hp = Math.round((t.hp + level*5) * mult);
  const full = elite ? aoEliteFullPath(t.key) : aoMonsterFullPath(t.key);
  const portrait = elite ? aoElitePortraitPath(t.key) : aoMonsterPortraitPath(t.key);
  return {...t, uid:uid('e'), fullSpritePath:full, portraitPath:portrait, battleSpritePath:full, spritePath:full, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite};
};
makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  const full = b.fullSpritePath || b.spritePath || aoBossFullPath(id);
  return {...b, uid:uid('b'), className:b.className || 'MVP', boss:true, spritePath:full, fullSpritePath:full, portraitPath:full, battleSpritePath:full, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, isEnemy:true, elite:true};
};


// === v8 final polish pass: coherent sprites, monster roster, stable portraits ===
function v8HeroFullPath(id){ return `assets/ao/heroes/full/${id}.png`; }
function v8HeroPortraitPath(id){ return `assets/ao/heroes/portraits/${id}.png`; }
function v8MonsterFullPath(key){ return `assets/ao/monsters/full/${key}.png`; }
function v8MonsterPortraitPath(key){ return `assets/ao/monsters/portraits/${key}.png`; }
function v8EliteFullPath(key){ return `assets/ao/elites/full/${key}.png`; }
function v8ElitePortraitPath(key){ return `assets/ao/elites/portraits/${key}.png`; }
function v8BossFullPath(id){ return `assets/ao/bosses/full/${id}.png`; }
function v8BossPortraitPath(id){ return `assets/ao/bosses/portraits/${id}.png`; }

const V8_MONSTER_KEY_FALLBACK = {
  blackwolf:'wolf',
  giant_rat:'rat',
  red_spider:'spider',
  green_spider:'spider',
  small_dragon:'dragon',
  blue_dragon:'dragon',
  red_dragon:'dragon',
  beetle:'beetle',
  bear:'bear',
  scorpion:'scorpion',
  snake:'snake',
  titan:'titan',
  treant:'treant',
  skeleton:'skeleton',
  zombie:'zombie',
  orc:'orc',
  demon:'demon',
  bat:'bat',
  boar:'boar'
};
function v8MonsterResolvedKey(key){ return V8_MONSTER_KEY_FALLBACK[key] || key; }

const V8_NORMAL_ENEMIES = [
  {id:'rata_nix', name:'Rata de Alcantarilla', key:'rat', role:ROLE.FIGHTER, affinity:'Veneno', ai:'pack', city:['nix'], hp:30,dmg:8,arm:1,spd:8, skill:'strike', type:'normal'},
  {id:'serpiente_cobra', name:'Serpiente Cobra', key:'snake', role:ROLE.ASSASSIN, affinity:'Veneno', ai:'venom', city:['nix','ullathorpe'], hp:34,dmg:10,arm:0,spd:10, skill:'poison', type:'normal'},
  {id:'lobo_gris', name:'Lobo Gris', key:'wolf', role:ROLE.FIGHTER, affinity:'Natura', ai:'pack', city:['ullathorpe','banderbill'], hp:46,dmg:12,arm:2,spd:9, skill:'strike', type:'normal'},
  {id:'lobo_negro', name:'Lobo Negro', key:'blackwolf', role:ROLE.ASSASSIN, affinity:'Sombra', ai:'pack', city:['ullathorpe','arghal'], hp:54,dmg:15,arm:2,spd:10, skill:'dirtyHit', type:'normal'},
  {id:'arana_negra', name:'Araña Negra', key:'spider', role:ROLE.ASSASSIN, affinity:'Veneno', ai:'venom', city:['ullathorpe','arghal'], hp:50,dmg:13,arm:2,spd:8, skill:'poison', type:'normal'},
  {id:'escorpion_califa', name:'Escorpión Califa', key:'scorpion', role:ROLE.FIGHTER, affinity:'Tierra', ai:'charge', city:['nix','stronghold'], hp:50,dmg:13,arm:4,spd:6, skill:'strike', type:'normal'},
  {id:'ogro_de_piedra', name:'Ogro de Piedra', key:'beetle', role:ROLE.TANK, affinity:'Metal', ai:'brute', city:['banderbill','stronghold'], hp:82,dmg:15,arm:8,spd:3, skill:'shieldWall', type:'normal'},
  {id:'titan_de_raiz', name:'Titán de Raíz', key:'treant', role:ROLE.TANK, affinity:'Natura', ai:'treant', city:['lindos','ullathorpe'], hp:90,dmg:15,arm:8,spd:3, skill:'roots', type:'normal'},
  {id:'esqueleto_errante', name:'Esqueleto Errante', key:'skeleton', role:ROLE.FIGHTER, affinity:'Sombra', ai:'pack', city:['arghal'], hp:58,dmg:15,arm:4,spd:6, skill:'strike', type:'normal'},
  {id:'demonio_menor', name:'Demonio Menor', key:'demon', role:ROLE.MAGE, affinity:'Fuego', ai:'caster', city:['arghal','caos'], hp:76,dmg:22,arm:4,spd:6, skill:'fireball', type:'normal'},
  {id:'dragon_juvenil', name:'Dragón Juvenil', key:'dragon', role:ROLE.FIGHTER, affinity:'Dragon', ai:'brute', city:['stronghold','caos'], hp:102,dmg:24,arm:8,spd:5, skill:'dragonBlood', type:'normal'},
  {id:'titan_negro', name:'Titán Negro', key:'titan', role:ROLE.TANK, affinity:'Tierra', ai:'brute', city:['stronghold','caos'], hp:110,dmg:21,arm:10,spd:3, skill:'shieldWall', type:'normal'}
];
ENEMY_ARCHETYPES.splice(0, ENEMY_ARCHETYPES.length, ...V8_NORMAL_ENEMIES, ...ELITE_ENEMIES);

BOSSES.sargento_rata = {...BOSSES.sargento_rata, name:'Rata Gigante de Nix', affinity:'Veneno', hp:98,dmg:11,arm:3,spd:5, skill:'poison'};
BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, name:'Ciervo de Raíz', affinity:'Natura', hp:132,dmg:14,arm:7,spd:5, skill:'roots'};
BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, hp:136,dmg:16,arm:8,spd:5, skill:'shieldWall'};
BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, hp:132,dmg:20,arm:4,spd:8, skill:'iceShard'};
BOSSES.lich_menor = {...BOSSES.lich_menor, name:'Lich Menor', hp:152,dmg:21,arm:5,spd:7, skill:'shadowStep'};
BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, name:'Titán de Hierro', affinity:'Metal', hp:182,dmg:22,arm:10,spd:4, skill:'repair'};
BOSSES.avatar_caos = {...BOSSES.avatar_caos, name:'Dragón del Caos', affinity:'Arcano', hp:236,dmg:27,arm:7,spd:7, skill:'apokaNuclear'};

makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  const full = v8HeroFullPath(base.id);
  return {
    ...base,
    uid:uid('h'),
    spritePath:full,
    fullSpritePath:full,
    portraitPath:v8HeroPortraitPath(base.id),
    battleSpritePath:full,
    level, xp:0,
    maxHp:base.hp + scale*6,
    hp:base.hp + scale*6,
    equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, wounded:false, dead:false, isEnemy:false
  };
};

makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.08 : 0.94;
  const hp = Math.round((t.hp + level*5) * mult);
  const key = v8MonsterResolvedKey(t.key);
  const full = elite ? v8EliteFullPath(t.key) : v8MonsterFullPath(key);
  const portrait = elite ? v8ElitePortraitPath(t.key) : v8MonsterPortraitPath(key);
  return {
    ...t,
    uid:uid('e'),
    spritePath:full,
    fullSpritePath:full,
    portraitPath:portrait,
    battleSpritePath:full,
    level, maxHp:hp, hp,
    equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite
  };
};

makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*8;
  const full = v8BossFullPath(id);
  return {
    ...b,
    uid:uid('b'), className:b.className || 'MVP', boss:true,
    spritePath:full,
    fullSpritePath:full,
    portraitPath:v8BossPortraitPath(id),
    battleSpritePath:full,
    level, maxHp:hp, hp,
    equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite:true
  };
};


// === v9 niquelado final pass ===
function v9HeroFullPath(id){ return `assets/ao/heroes/full/${id}.png`; }
function v9HeroPortraitPath(id){ return `assets/ao/heroes/portraits/${id}.png`; }
function v9HeroCombatPath(id){ return `assets/ao/heroes/combat_right/${id}.png`; }
function v9MonsterFullPath(key){ return `assets/ao/monsters/full/${key}.png`; }
function v9MonsterPortraitPath(key){ return `assets/ao/monsters/portraits/${key}.png`; }
function v9MonsterCombatPath(key){ return `assets/ao/monsters/combat_left/${key}.png`; }
function v9EliteFullPath(key){ return `assets/ao/elites/full/${key}.png`; }
function v9ElitePortraitPath(key){ return `assets/ao/elites/portraits/${key}.png`; }
function v9EliteCombatPath(key){ return `assets/ao/elites/combat_left/${key}.png`; }
function v9BossFullPath(id){ return `assets/ao/bosses/full/${id}.png`; }
function v9BossPortraitPath(id){ return `assets/ao/bosses/portraits/${id}.png`; }
function v9BossCombatPath(id){ return `assets/ao/bosses/combat_left/${id}.png`; }

makeHero = function(id, level=1){
  const base = clone(byId(HEROES,id));
  const scale = level-1;
  return {
    ...base,
    uid:uid('h'),
    spritePath:v9HeroFullPath(base.id),
    fullSpritePath:v9HeroFullPath(base.id),
    portraitPath:v9HeroPortraitPath(base.id),
    battleSpritePath:v9HeroCombatPath(base.id),
    level, xp:0,
    maxHp:base.hp + scale*7,
    hp:base.hp + scale*7,
    equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, wounded:false, dead:false, isEnemy:false
  };
};
makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 1.00 : 0.88;
  const hp = Math.round((t.hp + level*5) * mult);
  const key = v8MonsterResolvedKey(t.key);
  const full = elite ? v9EliteFullPath(t.key) : v9MonsterFullPath(key);
  const portrait = elite ? v9ElitePortraitPath(t.key) : v9MonsterPortraitPath(key);
  const battle = elite ? v9EliteCombatPath(t.key) : v9MonsterCombatPath(key);
  return {...t, uid:uid('e'), spritePath:full, fullSpritePath:full, portraitPath:portrait, battleSpritePath:battle, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite};
};
makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = b.hp + level*7;
  const full = v9BossFullPath(id);
  return {...b, uid:uid('b'), className:b.className || 'MVP', boss:true, spritePath:full, fullSpritePath:full, portraitPath:v9BossPortraitPath(id), battleSpritePath:v9BossCombatPath(id), level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite:true };
};

// === v9.1 softer enemy pass ===
makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 0.76 : 0.62;
  const hp = Math.max(16, Math.round((t.hp + level*4) * mult));
  const dmg = Math.max(2, Math.round(t.dmg * (elite ? 0.90 : 0.82)));
  const arm = Math.max(0, Math.round(t.arm * (elite ? 0.95 : 0.82)));
  const key = v8MonsterResolvedKey(t.key);
  const full = elite ? v9EliteFullPath(t.key) : v9MonsterFullPath(key);
  const portrait = elite ? v9ElitePortraitPath(t.key) : v9MonsterPortraitPath(key);
  const battle = elite ? v9EliteCombatPath(t.key) : v9MonsterCombatPath(key);
  return {...t, dmg, arm, uid:uid('e'), spritePath:full, fullSpritePath:full, portraitPath:portrait, battleSpritePath:battle, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite};
};
makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = Math.max(40, Math.round((b.hp + level*5) * 0.72));
  const dmg = Math.max(4, Math.round(b.dmg * 0.84));
  const arm = Math.max(0, Math.round(b.arm * 0.90));
  const full = v9BossFullPath(id);
  return {...b, dmg, arm, uid:uid('b'), className:b.className || 'MVP', boss:true, spritePath:full, fullSpritePath:full, portraitPath:v9BossPortraitPath(id), battleSpritePath:v9BossCombatPath(id), level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite:true };
};

// === v9.2 tuned toward ~60% sim winrate ===
makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 0.88 : 0.74;
  const hp = Math.max(18, Math.round((t.hp + level*4.5) * mult));
  const dmg = Math.max(2, Math.round(t.dmg * (elite ? 0.98 : 0.90)));
  const arm = Math.max(0, Math.round(t.arm * (elite ? 1.00 : 0.90)));
  const key = v8MonsterResolvedKey(t.key);
  const full = elite ? v9EliteFullPath(t.key) : v9MonsterFullPath(key);
  const portrait = elite ? v9ElitePortraitPath(t.key) : v9MonsterPortraitPath(key);
  const battle = elite ? v9EliteCombatPath(t.key) : v9MonsterCombatPath(key);
  return {...t, dmg, arm, uid:uid('e'), spritePath:full, fullSpritePath:full, portraitPath:portrait, battleSpritePath:battle, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite};
};
makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = Math.max(52, Math.round((b.hp + level*6) * 0.86));
  const dmg = Math.max(4, Math.round(b.dmg * 0.94));
  const arm = Math.max(0, Math.round(b.arm * 0.96));
  const full = v9BossFullPath(id);
  return {...b, dmg, arm, uid:uid('b'), className:b.className || 'MVP', boss:true, spritePath:full, fullSpritePath:full, portraitPath:v9BossPortraitPath(id), battleSpritePath:v9BossCombatPath(id), level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite:true };
};

// === v9.3 midpoint enemy tuning ===
makeEnemy = function(template, level=1, elite=false){
  const t = clone(template);
  const mult = elite ? 0.83 : 0.69;
  const hp = Math.max(18, Math.round((t.hp + level*4.2) * mult));
  const dmg = Math.max(2, Math.round(t.dmg * (elite ? 0.94 : 0.86)));
  const arm = Math.max(0, Math.round(t.arm * (elite ? 0.97 : 0.86)));
  const key = v8MonsterResolvedKey(t.key);
  const full = elite ? v9EliteFullPath(t.key) : v9MonsterFullPath(key);
  const portrait = elite ? v9ElitePortraitPath(t.key) : v9MonsterPortraitPath(key);
  const battle = elite ? v9EliteCombatPath(t.key) : v9MonsterCombatPath(key);
  return {...t, dmg, arm, uid:uid('e'), spritePath:full, fullSpritePath:full, portraitPath:portrait, battleSpritePath:battle, level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite};
};
makeBoss = function(id, level=1){
  const b = clone(BOSSES[id]);
  const hp = Math.max(46, Math.round((b.hp + level*5.5) * 0.79));
  const dmg = Math.max(4, Math.round(b.dmg * 0.89));
  const arm = Math.max(0, Math.round(b.arm * 0.93));
  const full = v9BossFullPath(id);
  return {...b, dmg, arm, uid:uid('b'), className:b.className || 'MVP', boss:true, spritePath:full, fullSpritePath:full, portraitPath:v9BossPortraitPath(id), battleSpritePath:v9BossCombatPath(id), level, maxHp:hp, hp, equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite:true };
};

// === v10 ghostfix: stable monster visuals + death modes ===
(() => {
  const GHOST_PORTRAIT = 'assets/ui/ghost_portrait.png';
  const GHOST_FULL = 'assets/ui/ghost_full.png';
  const GHOST_MONSTER = 'assets/ui/ghost_monster.png';
  function heroFull(id){ return `assets/ao/heroes/full/${id}.png`; }
  function heroPortrait(id){ return `assets/ao/heroes/portraits/${id}.png`; }
  function heroCombat(id){ return `assets/ao/heroes/combat_right/${id}.png`; }
  function monsterFull(key){ return `assets/ao/monsters/full/${key}.png`; }
  function monsterPortrait(key){ return `assets/ao/monsters/portraits/${key}.png`; }
  function monsterCombat(key){ return `assets/ao/monsters/combat_left/${key}.png`; }
  function eliteFull(key){ return `assets/ao/elites/full/${key}.png`; }
  function elitePortrait(key){ return `assets/ao/elites/portraits/${key}.png`; }
  function eliteCombat(key){ return `assets/ao/elites/combat_left/${key}.png`; }

  const MONSTER_SET = [
    {id:'rata_nix', name:'Rata de Alcantarilla', key:'rat', role:ROLE.FIGHTER, affinity:'Veneno', ai:'pack', city:['nix','banderbill'], hp:28,dmg:7,arm:1,spd:8, skill:'strike', type:'normal'},
    {id:'serpiente_cobra', name:'Serpiente Cobra', key:'snake', role:ROLE.ASSASSIN, affinity:'Veneno', ai:'venom', city:['nix','ullathorpe'], hp:30,dmg:9,arm:0,spd:10, skill:'poison', type:'normal'},
    {id:'jabali_feroz', name:'Jabalí Feroz', key:'boar', role:ROLE.FIGHTER, affinity:'Tierra', ai:'charge', city:['nix','stronghold'], hp:42,dmg:12,arm:3,spd:6, skill:'strike', type:'normal'},
    {id:'lobo_gris', name:'Lobo Gris', key:'wolf', role:ROLE.FIGHTER, affinity:'Natura', ai:'pack', city:['ullathorpe','banderbill'], hp:42,dmg:11,arm:2,spd:9, skill:'strike', type:'normal'},
    {id:'lobo_negro', name:'Lobo Negro', key:'blackwolf', role:ROLE.ASSASSIN, affinity:'Sombra', ai:'pack', city:['ullathorpe','arghal'], hp:48,dmg:13,arm:2,spd:10, skill:'dirtyHit', type:'normal'},
    {id:'arana_verde', name:'Araña Verde', key:'green_spider', role:ROLE.ASSASSIN, affinity:'Veneno', ai:'venom', city:['ullathorpe','lindos'], hp:46,dmg:12,arm:2,spd:8, skill:'poison', type:'normal'},
    {id:'arana_roja', name:'Araña Roja', key:'red_spider', role:ROLE.ASSASSIN, affinity:'Fuego', ai:'venom', city:['arghal','caos'], hp:52,dmg:14,arm:2,spd:8, skill:'poison', type:'normal'},
    {id:'escorpion_califa', name:'Escorpión Califa', key:'scorpion', role:ROLE.FIGHTER, affinity:'Tierra', ai:'charge', city:['nix','stronghold'], hp:48,dmg:12,arm:4,spd:6, skill:'strike', type:'normal'},
    {id:'escarabajo_gigante', name:'Escarabajo Gigante', key:'beetle', role:ROLE.TANK, affinity:'Metal', ai:'brute', city:['banderbill','stronghold'], hp:70,dmg:13,arm:8,spd:3, skill:'shieldWall', type:'normal'},
    {id:'arbol_viviente', name:'Árbol Viviente', key:'treant', role:ROLE.TANK, affinity:'Natura', ai:'treant', city:['lindos','ullathorpe'], hp:78,dmg:14,arm:8,spd:3, skill:'roots', type:'normal'},
    {id:'esqueleto_errante', name:'Esqueleto Errante', key:'skeleton', role:ROLE.FIGHTER, affinity:'Sombra', ai:'pack', city:['arghal'], hp:54,dmg:14,arm:4,spd:6, skill:'strike', type:'normal'},
    {id:'demonio_menor', name:'Demonio Menor', key:'demon', role:ROLE.MAGE, affinity:'Fuego', ai:'caster', city:['arghal','caos'], hp:72,dmg:20,arm:4,spd:6, skill:'fireball', type:'normal'},
    {id:'dragon_juvenil', name:'Dragón Juvenil', key:'small_dragon', role:ROLE.FIGHTER, affinity:'Dragon', ai:'brute', city:['stronghold','caos'], hp:92,dmg:21,arm:8,spd:5, skill:'dragonBlood', type:'normal'},
    {id:'dragon_rojo', name:'Dragón Rojo', key:'red_dragon', role:ROLE.FIGHTER, affinity:'Dragon', ai:'brute', city:['caos'], hp:110,dmg:24,arm:9,spd:5, skill:'dragonBlood', type:'normal'},
    {id:'titan_negro', name:'Titán Negro', key:'titan', role:ROLE.TANK, affinity:'Tierra', ai:'brute', city:['stronghold','caos'], hp:116,dmg:20,arm:10,spd:3, skill:'shieldWall', type:'normal'}
  ];
  ENEMY_ARCHETYPES.splice(0, ENEMY_ARCHETYPES.length, ...MONSTER_SET, ...ELITE_ENEMIES);

  const BOSS_VISUALS = {
    sargento_rata: {kind:'monster', key:'giant_rat', name:'Rata Gigante de Nix', affinity:'Veneno', role:ROLE.TANK, hp:96,dmg:11,arm:3,spd:5, skill:'poison'},
    ciervo_de_raiz: {kind:'monster', key:'treant', name:'Titán de Raíz', affinity:'Natura', role:ROLE.TANK, hp:126,dmg:13,arm:7,spd:4, skill:'roots'},
    capitan_corrupto: {kind:'elite', key:'guardia_corrupto', name:'Capitán Corrupto', affinity:'Metal', role:ROLE.TANK, hp:132,dmg:16,arm:8,spd:5, skill:'shieldWall'},
    archimaga_vidrio: {kind:'elite', key:'mago_oscuro', name:'Archimaga del Vidrio', affinity:'Arcano', role:ROLE.MAGE, hp:128,dmg:20,arm:4,spd:8, skill:'iceShard'},
    lich_menor: {kind:'monster', key:'skeleton', name:'Lich Menor', affinity:'Sombra', role:ROLE.MAGE, hp:148,dmg:21,arm:4,spd:7, skill:'shadowStep'},
    rey_de_hierro: {kind:'monster', key:'titan', name:'Titán de Hierro', affinity:'Metal', role:ROLE.TANK, hp:180,dmg:22,arm:10,spd:4, skill:'repair'},
    avatar_caos: {kind:'monster', key:'red_dragon', name:'Dragón del Caos', affinity:'Arcano', role:ROLE.MAGE, hp:228,dmg:27,arm:7,spd:7, skill:'apokaNuclear'}
  };
  Object.keys(BOSS_VISUALS).forEach(id => { BOSSES[id] = {...BOSSES[id], ...BOSS_VISUALS[id]}; });

  makeHero = function(id, level=1){
    const base = clone(byId(HEROES,id));
    const scale = level - 1;
    const full = heroFull(base.id), portrait = heroPortrait(base.id), battle = heroCombat(base.id);
    return {
      ...base,
      uid: uid('h'),
      spritePath: full,
      fullSpritePath: full,
      portraitPath: portrait,
      battleSpritePath: battle,
      deathMode: 'ghost',
      deathPortraitPath: GHOST_PORTRAIT,
      deathSpritePath: GHOST_FULL,
      level, xp:0,
      maxHp: base.hp + scale*6,
      hp: base.hp + scale*6,
      equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, wounded:false, dead:false, isEnemy:false
    };
  };

  makeEnemy = function(template, level=1, elite=false){
    const t = clone(template);
    const mult = elite ? 1.05 : 0.90;
    const hp = Math.round((t.hp + level*5) * mult);
    const full = elite ? eliteFull(t.key) : monsterFull(t.key);
    const portrait = elite ? elitePortrait(t.key) : monsterPortrait(t.key);
    const battle = elite ? eliteCombat(t.key) : monsterCombat(t.key);
    return {
      ...t,
      uid: uid('e'),
      spritePath: full,
      fullSpritePath: full,
      portraitPath: portrait,
      battleSpritePath: battle,
      deathMode: elite ? 'ghost' : 'vanish',
      deathPortraitPath: elite ? GHOST_PORTRAIT : '',
      deathSpritePath: elite ? GHOST_FULL : '',
      level, maxHp: hp, hp,
      equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite
    };
  };

  makeBoss = function(id, level=1){
    const b = clone(BOSSES[id]);
    const hp = b.hp + level*8;
    const kind = b.kind || 'monster';
    const key = b.key || 'dragon';
    const full = kind==='elite' ? eliteFull(key) : monsterFull(key);
    const portrait = kind==='elite' ? elitePortrait(key) : monsterPortrait(key);
    const battle = kind==='elite' ? eliteCombat(key) : monsterCombat(key);
    const ghost = kind==='elite';
    return {
      ...b,
      uid: uid('b'),
      className: b.className || 'MVP',
      boss: true,
      spritePath: full,
      fullSpritePath: full,
      portraitPath: portrait,
      battleSpritePath: battle,
      deathMode: ghost ? 'ghost' : 'vanish',
      deathPortraitPath: ghost ? GHOST_PORTRAIT : '',
      deathSpritePath: ghost ? GHOST_FULL : '',
      level, maxHp: hp, hp,
      equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite:true
    };
  };

  this.AO_GHOST_PORTRAIT = GHOST_PORTRAIT;
  this.AO_GHOST_FULL = GHOST_FULL;
  this.AO_GHOST_MONSTER = GHOST_MONSTER;
})();


// === v11 FINAL ROSTER + CLEAN SPRITES ===
Object.assign(SKILLS, {
  stormCall:{name:'Tormenta',kind:'aoe',power:22,visual:'bolt',special:true,affinity:'Rayo',title:'TORMENTA',text:'{actor} abre la mano. La sala aprende a temer al cielo.'},
  thunderArrow:{name:'Flecha de Trueno',kind:'damage',power:19,visual:'bolt',special:true,affinity:'Rayo',title:'Flecha de Trueno',text:'La flecha de {actor} llega antes que el sonido.'},
  staticShield:{name:'Escudo Estático',kind:'guardAlly',power:18,visual:'bolt',special:true,affinity:'Rayo',title:'Escudo Estático',text:'Un escudo de chispas se cierra alrededor de la frontline.'},
  blessedLight:{name:'Resplandor Bendito',kind:'heal',power:30,visual:'heal',special:true,affinity:'Luz',title:'Resplandor Bendito',text:'La luz vuelve a coser lo que la pelea abrió.'},
  nightCut:{name:'Corte Nocturno',kind:'execute',power:30,visual:'shadow',special:true,affinity:'Sombra',title:'Corte Nocturno',text:'{actor} corta donde la sombra ya había señalado.'},
  darkHarvest:{name:'Cosecha Oscura',kind:'damage',power:21,visual:'shadow',special:true,affinity:'Sombra',title:'Cosecha Oscura',text:'La armadura de {actor} bebe silencio.'},
  flameAxe:{name:'Hachazo Ígneo',kind:'damage',power:21,visual:'fire',special:true,affinity:'Fuego',title:'Hachazo Ígneo',text:'El arma prende justo antes de caer.'},
  flameBurst:{name:'Llamarada',kind:'aoe',power:24,visual:'fire',special:true,affinity:'Fuego',title:'Llamarada',text:'La llama no elige objetivo; elige habitación.'},
  burningRage:{name:'Furia Ardiente',kind:'berserk',power:24,visual:'fire',special:true,affinity:'Fuego',title:'Furia Ardiente',text:'{actor} convierte heridas en combustible.'},
  blizzard:{name:'Ventisca',kind:'slow',power:18,visual:'ice',special:true,affinity:'Hielo',title:'Ventisca',text:'El frío roba ritmo a los enemigos.'},
  frostShield:{name:'Escudo de Escarcha',kind:'guardAlly',power:20,visual:'ice',special:true,affinity:'Hielo',title:'Escudo de Escarcha',text:'El hielo se vuelve armadura antes de romperse.'},
  iceArmor:{name:'Armadura Helada',kind:'guard',power:22,visual:'ice',special:true,affinity:'Hielo',title:'Armadura Helada',text:'El golpe entra en el hielo y sale cansado.'},
  stomp:{name:'Pisotón',kind:'damage',power:18,visual:'earth',special:true,affinity:'Tierra',title:'Pisotón',text:'La tierra protesta debajo del enemigo.'},
  stoneRoot:{name:'Raíz de Piedra',kind:'slow',power:16,visual:'earth',special:true,affinity:'Tierra',title:'Raíz de Piedra',text:'Ni suelo ni piedra quieren que el enemigo avance.'},
  earthQuake:{name:'Golpe Sísmico',kind:'aoe',power:22,visual:'earth',special:true,affinity:'Tierra',title:'Golpe Sísmico',text:'La frontline enemiga pierde el equilibrio y la fe.'},
  bloom:{name:'Florecer',kind:'heal',power:27,visual:'nature',special:true,affinity:'Natura',title:'Florecer',text:'Donde había sangre, brota algo verde.'},
  wildShot:{name:'Disparo Salvaje',kind:'damage',power:19,visual:'arrow',special:true,affinity:'Natura',title:'Disparo Salvaje',text:'La flecha trae barro, hojas y mala intención.'},
  vitalGrowth:{name:'Crecimiento Vital',kind:'buff',power:6,visual:'nature',special:true,affinity:'Natura',title:'Crecimiento Vital',text:'La compañía respira como bosque después de lluvia.'},
  arcaneRay:{name:'Rayo Arcano',kind:'damage',power:21,visual:'arcane',special:true,affinity:'Arcano',title:'Rayo Arcano',text:'La magia sale recta, limpia y equivocada para el enemigo.'},
  arcaneNova:{name:'Nova Arcana',kind:'aoe',power:25,visual:'arcane',special:true,affinity:'Arcano',title:'Nova Arcana',text:'Todo el aire alrededor de {actor} se vuelve símbolo.'},
  voidSeal:{name:'Sello del Vacío',kind:'slow',power:19,visual:'arcane',special:true,affinity:'Arcano',title:'Sello del Vacío',text:'El vacío no golpea: cancela.'},
  toxicFlask:{name:'Frasco Tóxico',kind:'poison',power:16,visual:'poison',special:true,affinity:'Veneno',title:'Frasco Tóxico',text:'Un cristal se rompe y la sala aprende a toser.'},
  poisonDagger:{name:'Puñal Venenoso',kind:'poison',power:18,visual:'poison',special:true,affinity:'Veneno',title:'Puñal Venenoso',text:'No duele al entrar. Ese es el problema.'},
  toxicCloud:{name:'Nube Nociva',kind:'poison',power:20,visual:'poison',special:true,affinity:'Veneno',title:'Nube Nociva',text:'El veneno no corre. Espera.'},
  corrosiveDart:{name:'Dardo Corrosivo',kind:'poison',power:17,visual:'poison',special:true,affinity:'Veneno',title:'Dardo Corrosivo',text:'La punta del dardo no busca carne: busca futuro.'}
});
Object.assign(AFFINITIES, {
  Rayo:{icon:'⚡',color:'#7bd7ff',t1:'+SPD y 15% de segundo golpe',t2:'descarga en cadena al inicio',t3:'tormenta inicial'},
  Luz:{icon:'✨',color:'#fff089',t1:'+curación',t2:'escudo inicial',t3:'los fantasmas esperan fogata'},
  Sombra:{icon:'🌑',color:'#b189ff',t1:'focus backline',t2:'ejecuta objetivos bajos',t3:'muerte alimenta daño'},
  Fuego:{icon:'🔥',color:'#ff7a45',t1:'+10% daño',t2:'splash al criticar',t3:'apoka menor inicial'},
  Hielo:{icon:'❄️',color:'#aee8ff',t1:'ralentiza',t2:'congela a veces',t3:'prisión helada'},
  Tierra:{icon:'⛰️',color:'#d0aa6b',t1:'+ARM',t2:'bloqueo inicial',t3:'muralla viva'},
  Natura:{icon:'🌿',color:'#83dc83',t1:'regeneración',t2:'raíces',t3:'raíces grupales'},
  Arcano:{icon:'🔮',color:'#d79cff',t1:'eco mágico',t2:'skills cargan antes',t3:'doble eco'},
  Veneno:{icon:'☠️',color:'#a7e06a',t1:'DoT',t2:'anti-heal',t3:'plaga'}
});
HEROES.splice(0,HEROES.length,...[
  {id:'mjolinir',name:'Terraske',title:'Guerrero de Rayo',icon:'⚔️',race:'Enano',className:'Guerrero',role:ROLE.TANK,affinity:'Rayo',tags:['common', 'nix', 'rare'],hp:82,dmg:13,arm:11,spd:4,skill:'thunderHammer',passive:'Rayo: activa sinergias de 2/4.',recruit:'“Terraske se une a la compañía.”',death:'Terraske cae y su alma queda atada al camino.'},
  {id:'aelion',name:'Ölwe',title:'Mago de Rayo',icon:'⚔️',race:'Humano',className:'Mago',role:ROLE.MAGE,affinity:'Rayo',tags:['common', 'ullathorpe', 'common'],hp:48,dmg:21,arm:3,spd:7,skill:'stormCall',passive:'Rayo: activa sinergias de 2/4.',recruit:'“Ölwe se une a la compañía.”',death:'Ölwe cae y su alma queda atada al camino.'},
  {id:'vera',name:'Vera',title:'Cazador de Rayo',icon:'⚔️',race:'Elfa',className:'Cazador',role:ROLE.ARCHER,affinity:'Rayo',tags:['common', 'banderbill', 'common'],hp:56,dmg:17,arm:4,spd:10,skill:'thunderArrow',passive:'Rayo: activa sinergias de 2/4.',recruit:'“Vera se une a la compañía.”',death:'Vera cae y su alma queda atada al camino.'},
  {id:'torvald',name:'Torvald',title:'Paladín de Rayo',icon:'⚔️',race:'Humano',className:'Paladín',role:ROLE.TANK,affinity:'Rayo',tags:['common', 'lindos', 'common'],hp:74,dmg:13,arm:9,spd:5,skill:'staticShield',passive:'Rayo: activa sinergias de 2/4.',recruit:'“Torvald se une a la compañía.”',death:'Torvald cae y su alma queda atada al camino.'},
  {id:'seraphine',name:'Seraphine',title:'Clérigo de Luz',icon:'⚔️',race:'Humana',className:'Clérigo',role:ROLE.HEALER,affinity:'Luz',tags:['common', 'arghal', 'rare'],hp:52,dmg:11,arm:4,spd:6,skill:'heal',passive:'Luz: activa sinergias de 2/4.',recruit:'“Seraphine se une a la compañía.”',death:'Seraphine cae y su alma queda atada al camino.'},
  {id:'aldren',name:'Aeliat',title:'Paladín de Luz',icon:'⚔️',race:'Humano',className:'Paladín',role:ROLE.TANK,affinity:'Luz',tags:['common', 'stronghold', 'common'],hp:76,dmg:12,arm:10,spd:4,skill:'holyStrike',passive:'Luz: activa sinergias de 2/4.',recruit:'“Aeliat se une a la compañía.”',death:'Aeliat cae y su alma queda atada al camino.'},
  {id:'yenna',name:'Yenna',title:'Bandido de Luz',icon:'⚔️',race:'Humana',className:'Bandido',role:ROLE.FIGHTER,affinity:'Luz',tags:['common', 'nix', 'common'],hp:58,dmg:14,arm:4,spd:8,skill:'holyStrike',passive:'Luz: activa sinergias de 2/4.',recruit:'“Yenna se une a la compañía.”',death:'Yenna cae y su alma queda atada al camino.'},
  {id:'lucien',name:'Lucien',title:'Sacerdote de Luz',icon:'⚔️',race:'Humano',className:'Sacerdote',role:ROLE.HEALER,affinity:'Luz',tags:['common', 'ullathorpe', 'common'],hp:50,dmg:13,arm:4,spd:6,skill:'blessedLight',passive:'Luz: activa sinergias de 2/4.',recruit:'“Lucien se une a la compañía.”',death:'Lucien cae y su alma queda atada al camino.'},
  {id:'oran',name:'Oran',title:'Ladrón de Sombra',icon:'⚔️',race:'Humano',className:'Ladrón',role:ROLE.ASSASSIN,affinity:'Sombra',tags:['common', 'banderbill', 'rare'],hp:58,dmg:18,arm:3,spd:11,skill:'shadowStep',passive:'Sombra: activa sinergias de 2/4.',recruit:'“Oran se une a la compañía.”',death:'Oran cae y su alma queda atada al camino.'},
  {id:'salk',name:'Salk',title:'Bandido de Sombra',icon:'⚔️',race:'Humano',className:'Bandido',role:ROLE.ASSASSIN,affinity:'Sombra',tags:['common', 'lindos', 'common'],hp:64,dmg:17,arm:5,spd:9,skill:'dirtyHit',passive:'Sombra: activa sinergias de 2/4.',recruit:'“Salk se une a la compañía.”',death:'Salk cae y su alma queda atada al camino.'},
  {id:'nyx',name:'Nyx',title:'Asesina de Sombra',icon:'⚔️',race:'Elfa',className:'Asesina',role:ROLE.ASSASSIN,affinity:'Sombra',tags:['common', 'arghal', 'common'],hp:52,dmg:20,arm:3,spd:12,skill:'nightCut',passive:'Sombra: activa sinergias de 2/4.',recruit:'“Nyx se une a la compañía.”',death:'Nyx cae y su alma queda atada al camino.'},
  {id:'varrek',name:'Varrek',title:'Caballero Oscuro de Sombra',icon:'⚔️',race:'Humano',className:'Caballero Oscuro',role:ROLE.FIGHTER,affinity:'Sombra',tags:['common', 'stronghold', 'common'],hp:72,dmg:17,arm:8,spd:6,skill:'darkHarvest',passive:'Sombra: activa sinergias de 2/4.',recruit:'“Varrek se une a la compañía.”',death:'Varrek cae y su alma queda atada al camino.'},
  {id:'ignus',name:'Ignus',title:'Mago de Fuego',icon:'⚔️',race:'Humano',className:'Mago',role:ROLE.MAGE,affinity:'Fuego',tags:['common', 'nix', 'rare'],hp:46,dmg:22,arm:2,spd:7,skill:'fireball',passive:'Fuego: activa sinergias de 2/4.',recruit:'“Ignus se une a la compañía.”',death:'Ignus cae y su alma queda atada al camino.'},
  {id:'ragnar',name:'Ragnar',title:'Guerrero de Fuego',icon:'⚔️',race:'Humano',className:'Guerrero',role:ROLE.FIGHTER,affinity:'Fuego',tags:['common', 'ullathorpe', 'common'],hp:78,dmg:17,arm:7,spd:5,skill:'flameAxe',passive:'Fuego: activa sinergias de 2/4.',recruit:'“Ragnar se une a la compañía.”',death:'Ragnar cae y su alma queda atada al camino.'},
  {id:'selka',name:'Selka',title:'Hechicera de Fuego',icon:'⚔️',race:'Humana',className:'Hechicera',role:ROLE.MAGE,affinity:'Fuego',tags:['common', 'banderbill', 'common'],hp:44,dmg:23,arm:2,spd:8,skill:'flameBurst',passive:'Fuego: activa sinergias de 2/4.',recruit:'“Selka se une a la compañía.”',death:'Selka cae y su alma queda atada al camino.'},
  {id:'brakka',name:'Brakka',title:'Berserker de Fuego',icon:'⚔️',race:'Orca',className:'Berserker',role:ROLE.FIGHTER,affinity:'Fuego',tags:['common', 'lindos', 'common'],hp:82,dmg:18,arm:6,spd:5,skill:'burningRage',passive:'Fuego: activa sinergias de 2/4.',recruit:'“Brakka se une a la compañía.”',death:'Brakka cae y su alma queda atada al camino.'},
  {id:'eir',name:'Eir',title:'Mago de Hielo',icon:'⚔️',race:'Humana',className:'Mago',role:ROLE.MAGE,affinity:'Hielo',tags:['common', 'arghal', 'rare'],hp:46,dmg:20,arm:3,spd:7,skill:'blizzard',passive:'Hielo: activa sinergias de 2/4.',recruit:'“Eir se une a la compañía.”',death:'Eir cae y su alma queda atada al camino.'},
  {id:'kael',name:'Kael',title:'Cazador de Hielo',icon:'⚔️',race:'Elfo',className:'Cazador',role:ROLE.ARCHER,affinity:'Hielo',tags:['common', 'stronghold', 'common'],hp:54,dmg:16,arm:4,spd:10,skill:'arrowRain',passive:'Hielo: activa sinergias de 2/4.',recruit:'“Kael se une a la compañía.”',death:'Kael cae y su alma queda atada al camino.'},
  {id:'freya',name:'Freya',title:'Invocadora de Hielo',icon:'⚔️',race:'Humana',className:'Invocadora',role:ROLE.SUPPORT,affinity:'Hielo',tags:['common', 'nix', 'common'],hp:56,dmg:14,arm:5,spd:7,skill:'frostShield',passive:'Hielo: activa sinergias de 2/4.',recruit:'“Freya se une a la compañía.”',death:'Freya cae y su alma queda atada al camino.'},
  {id:'hrod',name:'Hrod',title:'Guardián de Hielo',icon:'⚔️',race:'Enano',className:'Guardián',role:ROLE.TANK,affinity:'Hielo',tags:['common', 'ullathorpe', 'common'],hp:86,dmg:11,arm:13,spd:3,skill:'iceArmor',passive:'Hielo: activa sinergias de 2/4.',recruit:'“Hrod se une a la compañía.”',death:'Hrod cae y su alma queda atada al camino.'},
  {id:'durgan',name:'Durgan',title:'Guerrero de Tierra',icon:'⚔️',race:'Enano',className:'Guerrero',role:ROLE.TANK,affinity:'Tierra',tags:['common', 'banderbill', 'rare'],hp:88,dmg:11,arm:13,spd:3,skill:'shieldWall',passive:'Tierra: activa sinergias de 2/4.',recruit:'“Durgan se une a la compañía.”',death:'Durgan cae y su alma queda atada al camino.'},
  {id:'brom',name:'Brom',title:'Guardián de Tierra',icon:'⚔️',race:'Humano',className:'Guardián',role:ROLE.TANK,affinity:'Tierra',tags:['common', 'lindos', 'common'],hp:82,dmg:13,arm:11,spd:4,skill:'stomp',passive:'Tierra: activa sinergias de 2/4.',recruit:'“Brom se une a la compañía.”',death:'Brom cae y su alma queda atada al camino.'},
  {id:'tara',name:'Tara',title:'Druida de Tierra',icon:'⚔️',race:'Humana',className:'Druida',role:ROLE.SUPPORT,affinity:'Tierra',tags:['common', 'arghal', 'common'],hp:64,dmg:13,arm:7,spd:6,skill:'stoneRoot',passive:'Tierra: activa sinergias de 2/4.',recruit:'“Tara se une a la compañía.”',death:'Tara cae y su alma queda atada al camino.'},
  {id:'gorn',name:'Gorn',title:'Paladín de Tierra',icon:'⚔️',race:'Enano',className:'Paladín',role:ROLE.FIGHTER,affinity:'Tierra',tags:['common', 'stronghold', 'common'],hp:78,dmg:15,arm:10,spd:4,skill:'earthQuake',passive:'Tierra: activa sinergias de 2/4.',recruit:'“Gorn se une a la compañía.”',death:'Gorn cae y su alma queda atada al camino.'},
  {id:'runa',name:'Runa',title:'Cazador de Natura',icon:'⚔️',race:'Elfa',className:'Cazador',role:ROLE.SUPPORT,affinity:'Natura',tags:['common', 'nix', 'rare'],hp:56,dmg:15,arm:5,spd:9,skill:'roots',passive:'Natura: activa sinergias de 2/4.',recruit:'“Runa se une a la compañía.”',death:'Runa cae y su alma queda atada al camino.'},
  {id:'ariana',name:'Ariana',title:'Druida de Natura',icon:'⚔️',race:'Elfa',className:'Druida',role:ROLE.HEALER,affinity:'Natura',tags:['common', 'ullathorpe', 'common'],hp:58,dmg:13,arm:5,spd:7,skill:'bloom',passive:'Natura: activa sinergias de 2/4.',recruit:'“Ariana se une a la compañía.”',death:'Ariana cae y su alma queda atada al camino.'},
  {id:'lethar',name:'Lethar',title:'Explorador de Natura',icon:'⚔️',race:'Elfo',className:'Explorador',role:ROLE.ARCHER,affinity:'Natura',tags:['common', 'banderbill', 'common'],hp:60,dmg:17,arm:4,spd:10,skill:'wildShot',passive:'Natura: activa sinergias de 2/4.',recruit:'“Lethar se une a la compañía.”',death:'Lethar cae y su alma queda atada al camino.'},
  {id:'myr',name:'Myr',title:'Chamán de Natura',icon:'⚔️',race:'Humano',className:'Chamán',role:ROLE.SUPPORT,affinity:'Natura',tags:['common', 'lindos', 'common'],hp:62,dmg:13,arm:5,spd:7,skill:'vitalGrowth',passive:'Natura: activa sinergias de 2/4.',recruit:'“Myr se une a la compañía.”',death:'Myr cae y su alma queda atada al camino.'},
  {id:'lyria',name:'Lyria',title:'Mago de Arcano',icon:'⚔️',race:'Humana',className:'Mago',role:ROLE.MAGE,affinity:'Arcano',tags:['common', 'arghal', 'rare'],hp:42,dmg:21,arm:2,spd:6,skill:'apoca',passive:'Arcano: activa sinergias de 2/4.',recruit:'“Lyria se une a la compañía.”',death:'Lyria cae y su alma queda atada al camino.'},
  {id:'zael',name:'Zael',title:'Sabio de Arcano',icon:'⚔️',race:'Humano',className:'Sabio',role:ROLE.SUPPORT,affinity:'Arcano',tags:['common', 'stronghold', 'common'],hp:56,dmg:18,arm:4,spd:7,skill:'arcaneRay',passive:'Arcano: activa sinergias de 2/4.',recruit:'“Zael se une a la compañía.”',death:'Zael cae y su alma queda atada al camino.'},
  {id:'celes',name:'Celes',title:'Hechicera de Arcano',icon:'⚔️',race:'Elfa',className:'Hechicera',role:ROLE.MAGE,affinity:'Arcano',tags:['common', 'nix', 'common'],hp:44,dmg:22,arm:2,spd:8,skill:'arcaneNova',passive:'Arcano: activa sinergias de 2/4.',recruit:'“Celes se une a la compañía.”',death:'Celes cae y su alma queda atada al camino.'},
  {id:'mordain',name:'Mordain',title:'Arcanista de Arcano',icon:'⚔️',race:'Humano',className:'Arcanista',role:ROLE.MAGE,affinity:'Arcano',tags:['common', 'ullathorpe', 'common'],hp:52,dmg:20,arm:4,spd:6,skill:'voidSeal',passive:'Arcano: activa sinergias de 2/4.',recruit:'“Mordain se une a la compañía.”',death:'Mordain cae y su alma queda atada al camino.'},
  {id:'vexa',name:'Vexa',title:'Alquimista de Veneno',icon:'⚔️',race:'Humana',className:'Alquimista',role:ROLE.SUPPORT,affinity:'Veneno',tags:['common', 'banderbill', 'rare'],hp:56,dmg:14,arm:5,spd:8,skill:'toxicFlask',passive:'Veneno: activa sinergias de 2/4.',recruit:'“Vexa se une a la compañía.”',death:'Vexa cae y su alma queda atada al camino.'},
  {id:'skarn',name:'Skarn',title:'Asesino de Veneno',icon:'⚔️',race:'Humano',className:'Asesino',role:ROLE.ASSASSIN,affinity:'Veneno',tags:['common', 'lindos', 'common'],hp:56,dmg:18,arm:3,spd:11,skill:'poisonDagger',passive:'Veneno: activa sinergias de 2/4.',recruit:'“Skarn se une a la compañía.”',death:'Skarn cae y su alma queda atada al camino.'},
  {id:'mirel',name:'Mirel',title:'Bruja de Veneno',icon:'⚔️',race:'Elfa',className:'Bruja',role:ROLE.MAGE,affinity:'Veneno',tags:['common', 'arghal', 'common'],hp:46,dmg:20,arm:3,spd:7,skill:'toxicCloud',passive:'Veneno: activa sinergias de 2/4.',recruit:'“Mirel se une a la compañía.”',death:'Mirel cae y su alma queda atada al camino.'},
  {id:'drez',name:'Drez',title:'Cazador de Veneno',icon:'⚔️',race:'Humano',className:'Cazador',role:ROLE.ARCHER,affinity:'Veneno',tags:['common', 'stronghold', 'common'],hp:58,dmg:16,arm:4,spd:10,skill:'corrosiveDart',passive:'Veneno: activa sinergias de 2/4.',recruit:'“Drez se une a la compañía.”',death:'Drez cae y su alma queda atada al camino.'}
]);
STARTERS.splice(0,STARTERS.length,'mjolinir','aelion','aldren');

const V11_GHOST_FULL='assets/v11/ui/ghost_full.png';
const V11_GHOST_PORTRAIT='assets/v11/ui/ghost_portrait.png';
function v11HeroFull(id){return `assets/v11/heroes/full/${id}.png`;}
function v11HeroPortrait(id){return `assets/v11/heroes/portraits/${id}.png`;}
function v11HeroCombat(id){return `assets/v11/heroes/combat_right/${id}.png`;}
function v11MonsterFull(key){return `assets/v11/monsters/full/${key}.png`;}
function v11MonsterPortrait(key){return `assets/v11/monsters/portraits/${key}.png`;}
function v11MonsterCombat(key){return `assets/v11/monsters/combat_left/${key}.png`;}
function v11EliteFull(key){return `assets/v11/elites/full/${key}.png`;}
function v11ElitePortrait(key){return `assets/v11/elites/portraits/${key}.png`;}
function v11EliteCombat(key){return `assets/v11/elites/combat_left/${key}.png`;}
function v11BossFull(id){return `assets/v11/bosses/full/${id}.png`;}
function v11BossPortrait(id){return `assets/v11/bosses/portraits/${id}.png`;}
function v11BossCombat(id){return `assets/v11/bosses/combat_left/${id}.png`;}

const V11_ELITES=[
 {id:'ladron_muelle',name:'Ladrón de Muelle',key:'ladron_muelle',role:ROLE.ASSASSIN,affinity:'Sombra',ai:'assassin',city:['nix'],hp:42,dmg:10,arm:1,spd:11,skill:'dirtyHit',type:'elite'},
 {id:'bandido_camino',name:'Bandido del Camino',key:'bandido_camino',role:ROLE.FIGHTER,affinity:'Sombra',ai:'fighter',city:['ullathorpe','banderbill'],hp:58,dmg:14,arm:4,spd:7,skill:'dirtyHit',type:'elite'},
 {id:'guardia_corrupto',name:'Guardia Corrupto',key:'guardia_corrupto',role:ROLE.TANK,affinity:'Tierra',ai:'tank',city:['banderbill'],hp:74,dmg:13,arm:9,spd:4,skill:'shieldWall',type:'elite'},
 {id:'cazador_banderbill',name:'Cazador de Banderbill',key:'cazador_banderbill',role:ROLE.ARCHER,affinity:'Hielo',ai:'archer',city:['banderbill'],hp:56,dmg:16,arm:4,spd:9,skill:'arrowRain',type:'elite'},
 {id:'paladin_caido',name:'Paladín Caído',key:'paladin_caido',role:ROLE.TANK,affinity:'Luz',ai:'tank',city:['lindos','stronghold'],hp:82,dmg:15,arm:10,spd:4,skill:'holyStrike',type:'elite'},
 {id:'mago_oscuro',name:'Mago Oscuro',key:'mago_oscuro',role:ROLE.MAGE,affinity:'Arcano',ai:'mage',city:['lindos','arghal'],hp:52,dmg:22,arm:3,spd:7,skill:'apoca',type:'elite'},
 {id:'clerigo_renegado',name:'Clérigo Renegado',key:'clerigo_renegado',role:ROLE.HEALER,affinity:'Luz',ai:'healer',city:['lindos'],hp:62,dmg:13,arm:5,spd:6,skill:'heal',type:'elite'},
 {id:'nigromante_arghal',name:'Nigromante de Arghal',key:'nigromante_arghal',role:ROLE.MAGE,affinity:'Sombra',ai:'mage',city:['arghal','caos'],hp:60,dmg:24,arm:4,spd:7,skill:'shadowStep',type:'elite'},
 {id:'asesino_arghal',name:'Asesino de Arghal',key:'asesino_arghal',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'assassin',city:['arghal','caos'],hp:58,dmg:21,arm:3,spd:12,skill:'poisonDagger',type:'elite'},
 {id:'orco_guerrero',name:'Orco Guerrero',key:'orco_guerrero',role:ROLE.FIGHTER,affinity:'Fuego',ai:'fighter',city:['stronghold','caos'],hp:88,dmg:18,arm:7,spd:5,skill:'flameAxe',type:'elite'},
 {id:'brujo_caos',name:'Brujo del Caos',key:'brujo_caos',role:ROLE.MAGE,affinity:'Arcano',ai:'mage',city:['caos'],hp:70,dmg:27,arm:5,spd:7,skill:'apokaNuclear',type:'elite'}
];
ELITE_ENEMIES.splice(0,ELITE_ENEMIES.length,...V11_ELITES);
const V11_MONSTERS=[
 {id:'rata_nix',name:'Rata de Alcantarilla',key:'rat',role:ROLE.FIGHTER,affinity:'Veneno',ai:'pack',city:['nix'],hp:26,dmg:7,arm:1,spd:8,skill:'strike',type:'normal'},
 {id:'serpiente_cobra',name:'Serpiente Cobra',key:'snake',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'venom',city:['nix','ullathorpe'],hp:30,dmg:9,arm:0,spd:10,skill:'poison',type:'normal'},
 {id:'jabali_feroz',name:'Jabalí Feroz',key:'boar',role:ROLE.FIGHTER,affinity:'Tierra',ai:'charge',city:['nix','stronghold'],hp:42,dmg:12,arm:3,spd:6,skill:'strike',type:'normal'},
 {id:'lobo_gris',name:'Lobo Gris',key:'wolf',role:ROLE.FIGHTER,affinity:'Natura',ai:'pack',city:['ullathorpe','banderbill'],hp:42,dmg:11,arm:2,spd:9,skill:'strike',type:'normal'},
 {id:'lobo_negro',name:'Lobo Negro',key:'blackwolf',role:ROLE.ASSASSIN,affinity:'Sombra',ai:'pack',city:['ullathorpe','arghal'],hp:48,dmg:13,arm:2,spd:10,skill:'dirtyHit',type:'normal'},
 {id:'arana_caverna',name:'Araña de Caverna',key:'spider',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'venom',city:['ullathorpe','arghal'],hp:46,dmg:12,arm:2,spd:8,skill:'poison',type:'normal'},
 {id:'escorpion_califa',name:'Escorpión Califa',key:'scorpion',role:ROLE.FIGHTER,affinity:'Tierra',ai:'charge',city:['nix','stronghold'],hp:48,dmg:12,arm:4,spd:6,skill:'strike',type:'normal'},
 {id:'slime_dorado',name:'Slime Dorado',key:'slime_gold',role:ROLE.UTILITY,affinity:'Arcano',ai:'caster',city:['lindos'],hp:46,dmg:13,arm:2,spd:5,skill:'arcaneRay',type:'normal'},
 {id:'golem_piedra',name:'Gólem de Piedra',key:'golem_stone',role:ROLE.TANK,affinity:'Tierra',ai:'brute',city:['banderbill','stronghold'],hp:82,dmg:15,arm:9,spd:3,skill:'shieldWall',type:'normal'},
 {id:'arbol_viviente',name:'Árbol Viviente',key:'treant',role:ROLE.TANK,affinity:'Natura',ai:'treant',city:['lindos','ullathorpe'],hp:88,dmg:15,arm:8,spd:3,skill:'roots',type:'normal'},
 {id:'demonio_menor',name:'Demonio Menor',key:'demon',role:ROLE.MAGE,affinity:'Fuego',ai:'caster',city:['arghal','caos'],hp:72,dmg:20,arm:4,spd:6,skill:'fireball',type:'normal'},
 {id:'dragon_juvenil',name:'Dragón Juvenil',key:'small_dragon',role:ROLE.FIGHTER,affinity:'Fuego',ai:'brute',city:['stronghold','caos'],hp:92,dmg:21,arm:8,spd:5,skill:'dragonBlood',type:'normal'},
 {id:'dragon_rojo',name:'Dragón Rojo',key:'red_dragon',role:ROLE.FIGHTER,affinity:'Fuego',ai:'brute',city:['caos'],hp:110,dmg:24,arm:9,spd:5,skill:'dragonBlood',type:'normal'}
];
ENEMY_ARCHETYPES.splice(0,ENEMY_ARCHETYPES.length,...V11_MONSTERS,...V11_ELITES);
Object.assign(BOSSES,{
 sargento_rata:{name:'Rata Gigante de Nix',key:'giant_rat',kind:'monster',role:ROLE.TANK,affinity:'Veneno',hp:96,dmg:11,arm:3,spd:5,skill:'poison'},
 ciervo_de_raiz:{name:'Árbol Azul Viviente',key:'treant',kind:'monster',role:ROLE.TANK,affinity:'Natura',hp:126,dmg:13,arm:7,spd:4,skill:'roots'},
 capitan_corrupto:{name:'Capitán Corrupto',key:'guardia_corrupto',kind:'elite',role:ROLE.TANK,affinity:'Tierra',hp:132,dmg:16,arm:8,spd:5,skill:'shieldWall'},
 archimaga_vidrio:{name:'Archimaga del Vidrio',key:'mago_oscuro',kind:'elite',role:ROLE.MAGE,affinity:'Arcano',hp:128,dmg:20,arm:4,spd:8,skill:'iceShard'},
 lich_menor:{name:'Lich Menor',key:'demon',kind:'monster',role:ROLE.MAGE,affinity:'Sombra',hp:148,dmg:21,arm:4,spd:7,skill:'shadowStep'},
 rey_de_hierro:{name:'Gólem Dorado',key:'golem_gold',kind:'monster',role:ROLE.TANK,affinity:'Tierra',hp:180,dmg:22,arm:10,spd:4,skill:'repair'},
 avatar_caos:{name:'Dragón del Caos',key:'red_dragon',kind:'monster',role:ROLE.MAGE,affinity:'Arcano',hp:228,dmg:27,arm:7,spd:7,skill:'apokaNuclear'}
});
makeHero=function(id,level=1){const base=clone(byId(HEROES,id));const scale=level-1;const full=v11HeroFull(base.id);return {...base,uid:uid('h'),spritePath:full,fullSpritePath:full,portraitPath:v11HeroPortrait(base.id),battleSpritePath:v11HeroCombat(base.id),deathMode:'ghost',deathPortraitPath:V11_GHOST_PORTRAIT,deathSpritePath:V11_GHOST_FULL,level,xp:0,maxHp:base.hp+scale*6,hp:base.hp+scale*6,equipment:{item:null},status:{},temp:{},itemUsed:{},wounded:false,dead:false,isEnemy:false};};
makeEnemy=function(template,level=1,elite=false){const t=clone(template);const mult=elite?1.02:.88;const hp=Math.round((t.hp+level*5)*mult);const full=elite?v11EliteFull(t.key):v11MonsterFull(t.key);return {...t,uid:uid('e'),spritePath:full,fullSpritePath:full,portraitPath:elite?v11ElitePortrait(t.key):v11MonsterPortrait(t.key),battleSpritePath:elite?v11EliteCombat(t.key):v11MonsterCombat(t.key),deathMode:elite?'ghost':'vanish',deathPortraitPath:elite?V11_GHOST_PORTRAIT:'',deathSpritePath:elite?V11_GHOST_FULL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite};};
makeBoss=function(id,level=1){const b=clone(BOSSES[id]);const hp=b.hp+level*8;const elite=b.kind==='elite';const full=elite?v11EliteFull(b.key):v11BossFull(id);return {...b,uid:uid('b'),className:b.className||'MVP',boss:true,spritePath:full,fullSpritePath:full,portraitPath:elite?v11ElitePortrait(b.key):v11BossPortrait(id),battleSpritePath:elite?v11EliteCombat(b.key):v11BossCombat(id),deathMode:elite?'ghost':'vanish',deathPortraitPath:elite?V11_GHOST_PORTRAIT:'',deathSpritePath:elite?V11_GHOST_FULL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite:true};};

// === v11.1 balance tuning after ghost rules ===
makeEnemy=function(template,level=1,elite=false){const t=clone(template);const mult=elite?.74:.58;const hp=Math.max(12,Math.round((t.hp+level*4)*mult));const dmg=Math.max(2,Math.round(t.dmg*(elite?.78:.68)));const arm=Math.max(0,Math.round(t.arm*(elite?.82:.70)));const full=elite?v11EliteFull(t.key):v11MonsterFull(t.key);return {...t,dmg,arm,uid:uid('e'),spritePath:full,fullSpritePath:full,portraitPath:elite?v11ElitePortrait(t.key):v11MonsterPortrait(t.key),battleSpritePath:elite?v11EliteCombat(t.key):v11MonsterCombat(t.key),deathMode:elite?'ghost':'vanish',deathPortraitPath:elite?V11_GHOST_PORTRAIT:'',deathSpritePath:elite?V11_GHOST_FULL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite};};
makeBoss=function(id,level=1){const b=clone(BOSSES[id]);const elite=b.kind==='elite';const hp=Math.max(35,Math.round((b.hp+level*6)*.58));const dmg=Math.max(4,Math.round(b.dmg*.72));const arm=Math.max(0,Math.round(b.arm*.76));const full=elite?v11EliteFull(b.key):v11BossFull(id);return {...b,dmg,arm,uid:uid('b'),className:b.className||'MVP',boss:true,spritePath:full,fullSpritePath:full,portraitPath:elite?v11ElitePortrait(b.key):v11BossPortrait(id),battleSpritePath:elite?v11EliteCombat(b.key):v11BossCombat(id),deathMode:elite?'ghost':'vanish',deathPortraitPath:elite?V11_GHOST_PORTRAIT:'',deathSpritePath:elite?V11_GHOST_FULL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite:true};};

// === v11.2 final balance correction: no runaway scaling ===
makeEnemy=function(template,level=1,elite=false){const t=clone(template);const mult=elite?.86:.70;const hp=Math.max(14,Math.round((t.hp+level*4.5)*mult));const dmg=Math.max(2,Math.round(t.dmg*(elite?.88:.78)));const arm=Math.max(0,Math.round(t.arm*(elite?.90:.78)));const full=elite?v11EliteFull(t.key):v11MonsterFull(t.key);return {...t,dmg,arm,uid:uid('e'),spritePath:full,fullSpritePath:full,portraitPath:elite?v11ElitePortrait(t.key):v11MonsterPortrait(t.key),battleSpritePath:elite?v11EliteCombat(t.key):v11MonsterCombat(t.key),deathMode:elite?'ghost':'vanish',deathPortraitPath:elite?V11_GHOST_PORTRAIT:'',deathSpritePath:elite?V11_GHOST_FULL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite};};
makeBoss=function(id,level=1){const b=clone(BOSSES[id]);const elite=b.kind==='elite';const hp=Math.max(45,Math.round((b.hp+level*6)*.72));const dmg=Math.max(4,Math.round(b.dmg*.86));const arm=Math.max(0,Math.round(b.arm*.88));const full=elite?v11EliteFull(b.key):v11BossFull(id);return {...b,dmg,arm,uid:uid('b'),className:b.className||'MVP',boss:true,spritePath:full,fullSpritePath:full,portraitPath:elite?v11ElitePortrait(b.key):v11BossPortrait(id),battleSpritePath:elite?v11EliteCombat(b.key):v11BossCombat(id),deathMode:elite?'ghost':'vanish',deathPortraitPath:elite?V11_GHOST_PORTRAIT:'',deathSpritePath:elite?V11_GHOST_FULL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite:true};};


// === v12 REAL SPRITES PASS ===
// Uses uploaded spritesheets directly: humanoid class sheets + monster sheets.
// Overrides only the visual paths and monster roster so v11 gameplay remains intact.
(() => {
  const V12_GHOST_PORTRAIT = 'assets/ui/ghost_portrait.png';
  const V12_GHOST_FULL = 'assets/ui/ghost_full.png';
  const H=(id)=>`assets/v12/heroes/full/${id}.png`;
  const HP=(id)=>`assets/v12/heroes/portraits/${id}.png`;
  const HC=(id)=>`assets/v12/heroes/combat/${id}.png`;
  const E=(key)=>`assets/v12/enemies/full/${key}.png`;
  const EP=(key)=>`assets/v12/enemies/portraits/${key}.png`;
  const EC=(key)=>`assets/v12/enemies/combat_left/${key}.png`;
  const B=(id)=>`assets/v12/bosses/full/${id}.png`;
  const BP=(id)=>`assets/v12/bosses/portraits/${id}.png`;
  const BC=(id)=>`assets/v12/bosses/combat_left/${id}.png`;

  const V12_MONSTERS = [
    {id:'rata_nix',name:'Rata de Alcantarilla',key:'rat',role:ROLE.FIGHTER,affinity:'Veneno',ai:'pack',city:['nix'],hp:28,dmg:7,arm:1,spd:8,skill:'strike',type:'normal'},
    {id:'rata_alfa',name:'Rata Alfa',key:'giant_rat',role:ROLE.TANK,affinity:'Veneno',ai:'brute',city:['nix','banderbill'],hp:42,dmg:9,arm:3,spd:5,skill:'poison',type:'normal'},
    {id:'serpiente_cobra',name:'Serpiente Cobra',key:'snake',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'venom',city:['nix','ullathorpe'],hp:30,dmg:9,arm:0,spd:10,skill:'poison',type:'normal'},
    {id:'lobo_gris',name:'Lobo Gris',key:'wolf',role:ROLE.FIGHTER,affinity:'Natura',ai:'pack',city:['ullathorpe','banderbill'],hp:44,dmg:11,arm:2,spd:9,skill:'strike',type:'normal'},
    {id:'lobo_negro',name:'Lobo Negro',key:'blackwolf',role:ROLE.ASSASSIN,affinity:'Sombra',ai:'pack',city:['ullathorpe','arghal'],hp:50,dmg:14,arm:2,spd:10,skill:'dirtyHit',type:'normal'},
    {id:'arana_cueva',name:'Araña de Cueva',key:'spider',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'venom',city:['ullathorpe','arghal'],hp:46,dmg:12,arm:2,spd:8,skill:'poison',type:'normal'},
    {id:'arana_verde',name:'Araña Verde',key:'green_spider',role:ROLE.ASSASSIN,affinity:'Natura',ai:'venom',city:['ullathorpe','lindos'],hp:48,dmg:12,arm:2,spd:8,skill:'roots',type:'normal'},
    {id:'arana_roja',name:'Araña Roja',key:'red_spider',role:ROLE.ASSASSIN,affinity:'Fuego',ai:'venom',city:['arghal','caos'],hp:52,dmg:14,arm:2,spd:8,skill:'fireball',type:'normal'},
    {id:'escorpion_califa',name:'Escorpión Califa',key:'scorpion',role:ROLE.FIGHTER,affinity:'Tierra',ai:'charge',city:['nix','stronghold'],hp:50,dmg:13,arm:4,spd:6,skill:'strike',type:'normal'},
    {id:'arbol_viviente',name:'Árbol Viviente',key:'treant',role:ROLE.TANK,affinity:'Natura',ai:'treant',city:['lindos','ullathorpe'],hp:82,dmg:14,arm:8,spd:3,skill:'roots',type:'normal'},
    {id:'golem_piedra',name:'Gólem de Piedra',key:'stone_golem',role:ROLE.TANK,affinity:'Tierra',ai:'brute',city:['stronghold','caos'],hp:98,dmg:18,arm:10,spd:3,skill:'shieldWall',type:'normal'},
    {id:'ojo_abismo',name:'Ojo del Abismo',key:'small_dragon',role:ROLE.MAGE,affinity:'Arcano',ai:'caster',city:['arghal','caos'],hp:72,dmg:20,arm:4,spd:7,skill:'apokaNuclear',type:'normal'},
    {id:'engendro_abismal',name:'Engendro Abismal',key:'abyss',role:ROLE.MAGE,affinity:'Sombra',ai:'caster',city:['arghal','caos'],hp:86,dmg:22,arm:4,spd:6,skill:'shadowStep',type:'normal'},
    {id:'golem_dorado',name:'Gólem Dorado',key:'gold_golem',role:ROLE.TANK,affinity:'Metal',ai:'brute',city:['stronghold','caos'],hp:116,dmg:22,arm:12,spd:3,skill:'repair',type:'normal'}
  ];
  ENEMY_ARCHETYPES.splice(0, ENEMY_ARCHETYPES.length, ...V12_MONSTERS, ...ELITE_ENEMIES);

  BOSSES.sargento_rata = {...BOSSES.sargento_rata, key:'giant_rat', kind:'monster', name:'Rata Reina de Nix', role:ROLE.TANK, affinity:'Veneno', hp:102,dmg:12,arm:4,spd:5,skill:'poison'};
  BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, key:'treant', kind:'monster', name:'Árbol Azul Antiguo', role:ROLE.TANK, affinity:'Natura', hp:138,dmg:15,arm:8,spd:4,skill:'roots'};
  BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, key:'stone_golem', kind:'monster', name:'Gólem del Capitán', role:ROLE.TANK, affinity:'Tierra', hp:142,dmg:18,arm:10,spd:4,skill:'shieldWall'};
  BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, key:'abyss', kind:'monster', name:'Horror de Cristal', role:ROLE.MAGE, affinity:'Arcano', hp:138,dmg:22,arm:5,spd:7,skill:'apokaNuclear'};
  BOSSES.lich_menor = {...BOSSES.lich_menor, key:'demon', kind:'monster', name:'Engendro Lich', role:ROLE.MAGE, affinity:'Sombra', hp:152,dmg:22,arm:5,spd:7,skill:'shadowStep'};
  BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, key:'gold_golem', kind:'monster', name:'Gólem Dorado de Hierro', role:ROLE.TANK, affinity:'Metal', hp:188,dmg:24,arm:12,spd:4,skill:'repair'};
  BOSSES.avatar_caos = {...BOSSES.avatar_caos, key:'red_dragon', kind:'monster', name:'Gólem Solar del Caos', role:ROLE.TANK, affinity:'Arcano', hp:238,dmg:28,arm:10,spd:5,skill:'apokaNuclear'};

  makeHero = function(id, level=1){
    const base = clone(byId(HEROES,id));
    const scale = level-1;
    return {
      ...base, uid:uid('h'),
      spritePath:H(base.id), fullSpritePath:H(base.id), portraitPath:HP(base.id), battleSpritePath:HC(base.id),
      deathMode:'ghost', deathPortraitPath:V12_GHOST_PORTRAIT, deathSpritePath:V12_GHOST_FULL,
      level, xp:0, maxHp:base.hp+scale*6, hp:base.hp+scale*6,
      equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, wounded:false, dead:false, isEnemy:false
    };
  };

  makeEnemy = function(template, level=1, elite=false){
    const t = clone(template);
    const mult = elite ? 1.00 : 0.90;
    const hp = Math.round((t.hp + level*5) * mult);
    const full = elite ? `assets/v12/heroes/full/${t.key||'varrek'}.png` : E(t.key);
    const portrait = elite ? `assets/v12/heroes/portraits/${t.key||'varrek'}.png` : EP(t.key);
    const battle = elite ? `assets/v12/heroes/combat/${t.key||'varrek'}.png` : EC(t.key);
    return {
      ...t, uid:uid('e'),
      spritePath:full, fullSpritePath:full, portraitPath:portrait, battleSpritePath:battle,
      deathMode:elite?'ghost':'vanish', deathPortraitPath:elite?V12_GHOST_PORTRAIT:'', deathSpritePath:elite?V12_GHOST_FULL:'',
      level, maxHp:hp, hp,
      equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite
    };
  };

  makeBoss = function(id, level=1){
    const b = clone(BOSSES[id]);
    const hp = b.hp + level*8;
    return {
      ...b, uid:uid('b'), className:b.className || 'MVP', boss:true,
      spritePath:B(id), fullSpritePath:B(id), portraitPath:BP(id), battleSpritePath:BC(id),
      deathMode:'vanish', deathPortraitPath:'', deathSpritePath:'',
      level, maxHp:hp, hp,
      equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite:true
    };
  };
})();


// === v12.1 elite real sprite routing ===
(() => {
  const V12_GHOST_PORTRAIT = 'assets/ui/ghost_portrait.png';
  const V12_GHOST_FULL = 'assets/ui/ghost_full.png';
  const E=(key)=>`assets/v12/enemies/full/${key}.png`;
  const EP=(key)=>`assets/v12/enemies/portraits/${key}.png`;
  const EC=(key)=>`assets/v12/enemies/combat_left/${key}.png`;
  const EF=(key)=>`assets/v12/elites/full/${key}.png`;
  const EFP=(key)=>`assets/v12/elites/portraits/${key}.png`;
  const EFC=(key)=>`assets/v12/elites/combat/${key}.png`;
  makeEnemy = function(template, level=1, elite=false){
    const t = clone(template);
    const mult = elite ? 1.00 : 0.90;
    const hp = Math.round((t.hp + level*5) * mult);
    const full = elite ? EF(t.key) : E(t.key);
    const portrait = elite ? EFP(t.key) : EP(t.key);
    const battle = elite ? EFC(t.key) : EC(t.key);
    return {
      ...t, uid:uid('e'),
      spritePath:full, fullSpritePath:full, portraitPath:portrait, battleSpritePath:battle,
      deathMode:elite?'ghost':'vanish', deathPortraitPath:elite?V12_GHOST_PORTRAIT:'', deathSpritePath:elite?V12_GHOST_FULL:'',
      level, maxHp:hp, hp,
      equipment:{item:null}, status:{}, temp:{}, itemUsed:{}, isEnemy:true, elite
    };
  };
})();


// === v14.1 polish: coherent displayed enemy names, sprites untouched ===
(() => {
  const V14_1_MONSTERS = [
    {id:'gato_callejero',name:'Gato Callejero',key:'rat',role:ROLE.FIGHTER,affinity:'Veneno',ai:'pack',city:['nix'],hp:28,dmg:7,arm:1,spd:8,skill:'strike',type:'normal'},
    {id:'oso_blanco',name:'Oso Blanco',key:'giant_rat',role:ROLE.TANK,affinity:'Hielo',ai:'brute',city:['nix','ullathorpe'],hp:52,dmg:11,arm:4,spd:5,skill:'strike',type:'normal'},
    {id:'serpiente_cobra',name:'Serpiente Cobra',key:'snake',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'venom',city:['nix','ullathorpe'],hp:30,dmg:9,arm:0,spd:10,skill:'poison',type:'normal'},
    {id:'lobo_gris',name:'Lobo Gris',key:'wolf',role:ROLE.FIGHTER,affinity:'Natura',ai:'pack',city:['ullathorpe','banderbill'],hp:44,dmg:11,arm:2,spd:9,skill:'strike',type:'normal'},
    {id:'lobo_negro',name:'Lobo Negro',key:'blackwolf',role:ROLE.ASSASSIN,affinity:'Sombra',ai:'pack',city:['ullathorpe','arghal'],hp:50,dmg:14,arm:2,spd:10,skill:'dirtyHit',type:'normal'},
    {id:'arana_cueva',name:'Araña de Cueva',key:'spider',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'venom',city:['ullathorpe','arghal'],hp:46,dmg:12,arm:2,spd:8,skill:'poison',type:'normal'},
    {id:'arana_verde',name:'Araña Verde',key:'green_spider',role:ROLE.ASSASSIN,affinity:'Natura',ai:'venom',city:['ullathorpe','lindos'],hp:48,dmg:12,arm:2,spd:8,skill:'roots',type:'normal'},
    {id:'arana_roja',name:'Araña Roja',key:'red_spider',role:ROLE.ASSASSIN,affinity:'Fuego',ai:'venom',city:['arghal','caos'],hp:52,dmg:14,arm:2,spd:8,skill:'fireball',type:'normal'},
    {id:'escorpion_arcano',name:'Escorpión Arcano',key:'scorpion',role:ROLE.FIGHTER,affinity:'Arcano',ai:'charge',city:['nix','stronghold'],hp:50,dmg:13,arm:4,spd:6,skill:'strike',type:'normal'},
    {id:'arbol_viviente',name:'Árbol Viviente',key:'treant',role:ROLE.TANK,affinity:'Natura',ai:'treant',city:['lindos','ullathorpe'],hp:82,dmg:14,arm:8,spd:3,skill:'roots',type:'normal'},
    {id:'golem_piedra',name:'Gólem de Piedra',key:'stone_golem',role:ROLE.TANK,affinity:'Tierra',ai:'brute',city:['stronghold','caos'],hp:98,dmg:18,arm:10,spd:3,skill:'shieldWall',type:'normal'},
    {id:'fuego_fatuo_abismal',name:'Fuego Fatuo Abismal',key:'small_dragon',role:ROLE.MAGE,affinity:'Arcano',ai:'caster',city:['arghal','caos'],hp:72,dmg:20,arm:4,spd:7,skill:'apokaNuclear',type:'normal'},
    {id:'abominacion_abismal',name:'Abominación Abismal',key:'abyss',role:ROLE.MAGE,affinity:'Sombra',ai:'caster',city:['arghal','caos'],hp:86,dmg:22,arm:4,spd:6,skill:'shadowStep',type:'normal'},
    {id:'golem_dorado',name:'Gólem Dorado',key:'gold_golem',role:ROLE.TANK,affinity:'Metal',ai:'brute',city:['stronghold','caos'],hp:116,dmg:22,arm:12,spd:3,skill:'repair',type:'normal'}
  ];
  ENEMY_ARCHETYPES.splice(0, ENEMY_ARCHETYPES.length, ...V14_1_MONSTERS, ...ELITE_ENEMIES);
  BOSSES.sargento_rata = {...BOSSES.sargento_rata, key:'giant_rat', kind:'monster', name:'Oso Blanco de Nix', role:ROLE.TANK, affinity:'Hielo', hp:108,dmg:13,arm:5,spd:5,skill:'strike'};
  BOSSES.ciervo_de_raiz = {...BOSSES.ciervo_de_raiz, key:'treant', kind:'monster', name:'Árbol Azul Antiguo', role:ROLE.TANK, affinity:'Natura', hp:138,dmg:15,arm:8,spd:4,skill:'roots'};
  BOSSES.capitan_corrupto = {...BOSSES.capitan_corrupto, key:'stone_golem', kind:'monster', name:'Gólem del Capitán', role:ROLE.TANK, affinity:'Tierra', hp:142,dmg:18,arm:10,spd:4,skill:'shieldWall'};
  BOSSES.archimaga_vidrio = {...BOSSES.archimaga_vidrio, key:'abyss', kind:'monster', name:'Horror de Cristal', role:ROLE.MAGE, affinity:'Arcano', hp:138,dmg:22,arm:5,spd:7,skill:'apokaNuclear'};
  BOSSES.lich_menor = {...BOSSES.lich_menor, key:'abyss', kind:'monster', name:'Engendro Lich', role:ROLE.MAGE, affinity:'Sombra', hp:152,dmg:22,arm:5,spd:7,skill:'shadowStep'};
  BOSSES.rey_de_hierro = {...BOSSES.rey_de_hierro, key:'gold_golem', kind:'monster', name:'Gólem Dorado de Hierro', role:ROLE.TANK, affinity:'Metal', hp:188,dmg:24,arm:12,spd:4,skill:'repair'};
  BOSSES.avatar_caos = {...BOSSES.avatar_caos, key:'gold_golem', kind:'monster', name:'Gólem Solar del Caos', role:ROLE.TANK, affinity:'Arcano', hp:238,dmg:28,arm:10,spd:5,skill:'apokaNuclear'};
})();


// === v14.2 FINAL POLISH: hero lore sprites + dark-red NPC elites ===
(() => {
  const H=(id)=>`assets/v12/heroes/full/${id}.png`;
  const HP=(id)=>`assets/v12/heroes/portraits/${id}.png`;
  const HC=(id)=>`assets/v12/heroes/combat/${id}.png`;
  const E=(key)=>`assets/v12/enemies/full/${key}.png`;
  const EP=(key)=>`assets/v12/enemies/portraits/${key}.png`;
  const EC=(key)=>`assets/v12/enemies/combat_left/${key}.png`;
  const EF=(key)=>`assets/v12/elites/full/${key}.png`;
  const EFP=(key)=>`assets/v12/elites/portraits/${key}.png`;
  const EFC=(key)=>`assets/v12/elites/combat/${key}.png`;
  const B=(id)=>`assets/v12/bosses/full/${id}.png`;
  const BP=(id)=>`assets/v12/bosses/portraits/${id}.png`;
  const BC=(id)=>`assets/v12/bosses/combat_left/${id}.png`;
  const GHOST_CITIZEN='assets/ui/ghost_full.png';
  const GHOST_CITIZEN_P='assets/ui/ghost_portrait.png';
  const GHOST_CRIMINAL='assets/ui/ghost_criminal.png';
  const GHOST_CRIMINAL_P='assets/ui/ghost_criminal_portrait.png';

  const V14_2_ELITES=[
    {id:'ladron_muelle',name:'Ladrón Rojo del Muelle',key:'ladron_muelle',role:ROLE.ASSASSIN,affinity:'Sombra',ai:'assassin',city:['nix'],hp:42,dmg:10,arm:1,spd:11,skill:'dirtyHit',type:'elite'},
    {id:'bandido_camino',name:'Bandido Carmesí',key:'bandido_camino',role:ROLE.FIGHTER,affinity:'Sombra',ai:'fighter',city:['ullathorpe','banderbill'],hp:58,dmg:14,arm:4,spd:7,skill:'dirtyHit',type:'elite'},
    {id:'guardia_corrupto',name:'Guardia Corrupto',key:'guardia_corrupto',role:ROLE.TANK,affinity:'Tierra',ai:'tank',city:['banderbill'],hp:74,dmg:13,arm:9,spd:4,skill:'shieldWall',type:'elite'},
    {id:'cazador_banderbill',name:'Cazador Renegado',key:'cazador_banderbill',role:ROLE.ARCHER,affinity:'Hielo',ai:'archer',city:['banderbill'],hp:56,dmg:16,arm:4,spd:9,skill:'arrowRain',type:'elite'},
    {id:'paladin_caido',name:'Paladín Caído',key:'paladin_caido',role:ROLE.TANK,affinity:'Luz',ai:'tank',city:['lindos','stronghold'],hp:82,dmg:15,arm:10,spd:4,skill:'holyStrike',type:'elite'},
    {id:'mago_oscuro',name:'Mago Oscuro',key:'mago_oscuro',role:ROLE.MAGE,affinity:'Arcano',ai:'mage',city:['lindos','arghal'],hp:52,dmg:22,arm:3,spd:7,skill:'apoca',type:'elite'},
    {id:'clerigo_renegado',name:'Clérigo Renegado',key:'clerigo_renegado',role:ROLE.HEALER,affinity:'Luz',ai:'healer',city:['lindos'],hp:62,dmg:13,arm:5,spd:6,skill:'heal',type:'elite'},
    {id:'nigromante_arghal',name:'Nigromante Carmesí',key:'nigromante_arghal',role:ROLE.MAGE,affinity:'Sombra',ai:'mage',city:['arghal','caos'],hp:60,dmg:24,arm:4,spd:7,skill:'shadowStep',type:'elite'},
    {id:'asesino_arghal',name:'Asesino Carmesí',key:'asesino_arghal',role:ROLE.ASSASSIN,affinity:'Veneno',ai:'assassin',city:['arghal','caos'],hp:58,dmg:21,arm:3,spd:12,skill:'poisonDagger',type:'elite'},
    {id:'orco_guerrero',name:'Orco del Traje Rojo',key:'orco_guerrero',role:ROLE.FIGHTER,affinity:'Fuego',ai:'fighter',city:['stronghold','caos'],hp:88,dmg:18,arm:7,spd:5,skill:'flameAxe',type:'elite'},
    {id:'brujo_caos',name:'Brujo del Caos',key:'brujo_caos',role:ROLE.MAGE,affinity:'Arcano',ai:'mage',city:['caos'],hp:70,dmg:27,arm:5,spd:7,skill:'apokaNuclear',type:'elite'}
  ];
  ELITE_ENEMIES.splice(0,ELITE_ENEMIES.length,...V14_2_ELITES);
  // Keep normal monsters and bosses from v14.1; only replace humanoid NPC/elite visuals and labels.
  ENEMY_ARCHETYPES.splice(0,ENEMY_ARCHETYPES.length,...ENEMY_ARCHETYPES.filter(e=>e.type!=='elite'),...V14_2_ELITES);

  makeHero=function(id,level=1){
    const base=clone(byId(HEROES,id)); const scale=level-1;
    return {...base,uid:uid('h'),spritePath:H(base.id),fullSpritePath:H(base.id),portraitPath:HP(base.id),battleSpritePath:HC(base.id),deathMode:'ghost',deathPortraitPath:GHOST_CITIZEN_P,deathSpritePath:GHOST_CITIZEN,level,xp:0,maxHp:base.hp+scale*6,hp:base.hp+scale*6,equipment:{item:null},status:{},temp:{},itemUsed:{},wounded:false,dead:false,isEnemy:false};
  };
  makeEnemy=function(template,level=1,elite=false){
    const t=clone(template); const mult=elite?1.00:0.90; const hp=Math.round((t.hp+level*5)*mult);
    const full=elite?EF(t.key):E(t.key), portrait=elite?EFP(t.key):EP(t.key), battle=elite?EFC(t.key):EC(t.key);
    return {...t,uid:uid('e'),spritePath:full,fullSpritePath:full,portraitPath:portrait,battleSpritePath:battle,deathMode:elite?'ghost':'vanish',deathPortraitPath:elite?GHOST_CRIMINAL_P:'',deathSpritePath:elite?GHOST_CRIMINAL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite};
  };
  makeBoss=function(id,level=1){
    const b=clone(BOSSES[id]); const hp=b.hp+level*8;
    return {...b,uid:uid('b'),className:b.className||'MVP',boss:true,spritePath:B(id),fullSpritePath:B(id),portraitPath:BP(id),battleSpritePath:BC(id),deathMode:(b.kind==='elite')?'ghost':'vanish',deathPortraitPath:(b.kind==='elite')?GHOST_CRIMINAL_P:'',deathSpritePath:(b.kind==='elite')?GHOST_CRIMINAL:'',level,maxHp:hp,hp,equipment:{item:null},status:{},temp:{},itemUsed:{},isEnemy:true,elite:true};
  };
})();


// === v14.4 POWER UPGRADE DEFAULTS ===
(() => {
  const previousMakeHero = makeHero;
  makeHero = function(id, level=1){
    const h = previousMakeHero(id, level);
    h.skillPowerLevel = Math.max(1, Math.min(3, h.skillPowerLevel || 1));
    return h;
  };
})();


// === v14.6.1 STARTER BALANCE PATCH ===
(() => {
  const patch = {
    mjolinir: { name:'Terraske', hp:88, dmg:17, arm:12, spd:5 },
    aelion:  { name:'Ölwe',     hp:50, dmg:19, arm:3,  spd:7 },
    aldren:  { name:'Aeliat',   hp:82, dmg:16, arm:11, spd:5 },
  };
  for(const h of HEROES){
    if(patch[h.id]){
      Object.assign(h, patch[h.id]);
      h.recruit = h.recruit
        ?.replaceAll('Mjolinir','Terraske')
        .replaceAll('Aelion','Ölwe')
        .replaceAll('Aldren','Aeliat') || h.recruit;
      h.death = h.death
        ?.replaceAll('Mjolinir','Terraske')
        .replaceAll('Aelion','Ölwe')
        .replaceAll('Aldren','Aeliat') || h.death;
    }
  }
  STARTERS.splice(0,STARTERS.length,'mjolinir','aelion','aldren');
})();


// === v14.8 RELEASE COMBAT DATA PATCH: no active guard skills ===
(() => {
  Object.assign(SKILLS, {
    shieldWall:{
      name:'Golpe de Escudo',
      kind:'damage',
      power:18,
      visual:'block',
      special:true,
      affinity:'Tierra',
      title:'Golpe de Escudo',
      text:'{actor} no se queda mirando detrás del escudo: lo estrella contra {target}.'
    },
    staticShield:{
      name:'Escudo Estático',
      kind:'damage',
      power:18,
      visual:'bolt',
      special:true,
      affinity:'Rayo',
      title:'Escudo Estático',
      text:'{actor} descarga el escudo contra {target}. La defensa también sabe morder.'
    },
    frostShield:{
      name:'Escarcha Cortante',
      kind:'slow',
      power:18,
      visual:'ice',
      special:true,
      affinity:'Hielo',
      title:'Escarcha Cortante',
      text:'El hielo de {actor} no espera golpes: avanza y muerde los pies de {target}.'
    },
    iceArmor:{
      name:'Armadura Helada',
      kind:'damage',
      power:17,
      visual:'ice',
      special:true,
      affinity:'Hielo',
      title:'Armadura Helada',
      text:'{actor} rompe su propia escarcha en astillas y las lanza contra {target}.'
    },
    repair:{
      name:'Martillo Rúnico',
      kind:'damage',
      power:18,
      visual:'block',
      special:true,
      affinity:'Tierra',
      title:'Martillo Rúnico',
      text:'{actor} deja de reparar y empieza a desmontar a {target}.'
    }
  });
})();
