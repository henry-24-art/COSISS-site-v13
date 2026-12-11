import { LogOut } from "lucide-react";
import { signOut } from "../../app/(auth)/actions";

export function SignOutButton({ className = "" }: { className?: string }) {
  return (
    <form action={signOut}>
      <button type="submit" className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold hover:bg-surface ${className}`}>
        <LogOut className="size-4" aria-hidden="true" /> Sign out
      </button>
    </form>
  );
}
