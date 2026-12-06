export interface ServerEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
  serviceRoleKey: string;
  vaultEncryptionKey: string;
  appOrigin: string;
}

let cachedLocalEnv: Record<string, string> | null = null;

async function loadDotEnvLocal(): Promise<Record<string, string>> {
  if (cachedLocalEnv) return cachedLocalEnv;
  const parsed: Record<string, string> = {};
  try {
    const [{ readFileSync }, { resolve }] = await Promise.all([
      import("node:fs"),
      import("node:path"),
    ]);
    for (const filename of [".env.local", ".env"]) {
      try {
        const text = readFileSync(resolve(process.cwd(), filename), "utf8");
        for (const line of text.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith("#")) continue;
          const eq = trimmed.indexOf("=");
          if (eq === -1) continue;
          const key = trimmed.slice(0, eq).trim();
          let value = trimmed.slice(eq + 1).trim();
          if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
          ) {
            value = value.slice(1, -1);
          }
          if (!(key in parsed)) parsed[key] = value;
        }
      } catch {
        /* ignore missing file */
      }
    }
  } catch {
    /* non-Node runtime relies on process.env */
  }
  cachedLocalEnv = parsed;
  return parsed;
}

async function readVar(name: string, fallback = ""): Promise<string> {
  const fromProcess = typeof process !== "undefined" ? process.env[name] : undefined;
  if (fromProcess && fromProcess.trim()) return fromProcess.trim();
  const local = await loadDotEnvLocal();
  const fromFile = local[name];
  if (fromFile && fromFile.trim()) return fromFile.trim();
  return fallback;
}

export async function getServerEnv(): Promise<ServerEnv> {
  const supabaseUrl = (await readVar("SUPABASE_URL")) || (await readVar("VITE_SUPABASE_URL"));
  const supabaseAnonKey =
    (await readVar("SUPABASE_ANON_KEY")) || (await readVar("VITE_SUPABASE_ANON_KEY"));
  const serviceRoleKey = await readVar("SUPABASE_SERVICE_ROLE_KEY");
  const vaultEncryptionKey = await readVar("VAULT_ENCRYPTION_KEY");
  const explicitOrigin = await readVar("APP_ORIGIN");
  const vercelHost =
    (await readVar("VERCEL_PROJECT_PRODUCTION_URL")) || (await readVar("VERCEL_URL"));
  const appOrigin = (explicitOrigin || (vercelHost ? `https://${vercelHost}` : "")).replace(
    /\/+$/,
    "",
  );

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    throw new Error(
      "Server Supabase configuration is incomplete. Verify SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return {
    supabaseUrl,
    supabaseAnonKey,
    serviceRoleKey,
    vaultEncryptionKey,
    appOrigin,
  };
}
