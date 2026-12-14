import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const envFile = ".env.testing-2027";
const compose = ["compose", "--project-name", "eunike-testing-2027", "--env-file", envFile, "-f", "docker-compose.lab.yml"];
function docker(args) {
  const result = spawnSync("docker", args, { stdio: "inherit" });
  if (result.error) throw new Error("Jalankan Docker dengan Compose sebelum memulai demo.");
  if (result.status !== 0) process.exit(result.status ?? 1);
}

docker(["compose", "version"]);
try {
  const secret = () => randomBytes(32).toString("hex");
  writeFileSync(envFile, `LAB_EUNIKE_DB_PASSWORD=${secret()}\nLAB_EUNIKE_AUTH_SECRET=${secret()}\n`, { flag: "wx", mode: 0o600 });
} catch (e) {
  if (e.code !== "EEXIST") throw e;
}
docker([...compose, "build", "migrate", "web"]);
docker([...compose, "up", "-d", "--wait", "db"]);
for (const task of ["db:deploy", "db:import:groups", "db:demo"]) {
  docker([...compose, "run", "--rm", "--no-deps", "migrate", "npm", "run", task]);
}
docker([...compose, "up", "--no-deps", "-d", "--wait", "web"]);
console.log("Demo tersedia di http://localhost:3004/login. Lihat docs/DEMO_TESTING_2027.md.");
