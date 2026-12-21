# DT-License-Gateway

First-party Rust intake service for Dyer-Tech commercial licensing and evaluation inquiries.

## Scope of this vertical slice

This service accepts bounded, structured public inquiries and seals the inquiry payload using AES-256-GCM before persistence. It is intentionally separate from DT-SCOPE and has no route, credential, or network client for Dyer-Tech protected product systems.

### Implemented in source

- Rust + Axum service with `GET /healthz` and `POST /v1/inquiries`.
- Exact-origin CORS allowlist; wildcard origins are rejected.
- 16 KiB request-body limit and strict JSON schema (unknown fields rejected).
- Field length and allowlist validation, consent enforcement, and a honeypot field.
- AES-256-GCM authenticated encryption for the complete contact/inquiry payload; a fresh 96-bit nonce per record and inquiry UUID as additional authenticated data.
- SQLite WAL persistence; only opaque inquiry ID, receipt timestamp, key version, nonce, ciphertext, and workflow state are stored in the inquiry table.
- SHA-256 hash-linked intake audit events; SQLite triggers reject ordinary UPDATE/DELETE operations on audit rows; audit records contain no contact data.
- Global in-process token bucket as an additional overload control.
- Loopback-only bind by default, structured logs, no-store response header, and graceful shutdown.
- No file uploads, no public record retrieval, no public status lookup, no payment handling, no customer account, and no connection to internal Dyer-Tech systems.

## Run locally (PowerShell)

Install Rust stable 1.82+ and create a dedicated 32-byte encryption key. The feature-branch CI resolves and commits a `Cargo.lock` after successful formatting, tests, and Clippy checks. Keep it in a local secret manager or protected environment variable; never commit it.

```powershell
cd services/dt-license-gateway
New-Item -ItemType Directory -Force data
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
$env:DT_LICENSE_ENCRYPTION_KEY_B64 = $key
$env:DT_LICENSE_KEY_VERSION = "1"
$env:DT_LICENSE_DATABASE_URL = "sqlite://./data/dt-license-gateway.db"
$env:DT_LICENSE_ALLOWED_ORIGINS = "https://dyertech.github.io"
$env:DT_LICENSE_BIND = "127.0.0.1:8790"
cargo test
cargo run --release
```

The sample key above is generated in the current shell. Persist it securely before accepting real inquiries; losing it makes encrypted records unrecoverable. The database is not encrypted as a whole-file SQLite volume: sensitive inquiry payloads are application-encrypted before insertion. Protect the database, WAL/SHM files, backups, and key material as sensitive assets.

## API contract

`POST /v1/inquiries` accepts JSON:

```json
{
  "contact_name": "Alex Example",
  "email": "alex@example.com",
  "organization": "Example Group",
  "asset": "DyerGov",
  "engagement": "licensing",
  "intended_use": "Evaluate a controlled enterprise deployment.",
  "deployment": "on-premises",
  "region": "North America",
  "message": "Please provide information about licensing scope.",
  "consent": true,
  "website": ""
}
```

Allowed engagement values: `licensing`, `evaluation`, `integration`, `research`, `engineering`.

Allowed deployment values: `self-hosted`, `on-premises`, `isolated`, `private-cloud`, `undecided`.

Successful submissions return HTTP 202 with an opaque reference. The reference is not a credential and cannot be used to retrieve the record.

## Trust boundaries

1. Public website: static, untrusted presentation tier.
2. Public intake service: separately deployed, narrowly scoped write-only ingress.
3. Encrypted inquiry store: isolated data tier; no static web root or public read route.
4. Human review: separate administrative process, not implemented in this slice.
5. Controlled evaluation: separate authorization and deployment workflow, not implemented.
6. DyBridge / protected product networks: no connection exists in this service.

A network-connected intake service is not an air gap. Before internet deployment, place it behind a Dyer-Tech-controlled TLS ingress and enforce per-source rate limiting, request filtering, network ACLs, monitoring, and backup policy at that edge. The service does not trust client-supplied forwarding headers. Its in-process token bucket is a coarse global overload guard, not a distributed abuse-control system.

## Key management and recovery

- Use a unique 32-byte random key per environment.
- Keep keys outside source control and outside the public website.
- Record and protect the key version with each ciphertext.
- Restrict database and backup access; protect SQLite WAL/SHM sidecar files.
- Back up encrypted records and the matching key material under separate access controls.
- Test restoration and key recovery before accepting real inquiries.
- Key rotation/decryption tooling is not included yet; do not rotate the key without a planned migration and recovery test.

## Explicitly not implemented / not production accepted

- No administrative inquiry viewer or decryption/export tool.
- No multi-principal Ed25519 approval workflow.
- No DyBridge connector or internal-system route.
- No attachment upload or malware quarantine pipeline.
- No distributed rate limiting, CAPTCHA, reverse-proxy configuration, TLS termination, deployment manifest, service supervisor, backup automation, or alerting.
- No customer portal, license issuance, contract signing, payment processing, or automated commercial decision.
- No compile/test run or deployment evidence has yet been recorded for this new crate.

This is an isolated intake foundation, not a production licensing platform. Keep it on a feature branch until Rust compilation, tests, security review, deployment hardening, and the separate administrative review workflow are completed.
