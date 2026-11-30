const fs = require("fs");
const path = require("path");

const source = path.join(__dirname, "..", "..", "..", "frontend", "dist");
const target = path.join(__dirname, "..", "..", "public");

if (!fs.existsSync(path.join(source, "index.html"))) {
    console.error("Frontend build not found. Run npm run build:frontend first.");
    process.exit(1);
}

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(source, target, { recursive: true });
console.log(`Copied frontend build to ${target}`);
