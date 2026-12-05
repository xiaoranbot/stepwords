# stepwords

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xiaoranbot/stepwords/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xiaoranbot/stepwords/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

STEPWORDS — climb the word ladder, one letter at a time, and every step costs a tile.

A small, complete, original word game that runs in desktop Chrome from static files, with no install and no network. Each level gives you two words — a start and a target — and you climb from one to the other by changing exactly one letter per step, each step a real word. The twist: the new letter must be paid for with a tile from your rack of 7 Scrabble-style tiles. No tile for the letter you need? A wild climb spends any 2 tiles instead, so you are never stuck. Rare letters pay more, hints show the next rung, and the clock is real.

Five ladders, easy to brutal: COLD → WARM (par 4), HEAD → TAIL (par 5), FISH → WOLF (par 9), DREAM → SLEEP (par 6), BLACK → WHITE (par 8). Every ladder's par is the true shortest path, verified by BFS over the shipped dictionary. Beat par without a hint for 3 stars.

## Run it

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080 in desktop Chrome
```

Keyboard and mouse: click a letter slot, then click a rack tile — or just type the letter. Enter climbs, ←/→ move along the word, Backspace restores a letter. Sounds are synthesized in the browser; nothing is fetched from the network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3gk6xaeb&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
