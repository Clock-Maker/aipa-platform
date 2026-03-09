import { rm } from "node:fs/promises";
import { spawn } from "node:child_process";

async function removeWithSystemCommand() {
  if (process.platform === "win32") {
    await new Promise((resolve, reject) => {
      const child = spawn("cmd.exe", ["/d", "/s", "/c", "if exist .next rmdir /s /q .next"], {
        stdio: "ignore",
      });

      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0) {
          resolve();
          return;
        }

        reject(new Error("Failed to remove .next with cmd."));
      });
    });

    return;
  }

  await new Promise((resolve, reject) => {
    const child = spawn("rm", ["-rf", ".next"], { stdio: "ignore" });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error("Failed to remove .next with rm."));
    });
  });
}

async function main() {
  try {
    await rm(".next", { recursive: true, force: true });
    return;
  } catch {
    await removeWithSystemCommand();
  }
}

main().catch((error) => {
  console.error("[AIPA] Falha ao limpar .next:", error.message);
  process.exit(1);
});
