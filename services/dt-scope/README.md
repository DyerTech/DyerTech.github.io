# DT-SCOPE Collector

First-party telemetry ingestion and private aggregate reporting service for the Dyer-Tech public website.

## Implemented vertical slice

- Rust/Axum HTTP service with SQLite WAL persistence.
- `GET /healthz` reports process/database readiness.
- `POST /v1/events` accepts bounded batches of first-party events.
- `GET /v1/admin/summary` returns authenticated 24-hour aggregate metrics.
- Exact-origin allowlist and CORS policy.
- Request-body limit, strict event schema, event-kind allowlist, path validation, idempotent event IDs, engagement cap, and referrer-host-only storage.
- Raw client IP addresses and full referrer URLs are not persisted.
- Configurable retention sweep at startup (7–730 days).
- Structured JSON logs and graceful shutdown.

## Event contract

```json
{
  "events": [{
    "event_id": "e6a11f9e-4d5b-49fb-9b75-55b68290bdb3",
    "visitor_id": "1d4693e2-85e2-4b0e-a6c2-8a6d65a8f1a1",
    "session_id": "92d0bca4-9c27-4c42-8e6f-88e2d3d1d6b1",
    "kind": "page_view",
    "path": "/",
    "referrer": "https://search.example/",
    "engagement_ms": 0
  }]
}
```

Allowed kinds: `page_view`, `session_start`, `session_heartbeat`, `outbound_click`. Client timestamps are deliberately not accepted; the collector assigns receipt time. Visitor and session UUIDs are pseudonymous identifiers, not verified human identities.

## Run locally

Install Rust stable (1.82 or newer), then:

```powershell
cd services/dt-scope
$env:DT_SCOPE_BIND = "127.0.0.1:8787"
$env:DT_SCOPE_DATABASE_URL = "sqlite://./data/dt-scope.db"
$env:DT_SCOPE_ALLOWED_ORIGINS = "https://dyertech.github.io"
$env:DT_SCOPE_ADMIN_TOKEN = "<generate-a-random-secret-of-32-or-more-characters>"
cargo run --release
```

Create the data directory before starting: `New-Item -ItemType Directory -Force data`. Keep the database directory outside web roots and include it in encrypted backups. Do not commit the database or runtime secrets.

## Operations

- Bind to loopback behind a TLS-terminating reverse proxy unless TLS is configured at the edge.
- Restrict `/v1/admin/*` at the network layer as well as using its bearer token.
- Supply a unique high-entropy admin token through the secret manager/environment; never put it in browser code.
- Configure the exact public website origin in `DT_SCOPE_ALLOWED_ORIGINS`.
- Back up the SQLite database consistently and test restore procedures.
- Monitor process availability, database disk usage, backup age, and error logs.
- Keep the collector and database on a persistent volume; ephemeral filesystem hosting is unsupported.
- Do not expose the admin token in URLs, logs, browser assets, or Git.

## Hybrid deployment boundary

This service is deployable independently from GitHub Pages and can run on an independently hosted node. SQLite is currently the durable local collector store. A local-first replica/synchronization protocol, multi-node coordination, geographic enrichment, live SSE stream, and the private dashboard are not part of this first vertical slice and must not be represented as implemented. The collector currently provides aggregate polling, not real-time streaming.

## Security and privacy limits

The collector does not resolve visitor identity, store raw IP addresses, or infer precise location. Referrer URLs are reduced to hostnames. Session duration is only as accurate as client heartbeats and must be interpreted as observed activity, not proof of attention. The in-memory service has no distributed rate limiter; deploy behind a rate-limiting reverse proxy before accepting public traffic. This implementation is not yet production accepted: tests and deployment validation are pending.
