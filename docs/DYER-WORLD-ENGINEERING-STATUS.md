# Dyer-Tech Original World Renderer — Engineering Record

**Project:** Dyer-Tech public website  
**Implementation:** First-party WebGL2 renderer + GLSL ES 3.00  
**Date:** 2026-12-20  
**Status:** Source committed; browser/GPU verification pending  
**Brand boundary:** This is the Dyer-Tech website experience. “World” describes the visual experience, not a replacement company or website name.

## Implemented in the repository

- `assets/js/dyer-world.js` — original renderer control code, procedural sphere mesh generation, GLSL shader compilation, camera transforms, input handling, starfield buffers, animation loop, resize handling, and WebGL context-loss handling.
- `index.html` — homepage hero now hosts the renderer canvas, includes an Explore World entry point, and loads the first-party ES module.
- `pages/world.html` — dedicated immersive ecosystem page with five accessible territory links to existing system profile routes.
- `sitemap.xml` — includes the new World page.
- `assets/css/site.css` — renderer placement, HUD layering, responsive sizing, loading state, and reduced-motion styling.

## Rendering features in this first implementation

- Procedural planetary surface generated in GLSL from multi-octave noise; no downloaded planet texture.
- Custom vertex/fragment shaders compiled at runtime by WebGL2.
- Directional lighting, procedural land/ocean coloration, surface detail, cloud-like variation, night-side illumination, and blue atmospheric rim.
- GPU-rendered star field.
- Three procedurally generated orbital paths and five moving satellite points around the globe, rendered with first-party GLSL and geometry.
- Interactive pointer drag to rotate the globe, wheel input to adjust camera distance, multitouch pinch zoom, and keyboard arrow/plus/minus controls on the dedicated World page.
- Time-dependent surface/cloud movement, globe rotation, and orbital satellite motion for a temporal, “4D-style” visual impression. This is animated 3D graphics, not a claim of four spatial dimensions.
- Reduced-motion mode disables automatic temporal animation.
- Dedicated World page exposes keyboard-operable camera controls and accessible system links.
- Device-pixel-ratio cap and resize observer.
- Static site content and navigation remain HTML; the canvas is decorative and is not the sole way to navigate the portfolio.
- No Three.js, rendering framework, CDN, remote texture, remote font, or external runtime library added.

## Verification evidence

| Check | Result |
|---|---|
| GitHub source commits | Confirmed for renderer, homepage, and stylesheet |
| JavaScript parser check | Passed using JavaScript function-construction parse check |
| Homepage canvas integration | Confirmed: one renderer canvas and local module reference |
| Dedicated World page | Committed with five links to existing system profiles |
| World page sitemap entry | Confirmed |
| Remote runtime script references in homepage | None detected |
| CSS integration marker | Confirmed |
| GLSL compile on actual browser/GPU | Not yet verified |
| Browser visual QA / screenshots | Not yet performed |
| Desktop/mobile performance profiling | Not yet performed |
| Screen-reader and full accessibility audit | Not yet performed |
| Production deployment verification | Not performed in this work session |

A JavaScript parse check does not prove that the GPU accepts every GLSL shader or that the visual result meets performance targets. The next acceptance gate is live browser testing on the target desktop and mobile devices, followed by shader/performance refinement.

## Security and dependency boundary

The renderer executes locally in the visitor's browser and does not call Dyer-Tech internal systems. It has no network API, telemetry, analytics, user-data collection, or licensing credentials. The public website remains a static public trust zone.

## Licensing pipeline — not implemented

No public licensing submission backend, customer database, file quarantine, admin review console, identity provider, DyBridge connection, payment processor, or protected-system access channel was created by this change.

The required architecture remains:

1. Public static website displays licensing information and routes a prospective licensee to an inquiry channel.
2. A separately hosted intake service accepts only bounded, structured inquiry data.
3. Server-side validation, abuse controls, and strict size/type limits apply before persistence.
4. Attachments, if later enabled, enter a non-executable quarantine store and are never served inline.
5. Inquiry records remain segregated from protected product systems.
6. Manual review and explicit authorization are required before any controlled evaluation.
7. Any later transfer toward protected systems must be a separate, narrowly scoped, authenticated, auditable, revocable boundary. No public request directly reaches an internal product network.

A network-connected public intake service is not itself an air gap. The airlock is the controlled transfer boundary between separately isolated trust zones. Do not expose internal services or accept sensitive attachments until hosting, key custody, identity, review workflow, recovery, and security tests are implemented and verified.

## Next engineering gates

1. Run the homepage in Chromium/Firefox and validate shader compilation, atmosphere orientation, camera interaction, resize behavior, and context-loss recovery.
2. Inspect on the Windows ARM64 Galaxy Book and Android Galaxy A16; tune DPR, mesh density, star count, and frame pacing from measurements.
3. Add explicit keyboard-accessible camera controls only if the visual is made interactive as a required content control; keep the HTML portfolio navigation fully usable without WebGL.
4. Add automated static checks for no external runtime dependencies and for required fallback behavior.
5. Freeze the licensing service contract and trust-zone design before implementing a backend. Do not connect it to DT-SCOPE or DyBridge until a separate security review and explicit authorization design are complete.
