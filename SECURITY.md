# Security Policy

## Scope

This repository contains the public Dyer-Tech corporate website and the DT-SCOPE telemetry collector source. Do not submit secrets, credentials, private keys, customer data, exploit payloads, or sensitive operational details through public issues or pull requests.

## Reporting a vulnerability

Please do not publish an exploitable vulnerability in a public issue.

If GitHub's **Report a vulnerability** / private vulnerability reporting option is enabled for this repository, use that private channel. If it is not enabled, contact the repository owner through the verified DyerTech GitHub account and request a private reporting channel before sharing technical details.

A useful report includes:
- A concise description of the affected component or behavior.
- Reproduction steps that do not expose third-party data.
- Impact and realistic attack prerequisites.
- Runtime, operating system, and version information.
- A proposed mitigation, if known.

Do not perform destructive testing, denial-of-service testing, credential attacks, or testing against systems you do not own or have explicit authorization to assess.

## Current security boundary

The public website remains a static client-rendered presentation. It currently has no login, payment processing, customer database, or telemetry client integration.

The DT-SCOPE collector is a separate Rust service under `services/dt-scope/`. Its source includes strict event validation, request-size limits, exact-origin checks, referrer minimization, SQLite persistence, retention, and a bearer-token-protected aggregate endpoint. The admin token is a server-side secret; it must never be included in public website assets.

**Important deployment restriction:** the collector does not yet implement distributed rate limiting, automated abuse detection, multi-node replication, or a private dashboard. Exact Origin and CORS checks are not authentication and do not stop non-browser clients from forging an Origin header. Do not expose the collector to unrestricted public traffic until a TLS reverse proxy or equivalent edge layer enforces rate limits, connection limits, request timeouts, and network restrictions. Keep the admin endpoint additionally restricted at the network layer.

The current collector does not persist raw request IP addresses or full referrer URLs. It does not identify real people or provide precise geolocation. Its current admin token is a single shared bearer credential, not DYID or multi-principal authorization.

## Release requirements

Changes that introduce browser telemetry, authentication, forms, data collection, payment processing, external scripts, or additional server endpoints require a threat-model and privacy review. Production acceptance additionally requires successful automated tests, load and abuse testing, backup/restore validation, TLS verification, deployment evidence, and an owner-approved privacy notice.
