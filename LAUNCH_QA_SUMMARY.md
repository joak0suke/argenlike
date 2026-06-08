# ArgenLike v14.4.1 Launch Candidate QA

## Scope
No art, enemy table, ghost sprite or UI layout changes were made in this QA pass. This pass only checks and fixes internal logic / WAI issues before launch.

## Fixed in v14.4.1
- Updated run version to `v14.4.1-launch-candidate`.
- Added a clean v14.4.1 save key with fallback to recent v14.3/v14.2 saves.
- Game Over and final victory now clear the active launch-candidate save key.
- Fixed the bag item handler:
  - equipment can be equipped from the bag,
  - `Venda de Maná` / `healAll` works and is consumed,
  - `levelAll` and `levelOne` work,
  - obsolete revive scrolls from old saves now show a clear rule message.
- Removed `Pergamino de Resurrección` from future reward/event pools, because the ghost rules now use fogata / boss / priest.
- Updated `simulate.js` so it can test both modes and detect final victory correctly.

## Automated QA checks passed
- JS syntax check for all main scripts.
- 36 heroes present.
- 9 elements with 4 heroes each.
- Hero sprite/portrait/death assets exist.
- Adventure starts with early recruit branch and contains Power node.
- Ley Argentum starts with early recruit branch and contains Power node.
- Recruitment offer is locked per node; reopening does not reroll.
- Power node upgrades hero attack level.
- Ley Argentum removes fallen heroes into graveyard.
- Bag `healAll` works and consumes item.
- Bag equipment can equip.
- Future rewards do not contain obsolete revive scroll.

## Simulation snapshot, 300 runs per mode
- Ley Argentum: around 7-8% winrate, usually 1-3 survivors on victory.
- Adventure: around 40% winrate, usually full party on victory.

See:
- `QA_REPORT_V14_4_1.json`
- `SIM_REPORT_V14_4_1_LAUNCH_QA.json`
