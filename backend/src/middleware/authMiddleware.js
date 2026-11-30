const jwt = require("jsonwebtoken");
const config = require("../services/configService");

const getSecret = async (res) => {
    try {
        const { secret } = await config.getJwtConfig();
        if (!secret) {
            res.status(500).json({
                success: false,
                message: "JWT secret is not configured"
            });
            return null;
        }
        return secret;
    } catch (error) {
        console.error("JWT config error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to verify authentication token"
        });
        return null;
    }
};

const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication token required"
        });
    }

    const secret = await getSecret(res);
    if (!secret) return;

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, secret);
        req.admin = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

const optionalAuthenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
        const secret = await getSecret(res);
        if (!secret) return;

        try {
            req.admin = jwt.verify(authHeader.split(" ")[1], secret);
        } catch (error) {
            // Ignore invalid tokens for optional routes
        }
    }

    next();
};

module.exports = {
    authenticate,
    optionalAuthenticate
};
