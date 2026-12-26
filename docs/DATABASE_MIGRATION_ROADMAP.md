# Neha Enterprises — Database Migration Roadmap

| Phase | Target Entities | Notes |
| --- | --- | --- |
| **Phase 2A (Done)** | `users`, `customer_profiles`, `staff_profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `auth_sessions`, `password_reset_tokens`, `verification_challenges`, `business_settings`, `audit_logs` | Foundation identity, RBAC, session, settings, audit. |
| **Phase 2B** | `categories`, `subcategories`, `brands`, `products`, `product_variants`, `product_media`, `product_specs`, `cms_banners`, `cms_sections` | Catalogue, pricing (paise), media pipeline, Website CMS. |
| **Phase 2C** | `locations`, `warehouses`, `stock_movements` (append-only), `device_serials`, `suppliers`, `purchase_orders`, `goods_receipts`, `purchase_returns` | Perpetual inventory ledger + purchasing. |
| **Phase 2D** | `customer_addresses`, `wishlists`, `carts`, `cart_items`, `saved_pc_builds`, `promotions`, `orders`, `order_items`, `order_status_history`, `payments`, `delivery_zones` | Storefront checkout, PC Builder, orders, payment webhooks. |
| **Phase 2E** | `chart_of_accounts`, `journal_entries`, `journal_lines`, `expenses`, `hsn_codes`, `tax_rates`, `return_requests`, `refunds`, `support_tickets`, `b2b_enquiries`, `quotations`, `notifications` | Double-entry accounting, POS, returns/refunds, CRM/support. |
| **Phase 2F** | Hardening indexes, partitioning (`audit_logs`, `stock_movements`), backups/PITR drills, production DB provisioning | Pre-launch operational readiness. |

All future migrations must be **additive, non-destructive**, integer-paise for money, UTC `DATETIME(3)`, and `utf8mb4_0900_ai_ci`.
