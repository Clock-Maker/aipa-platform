import { spawn } from "node:child_process";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit" });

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
  const prismaCommand = process.platform === "win32" ? "npx.cmd" : "npx";

  await run(prismaCommand, ["prisma", "db", "push", "--schema", "prisma/schema.prisma"]);
  console.log("Banco sincronizado com schema Prisma.");
}

main().catch((error) => {
  console.error("Falha ao inicializar banco local:", error.message);
  process.exit(1);
});