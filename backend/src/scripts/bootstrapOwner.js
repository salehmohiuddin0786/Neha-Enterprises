/**
 * Secure, idempotent Owner account bootstrap script.
 * - NO hardcoded passwords
 * - NO invented personal details
 * - Supplies values via explicit environment variables or interactive stdin prompt
 * - Writes an immutable audit log entry
 */
const readline = require("readline");
const { Op } = require("sequelize");
const { connectWithRetry, closeDatabase, withTransaction } = require("../config/database");
const { User, StaffProfile, Role, UserRole } = require("../models");
const { newId } = require("../utils/crypto");
const { hashPassword, checkPasswordPolicy } = require("../utils/password");
const { recordAudit } = require("../services/auditService");

function ask(rl, promptText) {
  return new Promise((resolve) => rl.question(promptText, (ans) => resolve(ans.trim())));
}

async function run() {
  await connectWithRetry({ retries: 2, delayMs: 500 });

  let fullName = process.env.OWNER_FULL_NAME || "";
  let email = process.env.OWNER_EMAIL || "";
  let mobile = process.env.OWNER_MOBILE || "";
  let password = process.env.OWNER_PASSWORD || "";

  if (!fullName || (!email && !mobile) || !password) {
    if (!process.stdin.isTTY) {
      console.error("Missing required inputs. Set OWNER_FULL_NAME, OWNER_EMAIL (or OWNER_MOBILE), and OWNER_PASSWORD, or run interactively in a TTY.");
      await closeDatabase();
      process.exit(1);
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    fullName = fullName || (await ask(rl, "Owner full name: "));
    email = email || (await ask(rl, "Owner email (optional if mobile given): "));
    mobile = mobile || (await ask(rl, "Owner 10-digit mobile (optional if email given): "));
    password = password || (await ask(rl, "Owner password (min 8 chars, upper/lower/number): "));
    rl.close();
  }

  if (!fullName || (!email && !mobile)) {
    console.error("Owner name and at least email or mobile are required.");
    await closeDatabase();
    process.exit(1);
  }
  const policy = checkPasswordPolicy(password);
  if (!policy.valid) {
    console.error("Password policy error:", policy.errors.join(" "));
    await closeDatabase();
    process.exit(1);
  }

  const normalizedEmail = email ? email.trim().toLowerCase() : null;
  const normalizedMobile = mobile ? mobile.trim() : null;

  const ownerRole = await Role.findOne({ where: { slug: "super-admin", status: "active" } });
  if (!ownerRole) {
    console.error("Role 'super-admin' not found. Run `npm run seed` first.");
    await closeDatabase();
    process.exit(1);
  }

  const whereOr = [];
  if (normalizedEmail) whereOr.push({ email: normalizedEmail });
  if (normalizedMobile) whereOr.push({ mobile: normalizedMobile });

  const existing = await User.findOne({ where: { [Op.or]: whereOr } });
  if (existing) {
    // Idempotent: ensure role mapping exists without duplicating or overwriting password
    const [ur] = await UserRole.findOrCreate({
      where: { userId: existing.id, roleId: ownerRole.id },
      defaults: { id: newId(), userId: existing.id, roleId: ownerRole.id, assignedBy: null, status: "active" },
    });
    if (ur.status !== "active") await ur.update({ status: "active" });
    console.log("Idempotent check: matching account already exists; super-admin role ensured.");
    await closeDatabase();
    return;
  }

  const passwordHash = await hashPassword(password);
  await withTransaction(async (transaction) => {
    const userId = newId();
    await User.create(
      {
        id: userId,
        fullName: fullName.trim(),
        email: normalizedEmail,
        mobile: normalizedMobile,
        passwordHash,
        userType: "staff",
        status: "active",
        passwordChangedAt: new Date(),
      },
      { transaction }
    );
    await StaffProfile.create(
      {
        id: newId(),
        userId,
        employeeCode: "OWNER-01",
        department: "Executive",
        designation: "Owner / Super Admin",
        assignedLocation: null,
        status: "active",
      },
      { transaction }
    );
    await UserRole.create(
      {
        id: newId(),
        userId,
        roleId: ownerRole.id,
        assignedBy: null,
        status: "active",
      },
      { transaction }
    );
    await recordAudit(
      {
        actorUserId: userId,
        actorRole: "bootstrap",
        action: "owner.bootstrap_created",
        entityType: "user",
        entityId: userId,
        after: { role: "super-admin" },
        reason: "Explicit local owner bootstrap CLI",
      },
      { transaction }
    );
  });

  console.log("Owner (super-admin) account created successfully. Password was hashed and never logged.");
  await closeDatabase();
}

run().catch(async (err) => {
  console.error("Owner bootstrap failed:", err.message);
  await closeDatabase();
  process.exit(1);
});
