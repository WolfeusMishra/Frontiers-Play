# Gameplay comparison and verification

The reference is [Country Balls World War on Poki](https://poki.com/en/g/country-balls-world-war). Its public instructions describe dragging troops to conquer countries, generating resources from territory, and upgrading individual countries. The [community guide](https://newgamewiki.com/guides/country-balls-world-war/) provides additional gameplay context.

Frontiers follows those broad mechanics with manual troop movement, territorial income, local upgrades, and independent opponents. The original game's internal formulas and AI are unavailable, so exact mechanical parity has not been verified.

Frontiers uses fictional insignia and the requested staged campaign of 20 countries per map. Its five-second growth cycle, 8,000-troop cap, combat timing, loot, landing sites and retry checkpoints are Frontiers rules. Previous conquests continue producing across maps. Each new map requires a manual landing order.

## Verification

The automated tests cover map connectivity, the 120-map progression, continued growth from previous conquests, manual landings, equal-force clashes, troop transfers, attacks on vacated territories, retries, save loading, upgrades and insignia uniqueness.

The scripted playtest exercises three starting positions across three maps. Browser checks verified the opening instructions, country selection and active campaign controls. These checks do not establish equivalence with the reference game's proprietary logic.
