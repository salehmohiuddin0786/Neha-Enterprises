const bcrypt = require("bcryptjs");
const env = require("../config/env");

async function hashPassword(plainPassword) {
  return bcrypt.hash(String(plainPassword), env.auth.bcryptRounds);
}

async function verifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) return false;
  return bcrypt.compare(String(plainPassword), String(passwordHash));
}

function checkPasswordPolicy(password) {
  const pwd = String(password || "");
  const errors = [];
  if (pwd.length < 8) errors.push("Password must be at least 8 characters long.");
  if (pwd.length > 128) errors.push("Password must not exceed 128 characters.");
  if (!/[A-Z]/.test(pwd)) errors.push("Password must contain at least one uppercase letter.");
  if (!/[a-z]/.test(pwd)) errors.push("Password must contain at least one lowercase letter.");
  if (!/[0-9]/.test(pwd)) errors.push("Password must contain at least one number.");
  return { valid: errors.length === 0, errors };
}

module.exports = { hashPassword, verifyPassword, checkPasswordPolicy };
