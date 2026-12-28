# Neha Enterprises — Local Development Setup (Phase 2A)

See also [OWNER_BOOTSTRAP_GUIDE.md](./OWNER_BOOTSTRAP_GUIDE.md).

## Prerequisites
- Node.js `v24.20.0+`, npm `11+`
- MySQL `9.1.0+` (locally running via `wampmysqld64` on port `3306`)
- Git `2.51+`

## Local Port Allocation
| Service | Default Port | Notes |
| --- | --- | --- |
| Frontend (Next.js) | `3001` (or `3000`) | Port `3000` is currently occupied by an unrelated local `node` process (`PID 29860`) — untouched. |
| Backend (Express) | `5050` | Port `5000` is currently occupied by `Salad.Bowl.Service` (`PID 27212`) — untouched. |
| MySQL | `3306` | `wampmysqld64` running `MySQL 9.1.0`. |

## Quick Start (Windows PowerShell)
```powershell
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
npm run dev -- -p 3001
```
Backend `.env` is gitignored and already configured locally for `neha_enterprises_dev` (`neha_dev_app`) and `neha_enterprises_test` (`neha_test_app`). Copy `backend/.env.example` on new machines.

> **Same-Site Cookie Tip**: Keep frontend and backend on the **same hostname** (`http://127.0.0.1:3001` ↔ `http://127.0.0.1:5050` OR `http://localhost:3001` ↔ `http://localhost:5050`). Mixing `localhost` with `127.0.0.1` causes Chromium to drop `SameSite=Lax` cookies.
