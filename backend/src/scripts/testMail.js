// Check the active SMTP settings (admin panel first, .env as fallback):
//   node src/scripts/testMail.js you@example.com
require("dotenv").config();
const nodemailer = require("nodemailer");
const config = require("../services/configService");
const pool = require("../config/database");

const to = process.argv[2];

(async () => {
    try {
        const smtp = await config.getSmtpConfig();
        const missing = ["host", "user", "pass"].filter((key) => !smtp[key]);
        if (missing.length) {
            console.error(`Missing SMTP settings: ${missing.join(", ")}. Set them in the admin panel or .env.`);
            process.exitCode = 1;
            return;
        }

        const transporter = nodemailer.createTransport({
            host: smtp.host,
            port: smtp.port,
            secure: smtp.secure,
            auth: { user: smtp.user, pass: smtp.pass }
        });

        await transporter.verify();
        console.log(`SMTP connection OK (${smtp.host}:${smtp.port})`);

        if (to) {
            await transporter.sendMail({
                from: smtp.from,
                to,
                subject: "Spider Habit SMTP test",
                text: "If you can read this, SMTP is working."
            });
            console.log(`Test email sent to ${to}`);
        } else {
            console.log("Pass an email address to also send a test message.");
        }
    } catch (error) {
        console.error("SMTP failed:", error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
})();
