import { NextResponse } from "next/server";
import { securityHeaders } from "./app/lib/security-headers";

// next.config headers() matches only routes Vercel considers successful.
// Unmatched paths, including the static not-found page, skip that list in
// production. Proxy runs before route matching, and Next copies these
// response headers onto the final response, including a 404.
export function proxy() {
  const response = NextResponse.next();
  for (const header of securityHeaders) {
    response.headers.set(header.key, header.value);
  }
  return response;
}
