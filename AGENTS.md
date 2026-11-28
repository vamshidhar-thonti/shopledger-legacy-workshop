# Repository Guidelines

## Current Stack

ShopLedger is a Node.js application using CommonJS modules, Express 4, and body-parser. The frontend uses plain HTML, CSS, and JavaScript, served directly by Express. Persistence uses synchronous JSON file reads and writes to `data/db.json`. There is no frontend build pipeline or configured test framework, coverage threshold, linter, or formatter.

## Module Map

- `server.js`: Express setup, static files, API route mounting, and the printable invoice endpoint.
- `routes/`: HTTP handlers for products, orders, customers, and reports.
- `lib/`: Business logic for pricing, tax, coupons, inventory, orders, customer ledgers, reports, invoices, and dates. `lib/store.js` handles JSON persistence.
- `public/index.html`, `public/js/app.js`, `public/css/style.css`: Browser interface and assets.
- `config.js`: Port, shop details, tax slabs, inventory settings, coupons, and admin key.
- `data/db.json`: Persistent application data.

## Commands

- `npm install`: Install the existing declared dependencies.
- `npm start`: Run `node server.js` at `http://localhost:3000` by default.
- `PORT=3001 npm start`: Run on a different port.
- `node --check lib/pricing.js`: Check JavaScript syntax; substitute the file being edited.
- `npm test`: Currently prints “Error: no test specified” and exits with failure. It does not run tests.

There are no configured build or lint commands.

## Change Rules

- Write **characterization tests** before changing behaviour. Capture the module's current behaviour and run those tests before editing its implementation.
- Change only the module the ticket is about. Keep implementation edits within that module and add characterization tests for it.
- Tests must never touch `data/db.json`: do not read, write, reset, or back it up during tests. Use in-memory fixtures or isolated temporary files, and stub persistence when needed.
- Add no dependencies, including development dependencies. Use existing dependencies and Node.js built-in tools.
