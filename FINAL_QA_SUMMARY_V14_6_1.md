# ArgenLike v14.6.1 Prelaunch QA
## Fixes applied
- Boss reward modal fixed: ghost/death notices no longer steal the item reward choice after defeating a boss.
- Recruit levels fixed: tavern recruits now follow the current party pace instead of raw city level. This prevents cases like party around Lv20 receiving automatic Lv32 replacements in Arghal.
- Starter balance pass: Terraske and Aeliat were strengthened; Ölwe was kept strong but slightly toned down.
- Landing remains simple, gallery buttons removed, title/subtitle final.

## Static checks
- landing_title: OK
- gallery_buttons_removed: OK
- landing_simplified: OK
- starters_three_only: OK
- starter_names: OK
- boss_modal_fix: OK
- fair_recruit_levels: OK
- launch_save_key: OK

## Normal strategy simulation, 200 runs per starter/mode
### adventure
- Terraske: winrate 11.5%, avg survivors on win 6, avg final level 44.3, avg replacements 3.25, avg recruit offer vs party -0.82, max offer over party 3.7.
- Ölwe: winrate 33.5%, avg survivors on win 6, avg final level 42.6, avg replacements 3, avg recruit offer vs party -0.77, max offer over party 3.7.
- Aeliat: winrate 18%, avg survivors on win 6, avg final level 43.7, avg replacements 3.26, avg recruit offer vs party -0.86, max offer over party 4.3.
### argentum
- Terraske: winrate 1.5%, avg survivors on win 3.33, avg final level 45.6, avg replacements 0.17, avg recruit offer vs party -0.26, max offer over party 4.5.
- Ölwe: winrate 6%, avg survivors on win 2.67, avg final level 49.8, avg replacements 0.2, avg recruit offer vs party -0.19, max offer over party 4.5.
- Aeliat: winrate 2.5%, avg survivors on win 2, avg final level 54.4, avg replacements 0.14, avg recruit offer vs party -0.37, max offer over party 4.5.

## Release interpretation
- Modo Aventura is playable but still roguelike-hard. Ölwe is the easiest starter; Terraske and Aeliat are tougher starts.
- Ley Argentum is intentionally brutal. Expected wins are low and usually end with a small survivor group.
- Killing enemies levels the living party, so the player does not need to replace the whole team constantly. Recruit to fill to six, replace deaths, improve roles/synergies, or take a clearly better fit.
