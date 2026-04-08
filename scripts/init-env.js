const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const envDir = path.join(rootDir, "env");

const templateFiles = [
  ".env.shared.example",
  ".env.bot.example",
  ".env.vision.example",
  ".env.speech.example",
  ".env.search.example",
  ".env.devops.example"
];

if (!fs.existsSync(envDir)) {
  fs.mkdirSync(envDir, { recursive: true });
}

for (const templateName of templateFiles) {
  const sourcePath = path.join(envDir, templateName);
  const targetPath = path.join(envDir, templateName.replace(".example", ""));

  if (!fs.existsSync(sourcePath)) {
    console.warn(`[skip] Template not found: ${templateName}`);
    continue;
  }

  if (fs.existsSync(targetPath)) {
    console.log(`[exists] ${path.basename(targetPath)} already exists`);
    continue;
  }

  fs.copyFileSync(sourcePath, targetPath);
  console.log(`[created] ${path.basename(targetPath)}`);
}

console.log("Env initialization complete.");

