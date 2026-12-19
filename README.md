# Dyer-Tech Public Headquarters

Official public-facing corporate website for Dyer-Tech.

**Live source:** https://github.com/DyerTech/DyerTech.github.io  
**Intended Pages URL:** https://dyertech.github.io/

## Current implementation

The initial public-headquarters vertical slice is a dependency-free static site:

- Responsive corporate landing page and navigation.
- Engineering philosophy and company overview.
- Interactive portfolio search and category filters.
- Commercial engagement overview.
- Accessible semantic structure, keyboard focus states, and reduced-motion handling.
- No third-party runtime scripts, fonts, analytics, trackers, or client-side service dependencies.

The public portfolio descriptions are intentionally high-level. Portfolio inclusion is not a claim of production deployment, certification, patent issuance, or general availability.

## Repository layout

```text
/
├── index.html       # Complete static website (HTML, CSS, and browser JavaScript)
├── .nojekyll        # Serve static assets without Jekyll processing
├── README.md        # Project operations and deployment notes
└── SECURITY.md      # Vulnerability reporting policy
```

## Publish with GitHub Pages

1. Open the repository **Settings**.
2. Select **Pages** under **Code and automation**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then save.
5. Wait for the Pages deployment to complete. Confirm the deployment status in the repository's **Actions** tab.
6. Verify the published URL: https://dyertech.github.io/

The repository source being committed does not, by itself, prove that Pages is enabled or that a deployment has succeeded. Do not advertise the site as live until the Pages deployment and public URL have been checked.

## Local preview

No package manager, Docker, build step, or external dependency is required. With Python 3 installed:

```bash
python -m http.server 8000
```

Open http://localhost:8000 in a browser. Alternatively, open `index.html` directly for a basic visual check.

## Change control

- Keep public content factual and suitable for unrestricted disclosure.
- Do not publish credentials, private keys, customer data, internal network details, restricted architecture, or unreviewed vulnerability information.
- Keep DyerGov, DyerLand, DyerVault, DyerGate, and other platforms as distinct systems; do not imply they are one deployed product.
- A concept, specification, generated codebase, passing test, and production deployment are different evidence states. State the actual state.
- Do not add a contact form, payment capture, customer login, or account workflow until the corresponding verified backend, identity, abuse controls, and operational support exist.
- Do not add third-party analytics, trackers, externally hosted fonts, or runtime CDNs without an explicit security and privacy review.

## Verification status

**Source committed:** yes.  
**Local browser testing:** not performed in this execution.  
**Automated test suite:** not yet established.  
**GitHub Pages configuration/deployment:** not verified.  
**Production acceptance:** pending browser, accessibility, security, and deployment verification.

See [SECURITY.md](SECURITY.md) for security reporting guidance.
