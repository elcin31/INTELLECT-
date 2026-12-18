const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
const endpoint = supabase ? new URL(supabase).origin : "";
if (endpoint && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(endpoint))
  throw new Error("Use an HTTPS Supabase project URL");
export default {
  env: {
    KNOWLEDGE_ENABLED: ["google", "fred", "semantic"]
      .filter((_, i) =>
        Boolean(
          process.env[
            [
              "GOOGLE_BOOKS_API_KEY",
              "FRED_API_KEY",
              "SEMANTIC_SCHOLAR_API_KEY",
            ][i]
          ]?.trim(),
        ),
      )
      .join(","),
  },
  devIndicators: false,
  poweredByHeader: false,
  experimental: { cpus: 2 },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://images.metmuseum.org https://www.artic.edu https://images-assets.nasa.gov https://upload.wikimedia.org https://covers.openlibrary.org; font-src 'self'; connect-src 'self' " +
              endpoint +
              " https://openlibrary.org https://api.crossref.org https://ru.wikipedia.org https://en.wikipedia.org; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' " +
              (process.env.NODE_ENV === "production" ? "" : "'unsafe-eval'"),
          },
        ],
      },
    ];
  },
};
