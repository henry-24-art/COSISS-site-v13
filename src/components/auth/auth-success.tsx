import { ShieldCheck } from "lucide-react";

/** The "done" overlay shown on an auth card just before the wave takes the person onwards. */
export function AuthSuccess({ title, message }: { title: string; message: string }) {
  return (
    <div role="status" className="signin-success absolute inset-0 z-10 grid place-items-center rounded-2xl bg-background/95 text-center">
      <div>
        <div className="signin-check mx-auto grid size-20 place-items-center rounded-full bg-emerald-50 text-emerald-600"><ShieldCheck className="size-10" aria-hidden="true" /></div>
        <p className="display mt-5 text-3xl">{title}</p>
        <p className="mt-1 text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
