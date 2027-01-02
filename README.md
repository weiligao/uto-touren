<p align="center">
  <img src="public/logo.svg" alt="UtoTouren" width="96" height="96">
</p>
<h1 align="center">UtoTouren</h1>

<p align="center">
  <a href="https://github.com/weiligao/uto-touren/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/weiligao/uto-touren/release.yml?branch=main&label=CI" alt="CI and release status of main"></a>
  <a href="https://github.com/weiligao/uto-touren/actions/workflows/health.yml"><img src="https://github.com/weiligao/uto-touren/actions/workflows/health.yml/badge.svg?branch=main" alt="Data: health check"></a>
  <a href="https://github.com/weiligao/uto-touren/releases/latest"><img src="https://img.shields.io/github/v/release/weiligao/uto-touren?label=Release" alt="Latest release"></a>
</p>

Search, filter and export the tours of [SAC-Sektion Uto](https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/), in a table or a month calendar. At [uto-touren.vercel.app](https://uto-touren.vercel.app), in German and [English](https://uto-touren.vercel.app/en).

## Features

### Filtering and browsing

- Filters for year, tour type, event type, group, status, weekday, duration, difficulty, tour leader name, tour title
- Several values per filter, in any combination
- Table view (expandable rows on mobile)
- Calendar view (multi-day spanning, swipe navigation on mobile)
- A landing page per tour type (e.g. `/tours/ski-tours`, in English `/en/tours/ski-tours`) listing its upcoming tours

### Languages and accessibility

- German at the site root, English under `/en`. Visitors whose browser prefers the other language get a suggestion to switch
- Tour titles, names and difficulty grades stay as SAC publishes them; SAC's fixed vocabulary (tour types, groups, statuses) is translated
- Built to WCAG 2.2 AA: every page is checked with axe in the browser tests, on desktop and phone

### Tour details and export

- Status indicators: open, full/canceled, not yet open
- Links to the original listing
- Export to calendar as `.ics` or to Google Calendar, with route, equipment, accommodation and costs

### Sharing, caching and automation

- Filters and view live in the URL, so a link shows the same tours
- Results cached in Redis (7 days for the current and next year, permanently for past years) and in server memory (1 hour for the current and next year, 7 days for past years)
- A nightly job refreshes the tours

### MCP server for AI assistants

- A public [MCP](https://modelcontextprotocol.io) endpoint with the cached tours; [how to connect one](https://uto-touren.vercel.app/en/mcp)

### Analytics and monitoring

- Vercel Analytics and Speed Insights for performance monitoring
- A daily health check that fails when the cached tours stop being refreshed (see [Health check](docs/ARCHITECTURE.md#health-check))

What comes next is in the [roadmap](docs/ROADMAP.md).

## Data and credits

Tour data comes from the public tour listing of [SAC-Sektion Uto](https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/); every tour links to its original listing, where you register.

## Development

Requires Node.js 26 (see `.nvmrc`).

```bash
npm install
npm run dev:sample   # http://localhost:3000, with made-up tours
```

Everything else (tour data for local development without scraping sac-uto.ch, all npm scripts, tests, code style, the PR process) is in [CONTRIBUTING.md](CONTRIBUTING.md).

[release-please](https://github.com/googleapis/release-please) makes releases and the changelog from the PR titles; production deploys when the owner approves a release's deployment.

## Documentation

Every document with its topics. A change that touches a topic updates that document in the same pull request; the others needn't be read for it.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): stack, design, request flow, the nightly job and its health check, caching, when sac-uto.ch is contacted, API endpoints with the MCP endpoint, environment variables and deployment
- [docs/GLOSSARY.md](docs/GLOSSARY.md): one name per thing, in each language and in the code
- [docs/ROADMAP.md](docs/ROADMAP.md): what comes next
- [CONTRIBUTING.md](CONTRIBUTING.md): setup, tour data for local development, scripts, pull requests
- [SECURITY.md](SECURITY.md): reporting a vulnerability, and what is reachable from outside
- [AGENTS.md](AGENTS.md): rules for coding agents; [CLAUDE.md](CLAUDE.md) adds what is special in Claude Code, `.claude/skills/` the steps for recurring tasks
- **On the website:** the privacy page (data collected, stored or sent), the legal page (sources and terms) and the MCP page (tools of the MCP endpoint)

## License

Code: [MIT](LICENSE). The font Atkinson Hyperlegible Next: [SIL Open Font License 1.1](src/app/fonts/OFL.txt). The tour data is published by SAC-Sektion Uto on sac-uto.ch.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).
