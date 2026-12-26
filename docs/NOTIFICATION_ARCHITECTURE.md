# Neha Enterprises — Notification Architecture

- **Categories (10)**: Order updates, Delivery updates, Return updates, Refund updates, Wishlist price changes, Product availability, Saved PC build updates, Offers & promotions, Support replies, Account security.
- **Zero fabricated alerts**: Notifications are created **only** from actual local demo actions (recording a demo order or a local support preview ticket). No fake shipping alerts, price drops, or SMS/email/WhatsApp delivery claims exist.
- **Controls**: Read/unread styling, Mark Read, Mark All Read, category filter pills, Clear Notifications, link to `/account/preferences`, and live unread dot indicator on `SiteHeader` and `AccountShell` sidebar.
- **Preferences separation**: Essential transactional flags are separated from optional promotional consent (`false` by default).
