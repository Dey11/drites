"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { requireCurrentUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

type PreviousStateType = {
  success: boolean;
  message: string;
};

const createCommentSchema = z.object({
  postId: z.cuid(),
  content: z.string().trim().min(1).max(5_000),
});

export async function createComment(
  previousState: PreviousStateType | null,
  formData: FormData
) {
  try {
    const parsedComment = createCommentSchema.safeParse({
      postId: formData.get("postId"),
      content: formData.get("comment"),
    });

    if (!parsedComment.success) {
      throw new Error(
        parsedComment.error.issues[0]?.message ?? "Invalid comment"
      );
    }

    const user = await requireCurrentUser();

    await prisma.comment.create({
      data: {
        postId: parsedComment.data.postId,
        content: parsedComment.data.content,
        userId: user.id,
      },
    });

    revalidatePath(`/posts/${parsedComment.data.postId}`);

    return {
      success: true,
      message: "Comment created successfully",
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
      message: "Error creating post",
    };
  }
}
