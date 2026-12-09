const DEFAULT_API_BASE_URL = "http://localhost:5050/api/v1";

export async function GET(_request: Request, context: RouteContext<"/api/visuals/[filename]">) {
  const { filename } = await context.params;
  if (!/^[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp)$/i.test(filename)) {
    return new Response("Invalid image name", { status: 400 });
  }

  const apiBase = new URL(process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL);
  const basePath = apiBase.pathname.replace(/\/+$/, "");
  const upstreamUrl = new URL(`${basePath}/visuals/${encodeURIComponent(filename)}`, apiBase.origin);

  try {
    const upstream = await fetch(upstreamUrl, { cache: "no-store" });
    if (!upstream.ok) return new Response("Tutor image not found", { status: upstream.status === 404 ? 404 : 502 });

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return new Response("Unexpected image response", { status: 502 });

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=604800, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Tutor image service is unavailable", { status: 502 });
  }
}
