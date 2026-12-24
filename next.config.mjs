const isDev = process.env.NODE_ENV === "development";

// Next 는 인라인 부트스트랩 스크립트를 사용(nonce 미적용) → script 'unsafe-inline' 필요. eval 은 dev HMR 전용.
// 진행 스트림 WS 는 worker 를 직접 연결하며 주소가 배포마다 다르므로 ws:/wss: 스킴 단위로 허용.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' ws: wss:",
  // Gradio playground iframe 허용
  "frame-src 'self' http://localhost:7860 https://*.gradio.app",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Docker 배포 — node_modules 자동 추적 + 최소 런타임 산출물
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
