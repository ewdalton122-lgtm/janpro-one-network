# JAN-PRO, One Network

*Every lead. Every office. Every clean. One platform.*

An interactive, co-branded microsite prepared for JAN-PRO by Salesforce. It's a multi-view experience (no long scrolling page) with hands-on "Take the wheel" moments, two videos, a present mode and role lenses.

## Views
| Route | View |
|---|---|
| `#/` | Welcome: clean-sweep opener, the reel, role lens picker, JAN-PRO video gallery |
| `#/network` | Today vs tomorrow network map, ZIP routing, Beat the Clock |
| `#/journey/1` … `#/journey/8` | One lead, start to finish: 8 stops, each with a Take the wheel simulator and the full journey video |
| `#/today-tomorrow` | Drag-to-wipe Today / Tomorrow cards |
| `#/future` | The night shift: Phase 2 concepts, live CBO app and client portal mockups |
| `#/value` | Value explorer (illustrative) |
| `#/roadmap` | The path to February and beyond, plus "Ask for a change" |
| `#/next` | Team and next step |

Present mode: add `?present` to the URL or press **P**. Use ← → to advance, 1–8 to jump and Esc to exit.

## Edit the copy
All text lives in `src/content.json`. Change it there and rebuild; layout code doesn't need to change.

## Build
```
npm install
npm run build      # outputs the static site to /docs (served by GitHub Pages)
npm run preview    # local preview on http://localhost:4173
```

## Videos
- `public/video/janpro-one-network-reel.mp4`: the ~90-second sizzle reel (captions burned in, `.vtt` alongside)
- `public/video/janpro-one-network-journey.mp4`: the full journey walkthrough (captions burned in, `.vtt` alongside)
- `public/video/janpro-one-network-vertical-15s.mp4`: the 15-second vertical cut

## Notes
- Every demo record is fictional and labeled "Illustrative demo data".
- Future-state concepts show direction, not Phase 1 scope or commitments.
- No analytics or trackers. YouTube embeds use youtube-nocookie.com and load only on click.
- See `CREDITS.md` for asset sources and licenses.
