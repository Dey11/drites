"use server";

import { z } from "zod";

import { requireCurrentUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

const likeSchema = z.object({
  postId: z.cuid(),
  liked: z.boolean(),
});

const bookmarkSchema = z.object({
  postId: z.cuid(),
  bookmarked: z.boolean(),
});

type HandleLikeProps = z.infer<typeof likeSchema>;
type HandleBookmarkProps = z.infer<typeof bookmarkSchema>;

export async function handleLike(input: HandleLikeProps): Promise<{
  success: boolean;
  count: number;
}> {
  const parsedInteraction = likeSchema.safeParse(input);
  if (!parsedInteraction.success) {
    return { success: false, count: 0 };
  }

  const { postId, liked } = parsedInteraction.data;
  let success = false;
  try {
    const user = await requireCurrentUser();

    if (liked) {
      await prisma.postLike.upsert({
        where: {
          userId_postId: {
            postId,
            userId: user.id,
          },
        },
        update: {},
        create: {
          postId,
          userId: user.id,
        },
      });
    } else {
      await prisma.postLike.deleteMany({
        where: {
          postId,
          userId: user.id,
        },
      });
    }
    success = true;
  } catch (err) {
    console.log(err);
  } finally {
    const likeCount = await prisma.postLike.count({
      where: {
        postId,
      },
    });
    return { success, count: likeCount ? likeCount : 0 };
  }
}

export async function handleBookmark(
  input: HandleBookmarkProps
): Promise<boolean> {
  const parsedInteraction = bookmarkSchema.safeParse(input);
  if (!parsedInteraction.success) {
    return false;
  }

  const { postId, bookmarked } = parsedInteraction.data;
  try {
    const user = await requireCurrentUser();

    if (bookmarked) {
      await prisma.bookmark.upsert({
        where: {
          userId_postId: {
            postId,
            userId: user.id,
          },
        },
        update: {},
        create: {
          postId,
          userId: user.id,
        },
      });
    } else {
      await prisma.bookmark.deleteMany({
        where: {
          postId,
          userId: user.id,
        },
      });
    }

    return true;
  } catch (err) {
    console.log(err);
    return false;
  }
}
