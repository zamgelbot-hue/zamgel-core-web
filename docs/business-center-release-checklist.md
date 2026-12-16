# Business Center V1.0 — release candidate checklist (2026-12-15, Chicago)

Status: private test environment only. Do not merge to main or permit real clients yet.

## Evidence
- V17.6 commit 85c5a5fea5778f1ac5d01554aaac633bc7a12ccf: READY in Vercel; TypeScript/build and eight automated intake, session-storage and presentation-helper tests passed.
- Database inspection: 20 public zc_ tables all have RLS; zero direct anon SELECT/INSERT/UPDATE/DELETE table privileges. Four zc_ views use security_invoker and deny anon SELECT. The zc-preview-gallery bucket is private (2 MiB limit). Function grants reviewed: no public-schema SECURITY DEFINER function in the inspected zc_ set; the anonymous preview intake wrapper and private capability-checked intake are intentional. These are targeted checks, not a penetration test.
- Transactional regression: two synthetic clients with separate published portals; own-project access only, own-project message reads, cross-project write denied, draft and internal worklog hidden, gallery authorization helper accepts published and rejects draft, valid trial granted, other project denied, suspension and expiry denied, trial restored, membership revoked denies project/messages/gallery/module. PASS; rollback, no fixtures retained. Gallery test verifies the policy helper, not an actual HTTP object fetch.
- Earlier owner/staff/client and directory tests, and user browser QA of CRM, finance, gallery, review, login/password change, tab reload and revoke/reactivate.

## V18 private route hardening
Add scoped HTTP response headers to private entry routes (with/without trailing slash): no-store, DENY framing, nosniff, no-referrer, noindex/nofollow. Tests validate configuration, not actual CDN responses. SPA rewrite unchanged. These headers do not replace authentication/RLS. No CSP change in this pass: inventory and browser test the policy before enforcing it. No production promotion.

## Mandatory release gates
- Auth configuration in the Zamgel Core project: confirm email, disable self-signup and anonymous sign-in, ensure password policy, verify rate limits. Verify public signup is rejected through Auth API; hiding signup UI is not enough. Current hosted settings have not been verified.
- Leaked password protection: advisor reports disabled; enable if plan supports it or document approved alternative. Two private intake RLS/no-policy INFO findings are intentional.
- Recovery: configure dedicated SMTP, verified sender, Recovery email template with {{ .Token }}, test expiry and rate limits. Keep VITE_ZC_RECOVERY_ENABLED unset until verified. Confirm reset works without current password under configured Auth policy and invalid/expired/reused code is denied. Test non-invited and staff accounts; no mail sent in this release.
- Sessions: current sessionStorage contains readable access token and an absolute UI expiry; reload revalidates user/membership. No refresh token saved. This is not server-managed session revocation. JWT may remain valid until actual token expiry even after logout. Design and test HttpOnly/Secure session proxy, origin/CSRF checks, token refresh and server-side revocation before real data use; avoid service-role credentials in the browser.
- Verify actual response headers on both routes with an authorized browser, V17.6 navigation and labels, admin-to-client message delivery, unread counts, module suspend/restore from the actual portal. Check narrow screen and ES/EN.
- Test multi-client HTTP access, storage and requests under RLS including revocation. Previously downloaded content cannot be recalled.
- Separate test/real environment and data, backup/restore rehearsal, real-data migration design, explicit approval and verified production build. Do not turn off test constraints to launch.
- Review quote/ledger consistency, concurrent review lock and membership lifecycle, contracts and data export/ownership. No live charges, external module install, scheduled reminders or external notifications in this release.

## Next independent workstream
Business Framework may begin in an isolated repository/preview without weakening these gates. Reusable UI/core, independent client projects and data, server-enforced module entitlements via a future bridge. No shared service role or production customer data.
