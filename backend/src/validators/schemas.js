const { z } = require("zod");

const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(191).optional().or(z.literal("")),
    mobile: z.string().trim().regex(INDIAN_MOBILE_RE, "Enter a valid 10-digit Indian mobile number.").optional().or(z.literal("")),
    password: z.string().min(8).max(128),
    promoConsent: z.boolean().optional().default(false),
    preferredLanguage: z.enum(["en", "hi", "te", "mr"]).optional().default("en"),
  })
  .strict()
  .refine((d) => Boolean(d.email) || Boolean(d.mobile), {
    message: "Provide at least an email address or mobile number.",
    path: ["email"],
  });

const loginSchema = z
  .object({
    identifier: z.string().trim().min(3).max(191),
    password: z.string().min(1).max(128),
  })
  .strict();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  })
  .strict();

const forgotPasswordSchema = z
  .object({
    identifier: z.string().trim().min(3).max(191),
  })
  .strict();

const resetPasswordSchema = z
  .object({
    token: z.string().min(16).max(256),
    newPassword: z.string().min(8).max(128),
  })
  .strict();

const updateCustomerProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(150).optional(),
    preferredLanguage: z.enum(["en", "hi", "te", "mr"]).optional(),
    promoConsent: z.boolean().optional(),
  })
  .strict();

const updateStaffProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(150).optional(),
    department: z.string().trim().max(80).optional(),
    designation: z.string().trim().max(100).optional(),
    assignedLocation: z.string().trim().max(120).optional(),
  })
  .strict();

const assignRoleSchema = z
  .object({
    userId: z.string().regex(UUID_RE, "Invalid user ID."),
    roleSlug: z.string().trim().min(2).max(50),
  })
  .strict();

const updateSettingSchema = z
  .object({
    value: z.any(),
    reason: z.string().trim().min(2).max(255).optional(),
  })
  .strict();

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sort: z.enum(["asc", "desc"]).default("desc"),
  entityType: z.string().trim().max(80).optional(),
  action: z.string().trim().max(100).optional(),
});

const uuidParamSchema = z.object({
  id: z.string().regex(UUID_RE, "Invalid identifier format."),
});

module.exports = {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateCustomerProfileSchema,
  updateStaffProfileSchema,
  assignRoleSchema,
  updateSettingSchema,
  paginationQuerySchema,
  uuidParamSchema,
};
