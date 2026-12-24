/**
 * 인증된 사용자 영역 레이아웃.
 * 사이드바 + 상단 헤더 + main 영역.
 *
 * middleware.ts 의 서버 측 검증에 더해 클라이언트 사이드 <AuthGuard> 로 보호. 토큰 없거나 /auth/me 401 시 /login.
 */
import { AuthGuard } from "@/components/auth-guard";
import { Sidebar } from "@/components/layout/sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
