/** Server-only config. SDK resolves the short-lived OIDC credential per request.
 * Do not return these options to clients or log their contents. */
export function blobAuthMode(env=process.env) {
  if(env.BLOB_STORE_ID?.trim() && env.BLOB_WEBHOOK_PUBLIC_KEY?.trim()) return 'oidc';
  if(env.BLOB_READ_WRITE_TOKEN?.trim()) return 'legacy';
  return null;
}
export function blobServerOptions(env=process.env) {
  const mode=blobAuthMode(env);
  if(mode==='oidc') return {storeId:env.BLOB_STORE_ID.trim()};
  if(mode==='legacy') return {token:env.BLOB_READ_WRITE_TOKEN.trim()};
  throw new Error('Kết nối Private Vercel Blob với project (OIDC hoặc token) rồi redeploy.');
}
export const BLOB_SETUP_MESSAGE='Kết nối Private Vercel Blob với project (OIDC hoặc token) rồi redeploy.';
/** Scope to the authenticated, verified ticket only; never delegate store-wide access. */
export function largeBlobUploadConstraints(pathname,proof,now=Date.now()) {
  return {pathname,operations:['put'],allowedContentTypes:['application/octet-stream'],
    maximumSizeInBytes:proof.bytes,validUntil:Math.min(proof.exp,now+5*60*1000)};
}
