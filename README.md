# PRIME — The Hidden Order

Explore an isometric archipelago where every tile holds a natural number and every prime grows a crystal. The first island covers 1–36. Select the crystal at 13, record an observation, then visit the next island to see how the pattern changes.

![The first island, with prime crystals, the selected number 13 and the zeta plot](docs/screenshots/prime-island.webp)

## Play offline

[Download PRIME.html](https://github.com/cinprens/PRIME-THE-HIDDEN-ORDER/raw/refs/heads/main/PRIME.html) and open the file in desktop Chrome or Edge. The game, artwork and PixiJS renderer are bundled into that one file. The interface is in Turkish.

Progress is saved locally in IndexedDB. Use the same browser profile and file location to return to your journal, objects and relations. Clearing the browser's site data can erase the save.

| Action | Control |
| --- | --- |
| Move to a neighboring tile | WASD, arrow keys or the on-screen direction buttons |
| Move to and inspect a specific tile | Click or tap it |
| Select, observe, create an object, link objects or verify a claim | Keys 1–5 or the toolbar |
| Change island | Open the island menu in the upper-left corner of the world |
| Inspect a zeta sample | Click or drag on the plot, or focus it and use the left and right arrows |

## Try an experiment

Choose **Bağ kur** (link), select addition and build the relation **2 + 3 = 5**. Choose **Doğrula** (verify) to check it. Edit the result to 6 and verify again. The journal records both outcomes.

![The verification dialog confirming that 2 + 3 equals 5](docs/screenshots/relation-check.webp)

The workshop also accepts complex numbers and samples of the Riemann zeta function. Decimal equalities use scaled integer arithmetic. Zeta comparisons use an independent numerical calculation and report the residual and tolerance. A successful check applies to the selected inputs. A general proof would require a separate formal argument.

<details>
<summary>See the game on a phone-sized screen</summary>

<img src="docs/screenshots/mobile.webp" width="320" alt="The island, touch controls, object inspector and zeta plot stacked on a narrow screen">

</details>

## Develop and test

Use Node.js 24 and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To run the math tests, type-check the project and build both distributions:

```sh
npm test
npm run build
```

The build produces a static web app at `dist/index.html` and the self-contained offline edition at `dist/PRIME.html`. After building, run `npm run test:browser` to exercise the offline edition in headless Chrome. On systems other than a default Windows Chrome installation, set `CHROME_PATH` to the Chrome executable.

| Location | Contents |
| --- | --- |
| `src/math.ts`, `src/verify.ts` | Prime generation, complex arithmetic, zeta sampling and independent checks |
| `src/terrain.ts`, `src/scene.ts`, `src/art.ts` | Procedural terrain, isometric projection, artwork and character rendering |
| `src/chart.ts` | Interactive complex-plane plot |
| `src/store.ts` | Versioned local saves and conflict checks across tabs |
| `src/main.ts`, `src/icons.ts`, `src/style.css` | Player actions, workshop, journal and interface |
| `public/art/`, `vendor/` | Game art and the bundled PixiJS 7.4.3 runtime with its MIT license |
| `tests/`, `scripts/portable.mjs` | Math and browser tests, and the standalone HTML packager |

## Sponsor

[![Become a Sponsor](https://img.shields.io/badge/Sponsor%20Me-%F0%9F%92%96-red?style=flat-square)](https://github.com/sponsors/cinprens)

If you enjoy exploring PRIME, you can support its development through [GitHub Sponsors](https://github.com/sponsors/cinprens).

| Tier | Contribution |
| --- | --- |
| ![PORING](https://github.com/user-attachments/assets/535df144-2c45-4e66-9f40-be56fbc377c7) *Poring Tier* | **$1/month** |
| ![DROPS](https://github.com/user-attachments/assets/229ef95e-ccb8-437b-9f25-85efb8789402) **Drops Tier** | **$3/month** |
| ![POPORING](https://github.com/user-attachments/assets/c4d6314d-f442-4579-86ce-a1f8205c482b) ***Poporing Tier*** | **$7/month** |
| ![ANGELING](https://github.com/user-attachments/assets/4fbf4c0e-47c9-47f1-8c0c-888cd8bf19b4) **Angeling** | **$50 one-time** |
| ![GHOSTRING](https://github.com/user-attachments/assets/c72e672a-a499-4e0a-bb6b-2ec6e6756091) **Ghostring** | **$100 one-time** |
| ![DEVILING](https://github.com/user-attachments/assets/aa92be65-794f-445a-9c77-08adc14e2229) **Deviling** | **$250 one-time** |
