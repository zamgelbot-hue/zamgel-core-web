// Parses only the narrow preview RPC response; no client-side admission decisions.
export function parseSandboxResponse(value, sentAt, receivedAt) {
  if (!Number.isFinite(sentAt) || !Number.isFinite(receivedAt) || receivedAt < sentAt || receivedAt-sentAt > 8000) return null;
  if (!Array.isArray(value) || value.length !== 1) return null;
  const r=value[0];
  if (!r || !["ready","active","cooldown","exhausted"].includes(r.state) || !Number.isInteger(r.preview_used) || r.preview_used<0 || r.preview_used>3) return null;
  const server=Date.parse(r.server_now);
  if (!Number.isFinite(server)) return null;
  const next=r.next_preview_at===null?null:Date.parse(r.next_preview_at);
  if (next!==null && !Number.isFinite(next)) return null;
  if (r.state==="ready" && (r.preview_used===3 || (next!==null && next>server))) return null;
  if (r.state==="cooldown" && (r.preview_used===0 || r.preview_used===3 || next===null || next<=server)) return null;
  if (r.state==="exhausted" && r.preview_used!==3) return null;
  const base={state:r.state,used:r.preview_used,nextAt:r.next_preview_at,startsAt:null,deadline:0,lease:sentAt+20000};
  if (r.state!=="active") return r.starts_at===null && r.ends_at===null?base:null;
  const start=Date.parse(r.starts_at),end=Date.parse(r.ends_at);
  if (r.preview_used<1 || !Number.isFinite(start) || !Number.isFinite(end) || end-start!==900000 || start>server || end<=server) return null;
  const deadline=receivedAt+end-server-(receivedAt-sentAt);
  if (deadline<=receivedAt) return null;
  return {...base,startsAt:r.starts_at,deadline};
}
export function sandboxSeconds(snapshot, now) {
  if (!snapshot || snapshot.state!=="active" || !Number.isFinite(now) || now>=snapshot.lease || now>=snapshot.deadline) return 0;
  return Math.ceil((snapshot.deadline-now)/1000);
}
