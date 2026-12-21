import os from "node:os";
import { statfsSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const command = async (bin, args) =>
  (await run(bin, args, { windowsHide: true, timeout: 6000 })).stdout.trim();
function cpu() {
  let idle = 0,
    total = 0;
  for (const { times } of os.cpus()) {
    idle += times.idle;
    total += Object.values(times).reduce((a, b) => a + b);
  }
  return { idle, total };
}
let last = cpu(),
  network = null,
  gpu = null,
  previous;
async function sensors() {
  try {
    gpu = parseFloat(
      await command("nvidia-smi", [
        "--query-gpu=utilization.gpu",
        "--format=csv,noheader,nounits",
      ]),
    );
  } catch {
    gpu = null;
  }
  try {
    let bytes;
    if (process.platform === "win32")
      bytes = Number(
        await command("powershell.exe", [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          "(Get-NetAdapterStatistics | ForEach-Object { $_.ReceivedBytes + $_.SentBytes } | Measure-Object -Sum).Sum",
        ]),
      );
    else
      bytes = readFileSync("/proc/net/dev", "utf8")
        .trim()
        .split("\n")
        .slice(2)
        .reduce((n, row) => {
          const v = row.split(":")[1].trim().split(/\s+/);
          return n + Number(v[0]) + Number(v[8]);
        }, 0);
    const now = Date.now();
    if (previous)
      network = (Math.max(0, bytes - previous.bytes) * 1000) / (now - previous.now) / 1048576;
    previous = { bytes, now };
  } catch {
    network = null;
  }
  setTimeout(sensors, 3000);
}
sensors();
let utilization = null;
setInterval(() => {
  const current = cpu();
  if (current.total > last.total)
    utilization = 100 * (1 - (current.idle - last.idle) / (current.total - last.total));
  last = current;
}, 1000);
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const files = {
  "/": ["index.html", "text/html"],
  "/app.js": ["app.js", "text/javascript"],
  "/style.css": ["style.css", "text/css"],
};
const port = Number(process.env.PORT || 8080);
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  const end = (value, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(value));
  };
  try {
    if (Object.hasOwn(files, pathname) && req.method === "GET") {
      const [file, type] = files[pathname];
      res.setHeader("Content-Type", type + "; charset=utf-8");
      return res.end(readFileSync(new URL(file, import.meta.url)));
    }
    if (
      !["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host) ||
      (req.headers.origin && req.headers.origin !== "http://" + req.headers.host)
    )
      return end("Forbidden", 403);
    if (pathname === "/metrics") {
      const disk = statfsSync(".");
      return end([
        utilization,
        100 * (1 - os.freemem() / os.totalmem()),
        gpu,
        100 * (1 - disk.bavail / disk.blocks),
        network,
      ]);
    }
    end("Missing route", 404);
  } catch {
    end("Request failed", 400);
  }
}).listen(port, "127.0.0.1", () => console.log("Open http://127.0.0.1:" + port));
