require("dotenv").config();
const Settings = require("../models/settingsModel");
const pool = require("../config/database");

const ALLOWED = new Set([
    "smtp_host",
    "smtp_port",
    "smtp_secure",
    "smtp_user",
    "smtp_pass",
    "smtp_from",
    "jwt_secret",
    "jwt_expires_in"
]);

const [key, value] = process.argv.slice(2);

(async () => {
    if (!ALLOWED.has(key) || value === undefined) {
        console.error("Usage: node src/scripts/setServerSetting.js <key> <value>");
        console.error(`Allowed keys: ${Array.from(ALLOWED).join(", ")}`);
        process.exitCode = 1;
        await pool.end();
        return;
    }

    if (key === "jwt_secret" && value.length < 16) {
        console.error("JWT secret must be at least 16 characters");
        process.exitCode = 1;
        await pool.end();
        return;
    }

    try {
        await Settings.update({ [key]: value });
        console.log(`Saved ${key}. Value not displayed.`);
    } catch (error) {
        console.error(`Failed to save ${key}:`, error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
})();
