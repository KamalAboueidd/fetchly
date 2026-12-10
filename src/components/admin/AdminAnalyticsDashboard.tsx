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
  AlertTriangle,
  Clock,
  Cloud,
  ExternalLink,
  Menu,
  X,
  ArrowUpRight,
  Layers,
  Shield,
  MessageSquare,
} from 'lucide-react';
import { ASSISTANT_URL } from '../../config';

type AdminTab = 'overview' | 'telemetry' | 'stream' | 'submissions' | 'inbox';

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

interface AdminAnalyticsDashboardProps {
  totalCatalogApis: number;
  totalCategories: number;
}

export const AdminAnalyticsDashboard: React.FC<AdminAnalyticsDashboardProps> = ({
  totalCatalogApis,
  totalCategories,
}) => {
  const [password, setPassword] = useState('');
  const [storedPass, setStoredPass] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [apiSearch, setApiSearch] = useState('');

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
        sessionStorage.removeItem(SESSION_KEY);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: AnalyticsPayload = await res.json();
      setData(json);
      setStoredPass(pass);
      sessionStorage.setItem(SESSION_KEY, pass);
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
    setStoredPass(null);
    setData(null);
    setPassword('');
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

  // ─── Auth Gate (Vercel-style minimal obsidian login) ───
  if (!storedPass || !data) {
    return (
      <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl border border-[#222228] bg-[#111114] p-7 space-y-6 shadow-2xl">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <img src="/favicon.svg" alt="Fetchly" className="w-6 h-6" />
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#FC4628]">
                Fetchly Console
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">Admin Observability</h1>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Private real-time telemetry, Cloudflare D1 metrics, submissions queue, and contact inbox.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-pass" className="block text-xs font-medium text-[#D4D4D8]">
                Admin Password
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" />
                <input
                  id="admin-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter console password"
                  autoFocus
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#09090B] border border-[#27272A] text-sm text-white placeholder:text-[#52525B] focus:outline-none focus:border-[#FC4628]"
                />
              </div>
            </div>

            {authError && <p className="text-xs text-red-400">{authError}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl bg-[#FAFAFA] text-[#09090B] text-sm font-semibold hover:bg-white/90 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? 'Authenticating…' : 'Unlock Console'}
            </button>
          </form>

          <div className="pt-2 border-t border-[#222228] flex items-center justify-between text-[11px] font-mono text-[#71717A]">
            <span>Cloudflare D1 Edge</span>
            <a href="/" className="hover:text-white transition-colors">
              ← Back to Fetchly
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ─── Chart Geometry (14-Day Requests Area Chart) ───
  const series = data.dailySeries.length > 0 ? data.dailySeries : [{ date: 'Today', requests: 0, errors: 0, avgLatency: 0 }];
  const maxReq = Math.max(1, ...series.map((d) => d.requests));
  const chartW = 680;
  const chartH = 180;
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

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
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
      <div className="h-14 px-4 border-b border-[#222228] flex items-center justify-between">
        <a href="/" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="Fetchly" className="w-5 h-5" />
          <span className="text-sm font-bold tracking-tight text-white">Fetchly</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#FC4628]/15 text-[#FC4628] font-semibold">
            ADMIN
          </span>
        </a>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden text-[#A1A1AA] hover:text-white cursor-pointer"
          aria-label="Close navigation"
        >
          <X size={16} />
        </button>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 p-3 space-y-1">
        <p className="px-2.5 pt-2 pb-1.5 text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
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
              className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D1D22] text-white font-semibold'
                  : 'text-[#A1A1AA] hover:text-white hover:bg-[#16161A]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className={active ? 'text-[#FC4628]' : 'text-[#71717A]'}>{item.icon}</span>
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="text-[10px] font-mono text-[#71717A]">{item.badge}</span>
              )}
            </button>
          );
        })}

        <p className="px-2.5 pt-5 pb-1.5 text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
          Platform Links
        </p>
        <a
          href="/explorer"
          className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-[#16161A] flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Layers size={15} className="text-[#71717A]" />
            <span>API Explorer</span>
          </span>
          <ArrowUpRight size={12} className="text-[#52525B]" />
        </a>
        <a
          href="/status"
          className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-[#16161A] flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Shield size={15} className="text-[#71717A]" />
            <span>Status Board</span>
          </span>
          <ArrowUpRight size={12} className="text-[#52525B]" />
        </a>
        <a
          href="/submit"
          className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-[#16161A] flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <MessageSquare size={15} className="text-[#71717A]" />
            <span>Community Queue</span>
          </span>
          <ArrowUpRight size={12} className="text-[#52525B]" />
        </a>
      </nav>

      {/* Footer Sign Out */}
      <div className="p-3 border-t border-[#222228] space-y-2">
        <div className="px-2.5 py-1.5 rounded-lg bg-[#141418] border border-[#222228] flex items-center justify-between text-[11px] font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            D1 Edge Live
          </span>
          <span className="text-[#71717A]">{totalCatalogApis} APIs</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[#A1A1AA] hover:text-red-400 flex items-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-[#222228] bg-[#0C0C0F] sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/70 backdrop-blur-sm flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside className="w-64 h-full bg-[#0C0C0F] border-r border-[#222228]">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 px-4 sm:px-7 border-b border-[#222228] bg-[#09090B]/90 backdrop-blur sticky top-0 z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden text-[#A1A1AA] hover:text-white cursor-pointer"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="text-sm font-semibold text-white truncate">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <span className="hidden sm:inline text-[11px] font-mono text-[#71717A]">
              · {totalCatalogApis} APIs · {totalCategories} Categories
            </span>
          </div>

          <div className="flex items-center gap-3">
            {lastSynced && (
              <span className="hidden sm:inline text-[11px] font-mono text-[#71717A]">
                Synced {lastSynced}
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchAnalytics(storedPass)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#27272A] bg-[#111114] text-xs font-medium text-[#E4E4E7] hover:border-[#3F3F46] transition-colors cursor-pointer"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin text-[#FC4628]' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1360px] w-full mx-auto space-y-6">
          {/* ─── OVERVIEW TAB ─── */}
          {tab === 'overview' && (
            <>
              {/* 4 Vercel-Style KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-[#222228] bg-[#111114] p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                    <span>Live API Requests</span>
                    <Activity size={14} className="text-[#FC4628]" />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-tight">
                    {data.summary.totalRequests.toLocaleString()}
                  </div>
                  <p className="text-[11px] font-mono text-emerald-400">
                    +{data.summary.requests24h} in last 24h
                  </p>
                </div>

                <div className="rounded-xl border border-[#222228] bg-[#111114] p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                    <span>Avg Edge Latency</span>
                    <Clock size={14} className="text-sky-400" />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-tight">
                    {data.summary.avgLatencyMs}
                    <span className="text-sm font-normal text-[#71717A] ml-1">ms</span>
                  </div>
                  <p className="text-[11px] font-mono text-[#71717A]">Mean round-trip time</p>
                </div>

                <div className="rounded-xl border border-[#222228] bg-[#111114] p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                    <span>Success Rate</span>
                    <CheckCircle2 size={14} className="text-emerald-400" />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-tight text-emerald-400">
                    {data.summary.successRate}%
                  </div>
                  <p className="text-[11px] font-mono text-[#71717A]">
                    Error rate: {data.summary.errorRate}%
                  </p>
                </div>

                <div className="rounded-xl border border-[#222228] bg-[#111114] p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                    <span>CORS Proxy Routed</span>
                    <Cloud size={14} className="text-amber-400" />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-tight">
                    {data.summary.proxyRate}%
                  </div>
                  <p className="text-[11px] font-mono text-[#71717A]">
                    {data.summary.totalSubmissions} proposals · {data.summary.totalMessages} messages
                  </p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* 14-Day Traffic Area Chart */}
                <div className="xl:col-span-8 rounded-xl border border-[#222228] bg-[#111114] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-white">Live Explorer Traffic (14 Days)</h2>
                      <p className="text-xs text-[#71717A]">Daily live requests executed across Fetchly Explorer</p>
                    </div>
                    <span className="text-[11px] font-mono text-[#FC4628]">Peak: {maxReq} req/day</span>
                  </div>

                  <div className="w-full overflow-x-auto">
                    <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-48 block">
                      <defs>
                        <linearGradient id="fetchlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#FC4628" stopOpacity="0.32" />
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
                          stroke="#222228"
                          strokeDasharray="3 3"
                        />
                      ))}
                      <path d={areaPath} fill="url(#fetchlyAreaGrad)" />
                      <path d={linePath} fill="none" stroke="#FC4628" strokeWidth="2" />
                      {points.map((p) => (
                        <g key={p.date}>
                          <circle cx={p.x} cy={p.y} r="3.2" fill="#FC4628" stroke="#111114" strokeWidth="1.5">
                            <title>{`${p.date}: ${p.requests} requests (${p.avgLatency}ms avg)`}</title>
                          </circle>
                        </g>
                      ))}
                    </svg>
                  </div>

                  <div className="flex items-center justify-between text-[10.5px] font-mono text-[#71717A] pt-1 border-t border-[#1D1D22]">
                    <span>{series[0]?.date}</span>
                    <span>{series[series.length - 1]?.date}</span>
                  </div>
                </div>

                {/* Top Categories Breakdown */}
                <div className="xl:col-span-4 rounded-xl border border-[#222228] bg-[#111114] p-5 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Top Categories</h2>
                    <p className="text-xs text-[#71717A]">Most active API categories by runs</p>
                  </div>
                  {data.topCategories.length === 0 ? (
                    <p className="text-xs text-[#71717A] py-8 text-center">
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
                              <span className="font-medium text-[#E4E4E7] truncate">{cat.category}</span>
                              <span className="font-mono text-[11px] text-[#A1A1AA]">
                                {cat.requests} · {cat.avg_latency}ms
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#1F1F26] overflow-hidden">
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
            <div className="rounded-xl border border-[#222228] bg-[#111114] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#222228] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">Endpoint Performance Leaderboard</h2>
                  <p className="text-xs text-[#71717A]">Real requests, latency, and error rates per API</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={apiSearch}
                    onChange={(e) => setApiSearch(e.target.value)}
                    placeholder="Filter APIs..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#09090B] border border-[#27272A] text-xs text-white placeholder:text-[#52525B] focus:outline-none focus:border-[#FC4628]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#222228] text-[11px] font-mono uppercase text-[#71717A] bg-[#0E0E11]">
                    <tr>
                      <th className="py-3 px-4">API</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Requests</th>
                      <th className="py-3 px-4 text-right">Avg Latency</th>
                      <th className="py-3 px-4 text-right">Error %</th>
                      <th className="py-3 px-4 text-right">Proxy %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D1D22]">
                    {filteredTopApis.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-[#71717A]">
                          No telemetry recorded yet.
                        </td>
                      </tr>
                    ) : (
                      filteredTopApis.map((row) => (
                        <tr key={row.api_id} className="hover:bg-[#16161B] transition-colors">
                          <td className="py-3 px-4 font-semibold text-white">
                            <a href={`/explorer/${row.api_id}`} className="hover:text-[#FC4628] transition-colors">
                              {row.api_name}
                            </a>
                          </td>
                          <td className="py-3 px-4 text-[#A1A1AA]">{row.category}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-white">{row.requests}</td>
                          <td className="py-3 px-4 text-right font-mono text-sky-400">{row.avg_latency} ms</td>
                          <td
                            className={`py-3 px-4 text-right font-mono ${
                              row.error_rate > 10 ? 'text-red-400 font-bold' : 'text-emerald-400'
                            }`}
                          >
                            {row.error_rate}%
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[#A1A1AA]">{row.proxy_rate}%</td>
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
            <div className="rounded-xl border border-[#222228] bg-[#111114] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#222228]">
                <h2 className="text-sm font-semibold text-white">Recent Live Requests</h2>
                <p className="text-xs text-[#71717A]">Latest 35 executions logged from Explorer</p>
              </div>
              <div className="divide-y divide-[#1D1D22] font-mono text-xs">
                {data.recentEvents.length === 0 ? (
                  <p className="py-10 text-center text-[#71717A]">No live events recorded yet.</p>
                ) : (
                  data.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#16161B]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-bold w-10 ${
                            ev.is_error ? 'text-red-400' : 'text-emerald-400'
                          }`}
                        >
                          {ev.status_code || 'ERR'}
                        </span>
                        <span className="font-sans font-semibold text-white truncate">{ev.api_name}</span>
                        <span className="text-[#71717A] hidden sm:inline">· {ev.category}</span>
                        {ev.via_proxy === 1 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                            PROXY
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-[11px] text-[#A1A1AA]">
                        <span>{ev.latency_ms} ms</span>
                        <span className="text-[#71717A]">{ev.created_at}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ─── SUBMISSIONS TAB ─── */}
          {tab === 'submissions' && (
            <div className="space-y-3">
              {data.submissions.length === 0 ? (
                <div className="rounded-xl border border-[#222228] bg-[#111114] p-10 text-center text-xs text-[#71717A]">
                  No community API submissions yet.
                </div>
              ) : (
                data.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-[#222228] bg-[#111114] p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{sub.name}</h3>
                        <span className="text-[11px] font-mono text-[#FC4628]">{sub.category}</span>
                        <span className="text-[11px] font-mono text-[#71717A]">· {sub.auth}</span>
                        {sub.cors_ready === 1 && (
                          <span className="text-[11px] font-mono text-emerald-400">· CORS</span>
                        )}
                      </div>
                      <p className="text-xs text-[#A1A1AA] leading-relaxed">{sub.description}</p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-mono text-[#71717A]">
                        <a
                          href={sub.test_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:underline inline-flex items-center gap-1 truncate max-w-md"
                        >
                          <span>{sub.test_url}</span>
                          <ExternalLink size={10} />
                        </a>
                        <span>{sub.created_at}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1A20] border border-[#27272A] text-xs font-mono font-bold text-white shrink-0 self-start">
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
            <div className="space-y-3">
              {data.messages.length === 0 ? (
                <div className="rounded-xl border border-[#222228] bg-[#111114] p-10 text-center text-xs text-[#71717A]">
                  No contact messages yet.
                </div>
              ) : (
                data.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-[#222228] bg-[#111114] p-5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-white">{msg.name}</span>
                        <span className="text-[11px] font-mono text-[#FC4628]">{msg.topic}</span>
                      </div>
                      <span className="text-[11px] font-mono text-[#71717A]">{msg.created_at}</span>
                    </div>
                    <p className="text-xs font-mono text-[#A1A1AA]">
                      Reply via {msg.channel}: <span className="text-white">{msg.contact}</span>
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#E4E4E7] whitespace-pre-wrap leading-relaxed pt-1 border-t border-[#1D1D22]">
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
