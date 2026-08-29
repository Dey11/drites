"use client";

import Link from "next/link";

import { Trash } from "lucide-react";

import { deletePost } from "@/app/actions/posts";

import { H3 } from "../typography/h3";

type PostProps = {
  canDelete: boolean;
  id: string;
  title: string;
  description: string;
  createdAt: Date;
  activeTab: "Posts" | "Likes" | "Bookmarks";
};

export default function Post({
  canDelete,
  id,
  title,
  description,
  createdAt,
  activeTab,
}: PostProps) {
  const date = createdAt.toDateString();

  const handlePostDelete = async () => {
    try {
      await deletePost(id);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="relative">
      <Link
        href={`/posts/${id}`}
        className="bg-brand-section flex flex-col justify-between gap-4 rounded-lg p-4"
      >
        <H3 className="line-clamp-1">{title}</H3>
        <p className="line-clamp-2 text-slate-700">
          {description.length > 100
            ? `${description.slice(0, 100)}...`
            : description}
        </p>
        <span className="text-xs font-medium text-slate-600">{date}</span>
      </Link>

      {activeTab === "Posts" && canDelete && (
        <button
          type="button"
          className="absolute top-2 right-2 z-10"
          onClick={handlePostDelete}
          aria-label={`Delete ${title}`}
        >
          <Trash className="size-5 fill-red-400 transition-[width,height] hover:size-6" />
        </button>
      )}
    </div>
  );
}
