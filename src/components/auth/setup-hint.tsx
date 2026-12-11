import Link from "next/link";
import { connection } from "next/server";
import { needsSetup } from "../../lib/auth/setup";
import { syncFromRemote } from "../../lib/data/persist";

/** On a brand-new site with no admin yet, the sign-in page points to /setup. */
export async function SetupHint() {
  await connection();
  await syncFromRemote();
  if (!needsSetup()) return null;
  return (
    <p className="mt-5 border-l-[3px] border-accent bg-[#fffbf0] py-2.5 pl-3 text-sm">
      No admin account exists yet. <Link href="/setup" className="font-semibold text-primary hover:underline">Set up the first one</Link>
    </p>
  );
}
