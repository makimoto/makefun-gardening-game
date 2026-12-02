[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/makimoto/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/makimoto/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# SEASON LEDGER

[![GitHub stars](https://img.shields.io/github/stars/makimoto/makefun-gardening-game)](https://github.com/makimoto/makefun-gardening-game/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/makimoto/makefun-gardening-game)](https://github.com/makimoto/makefun-gardening-game/forks)
[![GitHub issues](https://img.shields.io/github/issues/makimoto/makefun-gardening-game)](https://github.com/makimoto/makefun-gardening-game/issues)

Tend 24 plots over 42 days in a canvas gardening game for make.fun. Run `node serve.ts` with Node.js 22 or newer and open `http://localhost:8080`. The game runs locally with no external assets or build step.

## How to play

1. Select a crop in the seed pouch. Plant it in an empty plot and water it.
2. Check the soil dots for moisture. The watering can adds two levels, up to three. Crops grow at night if the soil is moist enough. Sun removes one level overnight and rain fills every plot.
3. Use Hands to pick ripe crops. Sell the basket at the market before sleeping on the final day to add its value to your score.
4. Sleep and confirm the dawn summary to start the next day. Each season lasts 14 days. Festivals add 12 points per crop type harvested that season and the Autumn festival adds 8 points per pumpkin harvested in Autumn. The final grade uses coins plus all festival points.

Restock one seed at a time with market coins. Each seed costs the same as its crop's sale price. Purchases reduce the coin total used for scoring.

| Control | Action |
| --- | --- |
| WASD or arrows | Walk and face a plot |
| E or Space | Use the selected tool on a nearby plot |
| Click a plot | Walk over and use the selected tool |
| Q or 1 / 2 / 3 | Cycle tools or select Seeds / Watering Can / Hands |
| R | Cycle the selected crop for free and open the seed panel |
| Click the seed pouch header | Open or close the seed panel |
| Click a crop row | Select the crop (click its BUY price, or Enter in the panel, to buy one seed) |
| Enter with the seed panel open | Buy one seed of the selected crop |
| B, Sell basket, or market stall | Sell the harvest basket |
| N, Sleep until dawn, or cottage door | End the day |
| Enter, E, Space, N, or Continue | Confirm the dawn or festival summary |

## Crops

| Crop | Growing nights | Sale price | Seed price | Growing notes |
| --- | ---: | ---: | ---: | --- |
| Radish | 3 | 4 coins | 4 coins | Grows at moisture 1 or higher |
| Tomato | 6 | 10 coins | 10 coins | Needs moisture 2 or higher |
| Pumpkin | 10 | 22 coins | 22 coins | Sow by day 4 of a season |
| Herb | 4 | 6 coins | 6 coins | Grows back once after two moist nights |

MIT licensed. See [LICENSE](LICENSE).
