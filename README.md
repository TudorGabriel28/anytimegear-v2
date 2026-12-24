# AnytimeGear

A sports-gear rental shop: search by date, see what is free day by day, reserve several items at once, manage your rentals, and run the shop from a staff desk. Every product is a 3D model built in code.

Node 22.13+, TypeScript, Fastify, SQLite, React, Vite, three.js. Design and architecture notes are in [docs/PLAN.md](docs/PLAN.md).

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173. In development two demo accounts exist, both with the password `Demo-pass1`: `customer@demo.test` and `staff@demo.test`.

`npm run dev:local` runs the web app alone, with no server.

## Two ways to deploy

| | Full app | Static demo |
|---|---|---|
| Build | `npm run build`, then `npm start` | `npm run build:pages` |
| Runs on | Any Node host with a persistent disk | GitHub Pages or any static host |
| Data | SQLite, shared by everyone | The visitor's own browser |
| Security | Real accounts and permissions | None: a visitor controls their own copy |

Both use the same business rules from `packages/core`. Pushing to `main` tests the project and publishes the static demo through GitHub Actions.

For the full app, set `NODE_ENV=production`, `STAFF_EMAIL` and `STAFF_PASSWORD`, and serve it over HTTPS (the session cookie requires it). The other settings are in [apps/api/.env.example](apps/api/.env.example).

## Layout

- `packages/core`: types, validation, rental rules, seed catalogue
- `apps/api`: Fastify server and SQLite store
- `apps/web`: React app; `src/gear3d` holds the models and scenes

## Checks

```sh
npm run typecheck
npm test
```
