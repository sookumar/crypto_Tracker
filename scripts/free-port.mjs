import { execSync } from "node:child_process";

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid port: ${value}`);
  }
  return port;
}

function getWindowsPids(port) {
  const output = execSync("netstat -ano -p tcp", { encoding: "utf8" });
  const lines = output.split(/\r?\n/);
  const pids = new Set();

  for (const line of lines) {
    const cleaned = line.trim();
    if (!cleaned) continue;
    if (!cleaned.startsWith("TCP")) continue;

    const parts = cleaned.split(/\s+/);
    if (parts.length < 5) continue;

    const localAddress = parts[1];
    const state = parts[3];
    const pid = Number(parts[4]);

    const localPort = Number(localAddress.split(":").at(-1));
    if (localPort !== port) continue;
    if (!Number.isFinite(pid)) continue;

    // Close listening sockets and established sockets on this port.
    if (
      state === "LISTENING" ||
      state === "ESTABLISHED" ||
      state === "TIME_WAIT"
    ) {
      pids.add(pid);
    }
  }

  return [...pids];
}

function getUnixPids(port) {
  try {
    const output = execSync(`lsof -ti tcp:${port}`, {
      encoding: "utf8",
    }).trim();
    if (!output) return [];
    return output
      .split(/\r?\n/)
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value));
  } catch {
    return [];
  }
}

function stopPid(pid) {
  if (process.platform === "win32") {
    execSync(`taskkill /PID ${pid} /F`, { stdio: "ignore" });
    return;
  }

  execSync(`kill -9 ${pid}`, { stdio: "ignore" });
}

function freePort(port) {
  const pids =
    process.platform === "win32" ? getWindowsPids(port) : getUnixPids(port);

  if (pids.length === 0) {
    console.log(`Port ${port} is already free.`);
    return;
  }

  const uniquePids = [...new Set(pids)];

  for (const pid of uniquePids) {
    try {
      stopPid(pid);
      console.log(`Stopped PID ${pid} using port ${port}.`);
    } catch {
      console.log(`Could not stop PID ${pid}. It may have already exited.`);
    }
  }
}

try {
  const port = parsePort(process.argv[2] ?? "5173");
  freePort(port);
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(message);
  process.exit(1);
}
