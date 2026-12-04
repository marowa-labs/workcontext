import express, {
  type Application,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import rateLimit from "express-rate-limit";
import logger from "../monitoring/logger";
import { metrics, metricsMiddleware } from "../monitoring/metrics";
// Load environment variables
dotenv.config();

// Initialize environment variables from secrets
let nodeEnv: string = "development"; // Default value

// Async function to initialize node environment from secrets
async function initializeNodeEnv() {
  try {
    const env = await SecretsService.getNodeEnv();
    nodeEnv = env || "development"; // Ensure we always have a string value
  } catch (error) {
    console.error("Error initializing NODE_ENV from secrets:", error);
    nodeEnv = "development"; // fallback to default
  }
}

// Initialize the node environment
initializeNodeEnv();

// Initialize app URL from secrets
let appUrl: string = process.env.FRONTEND_URL || "http://localhost:3000";

// Async function to initialize app URL from secrets
async function initializeAppUrl() {
  try {
    const url = await SecretsService.getAppUrl();
    appUrl = url || process.env.FRONTEND_URL || "http://localhost:3000";
  } catch (error) {
    console.error("Error initializing APP_URL from secrets:", error);
    appUrl = process.env.FRONTEND_URL || "http://localhost:3000";
  }
}

// Initialize the app URL
initializeAppUrl();

// Import hybrid components
import { AuthService } from "./supabase/auth-service";

import { supabase } from "./supabase/auth-service";
import { OTPService } from "../services/otpService";
import { EmailOctopusService } from "../services/emailOctopusService";
// Prisma client is imported dynamically in functions to avoid conflicts
// Import auth middleware
import { authenticateExpressRequest } from "../middleware/auth";
import { SecretsService } from "../services/secrets-service";

// Import support ticket service
import { SupportTicketService } from "../services/SupportTicketService";

// Import storage service for support ticket attachments
import { SupabaseStorageService } from "../services/supabaseStorageService";
import multer from "multer";

// Import feature request service
import { handleSimpleFeatureRequest } from "../api/feature-requests/simple-feature-request-route";
import { posthog, setupPostHog, setupPostHogErrorHandler, shutdownPostHog } from "../lib/posthog";

const app: Application = express();

// Initialize PORT using SecretsService
let PORT: number = 3001; // Default value

// Resolve the listening port synchronously so it is always set before app.listen runs.
function initializePort() {
  try {
    // Render (and most PaaS) inject the listening port via process.env.PORT.
    // This MUST take precedence, otherwise the platform can't detect the open port.
    if (process.env.PORT) {
      const envPort = parseInt(process.env.PORT, 10);
      if (!isNaN(envPort)) {
        PORT = envPort;
        console.log(`Starting server on platform PORT ${PORT}`);
        return;
      }
    }

    // Fall back to BACKEND_URL (read synchronously to avoid an await race).
    const portStr = process.env.BACKEND_URL || "http://localhost:3001";
    let newPort = 3001;
    if (portStr) {
      // If it's a URL, parse it
      if (portStr.startsWith("http")) {
        try {
          const url = new URL(portStr);
          newPort = parseInt(url.port || "3001", 10);
        } catch (e) {
          newPort = 3001;
        }
      } else {
        // Otherwise assume it's a number string
        newPort = parseInt(portStr, 10);
      }
    }
    if (isNaN(newPort)) newPort = 3001;
    PORT = newPort;
    console.log(`Starting server on port ${PORT}`);
  } catch (error) {
    console.error("Error initializing PORT:", error);
    PORT = 3001; // fallback to default
    console.log(`Starting server on default port ${PORT}`);
  }
}

// Initialize the port
initializePort();

// Authentication middleware for Express
const authMiddleware = authenticateExpressRequest;

// Middleware
let frontendUrl: string = process.env.FRONTEND_URL || "http://localhost:3000";

// Async function to initialize frontend URL from secrets
async function initializeFrontendUrl() {
  try {
    const url = await SecretsService.getFrontendUrl();
    frontendUrl = url || process.env.FRONTEND_URL || "http://localhost:3000";
  } catch (error) {
    console.error("Error initializing FRONTEND_URL from secrets:", error);
    frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
  }
}

// Initialize the frontend URL
initializeFrontendUrl();

// Build the list of allowed CORS origins.
// Supports: the configured frontend URL(s), an explicit CORS_ORIGINS env
// (comma-separated), and any Vercel deployment (incl. preview *.vercel.app).
function getAllowedOrigins(): string[] {
  const origins = new Set<string>();

  if (frontendUrl) origins.add(frontendUrl);
  if (appUrl && appUrl !== frontendUrl) origins.add(appUrl);
  if (process.env.FRONTEND_URL) origins.add(process.env.FRONTEND_URL);
  if (process.env.APP_URL) origins.add(process.env.APP_URL);

  if (process.env.CORS_ORIGINS) {
    process.env.CORS_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean)
      .forEach((o) => origins.add(o));
  }

  return Array.from(origins);
}

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  const allowed = getAllowedOrigins();
  if (allowed.includes(origin)) return true;
  // Allow any Vercel deployment (production + preview branches)
  return origin.endsWith(".vercel.app");
}

app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://*.supabase.co; frame-ancestors 'none';");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      // In development, allow any origin
      if (nodeEnv === "development") {
        callback(null, true);
      } else if (!origin) {
        // Requests without an Origin header (e.g. same-origin, server-to-server,
        // curl) are allowed. Note: browsers send `null`, not "file://", for
        // file:// pages, so we don't special-case the string "file://".
        callback(null, true);
      } else if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    allowedHeaders: [
      "Authorization",
      "Content-Type",
      "Accept",
      "Origin",
      "X-Requested-With",
    ],
    exposedHeaders: ["Content-Length", "Content-Type"],
  }),
);

app.use(express.json({ limit: "50mb" }));
app.use(metricsMiddleware);
setupPostHog(app);

// ── Proxy trust ────────────────────────────────────────────────
// Render terminates TLS at its edge and forwards the real client address in
// `X-Forwarded-For`. Express 5 defaults `trust proxy` to `false`, so `req.ip`
// resolved to the *proxy* address. Consequences:
//   1. every visitor collapsed into ONE rate-limit bucket, so the whole app
//      shared 100 requests / 15 min and locked out unrelated users;
//   2. express-rate-limit logged ERR_ERL_UNEXPECTED_X_FORWARDED_FOR per request.
// `1` trusts exactly the edge hop rather than a client-supplied chain. Must be
// set before any limiter is registered.
app.set("trust proxy", 1);

// ── Rate Limiting ──────────────────────────────────────────────
const API_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const FORM_WINDOW_MS = 15 * 60 * 1000;

// Build a 429 body that carries the exact remaining window so the client can
// show an accurate countdown instead of guessing from the message text.
function resolveRetryAfterSeconds(req: any, windowMs: number): number {
  const info = req?.rateLimit;
  if (info?.resetTime) {
    return Math.max(1, Math.ceil((info.resetTime - Date.now()) / 1000));
  }
  return Math.max(1, Math.ceil(windowMs / 1000));
}

function sendRateLimited(
  req: any,
  res: Response,
  options: { statusCode: number; windowMs: number },
  message: string,
) {
  const retryAfter = resolveRetryAfterSeconds(req, options.windowMs);
  res.setHeader("Retry-After", String(retryAfter));
  res.status(options.statusCode).json({ success: false, message, retryAfter });
}

const apiLimiter = rateLimit({
  windowMs: API_WINDOW_MS,
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
  },
  handler: (req, res, _, options) => {
    logger.warn("Rate limit exceeded", {
      ip: req.ip || req.headers["x-forwarded-for"] || req.headers["x-real-ip"],
      path: req.path,
    });
    sendRateLimited(
      req,
      res,
      { statusCode: options.statusCode, windowMs: API_WINDOW_MS },
      "Too many requests from this IP, please try again later.",
    );
  },
});

// Stricter limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: AUTH_WINDOW_MS,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later.",
  },
  handler: (req, res, _, options) => {
    logger.warn("Auth rate limit exceeded", {
      ip: req.ip || req.headers["x-forwarded-for"] || req.headers["x-real-ip"],
      path: req.path,
    });
    sendRateLimited(
      req,
      res,
      { statusCode: options.statusCode, windowMs: AUTH_WINDOW_MS },
      "Too many authentication attempts, please try again later.",
    );
  },
});

// Apply API rate limiting to all /api routes
app.use("/api", apiLimiter);

// Apply stricter rate limiting to auth endpoints
app.use("/api/auth", authLimiter);

// Rate limiter for public form endpoints (not under /api)
const formLimiter = rateLimit({
  windowMs: FORM_WINDOW_MS, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many form submissions, please try again later.",
  },
  handler: (req, res, _, options) => {
    logger.warn("Form rate limit exceeded", {
      ip: req.ip || req.headers["x-forwarded-for"] || req.headers["x-real-ip"],
      path: req.path,
    });
    sendRateLimited(
      req,
      res,
      { statusCode: options.statusCode, windowMs: FORM_WINDOW_MS },
      "Too many form submissions, please try again later.",
    );
  },
});

// Enhanced error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error("Unhandled error", {
    error: err.stack,
    url: req.url,
    method: req.method,
  });
  res.status(500).json({
    success: false,
    message: "Something went wrong!",
    error: nodeEnv === "development" ? err.message : undefined,
  });
  next(err);
});

// Root health check - Render sends HEAD / for health checks
const rootHealth = (req: any, res: any) => {
  res.status(200).set("content-type", "application/json").json({
    status: "OK",
    timestamp: new Date().toISOString(),
    service: "WorkContext",
  });
};
app.head("/", rootHealth);
app.get("/", rootHealth);

// Health check endpoint
app.get("/health", async (req, res) => {
  try {
    // Test database connection
    const { prisma } = await import("../lib/prisma");
    await prisma.$queryRaw`SELECT 1`;

    const healthData = {
      status: "OK",
      timestamp: new Date().toISOString(),
      services: {
        auth: "Supabase Auth",
        database: "PostgreSQL",
        otp: "Edge Functions",
        fileProcessing: "Serverless Functions",
        ai: "Microservices",
        collaboration: "WebSocket Server",
        notifications: "WebSocket Server",
      },
      metrics: metrics.getSummary(),
    };

    logger.info("Health check", healthData);
    res.json(healthData);
    return healthData;
  } catch (error: any) {
    logger.error("Health check failed", { error: error.message });

    const healthData = {
      status: "ERROR",
      timestamp: new Date().toISOString(),
      error: error.message,
      services: {
        auth: "Supabase Auth",
        database: "PostgreSQL - ERROR",
        otp: "Edge Functions",
        fileProcessing: "Serverless Functions",
        ai: "Microservices",
        collaboration: "WebSocket Server",
        notifications: "WebSocket Server",
      },
      metrics: metrics.getSummary(),
    };

    res.status(500).json(healthData);
    return healthData;
  }
});

// Contact form endpoint
app.post("/api/contact", async (req, res) => {
  try {
    const body = req.body;

    const { name, email, subject, message } = body;

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        error: "All fields are required: name, email, subject, message",
      });
    }

    // Import the ContactService
    const { ContactService } = await import("../services/contactService");

    // Process the contact form submission
    const result = await ContactService.handleContactSubmission({
      name,
      email,
      subject,
      message,
    });

    return res.status(200).json({
      message: "Your message has been sent successfully",
      result,
    });
  } catch (error: any) {
    logger.error("Error processing contact form:", error);

    return res.status(500).json({
      error: error.message || "Failed to process contact form submission",
    });
  }
});

// Demo request endpoint
app.post("/api/contact/demo", async (req, res) => {
  try {
    const body = req.body;

    const { name, email, institution, role, date, time, message } = body;

    // Validate required fields
    if (!name || !email || !institution || !date || !time) {
      return res.status(400).json({
        error:
          "Missing required fields: name, email, institution, date, and time are required",
      });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    // Import the DemoRequestService
    const { DemoRequestService } =
      await import("../services/demoRequestService");

    // Get client IP and user agent
    const ip_address =
      req.ip ||
      (req.headers["x-forwarded-for"] as string) ||
      (req.headers["x-real-ip"] as string) ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      (req.connection as any).remoteAddress;

    const user_agent = req.headers["user-agent"] as string;

    // Create the demo request in the database
    const demoRequest = await DemoRequestService.createDemoRequest({
      name,
      email,
      institution,
      role,
      date,
      time,
      message,
      ip_address,
      user_agent,
    });

    // Send the demo request to Discord webhook
    try {
      await DemoRequestService.sendToDiscordWebhook(demoRequest);
    } catch (webhookError) {
      logger.error(
        "Failed to send demo request to Discord webhook:",
        webhookError,
      );
      // Don't fail the request if webhook fails, just log the error
    }

    return res.status(200).json({
      message: "Demo request submitted successfully",
      demoRequestId: demoRequest.id,
    });
  } catch (error: any) {
    logger.error("Error processing demo request:", error);

    return res.status(500).json({
      error: error.message || "Failed to process demo request",
    });
  }
});

// Feature request endpoint
app.post("/api/contact/feature-request", async (req, res) => {
  try {
    const body = req.body;

    const {
      featureTitle,
      featureDescription,
      useCase,
      category,
      priority,
      email,
    } = body;

    // Validate required fields
    if (
      !featureTitle ||
      !featureDescription ||
      !useCase ||
      !category ||
      !priority
    ) {
      return res.status(400).json({
        error:
          "Missing required fields: featureTitle, featureDescription, useCase, category, and priority are required",
      });
    }

    // Validate category and priority values
    const validCategories = [
      "writing",
      "ai",
      "citations",
      "collaboration",
      "organization",
      "integration",
      "other",
    ];
    const validPriorities = ["nice-to-have", "important", "critical"];

    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: "Invalid category" });
    }

    if (!validPriorities.includes(priority)) {
      return res.status(400).json({ error: "Invalid priority" });
    }

    // Validate email if provided
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "Invalid email format" });
      }
    }

    // Import the FeatureRequestService
    const { FeatureRequestService } =
      await import("../services/featureRequestService");

    // Get client IP and user agent
    const ip_address =
      req.ip ||
      (req.headers["x-forwarded-for"] as string) ||
      (req.headers["x-real-ip"] as string) ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      (req.connection as any).remoteAddress;

    const user_agent = req.headers["user-agent"] as string;

    // Create the feature request in the database
    const featureRequest = await FeatureRequestService.createFeatureRequest({
      featureTitle,
      featureDescription,
      useCase,
      category,
      priority,
      email,
      ip_address,
      user_agent,
    });

    // Send the feature request to Discord webhook
    try {
      await FeatureRequestService.sendToDiscordWebhook(featureRequest);
    } catch (webhookError) {
      logger.error(
        "Failed to send feature request to Discord webhook:",
        webhookError,
      );
      // Don't fail the request if webhook fails, just log the error
    }

    return res.status(200).json({
      message: "Feature request submitted successfully",
      featureRequestId: featureRequest.id,
    });
  } catch (error: any) {
    logger.error("Error processing feature request:", error);

    return res.status(500).json({
      error: error.message || "Failed to process feature request",
    });
  }
});

// Simple feature request endpoint for Help.tsx
app.post("/api/feature-request/simple", handleSimpleFeatureRequest);

// Cloudflare Turnstile form submission endpoint
app.post("/submit-form", formLimiter, async (req, res) => {
  try {
    const body = req.body;
    const token = body["cf-turnstile-response"];

    // Validate Turnstile token
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Turnstile token is required",
      });
    }

    // Get client IP
    const ip =
      req.ip ||
      (req.headers["x-forwarded-for"] as string) ||
      (req.headers["x-real-ip"] as string) ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      (req.connection as any).remoteAddress;

    // Verify Turnstile token with Cloudflare
    const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;
    if (!secretKey) {
      logger.error("CLOUDFLARE_TURNSTILE_SECRET_KEY is not configured");
      return res.status(500).json({
        success: false,
        message: "Server configuration error",
      });
    }

    const verificationResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          secret: secretKey,
          response: token,
          remoteip: ip as string,
        }),
      },
    );

    const verificationData = await verificationResponse.json();

    if (!verificationData.success) {
      logger.warn("Turnstile verification failed", {
        errors: verificationData.error_codes,
        ip,
      });
      return res.status(400).json({
        success: false,
        message: "Turnstile verification failed",
      });
    }

    logger.info("Turnstile verification successful", { ip });

    return res.status(200).json({
      success: true,
      message: "Form submitted successfully",
    });
  } catch (error: any) {
    logger.error("Error processing form submission:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process form submission",
    });
  }
});

// Support ticket endpoint
app.post("/api/support-ticket", async (req, res) => {
  try {
    const body = req.body;

    const {
      subject,
      message,
      priority,
      attachmentUrl,
      browserInfo,
      osInfo,
      screenSize,
      userPlan,
    } = body;

    // Validate required fields
    if (!subject || !message) {
      return res.status(400).json({
        error: "Subject and message are required",
      });
    }

    // Validate priority if provided
    const validPriorities = ["normal", "high", "urgent"];
    if (priority && !validPriorities.includes(priority)) {
      return res.status(400).json({ error: "Invalid priority" });
    }

    // Get client IP and user agent
    const ip_address =
      req.ip ||
      (req.headers["x-forwarded-for"] as string) ||
      (req.headers["x-real-ip"] as string) ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      (req.connection as any).remoteAddress;

    const user_agent = req.headers["user-agent"] as string;

    // Get authenticated user if available (user may be null if not authenticated)
    // This route can be accessed by both authenticated and non-authenticated users
    let userId = null;
    try {
      // Attempt to get user ID if request has been authenticated
      userId = (req as any).user?.id || null;
    } catch {
      // If user property doesn't exist, userId remains null
      userId = null;
    }

    // Create the support ticket in the database
    const supportTicket = await SupportTicketService.createSupportTicket({
      user_id: userId,
      subject,
      message,
      priority: priority || "normal",
      attachment_url: attachmentUrl || null,
      browser_info: browserInfo || null,
      os_info: osInfo || null,
      screen_size: screenSize || null,
      user_plan: userPlan || null,
      ip_address,
      user_agent,
    });

    if (posthog && userId) {
      posthog.capture({
        distinctId: userId,
        event: "support_ticket_submitted",
        properties: {
          priority: priority || "normal",
        },
      });
    }
    return res.status(200).json({
      success: true,
      message: "Support ticket submitted successfully",
      ticketId: supportTicket.id,
    });
  } catch (error: any) {
    logger.error("Error processing support ticket:", error);

    return res.status(500).json({
      success: false,
      error: error.message || "Failed to process support ticket",
    });
  }
});

// Support ticket attachment upload endpoint
// Uploads the attachment to the "uploads" Supabase Storage bucket and returns a
// public URL that can be stored on the ticket as attachment_url. This route is
// intentionally public (like the ticket submission) so anonymous users can
// attach screenshots. The file is namespaced under the authenticated user id
// when available, otherwise under "anonymous".
const supportTicketUpload = multer({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported file type. Allowed: images and PDF."));
    }
  },
});

app.post(
  "/api/support-ticket/upload",
  supportTicketUpload.single("file"),
  async (req: any, res) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({
          success: false,
          message: "No file uploaded",
        });
      }

      // Resolve a user id for namespacing the object. The support ticket flow
      // allows anonymous users, so fall back to "anonymous" when no valid token.
      let userId = "anonymous";
      const authHeader = req.headers.authorization || "";
      const token = authHeader.toLowerCase().startsWith("bearer ")
        ? authHeader.substring(7).trim()
        : null;
      if (token) {
        try {
          const supabaseClient = await supabase;
          const { data } = await supabaseClient.auth.getUser(token);
          if (data?.user?.id) {
            userId = data.user.id;
          }
        } catch {
          // Ignore auth errors and keep the "anonymous" namespace
        }
      }

      const { url, filePath } = await SupabaseStorageService.uploadFile(
        file.buffer,
        file.originalname,
        file.mimetype,
        userId,
      );

      return res.status(200).json({
        success: true,
        fileUrl: url,
        url,
        filePath,
        message: "Attachment uploaded successfully",
      });
    } catch (error: any) {
      logger.error("Support ticket attachment upload failed:", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to upload attachment",
      });
    }
  },
);

// Authentication endpoints
// OAuth signup endpoint - registers OAuth users in database and sends OTP
app.post("/api/auth/hybrid/oauth-signup", async (req, res) => {
  try {
    const { id, email, fullName, provider } = req.body;

    logger.info("OAuth signup request received:", { id, email, provider });

    // Validate required fields
    if (!id || !email) {
      return res.status(400).json({
        success: false,
        message: "User ID and email are required",
      });
    }

    // Import services
    const { prisma } = await import("../lib/prisma");
    const { OTPService } = await import("../services/otpService");

    // Check if user already exists in database
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (existingUser) {
      // User already registered, check if survey completed
      if (existingUser.survey_completed) {
        logger.info("OAuth user already fully registered", { id });
        return res.json({
          success: true,
          message: "User already registered",
          alreadyRegistered: true,
        });
      }
      // User exists but hasn't completed survey, continue flow
      logger.info("OAuth user exists, continuing signup flow", { id });
    } else {
      // Create user in database
      const defaultPlan = "free"; // OAuth users default to free plan
      const storageLimit = 0.1; // 100MB for free plan

      const prismaUser = await prisma.user.create({
        data: {
          id: id,
          email: email,
          full_name: fullName || null,
          phone_number: null, // Will be collected if needed
          otp_method: "email", // OAuth users use email for OTP
          user_type: null, // Set during survey
          field_of_study: null, // Set during survey
          selected_plan: defaultPlan,
          storage_limit: storageLimit,
        },
      });

      logger.info("OAuth user created in database:", {
        id: prismaUser.id,
        email: prismaUser.email,
      });

    }

    // Send OTP to email
    try {
      logger.info("Sending OTP for OAuth user:", id);
      await OTPService.sendOTP(
        id,
        email,
        "", // No phone number
        "email", // Always email for OAuth
        fullName,
      );
      logger.info("OTP sent successfully to OAuth user");
    } catch (otpError: any) {
      logger.error("Error sending OTP:", otpError);
      return res.status(500).json({
        success: false,
        message: "Failed to send verification code",
      });
    }

    if (posthog) {
      posthog.capture({
        distinctId: id,
        event: "oauth_signup_completed",
        properties: { provider: provider || null },
      });
    }
    return res.json({
      success: true,
      message:
        "OAuth user registered successfully. Please check your email for the verification code.",
    });
  } catch (error: any) {
    logger.error("OAuth signup error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
});

app.post("/api/auth/signin", async (req, res) => {
  try {
    logger.info("Signin request", { email: req.body.email });
    const { email, password } = req.body;

    // Sign in the user with Supabase Auth
    const result = await AuthService.signIn(email, password);

    logger.info("Signin successful", { userId: result.user?.id });

    // Stamp Last_Login_Date for the EmailOctopus re-engagement automation (fire-and-forget)
    if (email) {
      EmailOctopusService.updateContactLastLogin(email).catch((syncError) => {
        logger.error("Failed to update EmailOctopus last login", {
          error: syncError.message,
          email,
        });
      });
    }

    if (posthog && result.user?.id) {
      posthog.identify({
        distinctId: result.user.id,
        properties: { $set: { last_login: new Date().toISOString() } },
      });
      posthog.capture({ distinctId: result.user.id, event: "user_signed_in" });
    }
    res.json({ success: true, data: result });
  } catch (error: any) {
    logger.error("Signin failed", {
      error: error.message,
      email: req.body.email,
    });
    res.status(400).json({ success: false, message: error.message });
  }
});

app.post("/api/auth/signout", async (req, res) => {
  try {
    logger.info("Signout request");
    await AuthService.signOut();
    logger.info("Signout successful");
    res.json({ success: true });
  } catch (error: any) {
    logger.error("Signout failed", { error: error.message });
    res.status(400).json({ success: false, message: error.message });
  }
});

// User validation endpoint for real-time duplicate checking
app.get("/api/auth/verify-email", async (req, res) => {
  try {
    logger.info("Email verification request");
    const { token, type } = req.query;

    if (!token || !type) {
      return res
        .status(400)
        .json({ success: false, message: "Missing token or type" });
    }

    // Handle email verification using Supabase's verifyOtp method
    if (type === "email") {
      const client = await supabase;
      const { error } = await client.auth.verifyOtp({
        token: token as string,
        type: "email",
      } as any);

      if (error) {
        logger.error("Email verification failed", { error: error.message });
        return res.status(400).json({ success: false, message: error.message });
      }

      logger.info("Email verified successfully");
      return res.json({
        success: true,
        message: "Email verified successfully",
      });
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Invalid verification type" });
    }
  } catch (error: any) {
    logger.error("Email verification failed", { error: error.message });
    return res.status(400).json({ success: false, message: error.message });
  }
});

app.post("/api/auth/resend-verification", async (req, res) => {
  try {
    logger.info("Resend verification request", { email: req.body.email });
    const { email, type } = req.body;

    if (!email || !type) {
      return res
        .status(400)
        .json({ success: false, message: "Missing email or type" });
    }

    // Resend verification using Supabase's resendOtp method
    const client = await supabase;
    const { error } = await client.auth.resend({
      email,
      type,
    } as any);

    if (error) {
      logger.error("Resend verification failed", { error: error.message });
      return res.status(400).json({ success: false, message: error.message });
    }

    logger.info("Verification resent successfully");
    return res.json({
      success: true,
      message: "Verification resent successfully",
    });
  } catch (error: any) {
    logger.error("Resend verification failed", {
      error: error.message,
      email: req.body.email,
    });
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Authentication endpoints (alt versions)
app.post("/api/auth/signin-alt", async (req, res) => {
  try {
    logger.info("Signin request", { email: req.body.email });
    const { email, password } = req.body;
    const result = await AuthService.signIn(email, password);
    logger.info("Signin successful", { userId: result.user?.id });
    res.json({ success: true, data: result });
  } catch (error: any) {
    logger.error("Signin failed", {
      error: error.message,
      email: req.body.email,
    });
    res.status(400).json({ success: false, message: error.message });
  }
});

app.get("/api/auth/verify-email-alt", async (req, res) => {
  try {
    logger.info("Email verification request");
    const { token, type } = req.query;

    if (!token || !type) {
      return res
        .status(400)
        .json({ success: false, message: "Missing token or type" });
    }

    // Handle email verification using Supabase's verifyOtp method
    if (type === "email") {
      const client = await supabase;
      const { error } = await client.auth.verifyOtp({
        token: token as string,
        type: "email",
      } as any);

      if (error) {
        logger.error("Email verification failed", { error: error.message });
        return res.status(400).json({ success: false, message: error.message });
      }

      logger.info("Email verified successfully");
      return res.json({
        success: true,
        message: "Email verified successfully",
      });
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Invalid verification type" });
    }
  } catch (error: any) {
    logger.error("Email verification failed", { error: error.message });
    return res.status(400).json({ success: false, message: error.message });
  }
});

app.post("/api/auth/verify-otp-alt", async (req, res) => {
  try {
    logger.info("Verify OTP request");
    const { userId, otp } = req.body;

    // Verify OTP using the OTP service
    const isValid = await OTPService.verifyOTP(userId, otp);

    if (isValid) {
      logger.info("OTP verified successfully", { userId });
      return res.json({ success: true, message: "OTP verified successfully" });
    } else {
      logger.warn("Invalid OTP", { userId });
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }
  } catch (error: any) {
    logger.error("Verify OTP failed", { error: error.message });
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Forgot password endpoint
app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    logger.info("Forgot password request", { email: req.body.email });
    const { email } = req.body;

    // Use Supabase's built-in password reset functionality
    const result = await AuthService.resetPassword(email);
    logger.info("Password reset email sent", { email });

    return res.json({
      success: true,
      message: "Password reset instructions sent to your email",
      data: result,
    });
  } catch (error: any) {
    logger.error("Forgot password failed", {
      error: error.message,
      email: req.body.email,
    });
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Reset password endpoint (verify oobCode + set new password)
app.post("/api/auth/reset-password", async (req, res) => {
  try {
    logger.info("Reset password request");
    const { token, email, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Token and password are required",
      });
    }

    const client = await supabase;

    // First verify the oobCode to establish a recovery session
    const { error: verifyError } = await client.auth.verifyOtp({
      token: token,
      type: "recovery",
      email: email || "",
    });

    if (verifyError) {
      logger.error("Reset password token verification failed", {
        error: verifyError.message,
      });
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link. Please request a new one.",
      });
    }

    // Now update the password — recovery session is established
    const { error: updateError } = await client.auth.updateUser({
      password: password,
    });

    if (updateError) {
      logger.error("Reset password failed", { error: updateError.message });
      return res.status(400).json({
        success: false,
        message: updateError.message || "Failed to reset password",
      });
    }

    logger.info("Password reset successfully");
    return res.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error: any) {
    logger.error("Reset password failed", { error: error.message });
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to reset password",
    });
  }
});

// OTP endpoints
app.post("/api/auth/send-otp", async (req, res) => {
  try {
    logger.info("Send OTP request received", {
      userId: req.body.userId,
      method: req.body.method,
      email: req.body.email,
      phoneNumber: req.body.phoneNumber,
      fullName: req.body.fullName,
    });

    const { userId, method, email, phoneNumber, fullName } = req.body;

    // Validate required fields
    if (!userId || !method) {
      logger.warn("Missing required fields for OTP send", { userId, method });
      return res.status(400).json({
        success: false,
        message: "Missing required fields: userId and method are required",
      });
    }

    const result = await OTPService.sendOTP(
      userId,
      email,
      phoneNumber || "", // Ensure string value
      method,
      fullName,
    );

    if (result) {
      logger.info("OTP sent successfully", {
        method,
        sentTo: method === "email" ? email : phoneNumber,
        userId,
      });
      return res.json({ success: true, message: "OTP sent successfully" });
    } else {
      logger.error("Failed to send OTP", { userId, method });
      return res
        .status(500)
        .json({ success: false, message: "Failed to send OTP" });
    }
  } catch (error: any) {
    logger.error("Send OTP failed", {
      error: error.message,
      stack: error.stack,
      body: req.body,
    });
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Send OTP for profile update
app.post("/api/auth/send-profile-otp", authMiddleware, async (req, res) => {
  try {
    logger.info("Send profile update OTP request received");

    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Get the profile data that will be updated
    const { profileData } = req.body;

    // Get user details from Prisma
    const { prisma } = await import("../lib/prisma");
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        full_name: true,
        phone_number: true,
        otp_method: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    let method, email, phoneNumber, fullName;

    // If we're changing the email, send OTP to the NEW email address
    if (profileData && profileData.email) {
      method = "email";
      email = profileData.email; // Send to new email
      phoneNumber = user.phone_number || "";
      fullName = user.full_name || "";
    }
    // If we're changing other fields, send OTP to existing phone number
    else if (
      profileData &&
      (profileData.full_name ||
        profileData.phone_number ||
        profileData.user_type ||
        profileData.field_of_study)
    ) {
      method = "sms";
      email = user.email || "";
      phoneNumber = user.phone_number || ""; // Send to existing phone
      fullName = user.full_name || "";
    }
    // Default behavior - use user's preferred method
    else {
      method = user.otp_method || "email";
      email = user.email || "";
      phoneNumber = user.phone_number || "";
      fullName = user.full_name || "";
    }

    // Validate that we have the required information
    if (method === "email" && !email) {
      return res.status(400).json({
        success: false,
        message: "Email address is required for email OTP",
      });
    }

    if (method === "sms" && !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required for SMS OTP",
      });
    }

    logger.info("Sending profile update OTP", {
      userId,
      method,
      email,
      phoneNumber,
      profileData,
    });

    const result = await OTPService.sendOTP(
      userId,
      email,
      phoneNumber,
      method,
      fullName,
      true, // isProfileUpdate
      !!(profileData && profileData.email), // isEmailChange
    );

    if (result) {
      logger.info("Profile update OTP sent successfully", {
        method,
        sentTo: method === "email" ? email : phoneNumber,
        userId,
      });
      return res.json({ success: true, message: "OTP sent successfully" });
    } else {
      logger.error("Failed to send profile update OTP", { userId, method });
      return res
        .status(500)
        .json({ success: false, message: "Failed to send OTP" });
    }
  } catch (error: any) {
    logger.error("Send profile update OTP failed", {
      error: error.message,
      stack: error.stack,
    });
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Verify OTP for profile update
app.post("/api/auth/verify-profile-otp", authMiddleware, async (req, res) => {
  try {
    logger.info("Verify profile update OTP request received");

    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { otp } = req.body;

    // Validate required fields
    if (!otp) {
      logger.warn("Missing OTP for profile update verification", { userId });
      return res.status(400).json({
        success: false,
        message: "OTP is required",
      });
    }

    // Verify OTP using the OTP service
    const isValid = await OTPService.verifyOTP(userId, otp);

    if (isValid) {
      logger.info("Profile update OTP verified successfully", { userId });
      return res.json({
        success: true,
        message: "OTP verified successfully",
        verified: true,
      });
    } else {
      logger.warn("Invalid profile update OTP provided", { userId });
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
        verified: false,
      });
    }
  } catch (error: any) {
    logger.error("Verify profile update OTP failed", {
      error: error.message,
      stack: error.stack,
    });
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/auth/verify-otp", async (req, res) => {
  try {
    logger.info("Verify OTP request received", {
      userId: req.body.userId,
      otp: req.body.otp ? "[PROVIDED]" : "[MISSING]",
    });

    const { userId, otp } = req.body;

    // Validate required fields
    if (!userId || !otp) {
      logger.warn("Missing required fields for OTP verification", {
        userId,
        otpProvided: !!otp,
      });
      return res.status(400).json({
        success: false,
        message: "Missing required fields: userId and otp are required",
      });
    }

    // Verify OTP using the OTP service
    const isValid = await OTPService.verifyOTP(userId, otp);

    if (isValid) {
      // Update user as verified in Prisma database
      try {
        // Import Prisma client
        const { prisma } = await import("../lib/prisma");

        await prisma.user.update({
          where: { id: userId },
          data: {
            updated_at: new Date(),
          },
        });
      } catch (prismaError) {
        logger.error("Error updating user in Prisma:", prismaError);
      }

      logger.info("OTP verified successfully", { userId });
      return res.json({ success: true, message: "OTP verified successfully" });
    } else {
      logger.warn("Invalid OTP provided", { userId });
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }
  } catch (error: any) {
    logger.error("Verify OTP failed", {
      error: error.message,
      stack: error.stack,
      body: req.body,
    });
    return res.status(400).json({ success: false, message: error.message });
  }
});

// Test endpoint to check auth token validation
app.get("/api/test-auth-token", async (req, res) => {
  try {
    logger.info("Test auth token request received");

    // Get the authorization header
    const authHeader = req.headers.authorization;
    logger.info("Authorization header:", { authHeader });

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      logger.warn("No valid authorization header found");
      return res.status(401).json({
        success: false,
        message: "Authorization header missing or invalid",
        authHeader: authHeader ? "Present" : "Missing",
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    logger.info("Extracted token", {
      tokenLength: token.length,
      tokenStart: token.substring(0, Math.min(10, token.length)) + "...",
    });

    // Try to validate the token with Supabase
    const client = await supabase;
    const { data, error } = await client.auth.getUser(token);

    logger.info("Supabase getUser result", {
      hasData: !!data,
      hasUser: !!data?.user,
      hasError: !!error,
      error: error?.message,
    });

    if (error || !data?.user) {
      logger.warn("Token validation failed", {
        error: error?.message,
        userId: data?.user?.id,
      });
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
        error: error?.message,
        userId: data?.user?.id,
      });
    }

    logger.info("Token validation successful", {
      userId: data.user.id,
      userEmail: data.user.email,
    });

    return res.json({
      success: true,
      message: "Token is valid",
      userId: data.user.id,
      userEmail: data.user.email,
    });
  } catch (error: any) {
    logger.error("Test auth token failed", {
      error: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      success: false,
      message: error.message,
      error: "Internal server error",
    });
  }
});

// Debug endpoint to check session info
app.get("/api/debug-session", authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    const userEmail = (req as any).user?.email;

    logger.info("Debug session request", { userId, userEmail });

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    return res.json({
      success: true,
      userId,
      userEmail,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    logger.error("Debug session failed", {
      error: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      success: false,
      message: error.message,
      error: "Internal server error",
    });
  }
});
// User account management endpoints

// Route to request OTP for profile updates
app.post("/api/users/request-otp", async (req, res) => {
  try {
    logger.info("Request OTP for profile update");

    // Get user from authentication middleware
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Import and use the real user API handler
    const { POST_REQUEST_OTP: POST } = await import("../api/users/route");

    // Get authorization header from original request
    const authHeader = req.headers.authorization;

    // Create a mock request object
    const mockRequest = {
      json: async () => req.body,
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === "authorization") {
            return authHeader;
          }
          return null;
        },
        authorization: authHeader,
      },
      user: { id: userId },
    };

    const response = await POST(mockRequest as any);
    const data = await response.json();

    return res.status(response.status).json(data);
  } catch (error: any) {
    logger.error("Request OTP failed", {
      error: error.message,
    });
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Project stats endpoint (removed duplicate route registration without authMiddleware)
// The correct route with authMiddleware is registered later in the file

// Route to handle user account updates

app.post("/api/users/export", async (req, res) => {
  try {
    logger.info("Export user data request");

    // Get user from authentication middleware
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Import Prisma client
    const { prisma } = await import("../lib/prisma");

    // Get all user data for export
    const userData = {
      user: await prisma.user.findUnique({
        where: { id: userId },
      }),
      projects: await prisma.project.findMany({
        where: { user_id: userId },
      }),
      citations: await prisma.citation.findMany({
        where: { project: { user_id: userId } },
      }),
      aiUsage: await prisma.aIUsage.findMany({
        where: { user_id: userId },
      }),
    };

    return res.status(200).json({
      success: true,
      data: userData,
    });
  } catch (error: any) {
    logger.error("Export user data failed", { error: error.message });
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Apply auth middleware to privacy routes
app.use("/api/privacy", authMiddleware);

// Import privacy settings router
import privacySettingsRouter from "../api/privacy/route";
// Import sessions router
import sessionsRouter from "../api/sessions-route";
// Import security log router
import securityLogRouter from "../api/security-log/route";

// Mount privacy settings router
app.use("/api/privacy", authMiddleware, privacySettingsRouter);
// Mount sessions router
app.use("/api/sessions", sessionsRouter);
// Mount security log router
app.use("/api/security-log", authMiddleware, securityLogRouter);

// Serve favicon
app.get("/favicon.ico", (req, res) => {
  // Send a simple empty response for favicon
  res.status(204).end();
});

// Serve reports
app.use(
  "/reports",
  express.static(path.join(__dirname, "..", "..", "reports")),
);

// General file upload endpoint
app.post("/_create/api/upload/", authMiddleware, async (req, res) => {
  try {
    logger.info("File upload request");
    console.log("=== _CREATE UPLOAD ENDPOINT HIT ===");
    console.log("Request URL:", req.url);
    console.log("Request method:", req.method);
    console.log("Request headers:", req.headers);

    // Get user from authentication middleware
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Check if this is a multipart form data request
    if (req.headers["content-type"]?.includes("multipart/form-data")) {
      // For file uploads, we need to handle this differently
      // This endpoint is primarily for the frontend useUpload hook
      return res.status(400).json({
        success: false,
        message: "Use the dedicated upload endpoints for file uploads",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User authorized for uploads",
    });
  } catch (error: any) {
    logger.error("File upload failed", { error: error.message });
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Public feedback endpoint (no auth required for submission)
app.post("/api/feedback/public", async (req, res) => {
  try {
    // Import the feedback service
    const { FeedbackService } = await import("../services/feedbackService");

    // Get feedback data from request body
    const feedbackData = req.body;

    // Validate required fields
    if (
      !feedbackData.type ||
      !feedbackData.title ||
      !feedbackData.description
    ) {
      return res.status(400).json({
        success: false,
        message: "Type, title, and description are required",
      });
    }

    const validTypes = ["feedback", "bug_report", "feature_request"];
    if (!validTypes.includes(feedbackData.type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid feedback type",
      });
    }

    const validPriorities = ["low", "medium", "high", "critical"];
    if (
      feedbackData.priority &&
      !validPriorities.includes(feedbackData.priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority level",
      });
    }

    // Create feedback with null user_id for anonymous submissions
    const feedback = await FeedbackService.createFeedback({
      user_id: null, // Anonymous submission
      type: feedbackData.type,
      category: feedbackData.category || null,
      priority: feedbackData.priority || "medium",
      title: feedbackData.title,
      description: feedbackData.description,
      status: "open",
      attachment_urls: feedbackData.attachment_urls || [],
      browser_info: feedbackData.browser_info || null,
      os_info: feedbackData.os_info || null,
      screen_size: feedbackData.screen_size || null,
      user_plan: feedbackData.user_plan || null,
      admin_notes: feedbackData.admin_notes || null,
    });

    return res.json({ success: true, feedback });
  } catch (error) {
    console.error("Error creating public feedback:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create feedback",
    });
  }
});

// Apply auth middleware to feedback routes
app.use("/api/feedback", authMiddleware);


// Register PostHog error handler before 404 handler
setupPostHogErrorHandler(app);

// Enhanced 404 handler - This should be at the VERY END
app.use((req, res) => {
  const fullUrl = `${req.protocol}://${req.get("host")}${req.originalUrl}`;
  console.log("=== 404 Handler EXECUTED ===");
  console.log("Method:", req.method);
  console.log("Original URL:", req.originalUrl);
  console.log("Full URL:", fullUrl);
  console.log("Base URL:", req.baseUrl);
  console.log("Path:", req.path);

  logger.warn("Endpoint not found", {
    url: req.originalUrl,
    method: req.method,
    baseUrl: req.baseUrl,
    path: req.path,
  });

  res.status(404).json({
    success: false,
    message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Graceful shutdown
process.on("SIGINT", () => {
  logger.info("Shutting down servers...");
  metrics.setGauge("server_status", 0);

  // Flush PostHog analytics before exiting
  shutdownPostHog().catch(() => { });
  // Exit the process
  process.exit(0);
});

// Add process-level error handlers to prevent crashes
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", { reason: reason, promise: promise });
  console.error("Unhandled Rejection at:", reason);
  // Don't exit the process, just log the error
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception:", error);
  console.error("Uncaught Exception:", error);
  // Don't exit the process, just log the error
});

export default app;
