import React, { useState, useEffect, useMemo } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
  Eye, FileText, Image as ImageIcon, Zap, Search, Accessibility, Boxes,
  Play, CheckCircle2, AlertTriangle, XCircle, ArrowRight, Clock, ExternalLink,
  ChevronRight, X, LayoutDashboard, Table2, ClipboardList, History, Globe,
  RefreshCw, ChevronDown,
} from "lucide-react";

/* ---------- design tokens ---------- */
const T = {
  bg: "#EFF2ED",
  panel: "#FFFFFF",
  ink: "#16211C",
  inkMuted: "#5B675E",
  line: "#D9DED4",
  lineSoft: "#E6E9E1",
  ok: "#1F7A5C",
  okBg: "#E3F1EA",
  warn: "#C98A2C",
  warnBg: "#FBF0DD",
  bad: "#B23A2E",
  badBg: "#F8E4E1",
  info: "#2C5FA6",
  infoBg: "#E4ECF7",
};

const FONTS = {
  display: "'Space Grotesk', sans-serif",
  body: "'IBM Plex Sans', sans-serif",
  mono: "'IBM Plex Mono', monospace",
};

/* ---------- domain data ---------- */
const CATEGORIES = [
  { key: "visual", label: "Visual", icon: Eye },
  { key: "content", label: "Content", icon: FileText },
  { key: "image", label: "Image", icon: ImageIcon },
  { key: "functional", label: "Functional", icon: Zap },
  { key: "seo", label: "SEO", icon: Search },
  { key: "accessibility", label: "Accessibility", icon: Accessibility },
  { key: "structural", label: "Structural", icon: Boxes },
];

const ISSUE_POOL = {
  visual: [
    "Hero banner shifted 38px lower on desktop viewport",
    "Footer column spacing collapsed on tablet breakpoint",
    "Primary button color drifted from brand teal to default blue",
    "Font fallback rendering serif instead of specified sans-serif",
    "Sticky nav overlaps page title on scroll",
  ],
  content: [
    "Second paragraph truncated after migration",
    'Call-to-action copy changed from "Buy now" to "Shop"',
    "Legal disclaimer footer text missing",
    "Product description shortened by roughly 60%",
    "Pricing text shows an outdated figure",
  ],
  image: [
    "Product image returns HTTP 404",
    "Alt text removed from 3 images",
    "Logo swapped to a low-resolution placeholder",
    "Hero image aspect ratio distorted",
    "Lazy-loaded image never resolves",
  ],
  functional: [
    "Add-to-cart button unresponsive",
    "Contact form submit returns HTTP 500",
    "Search bar redirects to homepage",
    "Checkout step 2 fails to load shipping options",
    "Login form does not persist session",
  ],
  seo: [
    "Canonical tag missing",
    "Meta description truncated to 41 characters",
    "H1 duplicated elsewhere on the page",
    "Product structured data (schema.org) missing",
    "Robots meta tag set to noindex unintentionally",
  ],
  accessibility: [
    "Form input missing an associated label",
    "Text contrast measured at 3.1:1, below AA threshold",
    "Image missing alt attribute",
    "Keyboard focus order skips main navigation",
    "Modal dialog missing aria-label",
  ],
  structural: [
    "Heading hierarchy skips from H1 to H3",
    "Breadcrumb schema markup removed",
    "Duplicate id attribute found in DOM",
    "Landmark region <main> missing",
    "Semantic <article> replaced with a generic <div>",
  ],
};

const PAGE_DEFS = [
  { path: "/", title: "Homepage", weight: 3 },
  { path: "/products", title: "Product listing", weight: 2 },
  { path: "/products/widget-pro", title: "Widget Pro — product page", weight: 2 },
  { path: "/products/widget-lite", title: "Widget Lite — product page", weight: 1 },
  { path: "/pricing", title: "Pricing", weight: 2 },
  { path: "/about", title: "About us", weight: 1 },
  { path: "/contact", title: "Contact", weight: 1 },
  { path: "/blog", title: "Blog index", weight: 1 },
  { path: "/blog/migrating-safely", title: "Blog — Migrating safely", weight: 1 },
  { path: "/support", title: "Support center", weight: 1 },
  { path: "/faq", title: "FAQ", weight: 1 },
  { path: "/cart", title: "Cart", weight: 2 },
  { path: "/checkout", title: "Checkout", weight: 3 },
  { path: "/login", title: "Login", weight: 2 },
  { path: "/account", title: "Account settings", weight: 1 },
  { path: "/sitemap", title: "Sitemap", weight: 1 },
];

const SEV_RANK = { pass: 0, minor: 1, major: 2, critical: 3 };
const SEV_LABEL = { pass: "Pass", minor: "Minor", major: "Major", critical: "Critical" };
const SEV_COLOR = {
  pass: { fg: T.ok, bg: T.okBg },
  minor: { fg: T.inkMuted, bg: T.lineSoft },
  major: { fg: T.warn, bg: T.warnBg },
  critical: { fg: T.bad, bg: T.badBg },
};

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function randomSeverity(weight) {
  const r = Math.random();
  const critical = 0.025 * weight;
  const major = critical + 0.07 * weight;
  const minor = major + 0.22;
  if (r < critical) return "critical";
  if (r < major) return "major";
  if (r < minor) return "minor";
  return "pass";
}

function generateRun(prodUrl, stagingUrl) {
  const pages = PAGE_DEFS.map((pd) => {
    const categories = {};
    const issues = [];
    CATEGORIES.forEach((c) => {
      const sev = randomSeverity(pd.weight);
      categories[c.key] = sev;
      if (sev !== "pass") {
        issues.push({ category: c.key, severity: sev, description: pick(ISSUE_POOL[c.key]) });
      }
    });
    return { ...pd, categories, issues };
  });

  const categorySummary = {};
  CATEGORIES.forEach((c) => {
    const counts = { pass: 0, minor: 0, major: 0, critical: 0 };
    pages.forEach((p) => counts[p.categories[c.key]]++);
    const health = Math.round(
      (counts.pass * 100 + counts.minor * 80 + counts.major * 45 + counts.critical * 10) / pages.length
    );
    categorySummary[c.key] = { ...counts, health };
  });

  const overallHealth = Math.round(
    Object.values(categorySummary).reduce((s, c) => s + c.health, 0) / CATEGORIES.length
  );

  const allIssues = pages.flatMap((p) =>
    p.issues.map((i) => ({ ...i, page: p.path, title: p.title }))
  );
  const topIssues = [...allIssues].sort((a, b) => SEV_RANK[b.severity] - SEV_RANK[a.severity]).slice(0, 8);

  return {
    prodUrl,
    stagingUrl,
    timestamp: new Date(),
    pages,
    categorySummary,
    overallHealth,
    topIssues,
    totalIssues: allIssues.length,
    criticalCount: allIssues.filter((i) => i.severity === "critical").length,
    majorCount: allIssues.filter((i) => i.severity === "major").length,
    minorCount: allIssues.filter((i) => i.severity === "minor").length,
  };
}

function verdictFor(health) {
  if (health >= 85) return { label: "Ready to launch", tone: "ok" };
  if (health >= 60) return { label: "Launch with fixes", tone: "warn" };
  return { label: "Not recommended", tone: "bad" };
}

const SCAN_SEQUENCE = [
  { label: "Crawling production site", detail: `Discovered ${PAGE_DEFS.length} pages via sitemap + link crawl` },
  { label: "Crawling staging site", detail: `Discovered ${PAGE_DEFS.length} pages, URL mapping complete` },
  ...CATEGORIES.map((c) => ({ label: `Running ${c.label.toLowerCase()} comparison`, detail: "Comparison complete" })),
  { label: "Scoring and prioritizing differences", detail: "Severity model applied" },
  { label: "Compiling reports", detail: "Executive and technical reports ready" },
];

/* ---------- small ui pieces ---------- */
function Badge({ severity }) {
  const c = SEV_COLOR[severity];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 9px",
      borderRadius: 20, fontFamily: FONTS.mono, fontSize: 11, fontWeight: 500,
      color: c.fg, background: c.bg, whiteSpace: "nowrap",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.fg }} />
      {SEV_LABEL[severity]}
    </span>
  );
}

function SignalMeter({ value, compact }) {
  const color = value >= 85 ? T.ok : value >= 60 ? T.warn : T.bad;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ position: "relative", flex: 1, height: compact ? 6 : 8, background: T.lineSoft, borderRadius: 2, overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, display: "flex" }}>
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} style={{ flex: 1, borderRight: i < 19 ? `1px solid ${T.bg}` : "none" }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${value}%`, background: color, transition: "width .6s ease" }} />
      </div>
      <span style={{ fontFamily: FONTS.mono, fontSize: compact ? 12 : 13, fontWeight: 500, color, minWidth: 28, textAlign: "right" }}>
        {value}
      </span>
    </div>
  );
}

function StatusDot({ severity, onClick }) {
  const c = SEV_COLOR[severity];
  return (
    <button onClick={onClick} title={SEV_LABEL[severity]} style={{
      width: 20, height: 20, borderRadius: "50%", background: c.bg, border: `1.5px solid ${c.fg}`,
      cursor: "pointer", padding: 0,
    }} />
  );
}

function Card({ children, style }) {
  return (
    <div style={{ background: T.panel, border: `1px solid ${T.line}`, borderRadius: 10, ...style }}>
      {children}
    </div>
  );
}

/* ---------- setup screen ---------- */
function SetupView({ prodUrl, setProdUrl, stagingUrl, setStagingUrl, modules, toggleModule, onRun }) {
  const canRun = prodUrl.trim().length > 2 && stagingUrl.trim().length > 2;
  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 640 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: T.ink, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Globe size={18} color={T.bg} />
          </div>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 20, color: T.ink }}>Migration Validation Tool</div>
        </div>

        <p style={{ fontFamily: FONTS.body, color: T.inkMuted, fontSize: 15, lineHeight: 1.6, margin: "0 0 28px" }}>
          Compare a production site against a staging or UAT build across visual, content, image,
          functional, SEO, accessibility, and structural signals — then get a scored, prioritized report.
        </p>

        <Card style={{ padding: 24 }}>
          <div style={{ display: "grid", gap: 16 }}>
            <div>
              <label style={{ fontFamily: FONTS.mono, fontSize: 12, color: T.inkMuted, letterSpacing: 0.3 }}>PRODUCTION URL — SOURCE OF TRUTH</label>
              <input
                value={prodUrl}
                onChange={(e) => setProdUrl(e.target.value)}
                placeholder="https://www.example.com"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={{ fontFamily: FONTS.mono, fontSize: 12, color: T.inkMuted, letterSpacing: 0.3 }}>STAGING / UAT URL — CANDIDATE</label>
              <input
                value={stagingUrl}
                onChange={(e) => setStagingUrl(e.target.value)}
                placeholder="https://staging.example.com"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ fontFamily: FONTS.mono, fontSize: 12, color: T.inkMuted, letterSpacing: 0.3, display: "block", marginBottom: 8 }}>MODULES TO RUN</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {CATEGORIES.map((c) => {
                  const active = modules[c.key];
                  const Icon = c.icon;
                  return (
                    <button key={c.key} onClick={() => toggleModule(c.key)} style={{
                      display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 20,
                      border: `1px solid ${active ? T.ink : T.line}`, background: active ? T.ink : T.panel,
                      color: active ? T.bg : T.inkMuted, fontFamily: FONTS.body, fontSize: 13, cursor: "pointer",
                    }}>
                      <Icon size={13} />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              disabled={!canRun}
              onClick={onRun}
              style={{
                marginTop: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                padding: "13px 20px", borderRadius: 8, border: "none", cursor: canRun ? "pointer" : "not-allowed",
                background: canRun ? T.ink : T.lineSoft, color: canRun ? T.bg : T.inkMuted,
                fontFamily: FONTS.display, fontWeight: 600, fontSize: 15,
              }}
            >
              <Play size={16} /> Run comparison
            </button>
            <p style={{ fontFamily: FONTS.body, fontSize: 12.5, color: T.inkMuted, margin: 0, textAlign: "center" }}>
              This is a working prototype — the crawl and comparison results below are simulated for demonstration.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%", boxSizing: "border-box", marginTop: 6, padding: "10px 12px", borderRadius: 8,
  border: `1px solid ${T.line}`, fontFamily: FONTS.mono, fontSize: 14, color: T.ink, outline: "none",
  background: T.bg,
};

/* ---------- scanning screen ---------- */
function ScanningView({ prodUrl, stagingUrl, log, stepIndex }) {
  const total = SCAN_SEQUENCE.length;
  const pct = Math.round((stepIndex / total) * 100);
  return (
    <div style={{ minHeight: "100vh", background: T.ink, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 640 }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: "#8FA396", marginBottom: 6 }}>
          {prodUrl} <ArrowRight size={11} style={{ verticalAlign: "middle", margin: "0 4px" }} /> {stagingUrl}
        </div>
        <h2 style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 22, color: "#F1F3EF", margin: "0 0 18px" }}>
          Running comparison…
        </h2>
        <div style={{ height: 6, background: "#2A362F", borderRadius: 3, overflow: "hidden", marginBottom: 20 }}>
          <div style={{ height: "100%", width: `${pct}%`, background: "#4FBE93", transition: "width .4s ease" }} />
        </div>
        <div style={{
          background: "#0F1712", border: "1px solid #2A362F", borderRadius: 8, padding: 16,
          fontFamily: FONTS.mono, fontSize: 12.5, color: "#9FE1CB", height: 260, overflowY: "auto",
        }}>
          {log.map((l, i) => (
            <div key={i} style={{ marginBottom: 5, opacity: 0.9 }}>
              <span style={{ color: "#4FBE93" }}>✓</span> {l}
            </div>
          ))}
          {stepIndex < total && (
            <div style={{ opacity: 0.7 }}>
              <span className="blink">▍</span> {SCAN_SEQUENCE[stepIndex]?.label}…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- page detail modal ---------- */
function PageDetailModal({ page, onClose }) {
  if (!page) return null;
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(22,33,28,0.45)", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20,
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: T.panel, borderRadius: 12, width: "100%", maxWidth: 560, maxHeight: "84vh",
        overflowY: "auto", border: `1px solid ${T.line}`,
      }}>
        <div style={{ padding: "18px 22px", borderBottom: `1px solid ${T.line}`, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: T.inkMuted }}>{page.path}</div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 17, color: T.ink }}>{page.title}</div>
          </div>
          <button onClick={onClose} style={{ border: "none", background: "none", cursor: "pointer", color: T.inkMuted }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: "10px 22px 22px" }}>
          {CATEGORIES.map((c) => {
            const sev = page.categories[c.key];
            const issue = page.issues.find((i) => i.category === c.key);
            const Icon = c.icon;
            return (
              <div key={c.key} style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: `1px solid ${T.lineSoft}` }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: T.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Icon size={14} color={T.inkMuted} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                    <span style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 13.5, color: T.ink }}>{c.label}</span>
                    <Badge severity={sev} />
                  </div>
                  <div style={{ fontFamily: FONTS.body, fontSize: 13, color: T.inkMuted }}>
                    {issue ? issue.description : "No differences detected."}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- overview tab ---------- */
function OverviewTab({ run, history, onOpenPage }) {
  const chartData = history.map((h) => ({ name: `Run ${h.n}`, health: h.health }));
  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        {CATEGORIES.map((c) => {
          const s = run.categorySummary[c.key];
          const Icon = c.icon;
          return (
            <Card key={c.key} style={{ padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <Icon size={15} color={T.inkMuted} />
                <span style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 13.5, color: T.ink }}>{c.label}</span>
              </div>
              <SignalMeter value={s.health} />
              <div style={{ display: "flex", gap: 10, marginTop: 10, fontFamily: FONTS.mono, fontSize: 11, color: T.inkMuted }}>
                {s.critical > 0 && <span style={{ color: T.bad }}>{s.critical} critical</span>}
                {s.major > 0 && <span style={{ color: T.warn }}>{s.major} major</span>}
                {s.minor > 0 && <span>{s.minor} minor</span>}
                {s.critical === 0 && s.major === 0 && s.minor === 0 && <span style={{ color: T.ok }}>all clear</span>}
              </div>
            </Card>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 14 }}>
        <Card style={{ padding: 18 }}>
          <div style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 14, color: T.ink, marginBottom: 10 }}>Health trend</div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="h" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={T.ok} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={T.ok} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={T.lineSoft} vertical={false} />
              <XAxis dataKey="name" tick={{ fontFamily: FONTS.mono, fontSize: 11, fill: T.inkMuted }} axisLine={{ stroke: T.line }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontFamily: FONTS.mono, fontSize: 11, fill: T.inkMuted }} axisLine={false} tickLine={false} width={28} />
              <Tooltip contentStyle={{ fontFamily: FONTS.mono, fontSize: 12, borderRadius: 8, border: `1px solid ${T.line}` }} />
              <Area type="monotone" dataKey="health" stroke={T.ok} strokeWidth={2} fill="url(#h)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding: 18 }}>
          <div style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 14, color: T.ink, marginBottom: 10 }}>Top issues</div>
          <div style={{ display: "grid", gap: 8, maxHeight: 190, overflowY: "auto" }}>
            {run.topIssues.length === 0 && (
              <div style={{ fontFamily: FONTS.body, fontSize: 13, color: T.inkMuted }}>No major or critical issues found.</div>
            )}
            {run.topIssues.map((i, idx) => (
              <button key={idx} onClick={() => onOpenPage(run.pages.find((p) => p.path === i.page))} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, textAlign: "left",
                border: "none", background: T.bg, borderRadius: 8, padding: "8px 10px", cursor: "pointer",
              }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: T.inkMuted }}>{i.page}</div>
                  <div style={{ fontFamily: FONTS.body, fontSize: 12.5, color: T.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{i.description}</div>
                </div>
                <Badge severity={i.severity} />
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------- pages tab ---------- */
function PagesTab({ run, onOpenPage }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const rows = run.pages.filter((p) => {
    const worst = Math.max(...CATEGORIES.map((c) => SEV_RANK[p.categories[c.key]]));
    if (filter === "critical" && worst < 3) return false;
    if (filter === "major" && worst < 2) return false;
    if (filter === "clean" && worst !== 0) return false;
    if (query && !(p.path + p.title).toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <Card style={{ padding: 0 }}>
      <div style={{ display: "flex", gap: 10, padding: 14, borderBottom: `1px solid ${T.line}`, flexWrap: "wrap" }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by path or title…"
          style={{ ...inputStyle, marginTop: 0, maxWidth: 240, background: T.bg }}
        />
        <div style={{ display: "flex", gap: 6 }}>
          {[["all", "All"], ["critical", "Critical"], ["major", "Major+"], ["clean", "Clean"]].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} style={{
              padding: "8px 12px", borderRadius: 8, border: `1px solid ${filter === k ? T.ink : T.line}`,
              background: filter === k ? T.ink : T.panel, color: filter === k ? T.bg : T.inkMuted,
              fontFamily: FONTS.body, fontSize: 12.5, cursor: "pointer",
            }}>{l}</button>
          ))}
        </div>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={thStyle}>Page</th>
              {CATEGORIES.map((c) => <th key={c.key} style={{ ...thStyle, textAlign: "center" }}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.path} style={{ borderTop: `1px solid ${T.lineSoft}` }}>
                <td style={{ padding: "10px 14px", cursor: "pointer" }} onClick={() => onOpenPage(p)}>
                  <div style={{ fontFamily: FONTS.body, fontSize: 13.5, color: T.ink, fontWeight: 500 }}>{p.title}</div>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: T.inkMuted }}>{p.path}</div>
                </td>
                {CATEGORIES.map((c) => (
                  <td key={c.key} style={{ textAlign: "center", padding: "10px 6px" }}>
                    <StatusDot severity={p.categories[c.key]} onClick={() => onOpenPage(p)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const thStyle = {
  textAlign: "left", padding: "10px 14px", fontFamily: FONTS.mono, fontSize: 10.5,
  letterSpacing: 0.4, color: T.inkMuted, textTransform: "uppercase",
};

/* ---------- reports tab ---------- */
function ReportsTab({ run }) {
  const [mode, setMode] = useState("executive");
  const [showMd, setShowMd] = useState(false);
  const v = verdictFor(run.overallHealth);
  const verdictColor = v.tone === "ok" ? T.ok : v.tone === "warn" ? T.warn : T.bad;
  const verdictBg = v.tone === "ok" ? T.okBg : v.tone === "warn" ? T.warnBg : T.badBg;

  const barData = CATEGORIES.map((c) => ({ name: c.label, health: run.categorySummary[c.key].health }));

  const markdown = useMemo(() => buildMarkdown(run, v), [run]);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 6 }}>
          {[["executive", "Executive"], ["technical", "Technical"]].map(([k, l]) => (
            <button key={k} onClick={() => setMode(k)} style={{
              padding: "8px 14px", borderRadius: 8, border: `1px solid ${mode === k ? T.ink : T.line}`,
              background: mode === k ? T.ink : T.panel, color: mode === k ? T.bg : T.inkMuted,
              fontFamily: FONTS.body, fontSize: 13, cursor: "pointer",
            }}>{l}</button>
          ))}
        </div>
        <button onClick={() => setShowMd(true)} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8,
          border: `1px solid ${T.line}`, background: T.panel, color: T.ink, fontFamily: FONTS.body,
          fontSize: 13, cursor: "pointer",
        }}>
          <ClipboardList size={14} /> View as markdown
        </button>
      </div>

      {mode === "executive" ? (
        <div style={{ display: "grid", gap: 16 }}>
          <Card style={{ padding: 22, background: verdictBg, border: `1px solid ${verdictColor}33` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
              <div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: verdictColor, marginBottom: 4 }}>VERDICT</div>
                <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 24, color: verdictColor }}>{v.label}</div>
                <div style={{ fontFamily: FONTS.body, fontSize: 13, color: T.inkMuted, marginTop: 4 }}>
                  {run.pages.length} pages scanned · {run.criticalCount} critical · {run.majorCount} major · {run.minorCount} minor
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 44, color: verdictColor, lineHeight: 1 }}>{run.overallHealth}</div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: T.inkMuted }}>overall health</div>
              </div>
            </div>
          </Card>

          <Card style={{ padding: 18 }}>
            <div style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 14, color: T.ink, marginBottom: 10 }}>Health by category</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke={T.lineSoft} horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontFamily: FONTS.mono, fontSize: 11, fill: T.inkMuted }} axisLine={{ stroke: T.line }} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontFamily: FONTS.body, fontSize: 12.5, fill: T.ink }} axisLine={false} tickLine={false} width={90} />
                <Tooltip contentStyle={{ fontFamily: FONTS.mono, fontSize: 12, borderRadius: 8, border: `1px solid ${T.line}` }} />
                <Bar dataKey="health" fill={T.ok} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card style={{ padding: 18 }}>
            <div style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 14, color: T.ink, marginBottom: 10 }}>Top issues to resolve before launch</div>
            <div style={{ display: "grid", gap: 8 }}>
              {run.topIssues.map((i, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 12px", background: T.bg, borderRadius: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: T.inkMuted }}>{i.page} · {CATEGORIES.find((c) => c.key === i.category).label}</div>
                    <div style={{ fontFamily: FONTS.body, fontSize: 13, color: T.ink }}>{i.description}</div>
                  </div>
                  <Badge severity={i.severity} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <Card style={{ padding: 0 }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={thStyle}>Page</th>
                  <th style={thStyle}>Category</th>
                  <th style={thStyle}>Severity</th>
                  <th style={thStyle}>Description</th>
                </tr>
              </thead>
              <tbody>
                {run.pages.flatMap((p) => p.issues.map((i, idx) => (
                  <tr key={p.path + idx} style={{ borderTop: `1px solid ${T.lineSoft}` }}>
                    <td style={{ padding: "10px 14px", fontFamily: FONTS.mono, fontSize: 11.5, color: T.inkMuted }}>{p.path}</td>
                    <td style={{ padding: "10px 14px", fontFamily: FONTS.body, fontSize: 12.5, color: T.ink }}>{CATEGORIES.find((c) => c.key === i.category).label}</td>
                    <td style={{ padding: "10px 14px" }}><Badge severity={i.severity} /></td>
                    <td style={{ padding: "10px 14px", fontFamily: FONTS.body, fontSize: 12.5, color: T.ink }}>{i.description}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {showMd && (
        <div onClick={() => setShowMd(false)} style={{
          position: "fixed", inset: 0, background: "rgba(22,33,28,0.45)", display: "flex",
          alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20,
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: T.panel, borderRadius: 12, width: "100%", maxWidth: 620, border: `1px solid ${T.line}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderBottom: `1px solid ${T.line}` }}>
              <span style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 14, color: T.ink }}>Report — markdown</span>
              <button onClick={() => setShowMd(false)} style={{ border: "none", background: "none", cursor: "pointer", color: T.inkMuted }}><X size={18} /></button>
            </div>
            <textarea readOnly value={markdown} style={{
              width: "100%", height: 320, boxSizing: "border-box", border: "none", padding: 18,
              fontFamily: FONTS.mono, fontSize: 12, color: T.ink, resize: "none", outline: "none",
            }} />
            <div style={{ padding: "0 18px 16px", fontFamily: FONTS.body, fontSize: 12, color: T.inkMuted }}>Select all and copy to share this summary.</div>
          </div>
        </div>
      )}
    </div>
  );
}

function buildMarkdown(run, v) {
  const lines = [];
  lines.push(`# Migration validation report`);
  lines.push(``);
  lines.push(`**Production:** ${run.prodUrl}  `);
  lines.push(`**Staging:** ${run.stagingUrl}  `);
  lines.push(`**Generated:** ${run.timestamp.toLocaleString()}`);
  lines.push(``);
  lines.push(`## Verdict: ${v.label} (health ${run.overallHealth}/100)`);
  lines.push(`${run.pages.length} pages scanned · ${run.criticalCount} critical · ${run.majorCount} major · ${run.minorCount} minor`);
  lines.push(``);
  lines.push(`## Category health`);
  CATEGORIES.forEach((c) => lines.push(`- ${c.label}: ${run.categorySummary[c.key].health}/100`));
  lines.push(``);
  lines.push(`## Top issues`);
  run.topIssues.forEach((i) => lines.push(`- [${SEV_LABEL[i.severity]}] ${i.page} — ${i.description}`));
  return lines.join("\n");
}

/* ---------- app shell ---------- */
export default function App() {
  const [view, setView] = useState("setup"); // setup | scanning | app
  const [prodUrl, setProdUrl] = useState("https://www.example.com");
  const [stagingUrl, setStagingUrl] = useState("https://staging.example.com");
  const [modules, setModules] = useState(Object.fromEntries(CATEGORIES.map((c) => [c.key, true])));
  const [scanLog, setScanLog] = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [run, setRun] = useState(null);
  const [history, setHistory] = useState([{ n: 1, health: 74 }, { n: 2, health: 69 }, { n: 3, health: 78 }]);
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedPage, setSelectedPage] = useState(null);

  const toggleModule = (k) => setModules((m) => ({ ...m, [k]: !m[k] }));
  const startScan = () => setView("scanning");

  useEffect(() => {
    if (view !== "scanning") return;
    setScanLog([]);
    setStepIndex(0);
    let i = 0;
    const timer = setInterval(() => {
      const idx = i;
      setScanLog((prev) => [...prev, `${SCAN_SEQUENCE[idx].label} — ${SCAN_SEQUENCE[idx].detail}`]);
      i++;
      setStepIndex(i);
      if (i >= SCAN_SEQUENCE.length) {
        clearInterval(timer);
        setTimeout(() => {
          const newRun = generateRun(prodUrl, stagingUrl);
          setRun(newRun);
          setHistory((h) => [...h, { n: h.length + 1, health: newRun.overallHealth }]);
          setActiveTab("overview");
          setView("app");
        }, 450);
      }
    }, 420);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  if (view === "setup") {
    return (
      <>
        <GlobalStyle />
        <SetupView
          prodUrl={prodUrl} setProdUrl={setProdUrl}
          stagingUrl={stagingUrl} setStagingUrl={setStagingUrl}
          modules={modules} toggleModule={toggleModule}
          onRun={startScan}
        />
      </>
    );
  }

  if (view === "scanning") {
    return (
      <>
        <GlobalStyle />
        <ScanningView prodUrl={prodUrl} stagingUrl={stagingUrl} log={scanLog} stepIndex={stepIndex} />
      </>
    );
  }

  const v = verdictFor(run.overallHealth);
  const verdictColor = v.tone === "ok" ? T.ok : v.tone === "warn" ? T.warn : T.bad;

  return (
    <>
      <GlobalStyle />
      <div style={{ minHeight: "100vh", background: T.bg, display: "flex" }}>
        {/* sidebar */}
        <div style={{ width: 220, borderRight: `1px solid ${T.line}`, padding: "20px 14px", display: "flex", flexDirection: "column", gap: 4, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 8px", marginBottom: 20 }}>
            <div style={{ width: 26, height: 26, borderRadius: 6, background: T.ink, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Globe size={14} color={T.bg} />
            </div>
            <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 16, color: T.ink }}>Parity</span>
          </div>

          {[
            ["overview", "Overview", LayoutDashboard],
            ["pages", "Pages", Table2],
            ["reports", "Reports", ClipboardList],
          ].map(([k, l, Icon]) => (
            <button key={k} onClick={() => setActiveTab(k)} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 8,
              border: "none", background: activeTab === k ? T.panel : "transparent",
              boxShadow: activeTab === k ? `0 0 0 1px ${T.line}` : "none",
              color: activeTab === k ? T.ink : T.inkMuted, fontFamily: FONTS.body, fontSize: 13.5,
              cursor: "pointer", textAlign: "left",
            }}>
              <Icon size={15} /> {l}
            </button>
          ))}

          <div style={{ marginTop: 18, padding: "10px 10px", borderTop: `1px solid ${T.lineSoft}`, paddingTop: 16 }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 10.5, color: T.inkMuted, marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
              <History size={11} /> RECENT RUNS
            </div>
            {history.slice(-4).reverse().map((h) => (
              <div key={h.n} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontFamily: FONTS.mono, fontSize: 11.5, color: T.inkMuted }}>
                <span>Run {h.n}</span>
                <span style={{ color: h.health >= 85 ? T.ok : h.health >= 60 ? T.warn : T.bad }}>{h.health}</span>
              </div>
            ))}
          </div>

          <button onClick={() => setView("setup")} style={{
            marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            padding: "9px 10px", borderRadius: 8, border: `1px solid ${T.line}`, background: T.panel,
            color: T.ink, fontFamily: FONTS.body, fontSize: 13, cursor: "pointer",
          }}>
            <RefreshCw size={13} /> New comparison
          </button>
        </div>

        {/* main */}
        <div style={{ flex: 1, minWidth: 0, padding: "22px 28px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: T.inkMuted, display: "flex", alignItems: "center", gap: 6 }}>
                {run.prodUrl} <ArrowRight size={11} /> {run.stagingUrl}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                <span style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 26, color: T.ink }}>{run.overallHealth}</span>
                <span style={{
                  fontFamily: FONTS.mono, fontSize: 11.5, padding: "3px 10px", borderRadius: 20,
                  color: verdictColor, background: `${verdictColor}18`,
                }}>{v.label}</span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: FONTS.mono, fontSize: 11.5, color: T.inkMuted }}>
              <Clock size={12} /> {run.timestamp.toLocaleString()}
            </div>
          </div>

          {activeTab === "overview" && <OverviewTab run={run} history={history} onOpenPage={setSelectedPage} />}
          {activeTab === "pages" && <PagesTab run={run} onOpenPage={setSelectedPage} />}
          {activeTab === "reports" && <ReportsTab run={run} />}
        </div>
      </div>
      <PageDetailModal page={selectedPage} onClose={() => setSelectedPage(null)} />
    </>
  );
}

function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
      * { box-sizing: border-box; }
      body { margin: 0; }
      ::-webkit-scrollbar { width: 8px; height: 8px; }
      ::-webkit-scrollbar-thumb { background: ${T.line}; border-radius: 4px; }
      input:focus { border-color: ${T.ink} !important; }
      button { transition: opacity .15s ease, background .15s ease; }
      button:hover { opacity: 0.85; }
      .blink { animation: blink 1s step-start infinite; }
      @keyframes blink { 50% { opacity: 0; } }
    `}</style>
  );
}
