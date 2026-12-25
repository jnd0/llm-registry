const actions = new Set(["share", "csv", "sponsor"]);

export function handleRequest({ request, env, next }, resolveModel) {
  const url = new URL(request.url);
  if (["www.llm-registry.com", "llm-registry.pages.dev"].includes(url.hostname)) {
    url.host = "llm-registry.com";
    url.protocol = "https:";
    return Response.redirect(url, 301);
  }

  const oldModel = /^\/model\/([^/]+?)(?:\.html)?\/?$/.exec(url.pathname);
  const target = oldModel && resolveModel(oldModel[1]);
  if (target && target.startsWith("/models/")) {
    url.pathname = target;
    return Response.redirect(url, 301);
  }

  if (url.pathname.startsWith("/events/")) {
    const action = url.pathname.slice("/events/".length);
    if (request.method !== "POST" || request.headers.get("Origin") !== url.origin || !actions.has(action)) {
      return new Response(null, { status: 400 });
    }
    if (url.hostname === "llm-registry.com") {
      env.ACTIONS.writeDataPoint({ blobs: [action], doubles: [1] });
    }
    return new Response(null, { status: 204 });
  }
  return next();
}
