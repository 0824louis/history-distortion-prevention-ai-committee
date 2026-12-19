/** @type {import('next').NextConfig} */
const nextConfig = {
  // 서버리스 함수가 data/*.csv를 런타임에 읽으므로 번들에 포함시킨다.
  outputFileTracingIncludes: {
    "/api/chat": ["./data/source_chunks.csv"],
    "/api/source": ["./data/source_chunks.csv"],
  },
};

export default nextConfig;
