# Neha Enterprises — Admin Role & Permission Matrix

Defined in [lib/adminConstants.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/adminConstants.js) and evaluated via [services/adminAuthService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/adminAuthService.js).

## 9 Configurable Roles
`super-admin`, `admin`, `sales`, `inventory`, `orders`, `accountant`, `marketing`, `tech`, `support`.

## 8 Granular Actions
`view`, `create`, `edit`, `approve`, `archive`, `export`, `print`, `manageSettings`.

## Sensitive Field Restrictions
- `canViewCostAndMargins`: `super-admin`, `admin`, `accountant`
- `canViewFinancialReports`: `super-admin`, `admin`, `accountant`
- `canApproveRefunds`: `super-admin`, `admin`, `accountant`
- `canViewFullCustomerPII`: `super-admin`, `admin`, `orders`
- `canManageRoles`: `super-admin`

> **Note**: Frontend guards are demonstration preview UI only. Production APIs must enforce RBAC authoritatively on every endpoint and field.
