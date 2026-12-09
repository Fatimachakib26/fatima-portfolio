// Browser replacement for the parts of node:crypto the server uses.
import { Buffer } from 'buffer';
import { sha256 } from '@noble/hashes/sha2.js';
import { scrypt } from '@noble/hashes/scrypt.js';

const toBytes = (x) => (typeof x === 'string' ? new TextEncoder().encode(x) : new Uint8Array(x));

export function randomBytes(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  const buf = Buffer.from(b);
  const toString = buf.toString.bind(buf);
  // The browser Buffer has no base64url encoding: derive it from base64.
  buf.toString = (enc, ...rest) =>
    enc === 'base64url' ? toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : toString(enc, ...rest);
  return buf;
}
export function createHash() {
  let data = new Uint8Array(0);
  const h = {
    update(x) {
      const add = toBytes(x);
      const next = new Uint8Array(data.length + add.length);
      next.set(data);
      next.set(add, data.length);
      data = next;
      return h;
    },
    digest(enc) {
      const out = Buffer.from(sha256(data));
      return enc ? out.toString(enc) : out;
    },
  };
  return h;
}
// Lighter cost than the server (N=16384) keeps the demo responsive; the demo is local to one browser.
export function scryptSync(password, salt, keylen) {
  return Buffer.from(scrypt(toBytes(password), toBytes(salt), { N: 1024, r: 8, p: 1, dkLen: keylen }));
}
export function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
export default { randomBytes, createHash, scryptSync, timingSafeEqual };
