const Settings = require("../models/settingsModel");

const KEYS = [
    "smtp_host",
    "smtp_port",
    "smtp_secure",
    "smtp_user",
    "smtp_pass",
    "smtp_from",
    "jwt_secret",
    "jwt_expires_in"
];

let cache = null;

const ENV_FALLBACK_KEYS = new Set(["jwt_secret", "jwt_expires_in"]);

const envDefaults = () => ({
    smtp_host: process.env.SMTP_HOST || "",
    smtp_port: process.env.SMTP_PORT || "587",
    smtp_secure: process.env.SMTP_SECURE || "false",
    smtp_user: process.env.SMTP_USER || "",
    smtp_pass: process.env.SMTP_PASS || "",
    smtp_from: process.env.SMTP_FROM || "",
    jwt_secret: process.env.JWT_SECRET || "",
    jwt_expires_in: process.env.JWT_EXPIRES_IN || "1h"
});

const load = async () => {
    let stored = {};

    try {
        stored = await Settings.getAll();
    } catch (error) {
        stored = {};
    }

    const config = envDefaults();

    for (const key of Object.keys(stored)) {
        if (Object.prototype.hasOwnProperty.call(config, key)) {
            const value =
                stored[key] === null || stored[key] === undefined
                    ? ""
                    : String(stored[key]);

            if (ENV_FALLBACK_KEYS.has(key) && !value) continue;

            config[key] = value;
        }
    }

    for (const key of KEYS) {
        if (config[key] === null || config[key] === undefined) config[key] = "";
    }

    cache = config;
    return config;
};

const getAll = async (force = false) => {
    if (!cache || force) return load();
    return { ...cache };
};

const refresh = () => getAll(true);

const getJwtConfig = async () => {
    const config = await getAll();

    return {
        secret: config.jwt_secret,
        expiresIn: config.jwt_expires_in || "1h"
    };
};

const getSmtpConfig = async () => {
    const config = await getAll();
    const port = Number(config.smtp_port) || 587;
    const user = String(config.smtp_user || "").trim();

    return {
        host: String(config.smtp_host || "").trim(),
        port,
        secure: String(config.smtp_secure).toLowerCase() === "true" || port === 465,
        user,
        pass: config.smtp_pass || "",
        from: String(config.smtp_from || "").trim() || user
    };
};

module.exports = {
    getAll,
    refresh,
    getJwtConfig,
    getSmtpConfig
};
