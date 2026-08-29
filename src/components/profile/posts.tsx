import Post from "./post-card";

type ProfilePostSectionProps = {
  canDelete: boolean;
  posts: {
    id: string;
    title: string;
    description: string;
    createdAt: Date;
  }[];
  activeTab: "Posts" | "Likes" | "Bookmarks";
};

export default function ProfilePostSection({
  canDelete,
  posts,
  activeTab,
}: ProfilePostSectionProps) {
  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <Post
          key={post.id}
          {...post}
          activeTab={activeTab}
          canDelete={canDelete}
        />
      ))}
    </div>
  );
}
