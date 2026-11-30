const nodemailer = require("nodemailer");
const config = require("./configService");

let transporter = null;
let transporterKey = null;

const isConfigured = async () => {
    const smtp = await config.getSmtpConfig();
    return Boolean(smtp.host);
};

const getTransporter = (smtp) => {
    const key = JSON.stringify(smtp);

    if (!transporter || key !== transporterKey) {
        transporter = nodemailer.createTransport({
            host: smtp.host,
            port: smtp.port,
            secure: smtp.secure,
            auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined
        });
        transporterKey = key;
    }

    return transporter;
};

/**
 * Send an email. When SMTP is not configured outside production, the message
 * is printed to the server console instead so the flow can be tested locally.
 */
const sendMail = async ({ to, subject, text, html }) => {
    const smtp = await config.getSmtpConfig();

    if (!smtp.host) {
        if (process.env.NODE_ENV === "production") {
            const error = new Error("Email service is not configured");
            error.status = 503;
            throw error;
        }
        console.warn(`[mail] SMTP not configured - email to ${to} not sent.\n${subject}\n${text}`);
        return { delivered: false };
    }

    await getTransporter(smtp).sendMail({
        from: smtp.from,
        to,
        subject,
        text,
        html
    });
    return { delivered: true };
};

module.exports = { sendMail, isConfigured };
