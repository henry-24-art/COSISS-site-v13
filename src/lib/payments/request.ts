import "server-only";
import { NextResponse } from "next/server";
import { describeDevice } from "../auth/store";

/** Small helpers shared by the JSON API routes. */
export function clientOf(req: Request) {
  return { ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "127.0.0.1", device: describeDevice(req.headers.get("user-agent") ?? "") };
}

export function json(body: unknown, status = 200, extra?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

export function apiError(status: number, code: string, message: string, field?: string) {
  return json({ error: { code, message, ...(field ? { field } : {}) } }, status);
}
