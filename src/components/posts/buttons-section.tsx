import { MessageCircle } from "lucide-react";

import { absoluteUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";

import Comments from "../comments/comments";
import BookmarkButton from "../interactions/bookmark";
import LikeButton from "../interactions/like";
import ShareButton from "../share-btn";

type BottomSectionProps = {
  slug: string;
  userId: string | null;
  likes: number;
};

export default async function ButtonsSection({
  slug,
  userId,
  likes,
}: BottomSectionProps) {
  let userHasLiked = false;
  let userHasBookmarked = false;

  if (userId) {
    const [postLiked, postBookmarked] = await Promise.all([
      prisma.postLike.findUnique({
        where: {
          userId_postId: {
            postId: slug,
            userId,
          },
        },
      }),
      prisma.bookmark.findUnique({
        where: {
          userId_postId: {
            postId: slug,
            userId,
          },
        },
      }),
    ]);

    userHasLiked = postLiked ? true : false;
    userHasBookmarked = postBookmarked ? true : false;
  }

  const comments = await prisma.comment.findMany({
    where: {
      postId: slug,
    },
    select: {
      user: true,
      content: true,
      id: true,
      createdAt: true,
      userId: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
  const commentsArr = comments.map((comment) => {
    return {
      id: comment.id,
      content: comment.content,
      user: comment.user.username ?? comment.user.name ?? "Writer",
      img: "Placeholder", // Placeholder for user image
      userId: comment.userId,
      createdAt: comment.createdAt.toISOString(),
    };
  });
  return (
    <>
      <div className="flex justify-between px-2">
        <div className="flex items-center gap-10">
          <LikeButton
            isLiked={userHasLiked}
            likes={likes}
            disabled={userId ? false : true}
            postId={slug}
          />

          <div className="flex items-center gap-2">
            <MessageCircle className="size-4" />
            <span className="text-sm">{commentsArr.length} Comments</span>
          </div>
        </div>

        <div className="flex items-center gap-10">
          <div className="flex items-center gap-3">
            <BookmarkButton
              isBookmarked={userHasBookmarked}
              disabled={userId ? false : true}
              postId={slug}
            />
          </div>

          <div className="flex items-center gap-3">
            <ShareButton url={absoluteUrl(`/posts/${slug}`)} />
          </div>
        </div>
      </div>

      <Comments
        comments={commentsArr}
        postId={slug}
        isLoggedIn={userId ? true : false}
      />
    </>
  );
}
