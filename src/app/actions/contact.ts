"use server";

import { Resend } from "resend";

import { cleanBrief, notification, validId } from "@/lib/leads/brief.mjs";
import { reviewBackend } from "@/lib/leads/backend";
const CONTACT_EMAIL = process.env.CONTACT_EMAIL ?? "diegoscarpati13@gmail.com";

export interface ContactFormData {
  name: string;
  email: string;
  company?: string;
  service: string;
  budget: string;
  message: string;
  honeypot?: string; // spam trap
}

export async function submitContactForm(
  data: ContactFormData,
  id: string = crypto.randomUUID()
): Promise<{ success: boolean; error?: string }> {
  if (data?.honeypot) return { success: true };
  const brief = cleanBrief(data);
  if (!brief || !validId(id))
    return {
      success: false,
      error:
        "Please check your contact details and project description (10–5000 characters).",
    };
  try {
    if (process.env.LEAD_REVIEW_URL) {
      const result = await reviewBackend(false, {
        method: "POST",
        body: JSON.stringify({ id, data: brief }),
      });
      if (!result.ok) throw new Error("Queue unavailable");
    } else {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const result = await resend.emails.send(
        { ...notification(brief, CONTACT_EMAIL), replyTo: brief.email },
        { idempotencyKey: `brief/${id}` }
      );
      if (result.error) throw new Error("Notification unavailable");
    }
    return { success: true };
  } catch {
    console.error("Contact submission not confirmed", id);
    return {
      success: false,
      error: "Could not confirm your submission. Please try again.",
    };
  }
}
