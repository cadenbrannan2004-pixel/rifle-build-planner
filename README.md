# Rifle Build Planner

A free, PCPartPicker-style compatibility checker for AR-15 upper builds. Pick parts slot by slot; every result explains why it passes or fails. A missing spec shows **Verify**, never a fake pass.

Runs entirely in the browser: no server or accounts. Builds save locally and share as links.

## Run it

Requires Node.js 22.12+.

```bash
npm install
npm run dev   # http://localhost:5173
npm test
```

## Contributing

- **Parts:** one CSV per category in `src/data/parts/`, each row citing a manufacturer source. See [docs/adding-parts.md](docs/adding-parts.md).
- **Rules:** see [docs/compatibility-rules.md](docs/compatibility-rules.md).
- **Wrong data?** Open a "Report a data error" issue.

## Disclaimer

Results are guidance, not a guarantee. Confirm fit with the manufacturer and follow federal, state and local law. This project does not sell parts.

## License

Code: [MIT](LICENSE).
