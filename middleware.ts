/**
 * Next.js 미들웨어 — 인증 필요 영역 보호.
 *
 * (app)/* 와 (admin)/* 그룹 접근 시 로그인 쿠키(worker JWT)를 worker `/auth/me` 로 검증.
 * 미인증 → /login 리다이렉트. ADMIN role 확인은 <AuthGuard requireAdmin> 과 worker API 가 담당.
 *
 * 쿠키는 lib/api.ts 의 tokenStore 가 localStorage 토큰과 함께 설정/삭제한다.
 */
import { NextResponse, type NextRequest } from "next/server";

import { TOKEN_COOKIE } from "@/lib/auth-cookie";

const PROTECTED_PREFIXES = ["/dashboard", "/jobs", "/settings", "/admin"];

// 개발 전용 우회 — production 빌드에서는 값과 무관하게 무시.
const AUTH_DISABLED =
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_AUTH_DISABLED === "true";

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function redirectToLogin(req: NextRequest): NextResponse {
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
  const res = NextResponse.redirect(url);
  res.cookies.delete(TOKEN_COOKIE);
  return res;
}

export async function middleware(req: NextRequest) {
  if (AUTH_DISABLED || !isProtected(req.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const token = req.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) return redirectToLogin(req);

  const workerUrl = process.env.WFP_WORKER_URL || "http://localhost:8000";
  let status: number;
  try {
    const res = await fetch(`${workerUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    status = res.status;
  } catch {
    status = 502;
  }

  if (status === 200) return NextResponse.next();
  if (status === 401 || status === 403) return redirectToLogin(req);
  // worker 장애 — 세션을 지우지 않고 재시도 안내
  return new NextResponse("인증 서버(worker)에 연결할 수 없습니다. 잠시 후 다시 시도하세요.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
