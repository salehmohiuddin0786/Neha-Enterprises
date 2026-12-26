# Neha Enterprises — Media Storage Security (Phase 2B)

Implemented in `backend/src/services/mediaStorageService.js`.

## 1. Security Controls Enforced
- **Magic-Byte Signature Verification**: Never trusts client MIME headers or filename extensions. Allows **only** authentic JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), and WebP (`RIFF....WEBP`).
- **Blocked File Types**: SVG, HTML, JS, PHP, shell scripts, executables, and double-extension filenames rejected (`400`).
- **Safe Filenames & Path Traversal Defense**: Generates UUIDv4 keys (`<uuid>.<ext>`); resolves paths strictly within `backend/uploads/` and verifies `fullPath.startsWith(UPLOAD_ROOT + path.sep)`.
- **Configurable Limits**: `MAX_UPLOAD_BYTES = 5 MB` via `multer.memoryStorage()`.
- **Dimensions & Integrity**: Reads width/height via `image-size` (`{ imageSize }`) and computes SHA-256 checksum stored in `media_assets`.
- **Safe Serving**: `/api/v1/media/:id/file` returns `X-Content-Type-Options: nosniff` + `Content-Type` from verified DB record.
- **Reference Protection**: Archiving a media asset actively linked by any product, variant, category, brand, banner, or advertisement is blocked (`409 Conflict`).
- **Local Adapter Only**: Zero paid cloud storage activated. Future S3/R2 adapter drops behind `storageDriver` interface.
