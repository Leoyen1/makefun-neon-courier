# Neon Courier: Shenzhen Bay — 湾区信使

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Leoyen1/makefun-neon-courier/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Leoyen1/makefun-neon-courier/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An open-world courier game in a neon bay city inspired by Shenzhen: six
districts — Hill Park 山丘公园, Tech Park 科技园, Old Village 城中村,
Harbour Port 港口, Bayfront 海湾 and Bridge Isle 跨海大桥 — joined into one
continuous map across a bay crossed by a cable-stayed bridge.

You are the courier. Orders appear on the board with a pickup, a delivery, a
countdown and a reward; follow the dashed cyan route on the minimap, grab the
parcel, and deliver fast for streak and time bonuses. Earn coins to unlock
Hill Park, the Port and Bridge Isle, and to upgrade through three e-bikes in
the garage. Cross the city on foot, by e-bike, or by speedboat from any dock.

## Systems

- One continuous 3600×2400 world, six named districts, building collision,
  locked-district gates that open for coins and add new order destinations
- Order system: random pickup → delivery, countdown, reward, streak bonus,
  time bonus, expiry penalty
- Economy: coins, three bike tiers (City Cub / Swift Falcon / Neon Turbo X)
- Minimap with district colours and dashed route, **M** full city map with
  district names, landmarks and every order place
- Pedestrians on the pavements and traffic that brakes for you
- Day/night cycle with lit windows and headlamp glow, sunny/rain weather
- Stamina and sprint, pause, mute, persistent controls, localStorage save

## How to play

- **WASD / arrows** move, **Shift** sprint / boost
- **E** mount the e-bike or a docked speedboat, and get off again
- **M** full map, **T** bike garage (1/2/3 or click to buy), **B** unlock the
  district gate you are standing at
- **P / Esc** pause, **N** mute, **click** anywhere to drop a waypoint

## Run it

Open `game/index.html` in a desktop browser — plain static files, no build
step, no network. `node main.ts` writes the make.fun hand-in dossier.

Built for the [make.fun best open world game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).
MIT licensed.
