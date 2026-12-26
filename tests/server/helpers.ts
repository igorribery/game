import type { AddressInfo } from "node:net";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// O banco temporário é definido antes de importar o servidor: config.ts lê o ambiente ao carregar.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ashoria-test-"));
process.env.DATABASE_PATH = path.join(dir, "test.db");
process.env.JWT_SECRET = "test-only-secret";
process.env.NODE_ENV = "test";

export interface TestServer {
  url: string;
  close(): Promise<void>;
}

export async function startTestServer(): Promise<TestServer> {
  const { initDatabase, closeDatabase } = await import("../../server/src/db/database.js");
  const { createApp } = await import("../../server/src/app.js");
  initDatabase();
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      closeDatabase();
    },
  };
}

let nextUser = 0;

export async function registerUser(url: string): Promise<{ token: string; userId: number }> {
  const username = `tester${process.pid}_${nextUser++}`.slice(0, 20);
  const res = await fetch(`${url}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email: `${username}@example.test`, password: "only-for-tests" }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`register failed: ${JSON.stringify(body)}`);
  return { token: body.token, userId: body.user.id };
}
