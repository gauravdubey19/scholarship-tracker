"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import {
    PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
    LineChart, Line, XAxis, YAxis, CartesianGrid, Legend,
    BarChart, Bar, ScatterChart, Scatter, ZAxis
} from 'recharts';
import { TrendingUp, TrendingDown, Award, DollarSign, Filter, RefreshCw, Users, BookOpen } from 'lucide-react';

const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#0ea5e9', '#ec4899'];

// ── Simulated dataset (used when API returns no data) ──
const SIM_STATUS = [
    { name: 'Submitted', value: 18 },
    { name: 'Doc Verification', value: 22 },
    { name: 'Bank Verification', value: 15 },
    { name: 'Allocated', value: 10 },
    { name: 'Sanctioned', value: 12 },
    { name: 'Fund Released', value: 35 },
    { name: 'Rejected', value: 8 },
];
const SIM_TREND = [
    { month: 'Oct 2024', total: 8, accepted: 2, rejected: 1 },
    { month: 'Nov 2024', total: 12, accepted: 4, rejected: 2 },
    { month: 'Dec 2024', total: 6, accepted: 1, rejected: 1 },
    { month: 'Jan 2025', total: 15, accepted: 6, rejected: 3 },
    { month: 'Feb 2025', total: 18, accepted: 7, rejected: 2 },
    { month: 'Mar 2025', total: 22, accepted: 9, rejected: 4 },
    { month: 'Apr 2025', total: 14, accepted: 5, rejected: 3 },
    { month: 'May 2025', total: 9, accepted: 3, rejected: 2 },
    { month: 'Jun 2025', total: 16, accepted: 6, rejected: 2 },
];
const SIM_TOP = [
    { title: 'Azim Premji Foundation', application_count: 12 },
    { title: 'Sitaram Jindal Foundation', application_count: 10 },
    { title: 'Central Sector Scholarship', application_count: 9 },
    { title: 'PM Scholarship Scheme', application_count: 8 },
    { title: 'Nat. Means-cum-Merit', application_count: 6 },
    { title: 'AICTE Pragati', application_count: 5 },
];
// Heatmap: rows = months, cols = scholarship types
const HEATMAP_MONTHS = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const HEATMAP_SCHOLARSHIPS = ['Azim Premji', 'Sitaram Jindal', 'PM Scheme', 'Central Sector', 'NM-Merit', 'AICTE'];
const HEATMAP_DATA = [
    [2, 1, 1, 2, 1, 1], [3, 2, 2, 2, 2, 1], [1, 1, 1, 1, 1, 1],
    [4, 2, 2, 3, 2, 2], [4, 3, 3, 3, 3, 2], [5, 3, 3, 4, 4, 3],
    [3, 2, 2, 3, 2, 2], [2, 2, 1, 2, 1, 1], [4, 2, 2, 3, 3, 2],
];

const SIM_COMMUNITY = [
    { community: 'General', count: 15 },
    { community: 'OBC', count: 14 },
    { community: 'SC', count: 10 },
    { community: 'ST', count: 6 },
    { community: 'EWS', count: 5 },
];

const SIM_FUNDS = [
    { year: '2023', amount: 120000 },
    { year: '2024', amount: 280000 },
    { year: '2025', amount: 440000 },
];

const SCHOLARSHIP_OPTIONS = ['all', 'Azim Premji Foundation', 'Sitaram Jindal Foundation', 'PM Scholarship Scheme', 'Central Sector Scholarship', 'National Means-cum-Merit', 'AICTE Pragati Scholarship'];
const YEAR_OPTIONS = ['all', '2023', '2024', '2025', '2026'];
const COMMUNITY_OPTIONS = ['all', 'General', 'OBC', 'SC', 'ST', 'EWS'];

export default function AnalyticsPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [successRate, setSuccessRate] = useState<any>(null);
    const [statusData, setStatusData] = useState<any[]>(SIM_STATUS);
    const [trend, setTrend] = useState<any[]>(SIM_TREND);
    const [topScholarships, setTopScholarships] = useState<any[]>(SIM_TOP);
    const [communityData, setCommunityData] = useState<any[]>(SIM_COMMUNITY);
    const [fundData, setFundData] = useState<any[]>(SIM_FUNDS);
    const [loading, setLoading] = useState(true);

    const [filterScholarship, setFilterScholarship] = useState('all');
    const [filterYear, setFilterYear] = useState('all');
    const [filterCommunity, setFilterCommunity] = useState('all');

    useEffect(() => {
        if (!isLoading && !user) router.push('/login');
    }, [user, isLoading, router]);

    const fetchData = (filters?: { scholarship?: string; year?: string; community?: string }) => {
        setLoading(true);
        const q = new URLSearchParams();
        if (filters?.scholarship && filters.scholarship !== 'all') q.set('scholarship', filters.scholarship);
        if (filters?.year && filters.year !== 'all') q.set('year', filters.year);
        if (filters?.community && filters.community !== 'all') q.set('community', filters.community);

        Promise.all([
            api.get('/analytics/success-rate').catch(() => null),
            api.get(`/analytics/stats?${q}`).catch(() => null),
            api.get(`/analytics/monthly-trend?${q}`).catch(() => null),
            api.get(`/analytics/top-scholarships?${q}`).catch(() => null),
        ]).then(([rateRes, statsRes, trendRes, topRes]) => {
            if (rateRes) setSuccessRate(rateRes.data);
            if (statsRes?.data?.length) setStatusData(statsRes.data.map((s: any) => ({ name: s.status, value: s._count })));
            if (trendRes?.data?.length) setTrend(trendRes.data);
            if (topRes?.data?.length) setTopScholarships(topRes.data);
        }).catch(console.error).finally(() => setLoading(false));
    };

    useEffect(() => { if (user) fetchData(); }, [user]);

    if (isLoading || !user) return null;

    const rateCards = successRate ? [
        { label: 'Acceptance Rate', value: `${successRate.acceptance_rate.toFixed(1)}%`, icon: TrendingUp, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
        { label: 'Rejection Rate', value: `${successRate.rejection_rate.toFixed(1)}%`, icon: TrendingDown, color: '#f43f5e', bg: 'rgba(244,63,94,0.12)' },
        { label: 'Submission Rate', value: `${successRate.submission_success_rate.toFixed(1)}%`, icon: Award, color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
        { label: 'Avg. Award', value: `₹${successRate.average_scholarship_amount.toFixed(0)}`, icon: DollarSign, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    ] : [
        { label: 'Total Students', value: '50', icon: Users, color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
        { label: 'Total Applications', value: '120', icon: BookOpen, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
        { label: 'Acceptance Rate', value: '42%', icon: TrendingUp, color: '#a855f7', bg: 'rgba(168,85,247,0.12)' },
        { label: 'Funds Released', value: '₹5,20,000', icon: DollarSign, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    ];

    const chartTooltipStyle = {
        backgroundColor: '#1e2340', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 8, color: '#f1f5f9', fontSize: 13,
    };

    // Heatmap cell coloring: intensity from 0 to 5+
    const heatColor = (val: number) => {
        if (val === 0) return 'rgba(255,255,255,0.03)';
        if (val === 1) return 'rgba(99,102,241,0.2)';
        if (val === 2) return 'rgba(99,102,241,0.35)';
        if (val === 3) return 'rgba(99,102,241,0.55)';
        if (val === 4) return 'rgba(99,102,241,0.75)';
        return 'rgba(99,102,241,0.95)';
    };

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
                    <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Analytics Dashboard</h1>
                    <button onClick={() => fetchData({ scholarship: filterScholarship, year: filterYear, community: filterCommunity })}
                        className="btn-ghost" style={{ padding: '8px 14px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <RefreshCw size={14} /> Refresh
                    </button>
                </div>

                {/* Filters */}
                <div className="glass-card-static" style={{ padding: '12px 16px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
                    <Filter size={13} color="var(--text-muted)" />
                    <select value={filterScholarship} onChange={e => setFilterScholarship(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '6px 10px', minWidth: 180 }}>
                        {SCHOLARSHIP_OPTIONS.map(s => <option key={s} value={s}>{s === 'all' ? 'All Scholarships' : s}</option>)}
                    </select>
                    <select value={filterYear} onChange={e => setFilterYear(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '6px 10px' }}>
                        {YEAR_OPTIONS.map(y => <option key={y} value={y}>{y === 'all' ? 'All Years' : y}</option>)}
                    </select>
                    <select value={filterCommunity} onChange={e => setFilterCommunity(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '6px 10px' }}>
                        {COMMUNITY_OPTIONS.map(c => <option key={c} value={c}>{c === 'all' ? 'All Communities' : c}</option>)}
                    </select>
                    <button onClick={() => fetchData({ scholarship: filterScholarship, year: filterYear, community: filterCommunity })}
                        className="btn-primary" style={{ padding: '7px 14px', fontSize: 12, gap: 5, display: 'flex', alignItems: 'center' }}>
                        <Filter size={12} /> Apply
                    </button>
                    <button onClick={() => { setFilterScholarship('all'); setFilterYear('all'); setFilterCommunity('all'); fetchData(); }}
                        className="btn-ghost" style={{ padding: '7px 10px', fontSize: 12 }}>
                        <RefreshCw size={12} />
                    </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    {/* Rate Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
                        {rateCards.map(({ label, value, icon: Icon, color, bg }) => (
                            <div key={label} className="stat-card">
                                <div className="stat-icon" style={{ background: bg }}>
                                    <Icon size={20} color={color} />
                                </div>
                                <div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 2 }}>{label}</div>
                                    <div className="gradient-text" style={{ fontSize: 24, fontWeight: 800 }}>{value}</div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Charts Row 1: Pie + Line */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
                        {/* Pie Chart */}
                        <div className="glass-card-static" style={{ padding: 24 }}>
                            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>Application Status Distribution</h3>
                            <div style={{ height: 280 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={statusData} cx="50%" cy="45%" innerRadius={60} outerRadius={95} paddingAngle={3} dataKey="value">
                                            {statusData.map((_: any, i: number) => (
                                                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={chartTooltipStyle} />
                                        <Legend wrapperStyle={{ fontSize: 11 }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Line Chart */}
                        <div className="glass-card-static" style={{ padding: 24 }}>
                            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>Application Growth Over Time</h3>
                            <div style={{ height: 280 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={trend}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} />
                                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                                        <Tooltip contentStyle={chartTooltipStyle} />
                                        <Legend wrapperStyle={{ fontSize: 12 }} />
                                        <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', strokeWidth: 0, r: 3 }} />
                                        <Line type="monotone" dataKey="accepted" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', strokeWidth: 0, r: 3 }} />
                                        <Line type="monotone" dataKey="rejected" stroke="#f43f5e" strokeWidth={2} dot={{ fill: '#f43f5e', strokeWidth: 0, r: 3 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Scholarship Popularity Bar */}
                    <div className="glass-card-static" style={{ padding: 24 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>Scholarship Popularity Ranking</h3>
                        <div style={{ height: 240 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={topScholarships} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                                    <YAxis dataKey="title" type="category" width={180} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                                    <Tooltip contentStyle={chartTooltipStyle} />
                                    <Bar dataKey="application_count" fill="#6366f1" radius={[0, 6, 6, 0]}>
                                        {topScholarships.map((_: any, i: number) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Heatmap: Application Activity by Month & Scholarship */}
                    <div className="glass-card-static" style={{ padding: 24 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>
                            Activity Heatmap — Applications by Month &amp; Scholarship
                        </h3>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ borderCollapse: 'separate', borderSpacing: 4, width: '100%' }}>
                                <thead>
                                    <tr>
                                        <th style={{ width: 80, textAlign: 'left', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, padding: '4px 8px' }}> </th>
                                        {HEATMAP_SCHOLARSHIPS.map(s => (
                                            <th key={s} style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, padding: '4px 8px', textAlign: 'center', whiteSpace: 'nowrap' }}>{s}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {HEATMAP_MONTHS.map((month, mi) => (
                                        <tr key={month}>
                                            <td style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600, padding: '4px 8px', whiteSpace: 'nowrap' }}>{month}</td>
                                            {HEATMAP_SCHOLARSHIPS.map((s, si) => {
                                                const val = HEATMAP_DATA[mi]?.[si] ?? 0;
                                                return (
                                                    <td key={s} style={{ padding: '2px' }}>
                                                        <div
                                                            title={`${month} – ${s}: ${val} applications`}
                                                            style={{
                                                                width: 40, height: 32, borderRadius: 5,
                                                                background: heatColor(val),
                                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                fontSize: 11, fontWeight: 700,
                                                                color: val >= 3 ? '#fff' : 'var(--text-muted)',
                                                                cursor: 'default',
                                                            }}
                                                        >{val || ''}</div>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {/* Heatmap legend */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12, fontSize: 11, color: 'var(--text-muted)' }}>
                                <span>Low</span>
                                {[0,1,2,3,4,5].map(v => (
                                    <div key={v} style={{ width: 20, height: 14, borderRadius: 3, background: heatColor(v) }} />
                                ))}
                                <span>High</span>
                            </div>
                        </div>
                    </div>

                    {/* Community Distribution + Fund Allocation */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
                        <div className="glass-card-static" style={{ padding: 24 }}>
                            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>Community Distribution</h3>
                            <div style={{ height: 240 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={communityData} barSize={36}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="community" tick={{ fontSize: 11, fill: '#64748b' }} />
                                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                                        <Tooltip contentStyle={chartTooltipStyle} />
                                        <Bar dataKey="count" radius={[6,6,0,0]}>
                                            {communityData.map((_: any, i: number) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="glass-card-static" style={{ padding: 24 }}>
                            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>Fund Distribution by Year</h3>
                            <div style={{ height: 240 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={fundData} barSize={44}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                                        <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}K`} />
                                        <Tooltip contentStyle={chartTooltipStyle} formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Amount']} />
                                        <Bar dataKey="amount" fill="#0ea5e9" radius={[6,6,0,0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

