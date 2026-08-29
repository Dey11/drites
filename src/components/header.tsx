import Link from "next/link";

import { getCurrentUser } from "@/lib/auth-session";

import SignOutButton from "./auth/sign-out-button";
import { H3 } from "./typography/h3";
import { Button } from "./ui/button";

const Header = async () => {
  const user = await getCurrentUser();

  return (
    <header className="flex border-b border-slate-400 p-3">
      <div className="mx-auto flex w-full max-w-screen-lg items-center justify-between">
        <Link href="/">
          <H3>Drites.</H3>
        </Link>
        {user ? (
          <div className="flex items-center gap-x-2">
            {user.username ? (
              <Button asChild className="px-3 text-sm font-medium">
                <Link href={`/profile/${user.username}`}>Profile</Link>
              </Button>
            ) : null}
            <Button asChild className="px-3 text-sm font-medium">
              <Link href="/create">Create Post</Link>
            </Button>
            <SignOutButton />
          </div>
        ) : (
          <Button asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
        )}
      </div>
    </header>
  );
};

export default Header;
