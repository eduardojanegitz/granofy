import { NextResponse, type NextRequest } from "next/server";

/** Só a política de conteúdo. A autorização fica em cada página e ação, no servidor. */
export function proxy(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", // As animações escrevem estilo no próprio elemento.
    "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'",
    "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
  ].join("; ");
  const h = new Headers(req.headers);
  h.set("content-security-policy", csp);
  const r = NextResponse.next({ request: { headers: h } });
  r.headers.set("content-security-policy", csp);
  return r;
}
export const config = { matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|svg|js|html|webmanifest)$).*)"] };
