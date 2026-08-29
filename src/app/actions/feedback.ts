"use server";

import { z } from "zod";

import { prisma } from "@/lib/prisma";

const feedbackSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().max(320),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(10_000),
});

export async function createFeedback(form: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  try {
    const parsedFeedback = feedbackSchema.safeParse(form);

    if (!parsedFeedback.success) {
      throw new Error(
        parsedFeedback.error.issues[0]?.message ?? "Invalid feedback"
      );
    }

    await prisma.feedback.create({
      data: parsedFeedback.data,
    });

    return {
      success: true,
      message: "Feedback created successfully",
    };
  } catch (err) {
    console.error(err);
    if (err instanceof Error) {
      return {
        success: false,
        message: err.message,
      };
    }
    return {
      success: false,
      message: "Error creating feedback",
    };
  }
}
