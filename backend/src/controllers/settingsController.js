const Settings = require("../models/settingsModel");
const config = require("../services/configService");

const GENERAL_KEYS = [
    "app_name",
    "android_version",
    "ios_version",
    "app_store_link",
    "play_store_link",
    "free_habit_limit"
];

const DEFAULT_FREE_HABIT_LIMIT = 7;

const parseFreeHabitLimit = (value) => {
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 ? n : DEFAULT_FREE_HABIT_LIMIT;
};

const PAYMENT_KEYS = [
    "razorpay_key",
    "razorpay_secret"
];

const SERVER_KEYS = [
    "smtp_host",
    "smtp_port",
    "smtp_secure",
    "smtp_user",
    "smtp_pass",
    "smtp_from",
    "jwt_secret",
    "jwt_expires_in"
];

const SECRET_KEYS = new Set(["smtp_pass", "jwt_secret"]);

const MAX_LENGTHS = {
    smtp_host: 255,
    smtp_user: 255,
    smtp_pass: 512,
    smtp_from: 255,
    jwt_secret: 512,
    jwt_expires_in: 20
};

const validateServerValue = (key, raw) => {
    const value = String(raw === null || raw === undefined ? "" : raw);

    if (SECRET_KEYS.has(key) && !value.trim()) return { skip: true };

    if (key === "smtp_secure") {
        return { value: ["true", "1"].includes(value.toLowerCase()) ? "true" : "false" };
    }

    if (key === "smtp_port") {
        if (!/^\d+$/.test(value.trim())) {
            return { error: "SMTP port must be a number between 1 and 65535" };
        }
        const port = Number(value.trim());
        if (port < 1 || port > 65535) {
            return { error: "SMTP port must be a number between 1 and 65535" };
        }
        return { value: String(port) };
    }

    if (key === "jwt_expires_in") {
        const expiresIn = value.trim();
        if (!/^\d+(s|m|h|d)?$/.test(expiresIn)) {
            return { error: "Token lifetime must look like 60, 30m, 12h or 7d" };
        }
        return { value: expiresIn };
    }

    if (key === "jwt_secret" && value.length < 16) {
        return { error: "JWT secret must be at least 16 characters" };
    }

    const normalized = SECRET_KEYS.has(key) ? value : value.trim();
    if (normalized.length > (MAX_LENGTHS[key] || 255)) {
        return { error: `${key} is too long` };
    }

    return { value: normalized };
};

const sanitizeSettings = (settings) => {
    const data = { ...settings };
    delete data.smtp_pass;
    delete data.jwt_secret;
    data.smtp_pass_configured = Boolean(settings.smtp_pass);
    data.jwt_secret_configured = Boolean(settings.jwt_secret);
    return data;
};

const get = async (req, res) => {
    try {
        const settings = await config.getAll();

        return res.status(200).json({
            success: true,
            data: sanitizeSettings(settings)
        });
    } catch (error) {
        console.error("Get settings error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch settings"
        });
    }
};

/**
 * Public (no auth) settings the mobile app needs, e.g. how many habits a
 * free user may create.
 */
const getPublic = async (req, res) => {
    try {
        const settings = await Settings.getAll();

        return res.status(200).json({
            success: true,
            data: {
                free_habit_limit: parseFreeHabitLimit(settings.free_habit_limit)
            }
        });
    } catch (error) {
        console.error("Get public settings error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch settings"
        });
    }
};

const updateGeneral = async (req, res) => {
    try {
        if (req.body.free_habit_limit !== undefined) {
            const n = Number(req.body.free_habit_limit);
            if (String(req.body.free_habit_limit).trim() === "" || !Number.isInteger(n) || n < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Free habit count must be a whole number (0 or more)"
                });
            }
        }

        const payload = {};
        for (const key of GENERAL_KEYS) {
            if (req.body[key] !== undefined) {
                payload[key] = String(req.body[key]).trim();
            }
        }

        if (Object.keys(payload).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No settings to update"
            });
        }

        await Settings.update(payload);
        await config.refresh();
        const settings = await config.getAll();

        return res.status(200).json({
            success: true,
            message: "General settings updated successfully",
            data: sanitizeSettings(settings)
        });
    } catch (error) {
        console.error("Update general settings error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to update general settings"
        });
    }
};

const updatePayment = async (req, res) => {
    try {
        const payload = {};
        for (const key of PAYMENT_KEYS) {
            if (req.body[key] !== undefined) {
                payload[key] = String(req.body[key]).trim();
            }
        }

        if (Object.keys(payload).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No settings to update"
            });
        }

        await Settings.update(payload);
        await config.refresh();
        const settings = await config.getAll();

        return res.status(200).json({
            success: true,
            message: "Payment settings updated successfully",
            data: sanitizeSettings(settings)
        });
    } catch (error) {
        console.error("Update payment settings error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to update payment settings"
        });
    }
};

const updateServer = async (req, res) => {
    try {
        const payload = {};

        for (const key of SERVER_KEYS) {
            if (req.body[key] === undefined) continue;

            const result = validateServerValue(key, req.body[key]);
            if (result.error) {
                return res.status(400).json({
                    success: false,
                    message: result.error
                });
            }
            if (!result.skip) payload[key] = result.value;
        }

        if (Object.keys(payload).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No settings to update"
            });
        }

        await Settings.update(payload);
        await config.refresh();
        const settings = await config.getAll();

        return res.status(200).json({
            success: true,
            message: payload.jwt_secret
                ? "Server settings saved. Sign in again with the new JWT secret."
                : "Server settings updated successfully",
            data: {
                ...sanitizeSettings(settings),
                jwt_secret_changed: Boolean(payload.jwt_secret)
            }
        });
    } catch (error) {
        console.error("Update server settings error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to update server settings"
        });
    }
};

module.exports = {
    get,
    getPublic,
    updateGeneral,
    updatePayment,
    updateServer
};
