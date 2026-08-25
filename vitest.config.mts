import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // Real env vars are never loaded for tests — lib/supabaseAdmin.ts and
    // friends must only ever be reached through mocks (see
    // test/mocks/supabaseAdmin.ts), never the live project. Setting dummy
    // values here means a test that forgets to mock a module fails loudly
    // (obviously-fake URL/key) instead of silently trying to hit
    // production, which a missing env var would do — supabaseAdmin.ts
    // would throw "Missing NEXT_PUBLIC_SUPABASE_URL" instead, but better to
    // not rely on that as the safety net.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "https://test.invalid",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
      TOKEN_ENCRYPTION_KEY: "0".repeat(64),
      // lib/googleCalendar.ts constructs a real googleapis JWT client at
      // module load time and throws if these are missing — dummy values
      // let any test file import it (or import a route that imports it)
      // without crashing. The JWT constructor doesn't validate key format
      // until actually used for signing, which no test here does; routes
      // that touch `calendar.events.*` mock @/lib/googleCalendar entirely.
      GOOGLE_CLIENT_EMAIL: "test@example.iam.gserviceaccount.com",
      GOOGLE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\ntest\n-----END PRIVATE KEY-----\n",
    },
  },
});
