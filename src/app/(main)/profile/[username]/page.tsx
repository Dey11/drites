import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import Avatar from "@/components/avatar";
import ProfileTabSection from "@/components/profile/profile-tabs";
import { getCurrentUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

type ProfileProps = {
  params: Promise<{
    username: string;
  }>;
};

const getUserByUsername = cache((username: string) =>
  prisma.user.findUnique({
    where: {
      username,
    },
  })
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;

  const user = await getUserByUsername(username);

  if (!user) {
    return {
      title: "Profile Not Found",
      description: "The requested user profile could not be found.",
    };
  }

  return {
    title: `${user.name || username}'s Profile`,
    description: `Check out ${user.name || username}'s posts and activity on Drites.`,
    alternates: {
      canonical: `/profile/${username}`,
    },
    openGraph: {
      type: "profile",
      url: `/profile/${username}`,
      title: `${user.name || username}'s Profile | Drites.`,
      description: `Check out ${user.name || username}'s posts and activity on Drites.`,
    },
    twitter: {
      card: "summary",
      title: `${user.name || username}'s Profile | Drites.`,
      description: `Check out ${user.name || username}'s posts and activity on Drites.`,
    },
  };
}

export default async function ProfilePage({ params }: ProfileProps) {
  const { username } = await params;

  const user = await getUserByUsername(username);

  if (!user) {
    notFound();
  }

  const currentUser = await getCurrentUser();

  const [allPosts, bookmarkedPosts, likedPosts] = await Promise.all([
    prisma.post.findMany({
      where: {
        authorId: user.id,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.bookmark.findMany({
      where: {
        userId: user.id,
      },
      orderBy: { createdAt: "desc" },
      select: {
        post: {
          select: {
            id: true,
            description: true,
            title: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.postLike.findMany({
      where: {
        userId: user.id,
      },
      orderBy: { createdAt: "desc" },
      select: {
        post: {
          select: {
            id: true,
            description: true,
            title: true,
            createdAt: true,
          },
        },
      },
    }),
  ]);

  return (
    <div className="mx-auto min-h-dvh max-w-screen-lg p-3 pt-5">
      <div className="flex items-center gap-5">
        <Avatar name={username} className="size-16 md:size-20 md:text-3xl" />

        <div className="flex flex-col gap-1">
          <p className="text-2xl font-semibold tracking-tight">{user.name}</p>
          <p className="text-slate-700">@{user.username}</p>
        </div>
      </div>

      <ProfileTabSection
        posts={allPosts}
        bookmarks={bookmarkedPosts}
        likes={likedPosts}
        canDelete={currentUser?.id === user.id}
      />
    </div>
  );
}
