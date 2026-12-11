import postgres from "https://deno.land/x/postgresjs@v3.4.5/mod.js";

const db = postgres(Deno.env.get("SUPABASE_DB_URL") || "", {
  max: 1, prepare: false, idle_timeout: 5, connect_timeout: 10,
});
const headers = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, apikey, content-type",
  "cache-control": "no-store",
  "content-type": "application/json",
};

function reply(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const authorization = req.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) return reply({ error: "login_required" }, 401);

  try {
    const auth = await fetch(Deno.env.get("SUPABASE_URL") + "/auth/v1/user", {
      headers: { authorization, apikey: Deno.env.get("SUPABASE_ANON_KEY") || "" },
    });
    if (!auth.ok) return auth.status === 401 || auth.status === 403
      ? reply({ error: "login_required" }, 401)
      : reply({ error: "auth_unavailable" }, 503);
    const actor = await auth.json();
    if (!actor || typeof actor.id !== "string" || actor.role !== "authenticated") {
      return reply({ error: "login_required" }, 401);
    }

    const input = await req.json().catch(() => null);
    if (!input || input.p_key !== "rpg" || !input.p_data || typeof input.p_data !== "object" || Array.isArray(input.p_data)
      || !Number.isSafeInteger(input.p_expected_generation) || input.p_expected_generation < 0
      || !Number.isSafeInteger(input.p_expected_version) || input.p_expected_version < 0) {
      return reply({ error: "invalid_rpg_state" }, 400);
    }
    // Both the database role and the verified identity are local to this transaction.
    const ack = await db.begin(async (tx) => {
      await tx`set local role authenticated`;
      await tx`select set_config('request.jwt.claim.sub', ${actor.id}, true)`;
      const [row] = await tx`
        select restore_generation, state_version, updated_at
        from public.gamenfy_write_app_state('rpg', ${JSON.stringify(input.p_data)}::text::jsonb,
          ${input.p_expected_generation}::bigint, ${input.p_expected_version}::bigint)`;
      return row;
    });
    return reply(ack, 200);
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : "";
    if (code === "40001" || code === "23505") return reply({ code: "40001", error: "write_conflict" }, 409);
    return reply({ error: "sync_unavailable" }, 503);
  }
});
