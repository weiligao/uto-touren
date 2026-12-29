<p align="center">
  <img src="public/logo.svg" alt="UtoTouren" width="96" height="96">
</p>
<h1 align="center">UtoTouren</h1>

<p align="center">
  <a href="https://github.com/weiligao/uto-touren/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/weiligao/uto-touren/release.yml?branch=main&label=CI" alt="CI and release status of main"></a>
  <a href="https://github.com/weiligao/uto-touren/actions/workflows/health.yml"><img src="https://github.com/weiligao/uto-touren/actions/workflows/health.yml/badge.svg?branch=main" alt="Data: health check"></a>
  <a href="https://github.com/weiligao/uto-touren/releases/latest"><img src="https://img.shields.io/github/v/release/weiligao/uto-touren?label=Release" alt="Latest release"></a>
</p>

A web app for searching, filtering and exporting tours from [SAC-Sektion Uto](https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/). Scrapes the official tour listing, parses results server-side, and displays them in a filterable table or month calendar view. Live at [uto-touren.vercel.app](https://uto-touren.vercel.app), in German and [English](https://uto-touren.vercel.app/en).

## Features

### Filtering and browsing

- Faceted, chip-based filters for year, tour type, event type, group, status, weekday, duration, difficulty, tour leader name, tour title
- Multi-select support: search and select multiple filters to match any combination
- Collapsible filter panel with active-filter count badge
- Table view (expandable rows on mobile)
- Calendar view (multi-day spanning, swipe navigation on mobile)
- A landing page per tour type (e.g. `/tours/ski-tours`, in English `/en/tours/ski-tours`) listing its upcoming tours

### Languages and accessibility

- German at the site root, English under `/en`. Visitors whose browser prefers the other language get a suggestion to switch
- Tour titles, names and difficulty grades stay as SAC publishes them; SAC's fixed vocabulary (tour types, groups, statuses) is translated
- Built to WCAG 2.2 AA: every page is checked with axe in the browser tests, on desktop and phone

### Tour details and export

- Status indicators: open, full/canceled, not yet open
- Tooltips with tour details and links to the original listing
- Export to calendar: `.ics` download or direct Google Calendar links
- Calendar entries include route, equipment, accommodation, and cost info

### Sharing, caching and automation

- All filters and view state are persisted in the URL for easy sharing
- Results cached in Redis (7 days for the current and next year, permanently for past years) and in server memory (1 hour for the current and next year, 7 days for past years), for instant repeat filtering
- Automated backend job (cron) fetches and updates tours with resumable backfill strategy

### MCP server for AI assistants

- Public [MCP](https://modelcontextprotocol.io) endpoint so AI assistants can search the cached tour data
- See [MCP endpoint](docs/ARCHITECTURE.md#mcp-endpoint)

### Analytics and monitoring

- Vercel Analytics and Speed Insights for performance monitoring
- A daily health check that fails when the cached tours stop being refreshed (see [Health check](docs/ARCHITECTURE.md#health-check))

## Data and credits

Tour data comes from the public tour listing of [SAC-Sektion Uto](https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/); every tour links to its original listing, where you register.

## Development

Requires Node.js 26 (see `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:3000
```

Everything else a developer needs (tour data for local development without scraping sac-uto.ch, all npm scripts, tests, code style, the PR process) is in [CONTRIBUTING.md](CONTRIBUTING.md).

Releases and the changelog are made by [release-please](https://github.com/googleapis/release-please) from Conventional Commit PR titles; production deploys when a release is created and the owner approves the deployment.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): stack, request flow, the nightly job and its health check, caching, when sac-uto.ch is contacted, API endpoints with the MCP endpoint, environment variables and deployment
- [CONTRIBUTING.md](CONTRIBUTING.md): setup, tour data for local development, scripts, pull requests
- [AGENTS.md](AGENTS.md): guidance for coding agents

## License

Code: [MIT](LICENSE). The font Atkinson Hyperlegible Next: [SIL Open Font License 1.1](src/app/fonts/OFL.txt). The tour data is published by SAC-Sektion Uto on sac-uto.ch.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on reporting bugs, suggesting features, and submitting pull requests.
