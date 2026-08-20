export function listingImageUrl(storagePath: string): string {
  // Images live in a private bucket. This route verifies the active JIIT
  // session and redirects to a short-lived signed URL.
  return `/api/listing-image?path=${encodeURIComponent(storagePath)}`;
}
