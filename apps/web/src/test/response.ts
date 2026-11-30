/**
 * A fetch Response with a JSON body, for stubbing `fetch` in specs. Without a
 * body (a 204, say) the response is empty.
 */
export function jsonResponse(body: unknown, status = 200): Response {
  const isEmpty = body === undefined;
  const text = isEmpty ? null : JSON.stringify(body);

  return new Response(text, {
    status,
    headers: { 'content-type': 'application/json' },
  });
}
