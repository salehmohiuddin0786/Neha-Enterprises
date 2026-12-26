# Neha Enterprises — Admin Portal Architecture

- **Layout isolation**: [StorefrontChrome.js](file:///g:/Usama/Usama/Neha%20enterpises/components/layout/StorefrontChrome.js) suppresses public header/footer/drawers on `/admin/*` so the ERP uses its own compact dark charcoal collapsible sidebar (`AdminShell.js`) and sticky utility header.
- **Session separation**: Admin sessions persist strictly under `neha_v3_admin_session` inside [AdminProvider.js](file:///g:/Usama/Usama/Neha%20enterpises/components/admin/AdminProvider.js) — completely isolated from customer `demoSession`.
- **Single source of truth**: Reads customer demo orders, support tickets, B2B enquiries, and saved PC builds directly from `StoreContext` with zero duplicate datasets.
- **Configuration-driven routes**: 138 exact `/admin/*` routes delegate to shared reusable modules rather than duplicating layouts or business logic.
