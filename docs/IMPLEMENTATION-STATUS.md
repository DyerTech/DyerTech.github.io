# Implementation Status

**Project:** Dyer-Tech Public Headquarters + DT-SCOPE  
**Repository:** DyerTech/DyerTech.github.io  
**Branch:** main

## Public website

| Workstream | State | Evidence |
|---|---|---|
| Repository access | Confirmed | Connected DyerTech account has write/admin permission |
| Public homepage | Source committed | `index.html` |
| Responsive layout and portfolio filtering | Implemented in source | CSS breakpoints and browser-side filtering |
| Accessibility foundations | Implemented in source | Semantic landmarks, labels, focus states, reduced-motion support |
| Third-party runtime dependencies | None on public page | No external scripts, fonts, analytics, or runtime CDN |
| GitHub Pages configuration | Not verified | Settings not inspected or changed |
| Published deployment | Not verified | No successful Pages deployment evidence |
| Browser/accessibility testing | Pending | Not executed in this environment |

## DT-SCOPE collector

| Workstream | State | Evidence |
|---|---|---|
| Hosting architecture | Defined | Hybrid independent collector + local durable storage |
| Rust collector source | Committed | `services/dt-scope/src/main.rs` |
| Event persistence | Implemented in source | SQLite WAL schema, indexes, idempotent event IDs |
| Ingestion endpoint | Implemented in source | `POST /v1/events`, 1–50 events, 64 KiB request cap |
| Input controls | Implemented in source | Strict schema, event allowlist, path validation, bounded engagement |
| Origin policy | Implemented in source | Exact configured Origin allowlist and CORS |
| Referrer minimization | Implemented in source | Stores hostname only; discards full path/query |
| Raw IP retention | Not implemented | Collector does not persist request IP |
| Admin aggregate endpoint | Implemented in source | `GET /v1/admin/summary`, bearer-token hash check |
| Retention | Implemented in source | Startup deletion with configured 7–730 day window |
| Automated CI definition | Committed | `.github/workflows/dt-scope-ci.yml` |
| Rust compile/test result | Pending | CI run not yet verified |
| Browser telemetry integration | Not implemented | No collector endpoint deployed/configured |
| Private dashboard | Not implemented | No admin UI in repository |
| Local/remote replication | Not implemented | No replication protocol or conflict handling yet |
| Distributed rate limiting | Not implemented | Required reverse-proxy control before public exposure |
| SSE/live stream | Not implemented | Current summary is HTTP polling only |
| Approximate geography | Not implemented | No IP geolocation or enrichment |
| DYID authentication | Not implemented | Admin endpoint currently uses one server-side bearer token |
| Backup/restore automation | Not implemented | Operational procedures documented; no verified backup job |
| Production deployment | Not performed | No host, DNS, TLS, or persistent-volume deployment evidence |

## Immediate release gates

1. Run the DT-SCOPE CI workflow and resolve all compile, format, test, and lint failures.
2. Add a deployment-grade reverse proxy with TLS, request rate limits, connection limits, and network restrictions.
3. Generate and provision a high-entropy admin token through a secret manager; never commit it.
4. Deploy collector with persistent encrypted storage and verified backup/restore.
5. Implement the public first-party telemetry client and connect it only after the collector endpoint and privacy notice are approved.
6. Build a private dashboard behind a real authentication boundary; do not publish admin analytics on GitHub Pages.
7. Implement local/remote replication and test outage, replay, duplicate, and conflict behavior.
8. Complete privacy, threat-model, accessibility, load, and recovery tests.
9. Verify GitHub Pages and collector deployment independently.

**Current classification:** website source committed; DT-SCOPE collector source committed; CI configured but not yet verified; no live analytics collection; no production deployment; not production accepted.

A source commit proves source was committed. It does not prove compilation, tests, deployment, security certification, or operational readiness.
