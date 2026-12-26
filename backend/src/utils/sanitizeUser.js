function sanitizeUser(user, access = null) {
  if (!user) return null;
  const plain = typeof user.toJSON === "function" ? user.toJSON() : { ...user };
  // Defense-in-depth: always strip secrets explicitly
  delete plain.passwordHash;
  delete plain.password_hash;

  const base = {
    id: plain.id,
    fullName: plain.fullName,
    email: plain.email,
    mobile: plain.mobile,
    userType: plain.userType,
    status: plain.status,
    emailVerified: Boolean(plain.emailVerifiedAt),
    mobileVerified: Boolean(plain.mobileVerifiedAt),
    lastLoginAt: plain.lastLoginAt,
    createdAt: plain.createdAt,
  };

  if (plain.customerProfile) {
    base.customerProfile = {
      id: plain.customerProfile.id,
      preferredLanguage: plain.customerProfile.preferredLanguage,
      promoConsent: plain.customerProfile.promoConsent,
      customerGroup: plain.customerProfile.customerGroup,
      status: plain.customerProfile.status,
    };
  }
  if (plain.staffProfile) {
    base.staffProfile = {
      id: plain.staffProfile.id,
      employeeCode: plain.staffProfile.employeeCode,
      department: plain.staffProfile.department,
      designation: plain.staffProfile.designation,
      assignedLocation: plain.staffProfile.assignedLocation,
      status: plain.staffProfile.status,
    };
  }
  if (access) {
    base.roles = access.roles;
    base.roleNames = access.roleNames;
    base.permissions = access.permissions;
    base.sensitiveFlags = access.sensitiveFlags;
  }
  return base;
}

module.exports = { sanitizeUser };
