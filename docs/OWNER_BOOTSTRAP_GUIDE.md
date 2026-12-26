# Neha Enterprises — Owner Bootstrap & Local Development Guide

## 1. Secure Local Owner Bootstrap (`backend/src/scripts/bootstrapOwner.js`)
No default owner account, invented personal details, or hardcoded passwords exist anywhere in the codebase.

Run interactively inside `backend/`:
```powershell
cd backend
npm run bootstrap:owner
```
Or supply explicitly via temporary session environment variables (never commit to Git!):
```powershell
$env:OWNER_FULL_NAME="Actual Owner Name"
$env:OWNER_EMAIL="owner@actual-domain.example"
$env:OWNER_PASSWORD="<strong-password-min-8-chars>"
npm run bootstrap:owner
Remove-Item Env:OWNER_PASSWORD
```
Properties: **idempotent** (safe to re-run), hashes password with bcrypt before storing, creates `staff_profiles` + `super-admin` role mapping, writes `owner.bootstrap_created` audit record, never logs passwords.

## 2. Windows Local Startup Commands
```powershell
# 1. Install backend dependencies (one time)
cd backend
npm install

# 2. Configure backend/.env from .env.example (already provisioned locally, gitignored)

# 3. Run migrations & idempotent RBAC/settings seeds
npm run migrate
npm run seed

# 4. Start backend (defaults to http://127.0.0.1:5050; port 5000 is occupied locally)
npm run dev

# 5. Start frontend (in a second terminal at workspace root)
cd ..
npm run dev -- -p 3001   # port 3000 is occupied locally

# 6. Run tests
cd backend
$env:NODE_ENV="test"; npm test
cd ..
node --test tests/phase1c.test.mjs tests/phase1d.test.mjs tests/phase1e.test.mjs tests/phase1f.test.mjs tests/phase1g.test.mjs
```
Optional frontend `.env.local` (to test real backend auth instead of Phase 1 demo mode):
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:5050/api/v1
NEXT_PUBLIC_AUTH_MODE=backend
```
*(Interactive Swagger docs are served at `http://127.0.0.1:5050/api/docs` in development only; automatically disabled when `NODE_ENV=production`.)*
