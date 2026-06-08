# Argentum Rogue v5.1

Prototipo web estático, mobile/tablet-first, inspirado en party RPG clásico, Argentum y roguelikes de mapa vertical.

## Cómo jugar

1. Descomprime el ZIP.
2. Abre `index.html` en el navegador.
3. Elige **Modo Aventura** o **Ley de Argentum**.

No necesita servidor, Node, npm ni build step. Guarda la run en `localStorage`.

## Modos

- **Modo Aventura**: los héroes caídos quedan heridos y las ciudades curan al grupo al avanzar. Es el modo recomendado para aprender builds.
- **Ley de Argentum**: muerte permanente. El héroe pierde equipo y queda como hueco muerto hasta que lo reemplaces en taberna o uses un Pergamino de Resurrección.

## Filosofía v5

- Personajes únicos con personalidad: “Mjolinir, el enano de Rayo”, no unidades genéricas.
- Afinidad única por héroe.
- Party de 6 con frontline/backline.
- Mapa vertical siempre visible.
- Party a la izquierda, mochila a la derecha.
- Elecciones en modales encima del mapa.
- Combate visual: golpes normales sin muro de texto.
- Narrador estilo D&D solo para momentos importantes: sinergias, muertes, Apoka, Resurrección, ejecuciones.
- Ritmo más lento: proyectil, impacto, número flotante, vida bajando.

## Balance v5

Curva simulada con 150 runs por modo:

- Modo Aventura: ~75–80% winrate con estrategia razonable.
- Ley de Argentum: ~45–50% winrate, modo duro.

La curva de ciudades es:

1. Nix
2. Ullathorpe
3. Banderbill
4. Lindos
5. Arghal
6. Stronghold
7. Dungeon del Caos

## Estructura

```text
argentum-rogue-v5/
  index.html
  css/style.css
  js/data.js
  js/map.js
  js/ui.js
  js/battle.js
  js/game.js
```

## Publicar en GitHub Pages

1. Crea un repositorio.
2. Sube todo el contenido de esta carpeta.
3. Ve a Settings → Pages.
4. Source: Deploy from branch.
5. Branch: main, folder: `/root`.



## v5.1 Pulido
- Las cartas de reclutamiento muestran nivel.
- Cada héroe lleva un solo objeto importante.
- Menos objetos equipables en recompensas; más pociones, curas y manuales de nivel.
- Nuevos consumibles: Poción Mayor, Manual de Entrenamiento (+3 niveles), Tomo Antiguo (+1 nivel a la party).
- Game Over limpia el guardado y vuelve al título.
- Preparado para capa visual de sprites en `assets/sprites/`.


## v5.4 Visual Fan Demo

- Left party panel uses portrait/head crops.
- Recruit cards and combat use full-body AO-style sprites.
- Character sheet opens with a large full-body sprite.
- Character emojis are removed from hero UI; affinity/item icons remain.


## v5.5 coherent pass
- Retratos en el panel izquierdo y sprites completos en reclutar/combate.
- Normales = monstruos; élites = NPCs simulados.
- Rata débil, Asesino de Arghal peligroso, etc.
