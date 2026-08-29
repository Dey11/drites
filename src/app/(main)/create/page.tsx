import { redirect } from "next/navigation";

import CreateForm from "@/components/create/post-form";
import { H2 } from "@/components/typography/h2";
import { getCurrentUser } from "@/lib/auth-session";

export default async function CreatePage() {
  if (!(await getCurrentUser())) {
    redirect("/sign-in");
  }

  return (
    <div className="mx-auto mb-10 min-h-dvh max-w-screen-lg p-3">
      <H2 className="py-5">Create a New Post</H2>

      <CreateForm />
    </div>
  );
}
