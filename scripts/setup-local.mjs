import { spawn } from "node:child_process";

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const isWindows = process.platform === "win32";

    const child = isWindows
      ? spawn("cmd.exe", ["/d", "/s", "/c", `${command} ${args.join(" ")}`], {
          stdio: "inherit",
        })
      : spawn(command, args, { stdio: "inherit" });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`Command failed: ${command} ${args.join(" ")}`));
    });
  });
}

async function main() {
  console.log("[AIPA] Inicializando banco local...");
  await run(npmCommand, ["run", "db:init"]);

  console.log("[AIPA] Carregando dados base do produto...");
  await run(npmCommand, ["run", "db:seed"]);

  console.log("[AIPA] Executando ingestao aeronautica local...");
  await run(npmCommand, ["run", "data:ingest"]);

  console.log("[AIPA] Setup local concluido.");
  console.log("[AIPA] Proximo passo: npm run dev (ou npm.cmd run dev no PowerShell).\n");
}

main().catch((error) => {
  console.error("[AIPA] Falha no setup local:", error.message);
  process.exit(1);
});
