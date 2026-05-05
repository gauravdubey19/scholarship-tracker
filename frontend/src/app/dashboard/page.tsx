"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import AnalyticsCharts from '@/components/AnalyticsCharts';
import { BookOpen, CheckCircle, Clock, XCircle, Plus, Briefcase, Bell, ArrowRight } from 'lucide-react';

export default function Dashboard() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    const [stats, setStats] = useState({
        total_applications: 0, acceptance_rate: 0, rejection_rate: 0,
        submission_success_rate: 0,
        stats: { accepted: 0, rejected: 0, pending: 0 }
    });
    const [chartData, setChartData] = useState([]);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        if (!isLoading && !user) router.push('/login');
    }, [user, isLoading, router]);

    useEffect(() => {
        if (user) {
            Promise.all([api.get('/analytics/success-rate'), api.get('/analytics/stats')])
                .then(([rateRes, statsRes]) => {
                    setStats(rateRes.data);
                    setChartData(statsRes.data);
                })
                .catch(console.error)
                .finally(() => setLoadingData(false));
        }
    }, [user]);

    if (isLoading || !user) {
        return (
            <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="spinner" />
            </div>
        );
    }

    const statCards = [
        {
            label: 'Total Applications',
            value: stats.total_applications,
            icon: BookOpen,
            color: '#6366f1',
            bg: 'rgba(99,102,241,0.12)',
            suffix: '',
        },
        {
            label: 'Pending Review',
            value: stats.stats.pending,
            icon: Clock,
            color: '#f59e0b',
            bg: 'rgba(245,158,11,0.12)',
            suffix: '',
        },
        {
            label: 'Accepted',
            value: stats.stats.accepted,
            icon: CheckCircle,
            color: '#10b981',
            bg: 'rgba(16,185,129,0.12)',
            suffix: '',
        },
        {
            label: 'Success Rate',
            value: stats.acceptance_rate.toFixed(1),
            icon: XCircle,
            color: '#a855f7',
            bg: 'rgba(168,85,247,0.12)',
            suffix: '%',
        },
    ];

    const quickTools = [
        { label: 'Browse Scholarships', icon: BookOpen, href: '/scholarships', color: '#6366f1' },
        { label: 'My Tracker', icon: Briefcase, href: '/applications', color: '#8b5cf6' },
        { label: '+ Add Custom', icon: Plus, href: '/scholarships/add', color: '#10b981', primary: true },
        { label: 'Notifications', icon: Bell, href: '/notifications', color: '#f59e0b' },
    ];

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                {/* Header */}
                <div style={{ marginBottom: 32 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 4 }}>
                        <div style={{
                            width: 46, height: 46, borderRadius: '50%',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 18, fontWeight: 700, color: 'white',
                            boxShadow: '0 0 16px rgba(99,102,241,0.3)',
                        }}>
                            {user.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>
                                Hello, {user.name.split(' ')[0]}! 👋
                            </h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>Here's your scholarship overview</p>
                        </div>
                    </div>
                </div>

                {loadingData ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="skeleton" style={{ height: 100 }} />
                        ))}
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
                        {/* Stat Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                            {statCards.map(({ label, value, icon: Icon, color, bg, suffix }) => (
                                <div key={label} className="stat-card">
                                    <div className="stat-icon" style={{ background: bg }}>
                                        <Icon size={22} color={color} />
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 2 }}>{label}</div>
                                        <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)' }}>
                                            {value}{suffix}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Charts + Quick Tools */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                            <AnalyticsCharts stats={chartData} />

                            {/* Quick Tools */}
                            <div className="glass-card-static" style={{ padding: 24 }}>
                                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>Quick Tools</h3>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                    {quickTools.map(({ label, icon: Icon, href, color, primary }) => (
                                        <button
                                            key={href}
                                            onClick={() => router.push(href)}
                                            style={{
                                                padding: '16px 12px',
                                                border: primary ? 'none' : '1px solid rgba(255,255,255,0.07)',
                                                borderRadius: 12,
                                                background: primary ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.03)',
                                                cursor: 'pointer',
                                                display: 'flex', alignItems: 'center', gap: 8,
                                                fontSize: 13, fontWeight: 600,
                                                color: primary ? 'white' : 'var(--text-secondary)',
                                                transition: 'background 0.2s, transform 0.15s',
                                                textAlign: 'left',
                                            }}
                                            onMouseEnter={e => {
                                                (e.currentTarget as HTMLElement).style.transform = 'scale(1.02)';
                                                if (!primary) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)';
                                            }}
                                            onMouseLeave={e => {
                                                (e.currentTarget as HTMLElement).style.transform = 'scale(1)';
                                                if (!primary) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)';
                                            }}
                                        >
                                            <Icon size={16} color={primary ? 'white' : color} />
                                            {label}
                                        </button>
                                    ))}
                                </div>

                                <button
                                    onClick={() => router.push('/applications')}
                                    style={{
                                        marginTop: 16, width: '100%', padding: '12px',
                                        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
                                        borderRadius: 10, color: 'var(--indigo)', cursor: 'pointer',
                                        fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                                        transition: 'background 0.15s',
                                    }}
                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.08)')}
                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)')}
                                >
                                    View All Applications <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
