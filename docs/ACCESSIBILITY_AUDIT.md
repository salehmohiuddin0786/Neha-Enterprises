# Neha Enterprises — Accessibility Audit (Phase 1G)

## 1. Automated & Code-Level Controls Verified
- **Semantic Structure**: Single `<h1>` landmarks on storefront, account, info, and admin pages; semantic `<header>`, `<nav>`, `<main>`, `<footer>`, `<form>`, `<table>`, and `<button type="button">` vs `<button type="submit">`.
- **Reduced Motion**: `hooks/useReducedMotion.js` + CSS `@media (prefers-reduced-motion: reduce)` disables floating/reveal animations across `ScrollReveal.js` and `lib/motion.js`.
- **Keyboard Navigation**: Live search suggestions, modals, drawers, tabs, and `<select>`/`<input>` controls are keyboard-focusable; `SiteHeader.js` exposes `role="combobox"`, `aria-expanded`, `aria-autocomplete`, `aria-controls`.
- **Accessible Labels & Contrast**: Approved V3 high-contrast pairings (`#181818` Charcoal on `#FFFFFF`, `#FFF4E5`, `#DCD3FF`, `#D4F478`, `#DBEAFE`, and `#FF5722`). `alt` attributes provided on product and banner images.
- **Form Clarity**: Required fields marked and inline validation errors displayed clearly in plain language across auth, checkout, business enquiry, and admin product forms.
- **Viewport Overflow**: Zero horizontal overflow across tested breakpoints (`320px–1920px`) prevents forced two-dimensional scrolling for low-vision zoom users.
- **Fixed in Phase 1G**: Admin dashboard `<select>` right padding (`pl-3.5 pr-8`) prevents text colliding with native dropdown caret.

## 2. Explicit Testing Limitations (NOT Tested / Do Not Claim Passed)
- **Manual Screen Readers**: **NVDA, JAWS, VoiceOver, and TalkBack were NOT manually executed** in this environment.
- **WCAG AAA / Contrast Tooling**: Automated axe-core / Lighthouse full contrast scan across every state (e.g. hover/disabled pills, secondary `muted-text` `#6B7280` on tinted `#FFF4E5` surfaces) should be run during Phase 2 QA.
- **Touch Target Verification**: Automated check passed layout without overlaps, but physical mobile device testing (iOS Safari / Android Chrome) has not been executed.
