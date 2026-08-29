"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { requireCurrentUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

type PreviousStateType = {
  success: boolean;
  message: string;
};

const createPostSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(320),
  content: z.string().trim().min(1).max(100_000),
});

export async function deletePost(id: string) {
  try {
    const postId = z.cuid().parse(id);
    const user = await requireCurrentUser();

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: {
        id: true,
        authorId: true,
        author: {
          select: {
            username: true,
          },
        },
      },
    });

    if (!post) {
      throw new Error("Post not found");
    }

    if (post.authorId !== user.id) {
      throw new Error("You are not authorized to delete this post");
    }

    await prisma.post.delete({
      where: { id },
    });

    revalidatePath("/posts");
    if (post.author.username) {
      revalidatePath(`/profile/${post.author.username}`);
    }
    return {
      success: true,
      message: "Post deleted successfully",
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
      message: "Error deleting post",
    };
  }
}

export async function createPost(
  previousState: PreviousStateType | null,
  formData: FormData
) {
  try {
    const parsedPost = createPostSchema.safeParse({
      title: formData.get("title"),
      content: formData.get("content"),
      description: formData.get("description"),
    });

    if (!parsedPost.success) {
      throw new Error(parsedPost.error.issues[0]?.message ?? "Invalid post");
    }

    const user = await requireCurrentUser();

    const newPost = await prisma.post.create({
      data: {
        ...parsedPost.data,
        authorId: user.id,
      },
    });

    revalidatePath("/posts");

    return {
      success: true,
      message: newPost.id,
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
