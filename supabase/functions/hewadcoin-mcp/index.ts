import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createMcpHandler, McpServer } from "npm:@modelcontextprotocol/server@2.0.0";
import { pipeline } from "npm:@supabase/middleware@1.0.0";
import {
  withOAuthProtectedResource,
  withSupabase,
} from "npm:@supabase/server@1.0.0";
import { z } from "npm:zod@4.3.6";

type SupabaseClient = {
  auth: {
    getUser: () => Promise<{
      data: { user: { id: string; email?: string | null } | null };
      error: unknown;
    }>;
  };
  from: (table: string) => any;
};

function result(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

function fail(message: string): never {
  throw new Error(message);
}

Deno.serve(
  pipeline(
    [
      // OAuth discovery must run before the authentication gate.
      withOAuthProtectedResource(),
      // Every MCP call receives a user-scoped client; RLS remains active.
      withSupabase({ auth: "user" }),
    ],
    async (_req, { supabase }) => {
      const db = supabase as SupabaseClient;
      const { data: authData, error: authError } = await db.auth.getUser();
      const user = authData?.user;
      if (authError || !user) {
        return Response.json({ error: "Authentication required." }, { status: 401 });
      }

      // A new server is created for each stateless Edge Function request.
      const handler = createMcpHandler(() => {
        const server = new McpServer({
          name: "hewadcoin-account",
          version: "1.0.0",
        });

        server.registerTool(
          "get_my_profile",
          {
            title: "Get my HEWAD COIN profile",
            description:
              "Read only the currently authenticated member's basic HEWAD COIN profile. Never returns another member's data or identity documents.",
            inputSchema: z.object({}),
            annotations: {
              readOnlyHint: true,
              destructiveHint: false,
              idempotentHint: true,
              openWorldHint: false,
            },
          },
          async () => {
            const { data, error } = await db
              .from("profiles")
              .select(
                "first_name,last_name,username,referral_code,country,account_status,kyc_status,created_at,avatar_url",
              )
              .eq("id", user.id)
              .maybeSingle();

            if (error) fail("Could not read your profile.");
            if (!data) return result({ found: false });

            return result({
              email: user.email ?? null,
              profile: data,
            });
          },
        );

        server.registerTool(
          "get_my_wallet_summary",
          {
            title: "Get my wallet summary",
            description:
              "Read-only summary of the authenticated member's own HDC, USD, and AFN wallet balances, reserved amounts, and staked amounts. Cannot change any balance or initiate a financial operation.",
            inputSchema: z.object({}),
            annotations: {
              readOnlyHint: true,
              destructiveHint: false,
              idempotentHint: true,
              openWorldHint: false,
            },
          },
          async () => {
            const { data, error } = await db
              .from("wallets")
              .select(
                "balance_hwc,balance_usd,balance_afn,reserved_hwc,reserved_usd,reserved_afn,staked_hwc,staked_usd,staked_afn,updated_at",
              )
              .eq("user_id", user.id)
              .maybeSingle();

            if (error) fail("Could not read your wallet summary.");
            return result(data ?? { found: false });
          },
        );

        server.registerTool(
          "list_my_recent_transactions",
          {
            title: "List my recent transactions",
            description:
              "List recent transaction summaries belonging only to the authenticated member. This tool is read-only and does not approve, cancel, send, deposit, or withdraw funds.",
            inputSchema: {
              limit: z.number().int().min(1).max(20).default(10),
            },
            annotations: {
              readOnlyHint: true,
              destructiveHint: false,
              idempotentHint: true,
              openWorldHint: false,
            },
          },
          async ({ limit }) => {
            const { data, error } = await db
              .from("wallet_transactions")
              .select("asset,amount,transaction_type,status,created_at")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
              .limit(limit);

            if (error) fail("Could not read your recent transactions.");
            return result({ transactions: data ?? [], count: data?.length ?? 0 });
          },
        );

        server.registerTool(
          "list_my_staking_positions",
          {
            title: "List my staking positions",
            description:
              "List the authenticated member's own non-deleted staking positions. Shows recorded principal, plan, asset, status, and dates only; it does not calculate or promise returns.",
            inputSchema: {
              limit: z.number().int().min(1).max(20).default(10),
            },
            annotations: {
              readOnlyHint: true,
              destructiveHint: false,
              idempotentHint: true,
              openWorldHint: false,
            },
          },
          async ({ limit }) => {
            const { data, error } = await db
              .from("staking_positions")
              .select("plan_name,asset,principal,duration_days,status,started_at,matures_at")
              .eq("user_id", user.id)
              .is("deleted_at", null)
              .order("started_at", { ascending: false })
              .limit(limit);

            if (error) fail("Could not read your staking positions.");
            return result({ positions: data ?? [], count: data?.length ?? 0 });
          },
        );

        server.registerTool(
          "get_my_kyc_status",
          {
            title: "Get my KYC status",
            description:
              "Read only the authenticated member's latest KYC application status and dates. Never returns national ID numbers, date of birth, document paths, selfies, or uploaded files.",
            inputSchema: z.object({}),
            annotations: {
              readOnlyHint: true,
              destructiveHint: false,
              idempotentHint: true,
              openWorldHint: false,
            },
          },
          async () => {
            const { data, error } = await db
              .from("kyc_applications")
              .select("status,document_type,created_at,reviewed_at")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();

            if (error) fail("Could not read your KYC status.");
            return result(data ?? { status: "not_submitted" });
          },
        );

        return server;
      });

      return handler.fetch(_req);
    },
  ),
);
