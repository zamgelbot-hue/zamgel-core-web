# Bridge Diagnostics (pilot)

An owner/admin can query a selected test portal without consuming its capability quota. The existing private minute-window table stores a passive observation only on accepted capability responses; no tokens or digest are added. Observations are tied to credential issuance and never inherited by a rotated generation. Old windows before this migration are not inferred to be successful observations.

The same internal entitlement policy powers the connector and diagnostics: catalog is a prerequisite for inventory and inquiry draft. The panel separates current policy from the last permission response Core emitted; differences can mean a recent policy change, not necessarily a failed synchronization. The 5-minute recent threshold is a display convention, not an uptime SLA. Idle templates may show stale. Core does not know if the remote server received the response or executed the module. No active probes, external callbacks, new polling, or production changes are introduced.

Staff-only RPC, private storage, no direct grants. Expiration and time windows use server timestamps; no local client clock authority. Review SQL rollback suite and the existing capability/control/provisioning rollback suites before deployment. Tests do not modify the linked pilot.
