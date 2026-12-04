# Prime Wall

> **This project is AI generated.** The code and documentation were written by Claude
> (Anthropic) through Claude Code. The 3D model and font are by other people; see Credits.

A Three.js + React + TypeScript game. Each wall has a number on it: pick the primes
that multiply to that number to smash through.

## Rules

- 20 seconds on the clock; each correct prime adds 1 second.
- Each wall passed scores 1 point.
- One wrong prime, or running out of time, ends the game.
- Walls come in sets of 2 rounds: 2 factors, then 3, then 4. After that the next
  prime button is added (2, 3, 5 → 2, 3, 5, 7 → 2, 3, 5, 7, 11 → …) and the sets repeat.
- Click or tap the buttons, or use keys 1–9 for the buttons from left to right.

Tune these in `src/game/levels.ts`.

## 3D animation

The 3D wall and robot are off by default, and the number is shown on its own. Use the
**3D** button, available before a game and after it ends, to turn them on.

## Sound

Sound effects are generated in the browser. The **Music** button, next to the 3D button,
opens a looping [YouTube video](https://www.youtube.com/watch?v=OjNpRbNdR7E) ("Red Sun in
the Sky") in YouTube's player. It is off by default.

## Credits

- Character: [RobotExpressive](https://github.com/mrdoob/three.js/tree/r187/examples/models/gltf/RobotExpressive)
  by Tomás Laulhé, modified by Don McCurdy (CC0 1.0).
- Font: Barlow Condensed (SIL Open Font License).

## Develop

```sh
npm install
npm run dev
npm test
npm run build
```

## Deploy to GitHub Pages

1. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Commit and push to `main`. The workflow in `.github/workflows/deploy.yml` tests,
   builds and publishes the game.

This repository is served at <https://primewall.towster.me/>. The custom domain is set
under **Settings → Pages**, with a DNS `CNAME` record pointing to `towsterbusiness.github.io`.
