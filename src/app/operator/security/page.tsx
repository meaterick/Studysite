import { headers } from "next/headers";
import AutomationView from "@/components/security/AutomationView";
import EventsView from "@/components/security/EventsView";
import IncidentsView from "@/components/security/IncidentsView";
import OverviewView from "@/components/security/OverviewView";
import PostureView from "@/components/security/PostureView";
import RulesView from "@/components/security/RulesView";
import SecurityShell from "@/components/security/SecurityShell";
import { requireAdmin } from "@/lib/dal";
import { clientIp } from "@/lib/security/context";
import { SECURITY_VIEWS, securityNavCounts, securityOverview, type SecurityView } from "@/lib/security/dashboard";
import { securityFilters } from "@/lib/security/events";
import { INCIDENT_FILTERS, type IncidentFilter } from "@/lib/security/incidents";
import { normalizeIp } from "@/lib/security/ip";

export const metadata = { title: "보안 센터" };
export const dynamic = "force-dynamic";

// 이전 주소(view=alerts·blocked·host·edge·ssh)는 새 화면으로 잇는다(즐겨찾기 보호).
const LEGACY_VIEWS: Record<string, SecurityView> = { alerts: "incidents", blocked: "rules", host: "posture", edge: "events", ssh: "events" };

export default async function OperatorSecurityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin("/operator/security");
  const raw = await searchParams;
  const scalar = (key: string, max = 80) => (typeof raw[key] === "string" ? (raw[key] as string).slice(0, max) : "");
  const page = (key: string) => Math.min(200, Math.max(1, Math.floor(Number(scalar(key, 6))) || 1));
  const filters = securityFilters(raw);
  const requested = scalar("view", 20);
  const view: SecurityView = (SECURITY_VIEWS as readonly string[]).includes(requested) ? requested as SecurityView
    : LEGACY_VIEWS[requested] ?? (filters.ip || filters.kind || filters.severity || filters.group ? "events" : "overview");
  const source = requested === "edge" ? "nginx" : requested === "ssh" ? "ssh" : (["app", "nginx", "ssh"] as const).find((s) => s === scalar("source", 10)) ?? "app";
  // eslint-disable-next-line react-hooks/purity -- Request timestamp in this dynamic Server Component (remaining-time labels).
  const now = Date.now();
  const query = Object.entries(raw).flatMap(([k, v]) => (typeof v === "string" ? [[k, v.slice(0, 80)]] : []));
  const refreshHref = `/operator/security?${new URLSearchParams(query)}`;
  const filter = scalar("filter", 12);
  const incidentFilter: IncidentFilter = Object.hasOwn(INCIDENT_FILTERS, filter) ? filter as IncidentFilter : "review";
  const ruleMode = (["deny", "allow", "all"] as const).find((m) => m === scalar("mode", 8)) ?? "deny";
  const ruleSource = (["auto", "manual"] as const).find((m) => m === scalar("source", 8)) ?? "";
  return (
    <SecurityShell view={view} counts={securityNavCounts()} checkedAt={new Date(now).toISOString()} refreshHref={refreshHref}>
      {view === "overview" && <OverviewView state={securityOverview()} />}
      {view === "incidents" && <IncidentsView filter={incidentFilter} ip={filters.ip} page={page("page")} />}
      {view === "rules" && (
        <RulesView mode={ruleMode} source={ruleSource} query={(scalar("q", 45) || (requested === "blocked" ? filters.ip : "")).replace(/[^0-9a-fA-F:.]/g, "")} page={page("page")}
          historyIp={normalizeIp(scalar("hip", 64)) || (requested === "blocked" ? filters.ip : "")} historyPage={page("hpage")}
          ownIp={clientIp(await headers())} now={now} />
      )}
      {view === "events" && <EventsView source={source} filters={filters} />}
      {view === "posture" && <PostureView />}
      {view === "automation" && <AutomationView who={scalar("who", 8) === "people" ? "people" : "system"} page={page("page")} />}
    </SecurityShell>
  );
}
