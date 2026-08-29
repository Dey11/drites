import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Bookmark, Heart } from "lucide-react";

import { H2 } from "@/components/typography/h2";
import { absoluteUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Latest Posts | Drites",
  description: "Explore the latest posts and articles on Drites platform",
  keywords: ["drites", "blog", "articles", "posts", "writing", "content"],
  openGraph: {
    title: "Latest Posts | Drites",
    description: "Explore the latest posts and articles on Drites platform",
    url: absoluteUrl("/posts"),
    siteName: "Drites",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Latest Posts | Drites",
    description: "Explore the latest posts and articles on Drites platform",
  },
};

const PostsPage = async () => {
  const allPosts = await prisma.post.findMany({
    orderBy: {
      createdAt: "desc",
    },
    omit: {
      content: true,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
        },
      },
      _count: {
        select: {
          likes: true,
        },
      },
    },
  });

  return (
    <div className="mx-auto min-h-dvh max-w-screen-lg px-3 pb-10">
      <H2 className="py-5">Latest Posts</H2>

      <Suspense
        fallback={<div className="h-dvh text-center">Loading posts...</div>}
      >
        {allPosts.map((post) => (
          <div key={post.id} className="mb-3">
            <PostCard
              id={post.id}
              title={post.title}
              description={post.description}
              likes={post._count.likes}
              author={post.author.username ?? "Writer"}
              createdAt={post.createdAt.toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            />
          </div>
        ))}
      </Suspense>
    </div>
  );
};

export default PostsPage;

type PostType = {
  id: string;
  title: string;
  description: string;
  likes: number;
  author: string;
  createdAt: string;
};

function PostCard({
  id,
  title,
  description,
  likes,
  author,
  createdAt,
}: PostType) {
  return (
    <Link href={`/posts/${id}`}>
      <div className="flex w-full flex-col gap-2 rounded-lg p-5 shadow-md">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-full bg-slate-300">
            {author.charAt(0).toUpperCase()}
          </div>
          <div className="text-sm">
            <p className="font-medium">{author}</p>
            <p className="text-xs">{createdAt}</p>
          </div>
        </div>

        <h3 className="line-clamp-1 text-lg font-bold">{title}</h3>

        <p className="line-clamp-2">
          {description.slice(0, 100) + (description.length > 100 ? "..." : "")}
        </p>

        <div className="flex items-center justify-between text-sm">
          <p className="flex items-center gap-1">
            <Heart className="size-4 cursor-pointer" />
            {likes}
          </p>

          <Bookmark className="size-4 cursor-pointer" />
        </div>
      </div>
    </Link>
  );
}
