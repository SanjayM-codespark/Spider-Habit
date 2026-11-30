require("dotenv").config();
const Settings = require("../models/settingsModel");
const pool = require("../config/database");

const KEYS = {
    smtp_host: "SMTP_HOST",
    smtp_port: "SMTP_PORT",
    smtp_secure: "SMTP_SECURE",
    smtp_user: "SMTP_USER",
    smtp_pass: "SMTP_PASS",
    smtp_from: "SMTP_FROM",
    jwt_secret: "JWT_SECRET",
    jwt_expires_in: "JWT_EXPIRES_IN"
};

(async () => {
    try {
        const existing = await Settings.getAll();
        const payload = {};
        const imported = [];
        const kept = [];
        const missing = [];

        for (const [key, envName] of Object.entries(KEYS)) {
            const fromEnv = process.env[envName];
            if (fromEnv === undefined || fromEnv === "") {
                missing.push(envName);
                continue;
            }
            if (existing[key] !== undefined && String(existing[key]).trim() !== "") {
                kept.push(envName);
                continue;
            }
            payload[key] = fromEnv;
            imported.push(envName);
        }

        if (Object.keys(payload).length) await Settings.update(payload);

        console.log(`Imported from .env: ${imported.join(", ") || "none"}`);
        console.log(`Kept existing DB values: ${kept.join(", ") || "none"}`);
        console.log(`No .env value: ${missing.join(", ") || "none"}`);
    } catch (error) {
        console.error("Import failed:", error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
})();
