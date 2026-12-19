# Security Policy

## Scope

This repository contains the public Dyer-Tech corporate website. Do not submit secrets, credentials, private keys, customer data, exploit payloads, or sensitive operational details through public issues or pull requests.

## Reporting a vulnerability

Please do not publish an exploitable vulnerability in a public issue.

If GitHub's **Report a vulnerability** / private vulnerability reporting option is enabled for this repository, use that private channel. If it is not enabled, contact the repository owner through the verified DyerTech GitHub account and request a private reporting channel before sharing technical details.

A useful report includes:
- A concise description of the affected page or behavior.
- Reproduction steps that do not expose third-party data.
- Impact and realistic attack prerequisites.
- Browser and platform information.
- A proposed mitigation, if known.

Do not perform destructive testing, denial-of-service testing, credential attacks, or testing against systems you do not own or have explicit authorization to assess.

## Security posture

The current website is a static, client-rendered presentation with no login, payment processing, API credentials, customer database, or server-side application code in this repository. That reduces the exposed application surface; it does not constitute a security certification or guarantee.

Changes that introduce authentication, forms, data collection, analytics, payment processing, external scripts, or server-side endpoints require a separate threat model and security review before release.
