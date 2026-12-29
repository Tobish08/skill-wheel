import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const port = Number(process.env.PORT || 4317);
const assets = new Map([
  ["/", ["index.html", "text/html"]],
  ["/app.js", ["app.js", "text/javascript"]],
  ["/skills.js", ["skills.js", "text/javascript"]],
  ["/styles.css", ["styles.css", "text/css"]],
]);

const server = createServer(async (request, response) => {
  const host = request.headers.host;
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(host)) {
    response.writeHead(403).end("Open Skill Spin on localhost.");
    return;
  }

  try {
    const pathname = new URL(request.url, `http://${host}`).pathname;
    const asset = assets.get(pathname);
    if (!asset || !["GET", "HEAD"].includes(request.method)) {
      response.writeHead(404).end("Page not found.");
      return;
    }
    const [file, type] = asset;
    const body = await readFile(new URL(`./${file}`, import.meta.url));
    response.writeHead(200, {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(500).end("Could not load this page.");
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use. If Skill Spin is already open, use http://localhost:${port}.`);
    process.exitCode = 1;
  } else {
    throw error;
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Skill Spin is running at http://localhost:${port}`);
});
