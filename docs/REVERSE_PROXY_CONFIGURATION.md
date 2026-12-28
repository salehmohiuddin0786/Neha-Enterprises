# Neha Enterprises — Linux, Reverse Proxy & Cloudflare Guide (Phase 4C–4D)

Templates created (not deployed live):
- Nginx same-origin HTTPS template: [neha-enterprises.conf.template](file:///g:/Usama/Usama/Neha%20enterpises/infra/nginx/neha-enterprises.conf.template)
- Caddy auto-HTTPS template: [Caddyfile.template](file:///g:/Usama/Usama/Neha%20enterpises/infra/caddy/Caddyfile.template)
- systemd services: [neha-backend.service.template](file:///g:/Usama/Usama/Neha%20enterpises/infra/systemd/neha-backend.service.template), [neha-frontend.service.template](file:///g:/Usama/Usama/Neha%20enterpises/infra/systemd/neha-frontend.service.template)

## Routing & Cache Safety
- Public HTTPS origin routes `/` (storefront), `/admin` (ERP), and `/api/v1` (Express backend) under **one origin**, ensuring clean `SameSite=Lax` HttpOnly session cookies and `path=/` CSRF double-submit cookies.
- **Never cache**: `/api/v1/*`, `/admin*`, `/account*`, `/checkout*`, `/cart*`, `/login*`, `/register*`.
- Never expose MySQL (`3306`) or internal backend (`5050`) directly to the internet.
- Optional Cloudflare Tunnel & WAF rules require owner domain/account approval before enabling.
