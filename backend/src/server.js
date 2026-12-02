const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const pool = require("./config/database");
const adminRoutes = require("./routes/adminRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const countryRoutes = require("./routes/countryRoutes");
const userRoutes = require("./routes/userRoutes");
const habitRoutes = require("./routes/habitRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const helpPageRoutes = require("./routes/helpPageRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

const app = express();

// Trust X-Forwarded-For so `req.ip` reflects the real client address rather
// than the tunnel/reverse proxy in front of us. This is what the /api/country
// endpoint uses to resolve the caller's country. Only affects the geo hint —
// no authorization decisions are made from the client IP.
app.set("trust proxy", true);

app.use(cors());

// Serve uploaded habit icons from disk. Mounted before the routers so the
// public path returned by POST /api/habits/upload-icon resolves straight to the
// file. Skipped for anything missing from disk (falls through to 404).
const uploadsDir = path.join(__dirname, "..", "uploads");
const uploadsStatic = express.static(uploadsDir, {
    fallthrough: true,
    maxAge: "7d"
});
app.use("/uploads", uploadsStatic);
app.use("/Spider-Habit/uploads", uploadsStatic);

// Parse JSON bodies ONLY when a request actually carries a body. Without this
// guard, requests that send `Content-Type: application/json` with an empty
// body (common with some clients/tools, e.g. GET with an empty JSON body)
// crash body-parser with "SyntaxError: Unexpected end of JSON input".
const parseJsonBody = (req, res, next) => {
    const hasBody =
        req.method !== "GET" &&
        req.method !== "HEAD" &&
        (req.headers["transfer-encoding"] ||
            Number(req.headers["content-length"] || 0) > 0);
    if (!hasBody) return next();
    return express.json()(req, res, next);
};

app.use(parseJsonBody);

// JSON-friendly error handler so invalid JSON returns a clean 400 response
// instead of the default HTML stack-trace page.
app.use((err, req, res, next) => {
    if (err && err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON body provided.",
        });
    }
    next(err);
});

const apiRoutes = [
    ["/api/admin", adminRoutes],
    ["/api/subscriptions", subscriptionRoutes],
    ["/api/country", countryRoutes],
    ["/api/users", userRoutes],
    ["/api/habits", habitRoutes],
    ["/api/dashboard", dashboardRoutes],
    ["/api/settings", settingsRoutes],
    ["/api/help-pages", helpPageRoutes],
    ["/api/payments", paymentRoutes]
];

for (const [routePath, router] of apiRoutes) {
    app.use(routePath, router);
    app.use(`/Spider-Habit${routePath}`, router);
}

const configuredBuildDir = process.env.FRONTEND_BUILD_DIR
    ? path.resolve(__dirname, "..", process.env.FRONTEND_BUILD_DIR)
    : null;
const frontendBuildDirs = [
    ...(configuredBuildDir ? [configuredBuildDir] : []),
    path.join(__dirname, "..", "public"),
    path.join(__dirname, "..", "..", "frontend", "dist")
];
const frontendBuildDir = frontendBuildDirs.find((dir) =>
    fs.existsSync(path.join(dir, "index.html"))
) || frontendBuildDirs[0];
const indexHtml = fs.existsSync(path.join(frontendBuildDir, "index.html"))
    ? fs.readFileSync(path.join(frontendBuildDir, "index.html"), "utf8")
    : null;
const fallbackHtml = "<!doctype html><html><head><title>Spider Habit</title></head><body><h1>Spider Habit</h1><p>Backend is running. Build the frontend to serve the admin panel.</p></body></html>";
const staticOptions = { index: false, fallthrough: true };

const sendIndex = (req, res) => {
    res.status(200);
    res.setHeader("Content-Type", "text/html");
    res.end(indexHtml || fallbackHtml);
};

const checkDatabase = async () => {
    try {
        const result = await pool.query("SELECT NOW()");
        return {
            connected: true,
            message: "PostgreSQL connected successfully",
            time: result.rows[0].now
        };
    } catch (error) {
        console.error("Database check failed:", error.code || "unknown error");
        return {
            connected: false,
            message: "PostgreSQL connection failed",
            code: error.code || null
        };
    }
};

const sendApiStatus = async (req, res) => {
    const database = await checkDatabase();

    res.status(database.connected ? 200 : 503).json({
        success: database.connected,
        message: "SpiderHabit Backend API is running",
        database
    });
};

app.get(["/api", "/Spider-Habit/api"], sendApiStatus);

for (const dir of frontendBuildDirs) {
    app.use(express.static(dir, staticOptions));
    app.use("/Spider-Habit", express.static(dir, staticOptions));
}

const isApiPath = (pathname) =>
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/Spider-Habit/api" ||
    pathname.startsWith("/Spider-Habit/api/");
const isUploadsPath = (pathname) =>
    pathname.startsWith("/uploads/") || pathname.startsWith("/Spider-Habit/uploads/");
const isDbTestPath = (pathname) =>
    pathname === "/db-test" || pathname === "/Spider-Habit/db-test";

app.use((req, res, next) => {
    if (isApiPath(req.path)) {
        return res.status(404).json({
            success: false,
            message: "Endpoint not found."
        });
    }
    return next();
});

app.get("/Spider-Habit", sendIndex);
app.get(/^\/Spider-Habit\/.*/, (req, res, next) => {
    if (isUploadsPath(req.path) || isDbTestPath(req.path)) return next();
    return sendIndex(req, res);
});
app.get("/", sendIndex);
app.get(/.*/, (req, res, next) => {
    if (isUploadsPath(req.path) || isDbTestPath(req.path)) return next();
    return sendIndex(req, res);
});

const sendDbTest = async (req, res) => {
    const database = await checkDatabase();

    if (!database.connected) {
        return res.status(500).json({
            success: false,
            message: database.message,
            code: database.code
        });
    }

    res.json({
        success: true,
        message: database.message,
        time: database.time
    });
};

// Delete account page - public route, no auth required
// This must be defined BEFORE the catch-all frontend routes below
app.get("/delete-account", (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Delete Account - SpiderHabit</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 400px; margin: 40px auto; padding: 20px; background: #f5f5f7; }
          .container { background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
          h1 { text-align: center; color: #333; margin-bottom: 20px; }
          p { color: #666; text-align: center; margin-bottom: 25px; }
          .form-group { margin-bottom: 15px; }
          label { display: block; margin-bottom: 5px; font-weight: 500; color: #555; }
          input { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 6px; font-size: 16px; }
          button { width: 100%; padding: 12px; background: #34c38f; color: white; border: none; border-radius: 6px; font-size: 16px; cursor: pointer; margin-top: 10px; }
          button:hover { background: #27ae60; }
          .warning { background: #fee2e2; border: 1px solid #fca5a5; padding: 12px; border-radius: 6px; margin-top: 20px; color: #c53030; text-align: center; font-size: 14px; }
          .link { margin-top: 20px; text-align: center; color: #3498db; }
          .link a { color: #3498db; text-decoration: none; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Delete Account</h1>
          <p>Are you sure you want to delete your account?</p>
          <form action="/api/users/delete-account" method="POST">
            <div class="form-group">
              <label>Email Address</label>
              <input type="email" name="email" placeholder="your@email.com" required />
            </div>
            <div class="form-group">
              <label>Password</label>
              <input type="password" name="password" placeholder="your-password" required />
            </div>
            <button type="submit">Delete Account</button>
          </form>
          <div class="warning">All habits and logged data will be permanently removed.</div>
          <div class="link"><p>Keep your data?</p><a href="/">Go Back Home</a></div>
        </div>
      </body>
      </html>
    `);
});

// Final JSON error handler so oversized or otherwise rejected requests never
// leak an HTML stack trace (with server file paths) to the client.
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    const status = err && err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error("Unhandled error:", err);

    return res.status(status).json({
        success: false,
        message:
            status === 413
                ? "Request is too large."
                : status === 500
                  ? "Something went wrong. Please try again."
                  : "Invalid request."
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});