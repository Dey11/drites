"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@clerk/nextjs/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

type PreviousStateType = {
  success: boolean;
  message: string;
};

const createCommentSchema = z.object({
  postId: z.string().min(1),
  content: z.string().trim().min(1).max(5_000),
});

export async function createComment(
  previousState: PreviousStateType | null,
  formData: FormData
) {
  try {
    const session = await auth();
    if (!session.userId) {
      throw new Error("User not authenticated");
    }

    const parsedComment = createCommentSchema.safeParse({
      postId: formData.get("postId"),
      content: formData.get("comment"),
    });

    if (!parsedComment.success) {
      throw new Error(
        parsedComment.error.issues[0]?.message ?? "Invalid comment"
      );
    }

    await prisma.comment.create({
      data: {
        postId: parsedComment.data.postId,
        content: parsedComment.data.content,
        userId: session.userId,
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
