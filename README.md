# NGL: No Gains Lost

A personal trainer web app. Everything is stored in the browser on your own device.

    npm install
    npm run build && npm run preview            # this computer
    npm run preview -- --host                   # also reachable from a phone on the same Wi-Fi

Installing it on a phone and using it offline need HTTPS hosting.

## Checks

    npm test                 # training rules, including simulated 6-month users
    npm run check:videos     # every demo video exists and can be embedded
    npm run check:links      # every research link opens
    npm run e2e              # phone-size walkthrough, needs the preview running

If Playwright asks for a browser, run `npx playwright install chromium`, or set `CHROME` to a browser you have.

## Where things are

- `src/data`: exercises, programs, circuits, lessons, habits and research sources
- `src/engine`: the rules that adapt the plan
- `src/pages`: the screens
