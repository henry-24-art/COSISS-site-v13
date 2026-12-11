import { LogoMark } from "../shared/logo-mark";
import { CharText } from "../motion/char-text";

/** Fly-in offsets for the auth screens' pieces (see .asm in globals.css). The same rhythm on every auth page. */
export const asm = (x: number, y: number, r: number, d: number) =>
  ({ "--x": `${x}px`, "--y": `${y}px`, "--r": `${r}deg`, "--d": `${d}s` }) as React.CSSProperties;

/** Logo and title shared by sign-in, sign-up and password reset, so the three pages read as one set. */
export function AuthHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="text-center">
      <div className="asm mx-auto w-fit" style={asm(0, -30, 0, 0)}>
        <LogoMark size={72} />
      </div>
      <CharText as="h1" text={title} className="display mt-4 text-5xl" delay={0.15} />
      {children && <div className="asm mt-3 text-muted-foreground" style={asm(-60, 10, -2, 0.16)}>{children}</div>}
    </div>
  );
}

/** The line under each auth form that links to the other auth pages. */
export function AuthSwitch({ children }: { children: React.ReactNode }) {
  return <p className="asm mt-7 border-t border-[#efe3bf] pt-5 text-center text-sm text-muted-foreground" style={asm(0, 40, 0, 0.44)}>{children}</p>;
}
