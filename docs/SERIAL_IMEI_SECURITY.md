# Neha Enterprises — Serial & IMEI Security (Phase 2C)

Implemented in `backend/src/services/identifierCryptoService.js`.

- **Authenticated Encryption at Rest**: **AES-256-GCM** (`v1:<iv>:<authTag>:<ciphertext>`) using environment-managed `SERIAL_ENCRYPTION_KEY` (versioned key support).
- **Exact Duplicate Detection**: Keyed **HMAC-SHA256** deterministic lookup fingerprint (`serial_hash`, `imei1_hash`, `imei2_hash`) with DB `UNIQUE` constraints — detects duplicates without decrypting rows.
- **IMEI Validation**: Standard 15-digit **Luhn checksum** verification (`isValidImei`).
- **Masked Display by Default**: `XXXX-7518` returned on normal listing; `?reveal=true` restricted to `super-admin`/`admin` and emits an immutable `serial.sensitive_reveal` audit record.
- **Public API Exclusion**: Raw serial/IMEI numbers never leave public catalogue or availability APIs.
