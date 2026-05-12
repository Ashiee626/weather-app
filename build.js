const fs = require("fs");
const path = require("path");

const root = __dirname;
const dist = path.join(root, "dist");

const filesToCopy = [
  "index.html",
  "README.md",
  "LICENSE"
];

const dirsToCopy = [
  "assets"
];

function removeDir(target) {
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

function ensureDir(target) {
  fs.mkdirSync(target, { recursive: true });
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  ensureDir(dest);
  for (const item of fs.readdirSync(src, { withFileTypes: true })) {
    const sourcePath = path.join(src, item.name);
    const destPath = path.join(dest, item.name);
    if (item.isDirectory()) copyDir(sourcePath, destPath);
    else copyFile(sourcePath, destPath);
  }
}

removeDir(dist);
ensureDir(dist);

for (const file of filesToCopy) {
  const src = path.join(root, file);
  if (fs.existsSync(src)) copyFile(src, path.join(dist, file));
}

for (const dir of dirsToCopy) {
  const src = path.join(root, dir);
  if (fs.existsSync(src)) copyDir(src, path.join(dist, dir));
}

fs.writeFileSync(
  path.join(dist, "DEPLOYMENT-NOTE.txt"),
  "This dist folder is generated for static publishing. Netlify Functions remain in /netlify/functions and are deployed by Netlify using netlify.toml. Add WEATHER_API_KEY in Netlify Environment Variables.\n"
);

console.log("Build complete: dist folder is ready.");
