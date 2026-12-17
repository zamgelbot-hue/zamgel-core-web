# ZC Bridge Provisioning (test only)

An owner/admin authorizes a request from a published test portal, providing the Framework workspace UUID, name and reason. One pending request per portal, expiring in 24 hours. Cancel does not modify credentials. The operator verifies the exact target independently. Requests authorized before revocation or rotation are rejected when the generation changes. A successful private activation atomically records the installation and a 7-day test credential, with audit history. One workspace per portal / one portal per registered workspace. A registered credential does not prove the external template is online.

## Trusted operator workflow

1. Verify the pending request, test portal, actual Framework workspace, branch and deployment. Prepare the independent Framework proof link and its separate proof key in private server storage. No automatic Framework or Vercel mutation occurs.
2. Generate a NEW 32-byte CSPRNG secret (64 lowercase hex) in approved private storage. Stage the secret as ZCF_CORE_SECRET on the intended test Framework server alongside matching portal/workspace settings and independent proof key. Never put these in a browser, repository, chat or shell history.
3. Inject the same secret into a trusted local Core operator process with a private Core API key (ZC_CORE_SERVICE_ROLE_KEY). Configure ZC_PROVISION_CORE_URL=https://tifjyjbquigksgvlqqak.supabase.co, ZC_PROVISION_PORTAL_ID, ZC_PROVISION_WORKSPACE_ID, ZC_PROVISION_REQUEST_ID, ZC_PROVISION_CONFIRM=TEST_ONLY, ZC_PROVISION_TARGET_READY=YES. The project is pinned intentionally. The service key never goes to Framework.
4. Run node scripts/bridge-provision-finalize.mjs. It sends a SHA-256 digest only and prints an audit receipt without secrets. The old credential stops accepting new queries after rotation. Exact completed-request retry does not renew expiry or restore a revoked key.
5. Coordinate cutover in a maintenance window: one active credential per portal means temporary fail-closed downtime is possible. There is no automatic rollback to an old key. If uncertain, preserve the same request and secret, consult Core, then retry. Verify the actual authenticated Framework permission flow before claiming connectivity.
6. If compromised, disable and rotate the independent Framework proof link as well. Explicit fresh authorization is required for recovery. Credential lifetime is unrelated to module billing/trials.

Migration: docs/sql/bridge-provisioning-pilot.sql. Rollback-only QA: docs/sql/bridge-provisioning-pilot-qa.sql. No actual activation of the existing pilot; this block adds administrative workflow and operator tooling, not fully automated deployment.
