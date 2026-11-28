const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const port = process.env.PORT || 4175;
const decisions = [];

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, "", "text/plain");

  const url = new URL(req.url, `http://localhost:${port}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, JSON.stringify({ ok: true, decisions: decisions.length }), "application/json");
  }

  if (req.method === "GET" && url.pathname === "/api/decisions") {
    return send(res, 200, JSON.stringify(decisions), "application/json");
  }

  if (req.method === "POST" && url.pathname === "/api/decisions") {
    try {
      const body = await readBody(req);
      if (!body.workload || !body.fromModel || !body.toModel) {
        return send(res, 400, JSON.stringify({ error: "Workload and both models are required." }), "application/json");
      }
      const saved = {
        id: body.id || `MM-${Date.now().toString().slice(-6)}`,
        workload: String(body.workload).slice(0, 80),
        fromModel: String(body.fromModel).slice(0, 40),
        toModel: String(body.toModel).slice(0, 40),
        monthlySaving: Number(body.monthlySaving) || 0,
        storedAt: new Date().toISOString()
      };
      decisions.unshift(saved);
      return send(res, 201, JSON.stringify({ ok: true, decision: saved }), "application/json");
    } catch {
      return send(res, 400, JSON.stringify({ error: "Invalid JSON." }), "application/json");
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, "Method not allowed", "text/plain");
  }

  let filePath = url.pathname === "/" ? "/index.html" : url.pathname;
  if (filePath.startsWith("/backend") || filePath.startsWith("/node_modules")) {
    return send(res, 404, "Not found", "text/plain");
  }
  const safe = path.normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(root, safe);
  if (!full.startsWith(root)) return send(res, 403, "Forbidden", "text/plain");

  fs.readFile(full, (error, data) => {
    if (error) return send(res, 404, "Not found", "text/plain");
    send(res, 200, data, types[path.extname(full)] || "application/octet-stream");
  });
});

server.listen(port, () => {
  console.log(`ModelMeter listening on http://localhost:${port}`);
});
