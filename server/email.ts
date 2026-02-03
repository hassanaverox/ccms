import nodemailer from "nodemailer";
import type { Tenant } from "@shared/schema";

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromEmail: string;
  fromName: string;
}

export async function createTransporter(config: EmailConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.password,
    },
  });
}

export function getTenantEmailConfig(tenant: Tenant): EmailConfig | null {
  if (!tenant.smtpHost || !tenant.smtpUser || !tenant.smtpPassword || !tenant.smtpFromEmail) {
    return null;
  }
  return {
    host: tenant.smtpHost,
    port: tenant.smtpPort || 587,
    secure: tenant.smtpSecure ?? true,
    user: tenant.smtpUser,
    password: tenant.smtpPassword,
    fromEmail: tenant.smtpFromEmail,
    fromName: tenant.smtpFromName || tenant.name,
  };
}

export async function sendEmail(
  config: EmailConfig,
  to: string,
  subject: string,
  html: string,
  text?: string
): Promise<boolean> {
  try {
    const transporter = await createTransporter(config);
    await transporter.sendMail({
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to,
      subject,
      text: text || html.replace(/<[^>]*>/g, ""),
      html,
    });
    return true;
  } catch (error) {
    console.error("Email sending failed:", error);
    return false;
  }
}

export async function testSmtpConnection(config: EmailConfig): Promise<{ success: boolean; error?: string }> {
  try {
    const transporter = await createTransporter(config);
    await transporter.verify();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export function getRegistrationPendingEmail(fullName: string, orgName: string): { subject: string; html: string } {
  return {
    subject: `Registration Submitted - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Registration Submitted</h2>
        <p>Dear ${fullName},</p>
        <p>Your registration request has been submitted successfully and is pending admin approval.</p>
        <p>You will receive another email once your account has been reviewed.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}

export function getRegistrationApprovedEmail(fullName: string, username: string, orgName: string): { subject: string; html: string } {
  return {
    subject: `Account Approved - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Account Approved</h2>
        <p>Dear ${fullName},</p>
        <p>Congratulations! Your account has been approved. You can now log in to the system.</p>
        <p><strong>Username:</strong> ${username}</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}

export function getRegistrationRejectedEmail(fullName: string, reason: string, orgName: string): { subject: string; html: string } {
  return {
    subject: `Registration Update - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Registration Not Approved</h2>
        <p>Dear ${fullName},</p>
        <p>We regret to inform you that your registration request was not approved.</p>
        ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ""}
        <p>If you have any questions, please contact the administrator.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}

export function getPasswordResetEmail(fullName: string, resetLink: string, orgName: string): { subject: string; html: string } {
  return {
    subject: `Password Reset Request - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Password Reset Request</h2>
        <p>Dear ${fullName},</p>
        <p>We received a request to reset your password. Click the button below to create a new password:</p>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p>This link will expire in 1 hour for security reasons.</p>
        <p>If you did not request this password reset, please ignore this email.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}

export function getNewUserNotificationEmail(adminName: string, newUserName: string, newUserEmail: string, orgName: string): { subject: string; html: string } {
  return {
    subject: `New User Registration Pending - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">New User Registration</h2>
        <p>Dear ${adminName},</p>
        <p>A new user has registered and is awaiting your approval:</p>
        <ul>
          <li><strong>Name:</strong> ${newUserName}</li>
          <li><strong>Email:</strong> ${newUserEmail || "Not provided"}</li>
        </ul>
        <p>Please log in to the system to review and approve this registration.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}

export function getUserCreatedEmail(fullName: string, username: string, password: string, orgName: string): { subject: string; html: string } {
  return {
    subject: `Your Account Has Been Created - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Welcome to ${orgName}</h2>
        <p>Dear ${fullName},</p>
        <p>An account has been created for you in the ${orgName} Legal Case Management System.</p>
        <p>Your account is pending admin approval. Once approved, you can log in using the following credentials:</p>
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Username:</strong> ${username}</p>
          <p style="margin: 4px 0;"><strong>Password:</strong> ${password}</p>
        </div>
        <p style="color: #dc2626;"><strong>Important:</strong> Please change your password after your first login for security purposes.</p>
        <p>You will receive another email once your account has been approved.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}

export function getSignatoryNotificationEmail(
  signatoryName: string, 
  draftTitle: string, 
  inviterName: string, 
  orgName: string,
  loginUrl?: string
): { subject: string; html: string } {
  return {
    subject: `Signature Required: ${draftTitle} - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Signature Required</h2>
        <p>Dear ${signatoryName},</p>
        <p>You have been requested to sign a document:</p>
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Document:</strong> ${draftTitle}</p>
          <p style="margin: 4px 0;"><strong>Requested by:</strong> ${inviterName}</p>
        </div>
        <p>Please log in to the system to review and sign this document.</p>
        ${loginUrl ? `
        <p style="text-align: center; margin: 30px 0;">
          <a href="${loginUrl}" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
            Sign Document
          </a>
        </p>
        ` : ''}
        <p style="color: #6b7280; font-size: 0.875rem;">This is an automated notification from ${orgName} Legal Case Management System.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}

export function getExternalSignatoryEmail(
  signatoryName: string, 
  draftTitle: string, 
  inviterName: string, 
  orgName: string,
  signatureUrl: string
): { subject: string; html: string } {
  return {
    subject: `Signature Required: ${draftTitle} - ${orgName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Signature Required</h2>
        <p>Dear ${signatoryName},</p>
        <p>You have been requested to sign a document from ${orgName}:</p>
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Document:</strong> ${draftTitle}</p>
          <p style="margin: 4px 0;"><strong>Requested by:</strong> ${inviterName}</p>
        </div>
        <p>Click the button below to review and sign this document:</p>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${signatureUrl}" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
            Sign Document
          </a>
        </p>
        <p style="color: #6b7280; font-size: 0.875rem;">This link is valid for 7 days. If you did not expect this email, please ignore it.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${orgName} - Legal Case Management System</strong></p>
      </div>
    `,
  };
}
