// Private protocol shared by the two menu services. Tickets authorize one
// specific operation and dish, never an arbitrary provider request.
const encoder = new TextEncoder();
const wire = value => encoder.encode('dishkai.dish.v1.' + value);

async function keyFor(secret) {
  if (!/^[!-~]{32,256}$/.test(secret || '')) throw new Error('Missing bridge key');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function issueTicket(secret, operation, dish) {
  const payload = JSON.stringify({ operation, dish, id: crypto.randomUUID(), expires: Date.now() + 1800000 });
  const mac = await crypto.subtle.sign('HMAC', await keyFor(secret), wire(payload));
  return { payload, signature: btoa(String.fromCharCode(...new Uint8Array(mac))) };
}

export async function verifyTicket(secret, ticket) {
  try {
    const { payload, signature } = ticket;
    if (typeof payload !== 'string' || payload.length > 2000 || typeof signature !== 'string' || signature.length !== 44) return null;
    const mac = Uint8Array.from(atob(signature), c => c.charCodeAt(0));
    if (!await crypto.subtle.verify('HMAC', await keyFor(secret), mac, wire(payload))) return null;
    const job = JSON.parse(payload);
    if (!['card', 'image'].includes(job.operation) || !(job.expires > Date.now()) || !job.id || !job.dish) return null;
    return job;
  } catch { return null; }
}
