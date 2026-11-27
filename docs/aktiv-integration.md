# Aktiv / Anti-Autopilot

Main category Aktiv, ?bereich=aktiv. Embeds the existing personal overview at https://morgenassistent-daniel.vercel.app/anti-autopilot/uebersicht . The authorized URL including its three signed fragment capabilities is stored as production-only sensitive Vercel environment variable AKTIV_OVERVIEW_URL. Never put it in source, NEXT_PUBLIC variables, snapshots or logs.

Security boundary: Freizeitblick is protected by Vercel Authentication for ALL deployments (verified 2026-11-18). Keep that protection enabled while the personalized endpoint exists. POST /api/aktiv requires matching Origin and returns private/no-store JSON. No GET, CDN cache, CORS grant or persisted client token. Only fixed target origin and path accepted. Fragment tokens go to the original app only; referrer policy no-referrer. The original app retains its own access checks and actions. No external app changes.

Widget loads only in Aktiv; no background polling or DB added by Freizeitblick. Refresh button reloads the overview. Direct link fallback available. Existing overview may make its own usual data calls while opened. Local build intentionally has no personal credentials. Validate with synthetic tokens only. Deployment receives production configuration from Vercel.
