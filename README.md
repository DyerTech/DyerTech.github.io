# Dyer-Tech Public Headquarters

Official public-facing corporate website for Dyer-Tech.

**Source repository:** https://github.com/DyerTech/DyerTech.github.io  
**Intended Pages URL:** https://dyertech.github.io/

## Current implementation

The public website is a dependency-free static site:

- Responsive corporate landing page and navigation.
- Engineering philosophy and company overview.
- Interactive portfolio search and category filters.
- Commercial engagement overview.
- Accessible semantic structure, keyboard focus states, and reduced-motion handling.
- No third-party runtime scripts, fonts, analytics, trackers, or client-side service dependencies are loaded by the public page.

The repository now also contains the first DT-SCOPE server-side collector vertical slice under `services/dt-scope/`. It is an independently deployable Rust service, not part of GitHub Pages. The website does not yet send telemetry to it; no visitor analytics are currently being collected by this repository's public page.

The public portfolio descriptions are intentionally high-level. Portfolio inclusion is not a claim of production deployment, certification, patent issuance, or general availability.

## Repository layout

```text
/
├── index.html
├── .nojekyll
├── README.md
├── SECURITY.md
├── docs/
│   └── IMPLEMENTATION-STATUS.md
├── services/
│   └── dt-scope/             # Rust telemetry collector service
│       ├── src/main.rs
│       ├── Cargo.toml
│       ├── .env.example
│       └── README.md
└── .github/workflows/
    └── dt-scope-ci.yml
```

## DT-SCOPE architecture and current boundary

DT-SCOPE is designed as a hybrid local-first system:

- The independently hosted collector is separated from the static GitHub Pages origin.
- SQLite WAL provides durable local storage on the collector node.
- The collector accepts a strict, bounded first-party event schema and exposes an authenticated aggregate summary endpoint.
- Raw IP addresses and full referrer URLs are not persisted by the current collector.
- The private admin token is server-side only and must never be embedded in the public website.

**Not yet implemented:** browser telemetry integration, private dashboard UI, local/remote replication, distributed rate limiting, SSE streaming, geographic enrichment, DYID authentication, automated backup/restore, and production deployment. The collector is not yet approved for unrestricted public traffic; its service README records the required reverse-proxy rate limiting and deployment controls.

See [services/dt-scope/README.md](services/dt-scope/README.md) and [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md).

## Publish the public site with GitHub Pages

1. Open repository **Settings**.
2. Select **Pages** under **Code and automation**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then save.
5. Confirm a successful Pages deployment in the repository's **Actions** tab.
6. Verify the published HTTPS URL.

Committed source does not prove that Pages is enabled or that deployment succeeded.

## Local preview

The public site requires no package manager, Docker, build step, or external dependency. With Python 3 installed:

```bash
python -m http.server 8000
```

Open http://localhost:8000.

For DT-SCOPE local development, follow the service-specific instructions in `services/dt-scope/README.md`. Rust stable 1.82 or newer is required. Create its persistent data directory before starting the service.

## Change control

- Keep public content factual and suitable for unrestricted disclosure.
- Never commit credentials, private keys, customer data, databases, or internal network details.
- Keep DyerGov, DyerLand, DyerVault, DyerGate, and other platforms as distinct systems.
- Distinguish specification, committed source, passing tests, deployment, and production acceptance.
- Do not add public login, payment capture, or customer workflows without their verified backend and operational controls.
- Do not add third-party trackers, external fonts, or runtime CDNs without explicit security and privacy review.

## Verification status

See [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md). Source commits are not evidence of successful compilation, tests, deployment, or production acceptance.
