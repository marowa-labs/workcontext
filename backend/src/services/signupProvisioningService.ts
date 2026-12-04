import { getSupabaseAdminClient } from "../lib/supabase/client";
import { prisma } from "../lib/prisma";
import logger from "../monitoring/logger";

type ClaimedSignupProvisioningJob = {
  id: string;
  auth_user_id: string;
  attempt_count: number;
};

type AuthUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

const BATCH_SIZE = 10;
const POLL_INTERVAL_MS = 5000;
const LEASE_TIMEOUT_MINUTES = 5;
const MAX_ATTEMPTS = 10;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;
const COMPLETED_RETENTION_DAYS = 30;
const RETENTION_CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

function metadataString(metadata: Record<string, unknown>, key: string): string | null {
  const value = metadata[key];
  return typeof value === "string" ? value : null;
}

export class SignupProvisioningService {
  private static timer: NodeJS.Timeout | undefined;
  private static processing = false;
  private static lastRetentionCleanup = 0;

  static async enqueue(authUserId: string): Promise<void> {
    await prisma.signupProvisioningJob.create({
      data: { auth_user_id: authUserId },
    });
  }

  static ensureUserRecord(authUser: AuthUser) {
    if (!authUser.id || !authUser.email) {
      throw new Error("Cannot provision signup without an auth user ID and email");
    }

    const metadata = authUser.user_metadata || {};

    return prisma.user.upsert({
      where: { id: authUser.id },
      update: {},
      create: {
        id: authUser.id,
        email: authUser.email,
        full_name: metadataString(metadata, "full_name"),
        phone_number: metadataString(metadata, "phone_number"),
        otp_method: metadataString(metadata, "otp_method"),
        user_type: metadataString(metadata, "user_type"),
        field_of_study: metadataString(metadata, "field_of_study"),
        selected_plan: metadataString(metadata, "selected_plan"),
        user_role: metadataString(metadata, "user_role"),
        heard_about_platform: metadataString(metadata, "heard_about_platform"),
        user_goal: metadataString(metadata, "user_goal"),
        main_job: metadataString(metadata, "main_job"),
        survey_completed: metadata.survey_completed === true,
      },
    });
  }

  static start(): void {
    if (this.timer) return;

    this.timer = setInterval(() => {
      void this.processBatch();
    }, POLL_INTERVAL_MS);
    this.timer.unref();
    void this.processBatch();
  }

  private static async processBatch(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    try {
      const jobs = await prisma.$queryRaw<ClaimedSignupProvisioningJob[]>`
        WITH claimable AS (
          SELECT id
          FROM public.signup_provisioning_jobs
          WHERE (status = 'pending' AND available_at <= NOW())
             OR (status = 'processing' AND claimed_at < NOW() - (${LEASE_TIMEOUT_MINUTES} * INTERVAL '1 minute'))
          ORDER BY created_at
          LIMIT ${BATCH_SIZE}
          FOR UPDATE SKIP LOCKED
        )
        UPDATE public.signup_provisioning_jobs AS job
        SET status = 'processing',
            attempt_count = job.attempt_count + 1,
            claimed_at = NOW(),
            updated_at = NOW()
        FROM claimable
        WHERE job.id = claimable.id
        RETURNING job.id, job.auth_user_id, job.attempt_count
      `;

      for (const job of jobs) {
        await this.processJob(job);
      }

      if (Date.now() - this.lastRetentionCleanup >= RETENTION_CLEANUP_INTERVAL_MS) {
        const retentionCutoff = new Date();
        retentionCutoff.setDate(retentionCutoff.getDate() - COMPLETED_RETENTION_DAYS);
        await prisma.signupProvisioningJob.deleteMany({
          where: {
            status: "completed",
            completed_at: { lt: retentionCutoff },
          },
        });
        this.lastRetentionCleanup = Date.now();
      }
    } catch (error) {
      logger.error("Signup provisioning batch failed", {
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      this.processing = false;
    }
  }

  private static async processJob(job: ClaimedSignupProvisioningJob): Promise<void> {
    try {
      const adminClient = await getSupabaseAdminClient();
      if (!adminClient) {
        throw new Error("Supabase admin client is not configured");
      }

      const { data, error } = await adminClient.auth.admin.getUserById(job.auth_user_id);
      if (error) throw error;
      if (!data.user) throw new Error("Supabase returned no user for signup provisioning");

      await this.ensureUserRecord(data.user);
      await prisma.signupProvisioningJob.update({
        where: { id: job.id },
        data: {
          status: "completed",
          completed_at: new Date(),
          claimed_at: null,
          last_error: null,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const failedPermanently = job.attempt_count >= MAX_ATTEMPTS;
      const delay = Math.min(
        1000 * 2 ** Math.max(0, job.attempt_count - 1),
        MAX_RETRY_DELAY_MS,
      );

      await prisma.signupProvisioningJob.update({
        where: { id: job.id },
        data: {
          status: failedPermanently ? "failed" : "pending",
          available_at: new Date(Date.now() + delay),
          claimed_at: null,
          last_error: message.slice(0, 4000),
        },
      });

      const logContext = {
        jobId: job.id,
        authUserId: job.auth_user_id,
        attempt: job.attempt_count,
        willRetry: !failedPermanently,
        error: message,
      };
      if (failedPermanently) {
        logger.error("Signup user provisioning failed", logContext);
      } else {
        logger.warn("Signup user provisioning failed; retry scheduled", logContext);
      }
    }
  }
}
