export default {
  async fetch(request, env, ctx) {
    const { method, url, headers } = request;
    const origin = headers.get("Origin") || "*";

    // 1. Tangani Preflight Request (OPTIONS)
    if (method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers":
            headers.get("Access-Control-Request-Headers") ||
            "Content-Type, Authorization",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    // 2. Ambil URL tujuan dari parameter ?url=
    const destUrl = new URL(url).searchParams.get("url");
    if (!destUrl) {
      return new Response("Missing destination URL.", {
        status: 400,
        headers: { "Access-Control-Allow-Origin": origin },
      });
    }

    // 3. Salin headers dengan benar & hapus Origin/Host lama
    const proxyHeaders = new Headers(headers);
    proxyHeaders.delete("Origin");
    proxyHeaders.delete("Host");

    // 4. Teruskan request beserta BODY (untuk POST/PUT)
    const proxyRequest = new Request(destUrl, {
      method,
      headers: proxyHeaders,
      body: method !== "GET" && method !== "HEAD" ? request.body : null,
    });

    try {
      const response = await fetch(proxyRequest);
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set("Access-Control-Allow-Origin", origin);
      responseHeaders.set(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
      );

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    } catch (error) {
      return new Response(`Error: ${error.message}`, {
        status: 500,
        headers: { "Access-Control-Allow-Origin": origin },
      });
    }
  },
};
