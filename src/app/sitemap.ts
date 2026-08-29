import { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";

type SitemapEntry = {
  url: string;
  lastModified?: Date | string;
  changeFrequency?:
    "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
};

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: SitemapEntry[] = [
    {
      url: absoluteUrl("/"),
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: absoluteUrl("/about"),
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/contact-us"),
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/posts"),
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  let postEntries: SitemapEntry[] = [];
  try {
    const posts = await prisma.post.findMany({
      select: {
        id: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    postEntries = posts.map((post) => ({
      url: absoluteUrl(`/posts/${post.id}`),
      lastModified: post.updatedAt,
      changeFrequency: "daily",
      priority: 0.8,
    }));
  } catch (error) {
    console.error("Error fetching posts for sitemap:", error);
  }

  let userEntries: SitemapEntry[] = [];
  try {
    const users = await prisma.user.findMany({
      select: {
        username: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    userEntries = users.flatMap((user) =>
      user.username
        ? [
            {
              url: absoluteUrl(`/profile/${user.username}`),
              lastModified: user.updatedAt,
              changeFrequency: "daily" as const,
              priority: 0.6,
            },
          ]
        : []
    );
  } catch (error) {
    console.error("Error fetching users for sitemap:", error);
  }

  return [...staticPages, ...postEntries, ...userEntries];
}
