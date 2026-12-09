import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

const checks = [
  [
    "calculator requires an authenticated account",
    read("src/app/calculadora/page.tsx").includes("configured && !user"),
  ],
  [
    "calculator validates subscription expiry",
    read("src/app/calculadora/page.tsx").includes("hasSubscriptionAccess(subscription)"),
  ],
  [
    "cloud mode does not fall back to anonymous local lots",
    read("src/hooks/useLots.ts").includes("requireAuthenticatedCloudUser"),
  ],
  [
    "signup requires legal acceptance",
    read("src/components/AuthModal.tsx").includes("termsAccepted") &&
      read("src/components/AuthModal.tsx").includes("/termos-de-uso"),
  ],
  [
    "password recovery is available",
    read("src/components/AuthModal.tsx").includes('mode === "forgot"') &&
      read("src/hooks/useAuth.tsx").includes("resetPasswordForEmail"),
  ],
  [
    "confirmation email uses the hosted brand image",
    read("supabase/templates/confirmation.html").includes(
      "https://lucrodacarne.com.br/brand/lucro-da-carne-email.jpg"
    ) &&
      !read("supabase/templates/confirmation.html").toLowerCase().includes("gemini") &&
      existsSync(path.join(root, "public/brand/lucro-da-carne-email.jpg")) &&
      statSync(path.join(root, "public/brand/lucro-da-carne-email.jpg")).size < 100_000,
  ],
  [
    "account data export is available",
    read("src/app/conta/page.tsx").includes("downloadAccountData"),
  ],
  [
    "account deletion validates the user token",
    read("supabase/functions/account-self-service/index.ts").includes("auth.getUser(token)"),
  ],
  [
    "manual paid grants clear expired trial access",
    read("src/app/admin/page.tsx").includes("shouldResetAccessWindow") &&
      read("src/app/admin/page.tsx").includes("updatePayload.billing_cycle") &&
      read("src/app/admin/page.tsx").includes("updatePayload.expires_at = null") &&
      read("supabase/migrations/20260718155408_fix_manual_subscription_access.sql").includes(
        "provider = 'manual'"
      ),
  ],
  [
    "admin metrics exclude expired access",
    read("src/app/admin/page.tsx").includes(
      "active: customers.filter((customer) => hasSubscriptionAccess(customer.subscription)).length"
    ),
  ],
  [
    "customer subscription refreshes after an admin update",
    read("src/hooks/useAuth.tsx").includes('"postgres_changes"') &&
      read("src/hooks/useAuth.tsx").includes('table: "subscriptions"'),
  ],
  [
    "active paid subscriptions block account deletion",
    read("supabase/functions/account-self-service/index.ts").includes("active_subscription_must_be_cancelled"),
  ],
  [
    "security headers are configured",
    read("next.config.ts").includes("Strict-Transport-Security") &&
      read("next.config.ts").includes("X-Content-Type-Options"),
  ],
  [
    "production monitor runs on deploy and cannot hang indefinitely",
    read(".github/workflows/production-smoke.yml").includes("push:") &&
      read(".github/workflows/production-smoke.yml").includes("--connect-timeout") &&
      read(".github/workflows/production-smoke.yml").includes("--max-time"),
  ],
  [
    "cancellation policy is linked globally",
    read("src/components/SiteFooter.tsx").includes("/cancelamento-e-reembolso") &&
      read("src/app/cancelamento-e-reembolso/page.tsx").includes("R$ 149,90"),
  ],
  [
    "legal documents identify the supplier and data controller",
    read("src/lib/legal-identity.ts").includes("60.144.937/0001-62") &&
      read("src/lib/legal-identity.ts").includes("75910-426") &&
      read("src/app/termos-de-uso/page.tsx").includes("LEGAL_IDENTITY") &&
      read("src/app/politica-de-privacidade/page.tsx").includes("LEGAL_IDENTITY") &&
      read("src/app/cancelamento-e-reembolso/page.tsx").includes("LEGAL_IDENTITY"),
  ],
  [
    "anonymous visitors get the working quick calculator instead of a login wall",
    read("src/app/calculadora/page.tsx").includes("<QuickCalculator") &&
      read("src/app/page.tsx").includes("<QuickCalculator") &&
      read("src/components/QuickCalculator.tsx").includes("calculateQuickLot"),
  ],
  [
    "quick calculator uses the shared yield formula",
    read("src/lib/calculations.ts").includes("calculateYieldBasics(purchased.value, totalPaid, sellable.value)") &&
      read("src/lib/calculations.ts").includes("calculateYieldBasics(safeInput, safeCost, sellableWeightKg)"),
  ],
  [
    "funnel events never carry lot numbers or personal data",
    (() => {
      const t = read("src/lib/tracking.ts");
      const funnel = t.slice(t.indexOf("function onceIn"), t.indexOf("export function trackLead"));
      const code = funnel
        .replace(/\/\/.*$/gm, "")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/onceIn|calc_source|calc_place|calc_kind|distinctLots|accountKey|second_lot/g, "");
      return !/weight|peso|price|preco|cost|custo|email|name|margin|supplier|fornecedor/i.test(code);
    })(),
  ],
  [
    "quick calculator never talks to the server directly; saving requires an authenticated account",
    !/supabase|fetch\(|insertRemoteLot/.test(read("src/components/QuickCalculator.tsx")) &&
      read("src/hooks/useLots.ts").includes("requireAuthenticatedCloudUser(userId)"),
  ],
  [
    "draft stays out of the URL and is cleared after saving",
    !/router\.(push|replace)\([^)]*(purchased|sellable|price)/i.test(read("src/components/QuickCalculator.tsx")) &&
      read("src/components/QuickCalculator.tsx").includes("clearQuickDraft();\n      setPendingSave(false);"),
  ],
  [
    "published blog posts carry no internal review notes",
    (() => {
      const dir = path.join(root, "src/content/blog");
      return existsSync(dir) && readdirSync(dir).filter((f) => f.endsWith(".md")).every((f) => {
        const t = readFileSync(path.join(dir, f), "utf8");
        return !/Notas para revis|RASCUNHO|PENDENTE/.test(t) && /\nauthor: \S/.test(t);
      });
    })(),
  ],
  [
    "customer-facing plans page does not expose webhook implementation",
    !read("src/app/planos/page.tsx").toLowerCase().includes("webhook"),
  ],
  [
    "legacy one-time checkout is documented as forbidden",
    read("docs/PRODUCTION_LAUNCH.md").includes("PPU38CQE4L8") &&
      read("docs/PRODUCTION_LAUNCH.md").includes("Nao use"),
  ],
];

for (const [name, passed] of checks) {
  assert.equal(passed, true, `Launch readiness check failed: ${name}`);
  console.log(`ok - ${name}`);
}

console.log(`\n${checks.length} launch readiness checks passed.`);
