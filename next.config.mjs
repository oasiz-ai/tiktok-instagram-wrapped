import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

function commit() {
  if (process.env.GIT_COMMIT) return process.env.GIT_COMMIT;
  try {
    return execSync("git rev-parse HEAD", { cwd: root }).toString().trim();
  } catch {
    return "local";
  }
}

const nextConfig = {
  output: "export",
  reactStrictMode: true,
  devIndicators: false,
  images: { unoptimized: true },
  turbopack: { root },
  generateBuildId: async () => commit(),
};

export default nextConfig;
