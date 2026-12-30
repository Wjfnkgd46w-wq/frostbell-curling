# Frostbell Curling

![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/Wjfnkgd46w-wq/frostbell-curling/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/Wjfnkgd46w-wq/frostbell-curling/reward.svg)

A complete curling game in the browser, entered in the make.fun bounty
[Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125).

Ten ends against a club skip who reads the house: sit on the button when
it is empty, guard the shot stone when it is his, take out the counter
that is beating him, and curl around your guard when you leave one in
the way. The stones are honest physics — friction, a handle that bends
the run late, sweeping that sheds friction and straightens the line,
and full momentum when granite meets granite. The hammer matters, the
scoreboard is kept the club way, end by end, and every screenshot in
`screenshots/` is the game itself, posed mid-moment by its own code.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step and no
network requests: everything is the static files under `game/`.

- Move the mouse to aim (the dashed arc is a true ghost of the delivery)
- Hold click (or SPACE) to charge the weight, release to throw
- Q / E, or the pills on screen, choose the out-turn or in-turn handle
- Hold SPACE or the mouse button during the slide to sweep

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output and writes the dossier with the vendored library
- `game/` — the game itself, one job per file under `game/src/`
  (`config`, `physics`, `rules`, `ai`, `render`, `hud`, `input`,
  `shots`, `main`)
- `screenshots/` — four renders of the game at 1280x480
- `vendor/makefun-game.ts` — the kit's library, unchanged
