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
| Browser/accessibility testing | Pending | Not executed on target browsers |

## DT-SCOPE collector

| Workstream | State | Evidence |
|---|---|---|
| Hosting boundary | Defined | Dyer-Tech-controlled hardware; no hosted telemetry/data plane |
| Rust collector source | Committed | `services/dt-scope/src/main.rs` |
| Event persistence | Implemented in source | SQLite WAL schema, indexes, idempotent event IDs |
| Ingestion endpoint | Implemented in source | `POST /v1/events`, 1–50 events, 64 KiB request cap |
| Input controls | Implemented in source | Strict schema, event allowlist, path validation, bounded engagement |
| Origin policy | Implemented in source | Exact configured Origin allowlist and CORS |
| Referrer minimization | Implemented in source | Stores hostname only; discards full path/query |
| Raw IP retention | Not implemented | Collector does not persist request IP |
| Admin aggregate endpoint | Implemented in source | `GET /v1/admin/summary`, bearer-token hash check |
| Retention | Implemented in source | Startup deletion with configured 7–730 day window |
| Local verification script | Committed | `scripts/verify-dt-scope.ps1`; requires lockfile and offline dependency cache |
| CI execution boundary | Updated | Workflow now targets self-hosted Windows ARM64 runner labels |
| Dyer-Tech runner registration | Pending | No registered self-hosted runner evidence |
| Rust compile/test result | Unverified | Previous hosted run failed at formatting; compile/test steps were skipped |
| Dependency lockfile | Missing at last inspection | Offline verification intentionally stops until controlled lock bootstrap |
| Browser telemetry integration | Not implemented | No collector endpoint deployed/configured |
| Private dashboard | Not implemented | No admin UI in repository |
| Local/remote replication | Not implemented | No replication protocol or conflict handling yet |
| Distributed rate limiting | Not implemented | Required before public exposure |
| SSE/live stream | Not implemented | Current summary is HTTP polling only |
| DYID authentication | Not implemented | Admin endpoint currently uses one server-side bearer token |
| Backup/restore automation | Not implemented | Procedures documented; no verified backup job |
| Production deployment | Not performed | No host, DNS, TLS, or persistent-volume deployment evidence |

## Dyer-Tech device architecture

The approved target is a two-node deployment:

- Primary: Samsung Galaxy Book Pro, Snapdragon ARM64, Windows 11.
- Secondary: Samsung Galaxy A16, Android.
- Connectivity: Wi-Fi, direct device networking, Bluetooth-assisted discovery/control, and cellular tethering for outbound continuity.
- Runtime data, keys, telemetry, databases, and failover remain on Dyer-Tech-controlled systems.
- No external cloud relay, cloud database, third-party telemetry, or hosted key custody.

The architecture is approved; neither device has yet been enrolled, provisioned, or hardware-tested as a server node.

## Immediate release gates

1. Register and validate the self-hosted Windows ARM64 runner on Dyer-Tech hardware.
2. Perform a controlled dependency-lock bootstrap; review dependency licenses and source provenance, then cache/vendor dependencies for offline builds.
3. Run format, compile, test, and Clippy checks on the Galaxy Book; record exact toolchain, commit, and results.
4. Add the authenticated node protocol and platform-specific secure key storage.
5. Implement the Android companion using Android foreground-service and power-management constraints.
6. Implement adaptive path health checks, selection, failover, and reconnect reconciliation.
7. Add encrypted replication, conflict detection, recovery checkpoints, and signed audit records.
8. Add local backup/restore and prove recovery using fault-injection tests.
9. Add TLS ingress, rate limiting, network segmentation, and private admin authentication before public telemetry exposure.
10. Complete browser, Android, ARM64, security, privacy, load, outage, and restore tests.

**Current classification:** public website source committed; DT-SCOPE collector source committed; local verification script committed; CI changed to self-hosted but runner not registered; collector compile/test status unverified; device architecture approved but not deployed; no live analytics collection; not production accepted.

A source commit proves source was committed. It does not prove compilation, tests, deployment, security certification, or operational readiness.
