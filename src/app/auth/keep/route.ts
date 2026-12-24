/** Nothing to do here: src/proxy.ts adds the session cookies to the answer. */
export function POST() {
  return new Response(null, { status: 204 });
}
