# Momentum: phase 1 (no login)

A to-do web app built from the approved Step 09 design (screens D-01 to D-09, design system v1.2, approved by the owner on 3 Dec 2026).

- Plain HTML, CSS and JavaScript. No build step, no backend.
- Tasks are saved in the browser (`localStorage`, key `momentum.tasks.v1`). They stay on that device and browser only.
- Login (FR-08, screens A-01 to A-12) is phase 2.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page. Markup follows the approved screens. |
| `css/momentum.css` | Design system v1.2, unchanged from the handoff. |
| `css/app.css` | Two small app-only rules (hidden attribute, list title focus). |
| `js/app.js` | Behaviour: FR-01 to FR-07 and assumptions A-06 to A-14. |
| `assets/` | Momentum logo and mark. |

## Run it locally

Double-click `index.html`, or serve the folder so it behaves exactly like the live site:

```powershell
npx serve .
```

## Put it online

Any static host works. Two simple options:

- **Netlify Drop:** drag this folder onto app.netlify.com/drop. You get an HTTPS link in seconds.
- **GitHub Pages / Netlify / Vercel / Cloudflare Pages:** push the folder to a GitHub repository and connect it. Each push redeploys.

No environment variables or keys are needed in phase 1.

## Phase 2 (login)

All storage goes through the `store` object at the top of `js/app.js` (`load` and `save`). Phase 2 replaces it with calls to the chosen auth provider's database and adds the approved auth screens. Open questions 6 to 10 in `requirements-and-assumptions.md` must be answered first.
