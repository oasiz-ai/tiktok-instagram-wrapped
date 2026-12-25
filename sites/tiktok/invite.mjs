// Older tabs may still check the retired test or submit events.
export function handleInvite(request) {
  const { pathname, search } = new URL(request.url);
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (!search && request.method === "GET" && pathname === "/_tw/invite") {
    return Response.json({ phase: "off" }, { headers });
  }
  const retired = !search && request.method === "POST" && pathname === "/_tw/count";
  return new Response(null, { status: retired ? 409 : 404, headers });
}
