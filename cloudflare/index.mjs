import privateCloud from "./private-cloud.mjs";
import cloudConfig from "./cloud-config.mjs";
import accountWorker from "./account.mjs";
import productBotWorker from "./product-bot.mjs";

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/private-cloud") return privateCloud.fetch(request, env);
    if (path === "/api/cloud-config") return cloudConfig.fetch(request, env);
    if (path === "/api/account")
      return accountWorker.fetch(request, env);
    if (path === "/api/bot")
      return productBotWorker.fetch(request, env);
    const retired = {"/docs.html":"docs","/sheets.html":"sheets","/slides.html":"slides","/pdf.html":"pdf","/ai.html":"slides","/tools.html":"tools"};
    if (Object.hasOwn(retired,path)) return Response.redirect(new URL("/?module="+retired[path],request.url),302);
    if (path === "/" || path === "/index.html") {
      const target = new URL("/rebuild/", request.url);
      const response = await env.ASSETS.fetch(new Request(target, request));
      if (!response.ok) return response;
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store");
      headers.set("X-Adigun-Workspace", "rebuild");
      headers.delete("Content-Length");
      headers.delete("Content-Encoding");
      headers.delete("ETag");
      if (request.method === "HEAD") return new Response(null, {status: response.status, headers});
      const html = await response.text();
      if (!html.includes("adigun-suite-root") || !html.includes("<head>"))
        return new Response("The rebuilt workspace is temporarily unavailable.", {status: 503});
      // Resolve the fresh build's relative JS/CSS against its preserved deployment directory.
      return new Response(html.replace("<head>", '<head><base href="/rebuild/">'), {status: response.status, headers});
    }
    return env.ASSETS.fetch(request);
  },
};
