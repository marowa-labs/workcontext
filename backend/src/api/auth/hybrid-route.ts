import { AuthService } from "../../services/hybridAuthService";
import { EmailService } from "../../services/emailService";
import { EmailOctopusService } from "../../services/emailOctopusService";
import { SessionService } from "../../services/sessionService";
import { SecurityNotificationService } from "../../services/securityNotificationService";
import { SignupProvisioningService } from "../../services/signupProvisioningService";
import { getSupabaseAdminClient } from "../../lib/supabase/client";
import logger from "../../monitoring/logger";
import { Request, Response } from "express";

// Helper function to record session, login history, and send security notifications
async function recordUserSession(
  userId: string,
  req: Request,
  isNewUser: boolean = false,
): Promise<void> {
  try {
    const userAgent = req.headers["user-agent"] || "Unknown";
    const rawIp =
      (req.headers["x-forwarded-for"] as string) ||
      req.socket?.remoteAddress ||
      "Unknown";
    // x-forwarded-for may contain multiple IPs: "client, proxy1, proxy2"
    const ipAddress = rawIp.split(",")[0].trim();

    // Parse user agent for display
    const parsed = SessionService.parseUserAgent(userAgent);
    const deviceInfo = `${parsed.browser} - ${parsed.os}`;

    // Format IP and resolve location
    const formattedIp = SessionService.formatIpAddress(ipAddress);
    const location = await SessionService.getLocationFromIp(formattedIp);

    // Create session
    await SessionService.createSession(userId, userAgent, ipAddress, location || undefined);

    // Record login attempt
    await SessionService.recordLoginAttempt(
      userId,
      ipAddress,
      userAgent,
      location || undefined,
      "success",
    );

    logger.info("Session recorded for user", { userId, ipAddress });

    // Smart security notifications — only send when something actually changed
    if (!isNewUser) {
      const changes = await SessionService.detectLoginChanges(
        userId,
        deviceInfo,
        ipAddress,
        location,
      );

      if (changes.hasAnyChange) {
        // Determine the most significant alert type
        const alertType = changes.isNewDevice ? "new_device" : "new_login";
        const details = changes.isNewDevice
          ? "new device"
          : changes.isNewIp
            ? "new IP address"
            : "new location";

        logger.info("Login change detected, sending security notification", {
          userId,
          details,
          isNewDevice: changes.isNewDevice,
          isNewIp: changes.isNewIp,
          isNewLocation: changes.isNewLocation,
        });

        // Send a single notification describing the change
        SecurityNotificationService.sendSecurityAlert(
          userId,
          alertType,
          {
            device: deviceInfo,
            ip: formattedIp,
            location: location || undefined,
          },
        ).catch((err) =>
          logger.error("Error sending security notification:", err),
        );
      } else {
        logger.info("No login changes detected, skipping notification", {
          userId,
        });
      }
    }
  } catch (error) {
    logger.error("Error recording session:", error);
    // Don't throw - session recording should not block auth flow
  }
}

const signupAccepted = {
  success: true,
  message: "If your email needs verification, check your inbox. You can also sign in.",
};

// Hybrid signup route - uses Supabase Auth for authentication and Supabase for user data
export async function POST(req: Request, res: Response) {
  try {
    const started = performance.now();
    const acceptSignup = async () => {
      // Give successful and duplicate requests the same minimum response duration.
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, 1500 - (performance.now() - started))));
      return res.status(202).json(signupAccepted);
    };
    let {
      email,
      password,
      full_name,
      phone_number,
      otp_method,
      user_type,
      field_of_study,
      selected_plan,
    } = req.body as {
      email: string;
      password: string;
      full_name: string;
      phone_number: string;
      otp_method: string;
      user_type: string;
      field_of_study: string;
      selected_plan: string;
    };

    // Email-based signups don't send otp_method; default to "email" so OTP
    // storage/verification has a valid method (the DB unique key requires it).
    if (otp_method !== "sms") {
      otp_method = "email";
    }

    if (typeof email !== "string" || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ success: false, message: "Use at least 8 characters for the password." });
    }
    if (full_name !== undefined && (typeof full_name !== "string" ||
      !full_name.trim() || full_name.trim().length > 100 || /[\u0000-\u001f\u007f-\u009f]/u.test(full_name))) {
      return res.status(400).json({ success: false, message: "Enter a valid name of up to 100 characters." });
    }
    const sanitizedEmail = email.trim().toLowerCase();

    // Format phone number to E.164 format if it's a phone signup
    let formattedPhoneNumber = phone_number;
    if (otp_method === "sms" && phone_number) {
      // Remove all non-digit characters
      const cleanNumber = phone_number.replace(/\D/g, "");

      // If the number doesn't start with + and is 10 digits, assume it's US/Canada
      if (!phone_number.startsWith("+") && cleanNumber.length === 10) {
        formattedPhoneNumber = `+1${cleanNumber}`;
      }
      // If the number doesn't start with + but has country code, add the +
      else if (!phone_number.startsWith("+") && cleanNumber.length > 10) {
        formattedPhoneNumber = `+${cleanNumber}`;
      }
      // If it already starts with +, keep as is
      else if (phone_number.startsWith("+")) {
        formattedPhoneNumber = phone_number;
      }
    }

    logger.info("Hybrid signup request received:", {
      email: sanitizedEmail,
      full_name,
      phone_number: formattedPhoneNumber,
      otp_method,
      user_type,
      field_of_study,
      selected_plan,
    });

    // Create the auth account, then durably queue its application profile.
    let supabaseUser;
    try {
      supabaseUser = await AuthService.createAuthUser({
        email: sanitizedEmail,
        password,
        fullName: full_name?.trim(),
        phoneNumber: formattedPhoneNumber,
        otpMethod: otp_method,
      });
    } catch (createUserError: any) {
      logger.error(
        "Failed to create user in hybrid auth service:",
        createUserError,
      );
      // Duplicate and accepted signup requests share the public response.
      if (
        createUserError.code === "USER_EXISTS" ||
        createUserError.message?.includes("User already registered")
      ) {
        return acceptSignup();
      }
      // If user creation fails, we should not proceed with the signup flow
      // Return an error response to prevent the frontend from continuing
      return res.status(500).json({
        success: false,
        message: "Unable to process signup. Please try again.",
      });
    }

    try {
      await SignupProvisioningService.enqueue(supabaseUser.id);
    } catch (queueError) {
      logger.error("Failed to queue signup profile provisioning", {
        userId: supabaseUser.id,
        error: queueError instanceof Error ? queueError.message : String(queueError),
      });

      try {
        const adminClient = await getSupabaseAdminClient();
        if (!adminClient) throw new Error("Supabase admin client is not configured");
        const { error: deleteError } = await adminClient.auth.admin.deleteUser(supabaseUser.id);
        if (deleteError) throw deleteError;
      } catch (deleteError) {
        logger.error("Failed to cleanup auth user after provisioning queue failure", {
          error: deleteError instanceof Error ? deleteError.message : String(deleteError),
          userId: supabaseUser.id,
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to process signup. Please try again.",
      });
    }

    return acceptSignup();
  } catch (error: any) {
    logger.error("Hybrid signup error:", {
      error: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create user",
    });
  }
}

// Hybrid complete signup route - updates user profile with survey data and creates subscription
export async function POST_COMPLETE_SIGNUP(req: Request, res: Response) {
  try {
    const authUser = (req as any).user;
    const userId = authUser.id;
    const { surveyData, selectedPlan } = req.body as {
      userId: string;
      surveyData: {
        userRole: string;
        heardAboutPlatform: string;
        userGoal: string;
        mainJob: string;
        userType?: string;
        fieldOfStudy?: string;
      };
      selectedPlan: string;
    };

    logger.info("Complete signup request received:", {
      userId,
      surveyData,
      selectedPlan,
    });

    // Validate input
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    // Get Supabase admin client
    const adminClient = await getSupabaseAdminClient();
    if (!adminClient) {
      logger.error("Supabase admin client not initialized");
      throw new Error("Supabase service not properly configured");
    }

    await SignupProvisioningService.ensureUserRecord(authUser);

    // Update user profile with survey data in Supabase Auth
    const updateData: any = {
      data: {
        user_role: surveyData.userRole,
        heard_about_platform: surveyData.heardAboutPlatform,
        user_goal: surveyData.userGoal,
        main_job: surveyData.mainJob,
        user_type: surveyData.userType,
        field_of_study: surveyData.fieldOfStudy,
        survey_completed: true,
      },
    };

    const { data: updatedUser, error: updateError } =
      await adminClient.auth.admin.updateUserById(userId, { user_metadata: updateData.data });

    if (updateError) {
      logger.error("Failed to update user profile:", updateError);
      return res.status(500).json({
        success: false,
        message: "Failed to update user profile",
      });
    }

    logger.info("User profile updated successfully:", updatedUser.user?.id);

    // Update user in database with survey data
    const { prisma } = await import("../../lib/prisma");
    await prisma.user.update({
      where: { id: userId },
      data: {
        user_role: surveyData.userRole,
        heard_about_platform: surveyData.heardAboutPlatform,
        user_goal: surveyData.userGoal,
        main_job: surveyData.mainJob,
        user_type: surveyData.userType,
        field_of_study: surveyData.fieldOfStudy,
        survey_completed: true,
        updated_at: new Date(),
      },
    });

    logger.info("User database record updated successfully:", userId);

    // Get user details to send welcome email
    try {
      const { data: userData, error: userError } =
        await adminClient.auth.admin.getUserById(userId);

      if (!userError && userData?.user) {
        const user = userData.user;
        const fullName =
          user.user_metadata?.full_name || user.email?.split("@")[0] || "there";
        const email = user.email;

        if (email) {
          // Split full name into first and last name for the marketing list
          const nameParts = (fullName || "").split(" ").filter(Boolean);
          const firstName = nameParts[0] || "";
          const lastName = nameParts.slice(1).join(" ") || "";

          // Send welcome email asynchronously (don't wait for it to complete)
          EmailService.sendWelcomeEmail(email, fullName).catch((error) => {
            logger.error("Failed to send welcome email:", {
              error: error.message,
              userId,
              email,
            });
          });

          // Sync new signup to EmailOctopus marketing list (fire-and-forget)
          EmailOctopusService.addContactToList({
            emailAddress: email,
            firstName,
            lastName,
          });
        }
      }
    } catch (userFetchError: any) {
      logger.error("Failed to fetch user for welcome email:", {
        error: userFetchError.message,
        userId,
      });
      // Don't fail the entire signup process if welcome email fails
    }

    // Return success response
    return res.status(200).json({
      success: true,
      message: "Signup completed successfully",
    });
  } catch (error: any) {
    logger.error("Complete signup error:", {
      error: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to complete signup",
    });
  }
}

// Hybrid signin route - verifies ID token and returns user data
export async function PUT_SIGNIN(req: Request, res: Response) {
  try {
    const { idToken } = req.body as {
      idToken: string;
    };

    logger.info("Hybrid signin request received");

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: "ID token is required",
      });
    }

    // Verify the ID token and get user data
    const { supabaseUser, dbUser } =
      await AuthService.verifyTokenAndGetUser(idToken);

    // Prepare user data to return to frontend
    const userData = {
      id: supabaseUser.id,
      email: supabaseUser.email,
      full_name:
        dbUser?.full_name ||
        (supabaseUser.user_metadata as any)?.full_name ||
        null,
      phone_number:
        dbUser?.phone_number ||
        (supabaseUser.user_metadata as any)?.phone_number ||
        null,
      user_type:
        dbUser?.user_type ||
        (supabaseUser.user_metadata as any)?.user_type ||
        null,
      field_of_study:
        dbUser?.field_of_study ||
        (supabaseUser.user_metadata as any)?.field_of_study ||
        null,
      survey_completed: dbUser?.survey_completed || false,
      // For hybrid auth, we use our own verification system (OTP) instead of Supabase email confirmation
      // Users are considered verified once they complete signup and OTP verification
      email_verified: true, // In hybrid system, successful signin means user is verified
    };
    logger.info("Hybrid signin successful", { userId: supabaseUser.id });

    // Record session and login history
    await recordUserSession(supabaseUser.id, req);

    // Stamp Last_Login_Date for the re-engagement automation (fire-and-forget)
    if (supabaseUser.email) {
      EmailOctopusService.updateContactLastLogin(supabaseUser.email).catch(
        (error) => {
          logger.error("Failed to update EmailOctopus last login:", {
            error: error.message,
            email: supabaseUser.email,
          });
        },
      );
    }

    return res.status(200).json({
      success: true,
      message: "Signin successful",
      user: supabaseUser,
      userData: userData,
    });
  } catch (error: any) {
    logger.error("Hybrid signin error:", {
      error: error.message,
      stack: error.stack,
    });

    // Check if it's an email not confirmed error
    if (
      error.message &&
      error.message.toLowerCase().includes("email not confirmed")
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Email not confirmed. Please verify your email before signing in.",
        code: "EMAIL_NOT_CONFIRMED",
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to sign in",
    });
  }
}

// Check email confirmation status using Supabase Admin
export async function POST_CHECK_EMAIL(req: Request, res: Response) {
  try {
    const user = (req as any).user;
    const { prisma } = await import("../../lib/prisma");
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: { survey_completed: true },
    });
    const emailConfirmed = Boolean(user.email_confirmed_at);
    const surveyCompleted = Boolean(profile?.survey_completed);
    return res.json({
      success: true,
      exists: Boolean(profile),
      confirmed: emailConfirmed && surveyCompleted,
      emailConfirmed,
      surveyCompleted,
    });
  } catch (error: any) {
    logger.error("Email confirmation check failed", { error: error.message });
    return res
      .status(500)
      .json({ success: false, message: error.message || "Email check failed" });
  }
}

// OAuth signup completion route - registers OAuth user in database and sends OTP
export async function POST_OAUTH_SIGNUP(req: Request, res: Response) {
  try {
    const { id, email, user_metadata, app_metadata } = (req as any).user;
    const fullName = user_metadata?.full_name || user_metadata?.name;
    const provider = app_metadata?.provider;

    logger.info("OAuth signup request received:", { id, email, provider });

    if (!id || !email) {
      return res.status(400).json({
        success: false,
        message: "User ID and email are required",
      });
    }

    // Import services
    const { prisma } = await import("../../lib/prisma");

    // Check if user already exists in database
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    let dbUser;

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
      dbUser = existingUser;
    } else {
      // Create OAuth user in database
      const defaultPlan = "free";
      const storageLimit = 0.1; // 100MB for free plan

      dbUser = await prisma.user.create({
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
        id: dbUser.id,
        email: dbUser.email,
      });

    }

    // OAuth users (e.g. Google) already have a verified email from the
    // provider, so no custom OTP / Plunk email is sent here.

    // Record session and login history for OAuth user
    await recordUserSession(id, req);

    return res.status(200).json({
      success: true,
      message:
        "OAuth user registered successfully. Your account is ready.",
      user: dbUser,
      otpSent: false,
      needsVerification: false,
    });
  } catch (error: any) {
    logger.error("OAuth signup completion failed", { error: error.message });
    return res.status(500).json({
      success: false,
      message: error.message || "OAuth signup completion failed",
    });
  }
}

// Get current user data - returns user info for authenticated requests
export async function GET_ME(req: Request, res: Response) {
  try {
    // Get user from request (set by auth middleware)
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    logger.info("Get user data request", { userId });

    // Get user from database
    const { prisma } = await import("../../lib/prisma");
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!dbUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Get Supabase user data for additional info
    const adminClient = await getSupabaseAdminClient();
    let supabaseUser = null;
    if (adminClient) {
      const { data } = await adminClient.auth.admin.getUserById(userId);
      supabaseUser = data?.user || null;
    }

    const userData = {
      id: dbUser.id,
      email: dbUser.email,
      full_name: dbUser.full_name,
      phone_number: dbUser.phone_number,
      user_type: dbUser.user_type,
      field_of_study: dbUser.field_of_study,
      survey_completed: dbUser.survey_completed,
      selected_plan: dbUser.selected_plan,
      storage_limit: dbUser.storage_limit,
      email_verified: supabaseUser?.email_confirmed_at ? true : false,
    };

    return res.status(200).json({
      success: true,
      user: userData,
    });
  } catch (error: any) {
    logger.error("Get user data error:", {
      error: error.message,
      stack: error.stack,
    });

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to get user data",
    });
  }
}
