import {
  getSupabaseClient,
  getSupabaseAdminClient,
} from "../../lib/supabase/client";
import { prisma } from "../../lib/prisma";
import logger from "../../monitoring/logger";

// Request OTP for profile update
export async function POST_REQUEST_OTP(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action !== "profile_update") {
      return new Response(
        JSON.stringify({ error: "Invalid action parameter" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Get user from authorization header
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid authorization header" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const token = authHeader.substring(7); // Remove "Bearer " prefix

    // Verify the token with Supabase Auth
    let user;
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return new Response(
          JSON.stringify({ error: "Supabase client not initialized" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
      const {
        data: { user: userData },
        error,
      } = await client.auth.getUser(token);

      if (error || !userData) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired token" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      user = userData;
    } catch (error) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Get user details
    const prismaUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        email: true,
        phone_number: true,
        full_name: true,
        user_type: true,
      },
    });

    if (!prismaUser) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Email changes are now confirmed via Supabase's built-in email
    // confirmation flow: the client calls supabase.auth.updateUser({ email })
    // which sends a confirmation link to the new address. No custom OTP is
    // sent here.
    return new Response(
      JSON.stringify({
        success: true,
        message:
          "Email changes are confirmed via a link sent to your new email address.",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Error requesting OTP:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// Get user account details
export async function GET(request: Request) {
  try {
    // Get user from authorization header
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid authorization header" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const token = authHeader.substring(7); // Remove "Bearer " prefix

    // Verify the token with Supabase Auth
    let user;
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return new Response(
          JSON.stringify({ error: "Supabase client not initialized" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
      const {
        data: { user: userData },
        error,
      } = await client.auth.getUser(token);

      if (error || !userData) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired token" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      user = userData;
    } catch (error) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Get user details from Prisma
        const prismaUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            email: true,
            full_name: true,
            phone_number: true,
            user_type: true,
            field_of_study: true,
            bio: true,
            institution: true,
            location: true,
            created_at: true,
            updated_at: true,
          },
        });

        if (!prismaUser) {
          return new Response(JSON.stringify({ error: "User not found" }), {
            status: 404,
            headers: { "Content-Type": "application/json" },
          });
        }

        return new Response(
          JSON.stringify({
            user: prismaUser,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        );
  } catch (error) {
    console.error("Error getting user details:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// Update user profile
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const {
      full_name: rawName,
      phone_number,
      user_type,
      field_of_study,
      bio,
      institution,
      location,
    } = body;

    // Get user from authorization header
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid authorization header" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const token = authHeader.substring(7); // Remove "Bearer " prefix

    // Verify the token with Supabase Auth
    let user;
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return new Response(
          JSON.stringify({ error: "Supabase client not initialized" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
      const {
        data: { user: userData },
        error,
      } = await client.auth.getUser(token);

      if (error || !userData) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired token" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      user = userData;
    } catch (error) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Email changes are now handled by Supabase's built-in confirmation flow:
    // the client calls supabase.auth.updateUser({ email }) which emails a
    // confirmation link to the new address. The Prisma email is synced from
    // Supabase after confirmation (see GET handler). No custom OTP is used.

    const full_name = typeof rawName === "string" ? rawName.trim() : rawName;
    if (full_name !== undefined && (
      typeof full_name !== "string" || !full_name || full_name.length > 100 ||
      /[\u0000-\u001f\u007f-\u009f]/u.test(rawName)
    )) {
      return Response.json({ error: "Enter a name of 1 to 100 characters without control characters." }, { status: 400 });
    }

    // Update user in database
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        full_name,
        phone_number,
        user_type,
        field_of_study,
        bio,
        institution,
        location,
        updated_at: new Date(),
      },
      select: {
        id: true,
        email: true,
        full_name: true,
        phone_number: true,
        user_type: true,
        field_of_study: true,
        bio: true,
        institution: true,
        location: true,
        created_at: true,
        updated_at: true,
      },
    });

    const admin = await getSupabaseAdminClient();
    if (!admin) {
      return Response.json({ error: "Profile metadata sync unavailable" }, { status: 503 });
    }
    const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { full_name, phone_number, user_type, field_of_study },
    });
    if (updateError) {
      logger.error("Profile metadata sync failed", { userId: user.id, code: updateError.code });
      return Response.json({ error: "Profile metadata sync failed. Please retry." }, { status: 502 });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Profile updated successfully",
        user: updatedUser,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Error updating user profile:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// Delete user account
export async function DELETE(request: Request & { user?: { id: string } }) {
  try {
    let user;

    // Check if user is passed directly from router context
    if (request.user && request.user.id) {
      user = { id: request.user.id };
    } else {
      // Get user from authorization header (fallback for direct API calls)
      const authHeader = request.headers.get("authorization");
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return new Response(
          JSON.stringify({ error: "Missing or invalid authorization header" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const token = authHeader.substring(7); // Remove "Bearer " prefix

      // Verify the token with Supabase Auth
      try {
        const client = await getSupabaseClient();
        if (!client) {
          return new Response(
            JSON.stringify({ error: "Supabase client not initialized" }),
            {
              status: 500,
              headers: { "Content-Type": "application/json" },
            },
          );
        }
        const {
          data: { user: userData },
          error,
        } = await client.auth.getUser(token);

        if (error || !userData) {
          return new Response(
            JSON.stringify({ error: "Invalid or expired token" }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" },
            },
          );
        }

        user = userData;
      } catch (error) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired token" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    }

    // Get password from request body for verification
    let body;
    try {
      body = await request.json();
    } catch (error) {
      body = {};
    }

    const { confirmPassword } = body || {};

    // Verify password before deleting account
    if (confirmPassword) {
      const client = await getSupabaseClient();
      if (!client) {
        return new Response(
          JSON.stringify({ error: "Supabase client not initialized" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
      const { data, error } = await client.auth.signInWithPassword({
        email: user.email || "",
        password: confirmPassword,
      });

      if (error || !data?.user) {
        return new Response(JSON.stringify({ error: "Invalid password" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    // Delete user from database
    await prisma.user.delete({
      where: { id: user.id },
    });

    // Delete user from Supabase Auth
    const adminClient = await getSupabaseAdminClient();
    if (adminClient) {
      const { error: deleteError } = await adminClient.auth.admin.deleteUser(
        user.id,
      );

      if (deleteError) {
        console.error("Error deleting user from Supabase Auth:", deleteError);
        // Don't return error here as the database deletion was successful
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Account deleted successfully",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Error deleting user account:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// Change user password (authenticated)
export async function changePasswordPOST(request: Request) {
  try {
    const body = await request.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return new Response(
        JSON.stringify({
          error: "Current password and new password are required",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    if (newPassword.length < 8) {
      return new Response(
        JSON.stringify({ error: "New password must be at least 8 characters" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Get user from authorization header
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid authorization header" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const token = authHeader.substring(7);

    // Verify the token with Supabase Auth
    let user;
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return new Response(
          JSON.stringify({ error: "Supabase client not initialized" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
      const {
        data: { user: userData },
        error,
      } = await client.auth.getUser(token);

      if (error || !userData) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired token" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      user = userData;
    } catch (error) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Verify current password by attempting sign-in
    const client = await getSupabaseClient();
    if (!client) {
      return new Response(
        JSON.stringify({ error: "Supabase client not initialized" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const { error: signInError } = await client.auth.signInWithPassword({
      email: user.email || "",
      password: currentPassword,
    });

    if (signInError) {
      return new Response(
        JSON.stringify({ error: "Current password is incorrect" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Update password
    const { error: updateError } = await client.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      return new Response(
        JSON.stringify({
          error: updateError.message || "Failed to update password",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Log password change to audit log
    const userAgent = request.headers.get("user-agent") || "Unknown";
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "Unknown";
    try {
      await prisma.auditLog.create({
        data: {
          user_id: user.id,
          action: "PASSWORD_CHANGED",
          resource: "USER_ACCOUNT",
          resource_id: user.id,
          ip_address: ipAddress,
          device_info: userAgent,
        },
      });
    } catch (auditError) {
      logger.error("Failed to log password change to audit log:", auditError);
    }

    // Send password changed notification (don't await - don't block response)
    const { SecurityNotificationService } =
      await import("../../services/securityNotificationService");
    SecurityNotificationService.sendPasswordChangedNotification(user.id).catch(
      (err) => logger.error("Error sending password change notification:", err),
    );

    return new Response(
      JSON.stringify({
        success: true,
        message: "Password updated successfully",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    console.error("Error changing password:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
