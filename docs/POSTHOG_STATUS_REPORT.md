# PostHog Status Report

**Generated:** 2026-11-08T13:50:16.951+05:30  
**Project ID:** 585225  
**Connection:** Active (posthog_resume-pyrex)

---

## Error Tracking Issues (12 total)

| Severity | Name | Description | First Seen | Status |
|----------|------|-------------|------------|--------|
| 🔴 High | Error | reCAPTCHA Timeout (b) | 2026-11-06 | active |
| 🔴 High | Error | reCAPTCHA Timeout (b) | 2026-10-02 | active |
| 🔴 High | Error | reCAPTCHA Timeout (b) | 2026-09-28 | active |
| 🔴 High | Error | ANGLE_instanced_arrays not supported | 2026-09-28 | active |
| 🟡 Medium | Error | THREE.WebGLRenderer: WebGL context unavailable | 2026-09-28 | active |
| 🔴 High | Error | reCAPTCHA Timeout (b) | 2026-09-27 | active |
| 🔴 High | Error | Minified React error #418 | 2026-09-27 | active |
| 🔴 High | TurnstileError | [Cloudflare Turnstile] Error: 110600 | 2026-09-24 | active |
| 🔴 High | TurnstileError | [Cloudflare Turnstile] Error: 300030 | 2026-09-24 | active |
| 🔴 High | Error | Script error. | 2026-09-24 | active |
| 🔴 High | Error | THREE.WebGLRenderer: Error creating WebGL context | 2026-09-19 | active |
| ⚪ Low | DOMException | InvalidNodeTypeError: Failed to execute 'selectNode' on 'Range' | 2026-11-06 | active |
| ⚪ Low | SentryExampleFrontendError | This error is raised on the frontend of the example page | 2026-08-30 | suppressed |

---

## Alerts

- **0 alerts configured** — no alerting is set up for this project.

## Activity Log

- Could not retrieve — requires a paid PostHog plan (402 Payment Required).

---

## Fixes Applied (2026-11-08)

The following root causes have been identified and fixed in the codebase:

| Issue | Root Cause | Fix Applied | Files Modified |
|-------|------------|-------------|----------------|
| **InvalidNodeTypeError: Failed to execute 'selectNode' on 'Range'** | Tiptap editor Range handling in `useMentions.tsx` - range parent node not validated before `insertMention` | Added range parent node validation and document bounds check | `frontend/app/components/mentions/useMentions.tsx` |
| **TypeError: Cannot read properties of null (reading 'getItem')** | `localStorage.getItem()` called without null check in `cookieConsent.ts` | Added `typeof localStorage === "undefined"` guard | `frontend/app/lib/cookieConsent.ts` |
| **reCAPTCHA/Turnstile Timeout errors** | Turnstile token not captured/verified on Login/Signup pages | Added Turnstile token state, callbacks, and verification to auth flow | `frontend/app/lib/utils/hybridAuth.ts`, `frontend/app/pages/auth/LoginPage.tsx`, `frontend/app/pages/auth/SignupPage.tsx` |
| **N+1 API Call on /settings/profile** | Backend GET `/api/users` made multiple queries (Prisma + Supabase admin + audit log) | Removed unnecessary queries from profile fetch path | `backend/src/api/users/route.ts` |

---

## Alert Configuration

**⚠️ Alert creation blocked:** The PostHog API key is missing the `alert:write` scope. To enable alerting:

1. Go to PostHog Project Settings → Data Management → API Keys
2. Edit the API key used by Composio
3. Add the `alert:write` scope
4. Re-run alert creation

**Recommended alerts to create once scope is added:**
- **Error Tracking Alert** — Trigger when `$exception` events > 0 in 5-minute window
- **High Error Rate Alert** — Trigger when error rate exceeds 1% of sessions

---

## Summary

### Items Needing Attention

- **7 high-severity active errors** — mostly reCAPTCHA/Turnstile timeouts and WebGL context issues. These are client-side/frontend errors that could affect user experience.
- **1 medium-severity active error** — WebGL context unavailable.
- **No alerts configured** — you won't be notified when new errors appear (API key scope issue).

### Most Recent Errors

- **2026-11-06:** `DOMException` (low severity) — InvalidNodeTypeError: Failed to execute 'selectNode' on 'Range' — **FIXED**
- **2026-11-06:** `reCAPTCHA Timeout (b)` (high severity) — **FIXED** (Turnstile integration added)

---

*Report generated via Composio + Vercel/PostHog integration.*