import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";
import { dataDirectory } from "./storage.js";

interface Receiver {
  id: string;
  label: string;
  root: string;
  port: number;
  key: string;
}
const directory = () => join(dataDirectory(), "receivers");
const proof = (key: string, value: string) =>
  createHmac("sha256", key).update(value).digest("hex");

export async function receive(root: string, label: string) {
  const id = randomUUID();
  const key = randomBytes(32).toString("hex");
  const registration = join(directory(), id + ".json");
  let delivered = false;
  let finish!: () => void;
  const done = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const server = createServer(async (req, res) => {
    if (
      req.method === "GET" &&
      /^\/challenge\/[0-9a-f]{32}$/.test(req.url || "")
    ) {
      res.end(proof(key, req.url!));
      return;
    }
    if (
      req.method !== "POST" ||
      req.url !== "/" + id ||
      req.headers.authorization !== "Bearer " + key
    ) {
      res.writeHead(403).end();
      return;
    }
    try {
      const chunks: Buffer[] = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 1024 * 1024) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(Buffer.from(chunk));
      }
      if (delivered) {
        res.writeHead(409).end();
        return;
      }
      delivered = true;
      await new Promise<void>((resolve, reject) =>
        process.stdout.write(Buffer.concat(chunks), (error) =>
          error ? reject(error) : resolve(),
        ),
      );
      res.end(proof(key, id), finish);
    } catch {
      res.writeHead(500).end();
      finish();
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  const cancel = () => finish();
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("Could not open local receiver.");
    await mkdir(directory(), { recursive: true, mode: 0o700 });
    await writeFile(
      registration,
      JSON.stringify({ id, key, root, label, port: address.port }),
      { flag: "wx", mode: 0o600 },
    );
    console.error(
      "Ready to receive for " +
        label +
        " in " +
        basename(root) +
        " (" +
        id +
        "). Ctrl+C cancels.",
    );
    await done;
  } finally {
    process.removeListener("SIGINT", cancel);
    process.removeListener("SIGTERM", cancel);
    server.close();
    server.closeAllConnections();
    await unlink(registration).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

async function active(receiver: Receiver) {
  const path = "/challenge/" + randomBytes(16).toString("hex");
  try {
    const response = await fetch("http://127.0.0.1:" + receiver.port + path, {
      redirect: "error",
      signal: AbortSignal.timeout(1200),
    });
    return response.ok && (await response.text()) === proof(receiver.key, path);
  } catch {
    return false;
  }
}

export async function receivers(root: string) {
  const files = await readdir(directory()).catch((error) => {
    if (error.code === "ENOENT") return [] as string[];
    throw error;
  });
  const results: Receiver[] = [];
  for (const file of files.filter((name) => name.endsWith(".json"))) {
    let value;
    try {
      value = JSON.parse(await readFile(join(directory(), file), "utf8"));
    } catch {
      continue;
    }
    if (
      value?.root === root &&
      value.id + ".json" === file &&
      Number.isInteger(value.port) &&
      (await active(value))
    )
      results.push(value);
  }
  return results;
}

export async function deliver(receiver: Receiver, content: string) {
  if (!(await active(receiver)))
    throw new Error("Receiver closed. Use resume to copy the checkpoint.");
  const response = await fetch(
    "http://127.0.0.1:" + receiver.port + "/" + receiver.id,
    {
      method: "POST",
      redirect: "error",
      headers: { authorization: "Bearer " + receiver.key },
      body: content,
      signal: AbortSignal.timeout(15000),
    },
  );
  if (
    !response.ok ||
    (await response.text()) !== proof(receiver.key, receiver.id)
  ) {
    throw new Error(
      "Delivery was not acknowledged. Check the receiving session before retrying.",
    );
  }
}
