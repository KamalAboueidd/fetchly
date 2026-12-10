import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  BarChart3,
  Radio,
  Inbox,
  ThumbsUp,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Cloud,
  ExternalLink,
  Menu,
  X,
  ArrowUpRight,
  Layers,
  Shield,
  MessageSquare,
  Sun,
  Moon,
  Download,
  Wrench,
  Star,
} from 'lucide-react';
import { ASSISTANT_URL } from '../../config';

type AdminTab = 'overview' | 'telemetry' | 'stream' | 'submissions' | 'inbox';
type AdminTheme = 'dark' | 'light';

interface AnalyticsPayload {
  summary: {
    totalRequests: number;
    requests24h: number;
    avgLatencyMs: number;
    successRate: number;
    errorRate: number;
    proxyRate: number;
    totalMessages: number;
    totalSubmissions: number;
  };
  dailySeries: { date: string; requests: number; errors: number; avgLatency: number }[];
  topApis: {
    api_id: string;
    api_name: string;
    category: string;
    requests: number;
    avg_latency: number;
    error_rate: number;
    proxy_rate: number;
  }[];
  topCategories: { category: string; requests: number; avg_latency: number }[];
  recentEvents: {
    id: number;
    api_id: string;
    api_name: string;
    category: string;
    status_code: number;
    latency_ms: number;
    is_error: number;
    via_proxy: number;
    created_at: string;
  }[];
  messages: {
    id: string;
    name: string;
    topic: string;
    channel: string;
    contact: string;
    message: string;
    created_at: string;
  }[];
  submissions: {
    id: string;
    name: string;
    category: string;
    description: string;
    test_url: string;
    docs_url?: string | null;
    auth: string;
    cors_ready: number;
    votes: number;
    submitter?: string | null;
    status: string;
    created_at: string;
  }[];
}

const SESSION_KEY = 'fetchly_admin_pass_v1';
const CACHE_KEY = 'fetchly_admin_cache_v1';
const THEME_KEY = 'fetchly_admin_theme_v1';

interface AdminAnalyticsDashboardProps {
  totalCatalogApis: number;
  totalCategories: number;
}

export const AdminAnalyticsDashboard: React.FC<AdminAnalyticsDashboardProps> = ({
  totalCatalogApis,
  totalCategories,
}) => {
  const [theme, setTheme] = useState<AdminTheme>(() => {
    if (typeof window === 'undefined') return 'dark';
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [password, setPassword] = useState('');
  const [storedPass, setStoredPass] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return sessionStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalyticsPayload | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      return raw ? (JSON.parse(raw) as AnalyticsPayload) : null;
    } catch {
      return null;
    }
  });
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [apiSearch, setApiSearch] = useState('');

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: AdminTheme = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Pitch-black OLED Dark vs Calm Warm-Paper Light palette
  const p =
    theme === 'dark'
      ? {
          bg: '#000000',
          sidebar: '#040405',
          panel: '#08080A',
          panelHover: '#0F0F12',
          input: '#000000',
          border: '#1A1A1F',
          borderSubtle: '#141418',
          text: '#FFFFFF',
          textSoft: '#D4D4D8',
          muted: '#7E7E87',
          track: '#151519',
          activeNav: '#141418',
          accent: '#FC4628',
          ok: '#10B981',
        }
      : {
          bg: '#FAFAF8',
          sidebar: '#FFFFFF',
          panel: '#FFFFFF',
          panelHover: '#F4F4F0',
          input: '#FAFAF8',
          border: '#E5E5E0',
          borderSubtle: '#ECECE7',
          text: '#141413',
          textSoft: '#2E2E2B',
          muted: '#6B6B66',
          track: '#EAEAE4',
          activeNav: '#F2F2EE',
          accent: '#FC4628',
          ok: '#059669',
        };

  const fetchAnalytics = useCallback(async (pass: string) => {
    setLoading(true);
    setAuthError('');
    try {
      const res = await fetch(`${ASSISTANT_URL}/admin/analytics`, {
        headers: { 'X-Admin-Password': pass },
      });
      if (res.status === 401) {
        setAuthError('Invalid admin password.');
        setStoredPass(null);
        setData(null);
        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(CACHE_KEY);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: AnalyticsPayload = await res.json();
      setData(json);
      setStoredPass(pass);
      sessionStorage.setItem(SESSION_KEY, pass);
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(json));
      } catch {
        // ignore storage quota
      }
      setLastSynced(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      setAuthError('Could not connect to Cloudflare Worker.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) fetchAnalytics(saved);
    } catch {
      // ignore
    }
  }, [fetchAnalytics]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    fetchAnalytics(password.trim());
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(CACHE_KEY);
    setStoredPass(null);
    setData(null);
    setPassword('');
  };

  const handleExportSnapshot = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fetchly-analytics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredTopApis = useMemo(() => {
    if (!data) return [];
    const q = apiSearch.trim().toLowerCase();
    if (!q) return data.topApis;
    return data.topApis.filter(
      (a) =>
        a.api_name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.api_id.toLowerCase().includes(q)
    );
  }, [data, apiSearch]);

  // ─── Auth Gate (ONLY shown when not authenticated — NEVER flashes while loading an active session) ───
  if (!storedPass) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4 transition-colors"
        style={{ backgroundColor: p.bg, color: p.text }}
      >
        <div
          className="w-full max-w-sm rounded-2xl border p-7 space-y-6"
          style={{ backgroundColor: p.panel, borderColor: p.border }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <img src="/favicon.svg" alt="Fetchly" className="w-6 h-6" />
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#FC4628]">
                  Fetchly Console
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight">Admin Observability</h1>
              <p className="text-xs leading-relaxed" style={{ color: p.muted }}>
                Private real-time telemetry, Cloudflare D1 metrics, submissions queue, and contact inbox.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              className="p-1.5 transition-opacity hover:opacity-80 cursor-pointer"
              style={{ color: p.muted }}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-pass" className="block text-xs font-medium" style={{ color: p.textSoft }}>
                Admin Password
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: p.muted }} />
                <input
                  id="admin-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter console password"
                  autoFocus
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: p.input,
                    borderColor: p.border,
                    color: p.text,
                  }}
                />
              </div>
            </div>

            {authError && <p className="text-xs text-red-500">{authError}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl text-sm font-semibold disabled:opacity-60 transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: theme === 'dark' ? '#FFFFFF' : '#141413',
                color: theme === 'dark' ? '#000000' : '#FFFFFF',
              }}
            >
              {loading ? 'Authenticating…' : 'Unlock Console'}
            </button>
          </form>

          <div
            className="pt-3 border-t flex items-center justify-between text-[11px] font-mono"
            style={{ borderColor: p.border, color: p.muted }}
          >
            <span>Cloudflare D1 Edge</span>
            <a href="/" className="hover:underline">
              ← Back to Fetchly
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ─── Authenticated Session Loading Skeleton (if session exists but first fetch hasn't resolved yet) ───
  if (!data) {
    return (
      <div
        className="min-h-screen flex transition-colors"
        style={{ backgroundColor: p.bg, color: p.text }}
      >
        <aside
          className="hidden lg:block w-64 shrink-0 border-r p-4 space-y-4 animate-pulse"
          style={{ backgroundColor: p.sidebar, borderColor: p.border }}
        >
          <div className="h-6 w-28 rounded" style={{ backgroundColor: p.track }} />
          <div className="space-y-2 pt-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 w-full rounded-lg" style={{ backgroundColor: p.track }} />
            ))}
          </div>
        </aside>
        <div className="flex-1 p-6 sm:p-8 space-y-6 animate-pulse max-w-[1360px] mx-auto">
          <div className="h-6 w-40 rounded" style={{ backgroundColor: p.track }} />
          <div className="grid grid-cols-2 xl:grid-cols-4 border-y py-6 gap-6" style={{ borderColor: p.border }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 w-24 rounded" style={{ backgroundColor: p.track }} />
                <div className="h-8 w-20 rounded" style={{ backgroundColor: p.track }} />
              </div>
            ))}
          </div>
          <div className="h-64 w-full rounded-xl border" style={{ backgroundColor: p.panel, borderColor: p.border }} />
        </div>
      </div>
    );
  }

  // ─── Chart Geometry (14-Day Requests Area Chart) ───
  const series =
    data.dailySeries.length > 0
      ? data.dailySeries
      : [{ date: 'Today', requests: 0, errors: 0, avgLatency: 0 }];
  const maxReq = Math.max(1, ...series.map((d) => d.requests));
  const chartW = 680;
  const chartH = 185;
  const padX = 16;
  const padY = 18;

  const points = series.map((d, idx) => {
    const x =
      series.length === 1
        ? chartW / 2
        : padX + (idx / (series.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (d.requests / maxReq) * (chartH - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points.map((pItem, i) => `${i === 0 ? 'M' : 'L'} ${pItem.x.toFixed(1)} ${pItem.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartH - padY} L ${points[0].x.toFixed(1)} ${chartH - padY} Z`;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 size={15} /> },
    { id: 'telemetry', label: 'API Telemetry', icon: <Activity size={15} />, badge: data.topApis.length },
    { id: 'stream', label: 'Live Stream', icon: <Radio size={15} />, badge: data.recentEvents.length },
    { id: 'submissions', label: 'Submissions', icon: <ThumbsUp size={15} />, badge: data.summary.totalSubmissions },
    { id: 'inbox', label: 'Contact Inbox', icon: <Inbox size={15} />, badge: data.summary.totalMessages },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div
        className="h-14 px-4 border-b flex items-center justify-between"
        style={{ borderColor: p.border }}
      >
        <a href="/" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="Fetchly" className="w-5 h-5" />
          <span className="text-sm font-bold tracking-tight" style={{ color: p.text }}>
            Fetchly
          </span>
          <span className="text-[10px] font-mono font-bold text-[#FC4628] tracking-wider">
            CONSOLE
          </span>
        </a>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden cursor-pointer"
          style={{ color: p.muted }}
          aria-label="Close navigation"
        >
          <X size={16} />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 p-3 overflow-y-auto space-y-1">
        <p className="px-2.5 pt-2 pb-1.5 text-[10px] font-mono uppercase tracking-wider" style={{ color: p.muted }}>
          Observability
        </p>
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileNavOpen(false);
              }}
              className="w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? p.activeNav : 'transparent',
                color: active ? p.text : p.muted,
                fontWeight: active ? 600 : 500,
              }}
            >
              <span className="flex items-center gap-2.5">
                <span style={{ color: active ? p.accent : p.muted }}>{item.icon}</span>
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="text-[10px] font-mono" style={{ color: active ? p.text : p.muted }}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Live Telemetry Snapshot inside Sidebar */}
        <div className="pt-5 px-2.5">
          <p className="pb-2 text-[10px] font-mono uppercase tracking-wider" style={{ color: p.muted }}>
            Live Snapshot
          </p>
          <div className="divide-y text-[11px] font-mono border-y" style={{ borderColor: p.border }}>
            <div className="py-2 flex items-center justify-between">
              <span style={{ color: p.muted }}>Catalog</span>
              <span className="font-semibold" style={{ color: p.text }}>
                {totalCatalogApis} · {totalCategories}c
              </span>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span style={{ color: p.muted }}>24h Traffic</span>
              <span className="font-semibold text-[#FC4628]">{data.summary.requests24h} req</span>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span style={{ color: p.muted }}>Uptime Rate</span>
              <span className="font-semibold" style={{ color: p.ok }}>
                {data.summary.successRate}%
              </span>
            </div>
          </div>
        </div>

        {/* Platform & Admin Shortcuts */}
        <p className="px-2.5 pt-5 pb-1.5 text-[10px] font-mono uppercase tracking-wider" style={{ color: p.muted }}>
          Workspace Links
        </p>
        {[
          { href: '/review/fetchly/performance', label: 'Review Moderation', icon: <Star size={14} /> },
          { href: '/explorer', label: 'API Explorer', icon: <Layers size={14} /> },
          { href: '/status', label: 'Status Board', icon: <Shield size={14} /> },
          { href: '/submit', label: 'Community Queue', icon: <MessageSquare size={14} /> },
          { href: '/tools', label: 'JSON & cURL Tools', icon: <Wrench size={14} /> },
        ].map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-opacity hover:opacity-80"
            style={{ color: p.muted }}
          >
            <span className="flex items-center gap-2.5">
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </span>
            <ArrowUpRight size={12} />
          </a>
        ))}
      </nav>

      {/* Footer Edge Status + Sign Out */}
      <div className="p-3 border-t space-y-2" style={{ borderColor: p.border }}>
        <div className="px-2.5 py-1.5 flex items-center justify-between text-[11px] font-mono">
          <span className="flex items-center gap-1.5" style={{ color: p.ok }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: p.ok }} />
            D1 Edge Live
          </span>
          <span style={{ color: p.muted }}>v1</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium hover:text-red-500 flex items-center gap-2 transition-colors cursor-pointer"
          style={{ color: p.muted }}
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen flex transition-colors duration-150"
      style={{ backgroundColor: p.bg, color: p.text }}
    >
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block w-64 shrink-0 border-r sticky top-0 h-screen"
        style={{ backgroundColor: p.sidebar, borderColor: p.border }}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/75 backdrop-blur-sm flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside
            className="w-64 h-full border-r"
            style={{ backgroundColor: p.sidebar, borderColor: p.border }}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header
          className="h-14 px-4 sm:px-7 border-b sticky top-0 z-30 flex items-center justify-between gap-3 backdrop-blur-md"
          style={{
            backgroundColor: theme === 'dark' ? 'rgba(0,0,0,0.88)' : 'rgba(250,250,248,0.88)',
            borderColor: p.border,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden cursor-pointer"
              style={{ color: p.muted }}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="text-sm font-semibold truncate" style={{ color: p.text }}>
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            {lastSynced && (
              <span className="hidden md:inline text-[11px] font-mono" style={{ color: p.muted }}>
                · Synced {lastSynced}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleExportSnapshot}
              title="Export analytics JSON snapshot"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
              style={{ backgroundColor: p.panel, borderColor: p.border, color: p.textSoft }}
            >
              <Download size={12} />
              <span className="hidden sm:inline">Export</span>
            </button>

            <button
              type="button"
              onClick={() => fetchAnalytics(storedPass)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
              style={{ backgroundColor: p.panel, borderColor: p.border, color: p.textSoft }}
            >
              <RefreshCw size={12} className={loading ? 'animate-spin text-[#FC4628]' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Light / Pitch-Black Dark Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              aria-label="Toggle Light and Dark mode"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-opacity hover:opacity-80 cursor-pointer"
              style={{ backgroundColor: p.panel, borderColor: p.border, color: p.text }}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1360px] w-full mx-auto space-y-8">
          {/* ─── OVERVIEW TAB ─── */}
          {tab === 'overview' && (
            <>
              {/* Cardless Horizontal Hairline KPI Strip (No Boxed Cards — Only Clean Divider Lines) */}
              <div
                className="grid grid-cols-2 xl:grid-cols-4 border-y"
                style={{ borderColor: p.border }}
              >
                {/* Metric 1 */}
                <div
                  className="py-5 pr-4 sm:pr-6 xl:pl-0 border-r border-b xl:border-b-0 space-y-1.5"
                  style={{ borderColor: p.border }}
                >
                  <div className="flex items-center justify-between text-xs" style={{ color: p.muted }}>
                    <span>Live API Requests</span>
                    <Activity size={13} className="text-[#FC4628]" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight" style={{ color: p.text }}>
                    {data.summary.totalRequests.toLocaleString()}
                  </div>
                  <p className="text-[11px] font-mono" style={{ color: p.ok }}>
                    +{data.summary.requests24h} in last 24h
                  </p>
                </div>

                {/* Metric 2 */}
                <div
                  className="py-5 pl-4 sm:px-6 border-b xl:border-b-0 xl:border-r space-y-1.5"
                  style={{ borderColor: p.border }}
                >
                  <div className="flex items-center justify-between text-xs" style={{ color: p.muted }}>
                    <span>Avg Edge Latency</span>
                    <Clock size={13} className="text-sky-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight" style={{ color: p.text }}>
                    {data.summary.avgLatencyMs}
                    <span className="text-sm font-normal ml-1" style={{ color: p.muted }}>
                      ms
                    </span>
                  </div>
                  <p className="text-[11px] font-mono" style={{ color: p.muted }}>
                    Mean round-trip time
                  </p>
                </div>

                {/* Metric 3 */}
                <div
                  className="py-5 pr-4 sm:px-6 border-r space-y-1.5"
                  style={{ borderColor: p.border }}
                >
                  <div className="flex items-center justify-between text-xs" style={{ color: p.muted }}>
                    <span>Success Rate</span>
                    <CheckCircle2 size={13} style={{ color: p.ok }} />
                  </div>
                  <div
                    className="text-2xl sm:text-3xl font-bold font-mono tracking-tight"
                    style={{ color: p.ok }}
                  >
                    {data.summary.successRate}%
                  </div>
                  <p className="text-[11px] font-mono" style={{ color: p.muted }}>
                    Error rate: {data.summary.errorRate}%
                  </p>
                </div>

                {/* Metric 4 */}
                <div className="py-5 pl-4 sm:pl-6 xl:pr-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs" style={{ color: p.muted }}>
                    <span>CORS Proxy Routed</span>
                    <Cloud size={13} className="text-amber-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight" style={{ color: p.text }}>
                    {data.summary.proxyRate}%
                  </div>
                  <p className="text-[11px] font-mono" style={{ color: p.muted }}>
                    {data.summary.totalSubmissions} proposals · {data.summary.totalMessages} inbox
                  </p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* 14-Day Traffic Area Chart */}
                <div
                  className="xl:col-span-8 rounded-xl border p-5 space-y-4"
                  style={{ backgroundColor: p.panel, borderColor: p.border }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold" style={{ color: p.text }}>
                        Live Explorer Traffic (14 Days)
                      </h2>
                      <p className="text-xs" style={{ color: p.muted }}>
                        Daily live requests executed across Fetchly Explorer
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-[#FC4628]">Peak: {maxReq} req/day</span>
                  </div>

                  <div className="w-full overflow-x-auto">
                    <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-48 block">
                      <defs>
                        <linearGradient id="fetchlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#FC4628" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#FC4628" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {[0.25, 0.5, 0.75].map((ratio) => (
                        <line
                          key={ratio}
                          x1={padX}
                          x2={chartW - padX}
                          y1={padY + ratio * (chartH - padY * 2)}
                          y2={padY + ratio * (chartH - padY * 2)}
                          stroke={p.border}
                          strokeDasharray="3 3"
                        />
                      ))}
                      <path d={areaPath} fill="url(#fetchlyAreaGrad)" />
                      <path d={linePath} fill="none" stroke="#FC4628" strokeWidth="2" />
                      {points.map((pt) => (
                        <g key={pt.date}>
                          <circle cx={pt.x} cy={pt.y} r="3.2" fill="#FC4628" stroke={p.panel} strokeWidth="1.5">
                            <title>{`${pt.date}: ${pt.requests} requests (${pt.avgLatency}ms avg)`}</title>
                          </circle>
                        </g>
                      ))}
                    </svg>
                  </div>

                  <div
                    className="flex items-center justify-between text-[10.5px] font-mono pt-2 border-t"
                    style={{ borderColor: p.borderSubtle, color: p.muted }}
                  >
                    <span>{series[0]?.date}</span>
                    <span>{series[series.length - 1]?.date}</span>
                  </div>
                </div>

                {/* Top Categories Breakdown */}
                <div
                  className="xl:col-span-4 rounded-xl border p-5 space-y-4"
                  style={{ backgroundColor: p.panel, borderColor: p.border }}
                >
                  <div>
                    <h2 className="text-sm font-semibold" style={{ color: p.text }}>
                      Top Categories
                    </h2>
                    <p className="text-xs" style={{ color: p.muted }}>
                      Most active API categories by runs
                    </p>
                  </div>
                  {data.topCategories.length === 0 ? (
                    <p className="text-xs py-8 text-center" style={{ color: p.muted }}>
                      Run a few requests in Explorer to populate category telemetry.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.topCategories.map((cat) => {
                        const maxCat = Math.max(1, data.topCategories[0].requests);
                        const pct = Math.round((cat.requests / maxCat) * 100);
                        return (
                          <div key={cat.category} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium truncate" style={{ color: p.textSoft }}>
                                {cat.category}
                              </span>
                              <span className="font-mono text-[11px]" style={{ color: p.muted }}>
                                {cat.requests} · {cat.avg_latency}ms
                              </span>
                            </div>
                            <div
                              className="h-1.5 rounded-full overflow-hidden"
                              style={{ backgroundColor: p.track }}
                            >
                              <div
                                className="h-full rounded-full bg-[#FC4628]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ─── API TELEMETRY TABLE TAB ─── */}
          {tab === 'telemetry' && (
            <div
              className="rounded-xl border overflow-hidden"
              style={{ backgroundColor: p.panel, borderColor: p.border }}
            >
              <div
                className="p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{ borderColor: p.border }}
              >
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: p.text }}>
                    Endpoint Performance Leaderboard
                  </h2>
                  <p className="text-xs" style={{ color: p.muted }}>
                    Real requests, latency, and error rates per API
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: p.muted }} />
                  <input
                    type="text"
                    value={apiSearch}
                    onChange={(e) => setApiSearch(e.target.value)}
                    placeholder="Filter APIs..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border text-xs focus:outline-none"
                    style={{ backgroundColor: p.input, borderColor: p.border, color: p.text }}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead
                    className="border-b text-[11px] font-mono uppercase"
                    style={{ borderColor: p.border, color: p.muted, backgroundColor: p.sidebar }}
                  >
                    <tr>
                      <th className="py-3 px-4">API</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Requests</th>
                      <th className="py-3 px-4 text-right">Avg Latency</th>
                      <th className="py-3 px-4 text-right">Error %</th>
                      <th className="py-3 px-4 text-right">Proxy %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: p.borderSubtle }}>
                    {filteredTopApis.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center" style={{ color: p.muted }}>
                          No telemetry recorded yet.
                        </td>
                      </tr>
                    ) : (
                      filteredTopApis.map((row) => (
                        <tr key={row.api_id} style={{ borderColor: p.borderSubtle }}>
                          <td className="py-3 px-4 font-semibold" style={{ color: p.text }}>
                            <a href={`/explorer/${row.api_id}`} className="hover:text-[#FC4628] transition-colors">
                              {row.api_name}
                            </a>
                          </td>
                          <td className="py-3 px-4" style={{ color: p.muted }}>
                            {row.category}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold" style={{ color: p.text }}>
                            {row.requests}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-sky-500">{row.avg_latency} ms</td>
                          <td
                            className="py-3 px-4 text-right font-mono"
                            style={{ color: row.error_rate > 10 ? '#EF4444' : p.ok }}
                          >
                            {row.error_rate}%
                          </td>
                          <td className="py-3 px-4 text-right font-mono" style={{ color: p.muted }}>
                            {row.proxy_rate}%
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ─── LIVE STREAM TAB ─── */}
          {tab === 'stream' && (
            <div
              className="rounded-xl border overflow-hidden"
              style={{ backgroundColor: p.panel, borderColor: p.border }}
            >
              <div className="p-4 sm:p-5 border-b" style={{ borderColor: p.border }}>
                <h2 className="text-sm font-semibold" style={{ color: p.text }}>
                  Recent Live Requests
                </h2>
                <p className="text-xs" style={{ color: p.muted }}>
                  Latest 35 executions logged from Explorer
                </p>
              </div>
              <div className="divide-y font-mono text-xs" style={{ borderColor: p.borderSubtle }}>
                {data.recentEvents.length === 0 ? (
                  <p className="py-10 text-center" style={{ color: p.muted }}>
                    No live events recorded yet.
                  </p>
                ) : (
                  data.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2"
                      style={{ borderColor: p.borderSubtle }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="font-bold w-10"
                          style={{ color: ev.is_error ? '#EF4444' : p.ok }}
                        >
                          {ev.status_code || 'ERR'}
                        </span>
                        <span className="font-sans font-semibold truncate" style={{ color: p.text }}>
                          {ev.api_name}
                        </span>
                        <span className="hidden sm:inline" style={{ color: p.muted }}>
                          · {ev.category}
                        </span>
                        {ev.via_proxy === 1 && (
                          <span className="text-[10px] font-bold text-amber-500">PROXY</span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-[11px]" style={{ color: p.muted }}>
                        <span>{ev.latency_ms} ms</span>
                        <span>{ev.created_at}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ─── SUBMISSIONS TAB ─── */}
          {tab === 'submissions' && (
            <div className="divide-y border-y" style={{ borderColor: p.border }}>
              {data.submissions.length === 0 ? (
                <div className="py-10 text-center text-xs" style={{ color: p.muted }}>
                  No community API submissions yet.
                </div>
              ) : (
                data.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    style={{ borderColor: p.border }}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold" style={{ color: p.text }}>
                          {sub.name}
                        </h3>
                        <span className="text-[11px] font-mono text-[#FC4628]">{sub.category}</span>
                        <span className="text-[11px] font-mono" style={{ color: p.muted }}>
                          · {sub.auth}
                        </span>
                        {sub.cors_ready === 1 && (
                          <span className="text-[11px] font-mono" style={{ color: p.ok }}>
                            · CORS
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: p.muted }}>
                        {sub.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-mono" style={{ color: p.muted }}>
                        <a
                          href={sub.test_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-500 hover:underline inline-flex items-center gap-1 truncate max-w-md"
                        >
                          <span>{sub.test_url}</span>
                          <ExternalLink size={10} />
                        </a>
                        <span>{sub.created_at}</span>
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold shrink-0 self-start"
                      style={{ backgroundColor: p.panel, borderColor: p.border, color: p.text }}
                    >
                      <ThumbsUp size={12} className="text-[#FC4628]" />
                      <span>{sub.votes}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ─── CONTACT INBOX TAB ─── */}
          {tab === 'inbox' && (
            <div className="divide-y border-y" style={{ borderColor: p.border }}>
              {data.messages.length === 0 ? (
                <div className="py-10 text-center text-xs" style={{ color: p.muted }}>
                  No contact messages yet.
                </div>
              ) : (
                data.messages.map((msg) => (
                  <div key={msg.id} className="py-5 space-y-2" style={{ borderColor: p.border }}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold" style={{ color: p.text }}>
                          {msg.name}
                        </span>
                        <span className="text-[11px] font-mono text-[#FC4628]">{msg.topic}</span>
                      </div>
                      <span className="text-[11px] font-mono" style={{ color: p.muted }}>
                        {msg.created_at}
                      </span>
                    </div>
                    <p className="text-xs font-mono" style={{ color: p.muted }}>
                      Reply via {msg.channel}:{' '}
                      <span style={{ color: p.text }}>{msg.contact}</span>
                    </p>
                    <p
                      className="text-xs sm:text-[13px] whitespace-pre-wrap leading-relaxed pt-1"
                      style={{ color: p.textSoft }}
                    >
                      {msg.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminAnalyticsDashboard;
