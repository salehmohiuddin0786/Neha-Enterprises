const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { imageSize } = require("image-size");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");

const UPLOAD_ROOT = path.resolve(__dirname, "../../uploads");
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB default
const ALLOWED_TYPES = {
  "image/jpeg": { ext: "jpg" },
  "image/png": { ext: "png" },
  "image/webp": { ext: "webp" },
};

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_ROOT)) fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

/**
 * Validates actual file magic bytes — never trusts client MIME or filename extension.
 * Explicitly blocks SVG, HTML, executables, and double-extension attacks.
 */
function detectImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) return "image/png";
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) return "image/webp";
  return null;
}

function saveValidatedImageBuffer({ buffer, originalName, size }) {
  ensureUploadDir();
  if (!buffer || size > MAX_UPLOAD_BYTES) {
    throw Errors.validation(`File exceeds maximum allowed size (${MAX_UPLOAD_BYTES / (1024 * 1024)} MB).`);
  }

  const baseName = path.basename(String(originalName || "upload"));
  if (/\.svg$/i.test(baseName) || /\.(exe|sh|bat|cmd|php|js|html|htm)\./i.test(baseName) || /\.(exe|sh|bat|cmd|php|js|html|htm)$/i.test(baseName)) {
    throw Errors.validation("Unsafe file type rejected (SVG/scripts/executables are prohibited).");
  }

  const detectedMime = detectImageSignature(buffer);
  if (!detectedMime || !ALLOWED_TYPES[detectedMime]) {
    throw Errors.validation("Invalid image signature. Only authentic JPEG, PNG, and WebP images are permitted.");
  }

  const ext = ALLOWED_TYPES[detectedMime].ext;
  let dims = { width: null, height: null };
  try {
    dims = imageSize(buffer);
  } catch {
    throw Errors.validation("Corrupted or unreadable image file.");
  }

  const storageKey = `${newId()}.${ext}`;
  const fullPath = path.resolve(UPLOAD_ROOT, storageKey);
  // Path traversal defense
  if (!fullPath.startsWith(UPLOAD_ROOT + path.sep)) {
    throw Errors.forbidden("Invalid storage path.");
  }

  fs.writeFileSync(fullPath, buffer);
  const checksumSha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  return {
    storageDriver: "local",
    storageKey,
    originalName: baseName.slice(0, 191),
    mimeType: detectedMime,
    extension: ext,
    sizeBytes: buffer.length,
    widthPx: dims.width || null,
    heightPx: dims.height || null,
    checksumSha256,
  };
}

function resolveSafeFilePath(storageKey) {
  const safeKey = path.basename(String(storageKey || ""));
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(safeKey)) return null;
  const fullPath = path.resolve(UPLOAD_ROOT, safeKey);
  if (!fullPath.startsWith(UPLOAD_ROOT + path.sep)) return null;
  return fs.existsSync(fullPath) ? fullPath : null;
}

module.exports = {
  MAX_UPLOAD_BYTES,
  detectImageSignature,
  saveValidatedImageBuffer,
  resolveSafeFilePath,
};
