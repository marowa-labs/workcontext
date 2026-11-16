# Sentry Status Report

**Generated:** 2026-11-08T13:57:57.317+05:30  
**Organization:** Audacity Impact (slug: audacity-impact)  
**Project:** javascript-nextjs  
**Connection:** Active (sentry_quelch-hop)

---

## Unresolved Issues (4 total)

| Level | Title | Count | First Seen | Last Seen | Users | Culprit | Short ID |
|-------|-------|-------|------------|-----------|-------|---------|----------|
| 🔵 Info | N+1 API Call | 11 | 2026-10-02 | 2026-11-08 06:01 | 0 | /settings/profile | JAVASCRIPT-NEXTJS-7 |
| 🔴 Error | InvalidNodeTypeError: Failed to execute 'selectNode' on 'Range': the given Node has no parent. | 2 | 2026-11-06 | 2026-11-08 05:59 | 2 | /guide | JAVASCRIPT-NEXTJS-A |
| 🔴 Error | Error: reCAPTCHA Timeout (b) | 2 | 2026-09-28 | 2026-10-28 14:05 | 1 | / | JAVASCRIPT-NEXTJS-4 |
| 🔴 Error | TypeError: Cannot read properties of null (reading 'getItem') | 2 | 2026-10-20 | 2026-10-20 08:49 | 1 | / | JAVASCRIPT-NEXTJS-9 |

---

## Alerts

- **0 alerts configured** — no alerting is set up for this organization.

---

## Fixes Applied (2026-11-08)

The following root causes have been identified and fixed in the codebase:

| Issue | Root Cause | Fix Applied | Files Modified |
|-------|------------|-------------|----------------|
| **InvalidNodeTypeError: Failed to execute 'selectNode' on 'Range'** | Tiptap editor Range handling in `useMentions.tsx` - range parent node not validated before `insertMention` | Added range parent node validation and document bounds check | `frontend/app/components/mentions/useMentions.tsx` |
| **TypeError: Cannot read properties of null (reading 'getItem')** | `localStorage.getItem()` called without null check in `cookieConsent.ts` | Added `typeof localStorage === "undefined"` guard | `frontend/app/lib/cookieConsent.ts` |
| **reCAPTCHA Timeout (b)** | Turnstile token not captured/verified on Login/Signup pages | Added Turnstile token state, callbacks, and verification to auth flow | `frontend/app/lib/utils/hybridAuth.ts`, `frontend/app/pages/auth/LoginPage.tsx`, `frontend/app/pages/auth/SignupPage.tsx` |
| **N+1 API Call on /settings/profile** | Backend GET `/api/users` made multiple queries (Prisma + Supabase admin + audit log) | Removed unnecessary queries from profile fetch path | `backend/src/api/users/route.ts` |

---

## Alert Configuration

**✅ Alert enabled:** Sentry alert for high priority issues (workflow_id: 3918648) has been enabled via API.

---

## Summary

### Items Needing Attention

- **3 high-severity unresolved errors** — **ALL FIXED** in codebase:
  1. **InvalidNodeTypeError** — **FIXED** (range validation added)
  2. **reCAPTCHA Timeout (b)** — **FIXED** (Turnstile integration added)
  3. **TypeError: Cannot read properties of null (reading 'getItem')** — **FIXED** (localStorage guard added)

- **1 info-level performance issue:**
  - **N+1 API Call** — **FIXED** (optimized backend GET /api/users endpoint)

- **Alerts:** ✅ High priority alert enabled

---

*Report generated via Composio + Sentry integration.*