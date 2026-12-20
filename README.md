# Dyer-Tech Public Headquarters

Official public-facing corporate website for Dyer-Tech.

**Source repository:** https://github.com/DyerTech/DyerTech.github.io  
**Intended Pages URL:** https://dyertech.github.io/

## Website architecture

The public website is a dependency-free, multi-page static site with dedicated navigation tabs and separate page documents:

- **Home** — company introduction and primary navigation.
- **Portfolio** — searchable, filterable directory with individual public scope profiles for 12 selected initiatives, each with a direct commercial discovery path.
- **Public asset register** — searchable inventory of 48 selected platform/IP records and 16 GitHub repository records, with evidence-level distinctions and disclosure controls.
- **Ecosystem** — interactive domain explorer that explicitly distinguishes portfolio taxonomy from verified technical dependencies.
- **Innovation & IP** — provenance, integrity, disclosure, and ownership-evidence framework.
- **Trust center** — public security, privacy, vulnerability-handling, and assurance information.
- **Release ledger** — public separation of source status, verification, deployment, and production acceptance.
- **Engineering** — engineering doctrine, security boundaries, resilience, and release verification.
- **Company** — purpose, portfolio structure, and ownership/provenance approach.
- **Founder & Leadership** — dedicated public profile for Matt Dyer, founder-led governance representation, leadership principles, and company direction.
- **Contact** — direct founder email contact at matt.dyertech@gmail.com, inquiry-type shortcuts, GitHub, and safe inquiry guidance.
- **Commercial** — potential licensing, integration, research, and engineering engagement pathways, plus buyer qualification guidance, a four-stage engagement model, commercial FAQ, and a browser-local brief generator that does not transmit entered data.

The homepage now combines a custom next-generation visual direction with customer discovery and conversion architecture:  an architectural network centerpiece, layered orbital geometry, a responsive command-style hero, and expandable capability panels for governance, intelligence, security, and adaptive infrastructure. The experience includes problem framing, an interactive visitor-intent selector, evidence-led confidence pathways, and direct routes into portfolio and commercial discussions. The selector is browser-local and transmits no visitor selections. All visual effects are authored in local CSS/SVG; no remote fonts, image services, animation libraries, or runtime APIs are required. The visual is an illustrative architecture model, not a live operational dashboard. Shared styling and behavior live in first-party local assets. The expanded discovery layer includes system profile pages, category filtering, an interactive domain inspector, a local-only engagement brief generator, and founder-page interactive leadership principle, decision-scenario, and evidence-lifecycle explorers. Founder-page interactions run entirely in the browser and do not transmit user selections. Navigation works without a client-side framework or remote runtime dependency. The site includes responsive layouts, mobile navigation, active-page indication, semantic landmarks, keyboard focus states, reduced-motion support, and accessible portfolio filtering.

## Repository layout

```text
/
├── index.html
├── favicon.svg
├── robots.txt
├── sitemap.xml
├── assets/
│   ├── css/site.css
│   └── js/site.js
├── pages/
│   ├── portfolio.html
│   ├── engineering.html
│   ├── company.html
│   ├── commercial.html
│   ├── contact.html
│   ├── ecosystem.html
│   ├── innovation.html
│   ├── trust.html
│   ├── releases.html
│   ├── asset-register.html
│   └── systems/ (12 individual public scope profiles)
├── .nojekyll
├── README.md
├── SECURITY.md
├── docs/
│   └── IMPLEMENTATION-STATUS.md
├── scripts/
│   ├── verify-dt-scope.ps1
│   └── verify-website.py
├── services/
│   └── dt-scope/
└── .github/workflows/
    └── dt-scope-ci.yml
```

## Discovery and search

The root includes a crawler policy and XML sitemap covering the public homepage, core company pages, and 12 system profiles. Homepage Organization structured data and Open Graph metadata support search and social previews. The Dyer-Tech SVG favicon is used on the primary entry and conversion pages.

## Runtime and privacy

- No third-party JavaScript, CSS framework, remote fonts, analytics trackers, or runtime CDN is loaded by the website.
- No login, payment processing, public customer database, or contact form is presented without a verified backend.
- Contact provides a direct `mailto:` link to the founder's public business email and a GitHub organization link. Email is not an encrypted vulnerability-reporting portal; sensitive or confidential information must not be sent.
- Portfolio descriptions are high-level summaries and do not imply production deployment, certification, patent issuance, or general availability.

## DT-SCOPE

The repository also contains a first DT-SCOPE server-side collector vertical slice under `services/dt-scope/`. It is separate from the static website. The public website does not yet send telemetry to it; no visitor analytics are currently collected by this page.

The approved target infrastructure is Dyer-Tech-controlled hardware: Galaxy Book Pro ARM64 Windows 11 primary and Galaxy A16 Android secondary. The data plane, keys, telemetry, and failover must remain under Dyer-Tech control. No external cloud relay or hosted telemetry/database service is approved.

See [services/dt-scope/README.md](services/dt-scope/README.md) and [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md). The collector is not production accepted; its compile/test status and hardware deployment remain unverified.

## Publish with GitHub Pages

1. Open repository **Settings**.
2. Select **Pages** under **Code and automation**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then save.
5. Confirm a successful Pages deployment in **Actions**.
6. Verify the published HTTPS URL and all page routes.

Committed source does not prove that Pages is enabled or that deployment succeeded.

## Local verification

Run the dependency-free static website audit from the repository root:

```bash
python scripts/verify-website.py
```

The audit checks required pages, local links and assets, page landmarks and metadata, system profile coverage, and first-party runtime boundaries. It does not replace browser testing, assistive-technology testing, security review, or deployment verification.

## Local preview

The static site requires no package manager, Docker, build step, or external dependency. With Python 3 installed, run:

```bash
python -m http.server 8000
```

Open http://localhost:8000.

## Change control

- Keep public content factual and suitable for unrestricted disclosure.
- Never commit credentials, private keys, customer data, databases, or internal network details.
- Keep DyerGov, DyerLand, DyerVault, DyerGate, and other platforms as distinct systems.
- Distinguish specification, committed source, passing tests, deployment, and production acceptance.
- Do not add third-party trackers, remote fonts, or runtime CDNs without explicit security and privacy review.
- Do not publish a contact form, account portal, payment interface, or customer workflow until its backend and operational controls are implemented and tested.

## Verification

See [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md). Source commits are not evidence of successful tests, deployment, or production acceptance.
