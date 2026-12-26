# Neha Enterprises — Proposed MySQL 8+ Schema (Phase 2 Blueprint)

**Status**: Proposed relational schema for Phase 2. No live database tables have been created in Phase 1G.  
**Engine & Collation**: InnoDB, `utf8mb4` / `utf8mb4_0900_ai_ci`, `STRICT_TRANS_TABLES`, UTC timestamps (`DATETIME(3)`).  
**Money Convention**: All monetary columns use `BIGINT NOT NULL` storing **integer paise** (never `FLOAT`/`DOUBLE`). Nullable paise columns indicate *pending confirmation*.

---

## 1. High-Level ER Diagram

```mermaid
erDiagram
    categories ||--o{ subcategories : contains
    categories ||--o{ products : classifies
    brands ||--o{ products : manufactures
    products ||--o{ product_variants : has
    products ||--o{ product_media : displays
    products ||--o{ product_specs : specifies

    customers ||--o{ customer_addresses : owns
    customers ||--o{ customer_sessions : holds
    customers ||--o{ orders : places
    customers ||--o{ saved_pc_builds : saves
    customers ||--o{ wishlists : tracks

    orders ||--o{ order_items : contains
    orders ||--o{ order_status_history : logs
    orders ||--o{ payments : records
    orders ||--o{ return_requests : triggers

    locations ||--o{ stock_movements : tracks
    product_variants ||--o{ stock_movements : moves
    product_variants ||--o{ device_serials : identifies
    suppliers ||--o{ purchase_orders : supplies
    purchase_orders ||--o{ goods_receipts : receives

    chart_of_accounts ||--o{ journal_lines : classifies
    journal_entries ||--o{ journal_lines : balances

    admin_roles ||--o{ admin_users : assigns
    admin_users ||--o{ admin_sessions : holds
    admin_users ||--o{ audit_logs : generates
```

---

## 2. Core Table Groups

### 2.1 Catalogue & Taxonomy
- **`categories`**: `id` PK, `name`, `slug` UNIQUE, `icon_name`, `image_url`, `display_order`, `is_featured`, `is_visible`, `archived_at`, timestamps.
- **`subcategories`**: `id` PK, `category_id` FK→`categories(id)`, `name`, `slug`, `display_order`, `is_visible`, `archived_at`, UNIQUE(`category_id`, `slug`).
- **`brands`**: `id` PK, `name` UNIQUE, `slug` UNIQUE, `logo_url`, `is_visible`, `archived_at`.
- **`products`**: `id` PK, `sku` UNIQUE, `barcode` UNIQUE NULL, `model_number`, `title`, `slug` UNIQUE, `brand_id` FK, `category_id` FK, `subcategory_id` FK NULL, `condition_type` ENUM(`brand_new`,`open_box`,`refurbished`,`used`,`display_unit`), `condition_grade` ENUM(`A+`,`A`,`B`,`C`) NULL, `status` ENUM(`draft`,`active`,`inactive`,`archived`), `short_desc`, `full_desc`, `warranty_text`, `install_required` BOOL, `hsn_code` NULL, `seo_title`, `seo_desc`, `is_test_fixture` BOOL DEFAULT `0` (**CHECK/index guards exclude `1` from storefront**), `archived_at` NULL, timestamps. FULLTEXT(`title`, `short_desc`).
- **`product_variants`**: `id` PK, `product_id` FK, `sku` UNIQUE, `barcode` UNIQUE NULL, `combo_key` (normalized sorted attrs), `attributes_json`, `purchase_price_paise` NULL (restricted), `mrp_paise` NULL, `selling_price_paise`, `promo_price_paise` NULL, `wholesale_price_paise` NULL, `b2b_price_paise` NULL, `min_approved_price_paise` NULL, `tax_mode` ENUM(`inclusive`,`exclusive`,`unconfigured`), `tax_rate_bps` INT NULL, `is_active` BOOL, UNIQUE(`product_id`, `combo_key`).
- **`product_media`**: `id` PK, `product_id` FK, `variant_id` FK NULL, `url`, `alt_text`, `sort_order`, `is_placeholder` BOOL, `source_type` ENUM(`uploaded`,`verified_photo`,`generated_demo`,`placeholder`).
- **`product_specs`**: `id` PK, `product_id` FK, `spec_key`, `spec_value`, `spec_group`, `sort_order`, INDEX(`product_id`, `spec_key`).

### 2.2 Customers & Separate Auth
- **`customers`**: `id` PK, `full_name`, `email` UNIQUE, `mobile` UNIQUE, `password_hash` (Argon2id), `email_verified_at` NULL, `mobile_verified_at` NULL, `preferred_language`, `promo_consent` BOOL DEFAULT `0`, `status` ENUM(`active`,`suspended`,`anonymized`), timestamps.
- **`customer_sessions`**: `id` PK (hashed token), `customer_id` FK, `expires_at`, `ip_hash`, `user_agent`, `revoked_at` NULL, INDEX(`customer_id`, `expires_at`).
- **`customer_addresses`**: `id` PK, `customer_id` FK, `label` ENUM(`home`,`office`,`other`), `full_name`, `mobile`, `house_flat`, `building`, `street`, `landmark`, `pincode`, `city`, `district`, `state`, `country`, `is_default_delivery` BOOL, `is_default_billing` BOOL, `deleted_at` NULL.
- **`otp_verifications`**: `id` PK, `target` (email/mobile), `purpose`, `code_hash`, `attempts` TINYINT, `max_attempts` TINYINT, `expires_at`, `consumed_at` NULL.
- **`wishlists`**: `id` PK, `customer_id` FK, `product_id` FK, `created_at`, UNIQUE(`customer_id`, `product_id`).
- **`saved_pc_builds`**: `id` PK, `customer_id` FK NULL, `share_code` UNIQUE, `name`, `build_mode`, `budget_paise`, `slots_json`, `compat_status`, `estimated_power_w`, timestamps.

### 2.3 Cart, Orders, Payments & Returns
- **`carts`** / **`cart_items`**: `id` PK, `customer_id` FK NULL, `guest_token` NULL, `item_type` ENUM(`product`,`pc_build`), `variant_id` FK NULL, `build_payload_json` NULL, `quantity` INT CHECK(`quantity > 0`), `is_selected` BOOL, `saved_for_later` BOOL.
- **`promotions`**: `id` PK, `code` UNIQUE, `discount_type` ENUM(`percentage`,`fixed`,`free_delivery`), `value_int`, `min_purchase_paise`, `max_discount_paise` NULL, `category_id` FK NULL, `starts_at`, `ends_at`, `usage_limit` NULL, `used_count` INT, `is_active` BOOL.
- **`orders`**: `id` PK, `reference` UNIQUE (`NEHA-...`), `customer_id` FK NULL, `channel` ENUM(`online`,`pos`,`b2b`), `status` ENUM (12 workflow states), `customer_snapshot_json`, `delivery_address_json`, `billing_address_json`, `delivery_method_code`, `installation_mode`, `subtotal_paise`, `build_total_paise`, `product_discount_paise`, `coupon_code` NULL, `coupon_discount_paise`, `delivery_charge_paise` NULL, `installation_charge_paise` NULL, `tax_mode`, `tax_paise` NULL, `grand_total_paise`, `idempotency_key` UNIQUE, `placed_at`, timestamps.
- **`order_items`**: `id` PK, `order_id` FK, `product_id` FK NULL, `variant_id` FK NULL, `sku_snapshot`, `title_snapshot`, `variant_snapshot_json`, `build_snapshot_json`, `unit_price_paise`, `mrp_paise` NULL, `quantity` INT, `line_total_paise`, `tax_paise` NULL.
- **`order_status_history`**: `id` PK, `order_id` FK, `from_status`, `to_status`, `actor_type`, `actor_id`, `note`, `created_at`.
- **`payments`**: `id` PK, `order_id` FK, `provider`, `method` ENUM(`upi`,`credit_card`,`debit_card`,`net_banking`,`cod`,`emi`,`store`), `provider_ref` NULL, `provider_event_id` UNIQUE NULL, `amount_paise`, `status` ENUM(`pending`,`authorized`,`captured`,`failed`,`refunded`), `captured_at` NULL. *(Never stores PAN, CVV, UPI PIN, OTP, or bank credentials.)*
- **`return_requests`** / **`refunds`**: FK→`orders`, `order_items`, `reason_code`, `status`, `refund_amount_paise`, `UNIQUE(order_item_id, request_type)` guard preventing duplicate refunds.

### 2.4 Inventory, Locations, Suppliers & Purchases
- **`locations`**: `id` PK, `code` UNIQUE, `name`, `type` ENUM(`showroom`,`store`,`warehouse`,`pickup`), `address_json`, `is_active` BOOL.
- **`stock_movements`** *(append-only perpetual ledger)*: `id` PK, `sku`, `variant_id` FK, `location_id` FK, `movement_type` ENUM(`opening`,`purchase_receipt`,`sale`,`reserve`,`release_reserve`,`return_restock`,`damage`,`adjustment_in`,`adjustment_out`,`transfer_out`,`transfer_in`), `quantity` INT CHECK(`quantity > 0`), `reference_type`, `reference_id`, `reason`, `idempotency_key` UNIQUE, `actor_id` FK NULL, `created_at`. INDEX(`variant_id`, `location_id`, `created_at`).
- **`device_serials`**: `id` PK, `variant_id` FK, `location_id` FK, `serial_number` UNIQUE, `imei_encrypted` VARBINARY NULL *(encrypted at rest, never exposed publicly)*, `status` ENUM(`in_stock`,`reserved`,`sold`,`returned`,`damaged`).
- **`suppliers`**: `id` PK, `name`, `business_name`, `gstin` NULL, `mobile`, `email`, `address_json`, `payment_terms`, `archived_at` NULL.
- **`purchase_orders`** / **`goods_receipts`** / **`purchase_returns`**: Separate status columns; `goods_receipts.posted_movement_batch_id` UNIQUE guarantees a GRN posts to `stock_movements` **at most once**.

### 2.5 Double-Entry Accounting & Tax
- **`chart_of_accounts`**: `code` PK (`1010`..`6000`), `name`, `type` ENUM(`Asset`,`Liability`,`Equity`,`Income`,`Contra-Income`,`Expense`,`Contra-Expense`), `is_system` BOOL.
- **`journal_entries`**: `id` PK, `reference` UNIQUE, `entry_date` DATE, `description`, `source_type`, `source_id`, `reversal_of_id` FK→`journal_entries(id)` NULL, `posted_at` NULL, `actor_id` FK, `idempotency_key` UNIQUE. *(No UPDATE/DELETE allowed once `posted_at IS NOT NULL`.)*
- **`journal_lines`**: `id` PK, `journal_entry_id` FK, `account_code` FK→`chart_of_accounts(code)`, `debit_paise` BIGINT CHECK(`>=0`), `credit_paise` BIGINT CHECK(`>=0`), CHECK(`(debit_paise > 0 AND credit_paise = 0) OR (credit_paise > 0 AND debit_paise = 0)`).
- **`expenses`**, **`hsn_codes`**, **`tax_rates`**.

### 2.6 Admin RBAC, CMS, Support & Audit
- **`admin_roles`** (`id`, `slug`, `label`), **`admin_role_permissions`** (`role_id`, `module_key`, `action_key`, PK composite), **`admin_users`** (`id`, `name`, `email` UNIQUE, `password_hash`, `role_id` FK, `mfa_secret_enc` NULL, `location_id` FK NULL, `status`), **`admin_sessions`** (strictly separate from `customer_sessions`).
- **`b2b_enquiries`**, **`quotations`**, **`support_tickets`**, **`cms_banners`**, **`site_settings`**.
- **`audit_logs`** *(append-only)*: `id` PK, `actor_type`, `actor_id`, `role_slug`, `action`, `entity_type`, `entity_id`, `before_json`, `after_json`, `reason`, `ip_hash`, `created_at`. INDEX(`entity_type`, `entity_id`, `created_at`).

---

## 3. Transactions, Archival & Retention Rules

1. **No Hard Deletes on Referenced Entities**: `products`, `product_variants`, `categories`, `brands`, `suppliers`, `locations`, `orders`, `journal_entries`, `stock_movements`, and `audit_logs` use `archived_at` / controlled reversals.
2. **Stock Concurrency**: Deduct/reserve inside `REPEATABLE READ` transaction with `SELECT ... FROM stock_balance_view` / lock row per `(variant_id, location_id)` to prevent race-condition overselling.
3. **Balanced Journals Trigger/Service**: Application service + closing check asserts `SUM(debit_paise) = SUM(credit_paise)` inside the exact same transaction as `journal_entries` insert.
4. **Retention**: Financial/GST/audit records retained per statutory requirement (typically 8 years in India — **confirm with CA/owner before launch**). Customer PII supports anonymization upon verified deletion request while preserving anonymized order totals.
