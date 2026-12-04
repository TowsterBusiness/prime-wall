# Prime Wall

> **This project is AI generated.** The code and documentation were written by Claude
> (Anthropic) through Claude Code. The font and music are by other people.
> Sorry about that lol but I just wanted this game for my fun anyway

Play Here: primewall.towster.me

A React + TypeScript game. Each wall is a number: pick the primes that multiply to it
to smash through.

## Rules

- 20 seconds on the clock. Each correct prime adds 1 point and 1 second.
- One wrong prime, or running out of time, ends the game.
- Each wall number is a product of random primes from the buttons, repeats allowed.
- Click or tap the buttons, or use keys 1–7 for the buttons in order.

### Levels

You start with 2 factors and the primes 2, 3, 5. When a new question begins with the score
at a multiple of 5, it needs one more factor. When that would make 5 factors, the next
prime is added instead and the count returns to 2, until 17 is in play.

| Score at start of question | Factors | Primes up to |
| --- | --- | --- |
| 0 | 2 | 5 |
| 10 | 3 | 5 |
| 25 | 4 | 5 |
| 45 | 2 | 7 |
| 90 | 2 | 11 |
| 135 | 2 | 13 |
| 180 | 2 | 17 |
| 225 onward | 5, 6, … up to 12 | 17 |

These are the scores of a game with no mistakes. Tune the numbers in `src/game/levels.ts`.

## Sound

Sound effects are generated in the browser. They are on by default; turn them off with the
**Effects** button. The **Music** button, shown before a game
and after it, opens a looping [YouTube video](https://www.youtube.com/watch?v=OjNpRbNdR7E) ("Red Sun in
the Sky") in YouTube's player. It is off by default.

## Credits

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
