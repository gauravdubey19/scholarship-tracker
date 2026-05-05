"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { Users, BookOpen, Activity, TrendingUp, Shield, Play, Trash2, CheckCircle, AlertCircle, Clock, FileText, Check, X, Send, DollarSign, ChevronRight, Eye, Download, MessageSquare, Search, Filter, BarChart2, RefreshCw, UserCircle } from 'lucide-react';
import { format } from 'date-fns';
import {
    PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    LineChart, Line
} from 'recharts';

interface AdminStats {
    totalUsers: number; totalScholarships: number; totalApplications: number;
    activeUsers: number; applicationsByStatus: { status: string; count: number }[];
    pendingVerifications: number; totalFundsReleased: number;
}
interface UserRow {
    id: string; name: string; email: string; college: string | null;
    role: string; createdAt: string; _count: { applications: number };
}
interface ScholarshipRow {
    id: string; title: string; provider: string; category: string | null;
    education_level: string | null; deadline: string; amount: number | null;
    created_by_admin: boolean;
}
interface ScraperLog {
    id: string; source: string; scholarships_found: number;
    scholarships_added: number; status: string; ran_at: string;
}
interface PendingDocument {
    id: string; application_id: string; document_type: string; file_url: string; uploaded_at: string;
    application: {
        id: string;
        user: { name: string; email: string };
        scholarship: { title: string };
    }
}
interface StudentDocEntry {
    id: string;
    document_type: string;
    file_url: string;
    status: string;
    uploaded_at: string;
    admin_notes: string | null;
    verification_timestamp: string | null;
}
interface StudentAppWithDocs {
    applicationId: string;
    applicationStatus: string;
    community: string | null;
    submissionDate: string;
    student: { id: string; name: string; email: string; college: string | null };
    scholarship: { id: string; title: string; category: string | null; required_documents: string | null };
    documents: StudentDocEntry[];
    totalDocs: number;
    verifiedDocs: number;
    pendingDocs: number;
    rejectedDocs: number;
}
interface AdminAnalyticsData {
    metrics: {
        totalStudents: number; totalApplications: number;
        pendingVerifications: number; approvedApplications: number;
        totalFundsAllocated: number;
    };
    charts: {
        statusDistribution: { name: string; value: number }[];
        scholarshipParticipation: { scholarship: string; count: number }[];
        communityDistribution: { community: string; count: number }[];
        monthlyTrend: { month: string; count: number }[];
        fundAllocation: { year: string; amount: number }[];
    };
    filters: {
        scholarships: { id: string; title: string }[];
        years: number[];
    };
}
interface FullApplication {
    id: string; status: string; fund_status: string | null; transfer_date: string | null; applied_date: string;
    user: { name: string; email: string; community: string | null };
    scholarship: { title: string; amount: number | null };
}

const CATEGORY_BADGE: Record<string, string> = {
    'Merit Based': 'badge-indigo', 'Need Based': 'badge-amber', 'SC/ST/OBC': 'badge-violet',
    'Girl Student': 'badge-sky', 'Minority': 'badge-emerald', 'Sports': 'badge-rose',
};

const PIPELINE_STEPS = [
    { id: 'submitted', label: 'Submitted' },
    { id: 'document_verification', label: 'Doc Check' },
    { id: 'bank_verification', label: 'Bank Check' },
    { id: 'allocated', label: 'Allocated' },
    { id: 'sanctioned', label: 'Sanctioned' },
    { id: 'fund_transferred', label: 'Transferred' }
];

// ─── Simulated 50-Student Dataset ───
interface SimStudent {
    id: string; name: string; email: string; phone: string;
    community: string; course: string; institution: string;
    scholarshipsApplied: string[]; applicationStatus: string;
    docsSubmitted: number; verificationStatus: string;
    fundHistory: { year: number; amount: number; txId: string; transferDate: string }[];
}

const SCHOLARSHIP_NAMES = [
    'Azim Premji Foundation Scholarship',
    'Sitaram Jindal Foundation Scholarship',
    'PM Scholarship Scheme',
    'Central Sector Scholarship',
    'National Means-cum-Merit Scholarship',
    'AICTE Pragati Scholarship',
];

const COMMUNITIES = ['General', 'OBC', 'SC', 'ST', 'EWS'];
const STATUSES = ['submitted', 'document_verification', 'bank_verification', 'allocated', 'sanctioned', 'fund_transferred', 'rejected'];
const COURSES = ['B.Tech CSE', 'B.Tech ECE', 'B.Sc Mathematics', 'B.Com (Hons)', 'BA Economics', 'MBBS', 'BCA', 'BE Mechanical'];
const INSTITUTIONS = ['IIT Delhi', 'NIT Trichy', 'Delhi University', 'Bangalore University', 'Anna University', 'Pune University', 'Jadavpur University', 'BITS Pilani'];
const STUDENT_NAMES = [
    'Rahul Sharma','Meena Lakshmi','Arjun Kumar','Priya Singh','Vikram Patel',
    'Anjali Reddy','Suresh Nair','Kavita Joshi','Rohit Gupta','Deepa Menon',
    'Amit Tiwari','Sunita Yadav','Rajesh Iyer','Pooja Agarwal','Sanjay Dubey',
    'Nisha Pillai','Mahesh Choudhary','Rekha Devi','Sandeep Verma','Geeta Kumari',
    'Varun Khanna','Lakshmi Prasad','Anil Bose','Usha Sharma','Kiran Patil',
    'Ravi Shankar','Asha Nair','Mohan Das','Shruti Mishra','Tarun Banerjee',
    'Pallavi Roy','Dinesh Kumar','Anita Verma','Sachin Jain','Smita Ghosh',
    'Harish Mehta','Jyoti Srivastava','Naveen Reddy','Manju Tiwari','Sunil Pandey',
    'Rita Choudhary','Abhishek Singh','Divya Pillai','Pramod Gupta','Lalitha Bai',
    'Vivek Misra','Chitra Sundaram','Gaurav Bhatt','Seema Rawat','Manoj Thakur'
];

function generateSimStudents(): SimStudent[] {
    const communityDist = ['General','General','General','General','General',
        'General','General','General','General','General',
        'General','General','General','General','General',
        'OBC','OBC','OBC','OBC','OBC','OBC','OBC','OBC','OBC','OBC','OBC','OBC','OBC','OBC',
        'SC','SC','SC','SC','SC','SC','SC','SC','SC','SC',
        'ST','ST','ST','ST','ST','ST',
        'EWS','EWS','EWS','EWS','EWS'];
    return STUDENT_NAMES.map((name, i) => {
        const schCount = 1 + (i % 3);
        const scholarships = SCHOLARSHIP_NAMES.slice(i % SCHOLARSHIP_NAMES.length, i % SCHOLARSHIP_NAMES.length + schCount);
        const statusIdx = i % STATUSES.length;
        const docs = 3 + (i % 5);
        return {
            id: `STU${String(i + 1).padStart(4, '0')}`,
            name,
            email: `${name.toLowerCase().replace(/\s+/g, '.')}.${i + 1}@student.edu`,
            phone: `+91 ${9000000000 + i}`,
            community: communityDist[i] || 'General',
            course: COURSES[i % COURSES.length],
            institution: INSTITUTIONS[i % INSTITUTIONS.length],
            scholarshipsApplied: scholarships,
            applicationStatus: STATUSES[statusIdx],
            docsSubmitted: docs,
            verificationStatus: statusIdx >= 2 ? 'verified' : statusIdx === 1 ? 'pending' : 'not_submitted',
            fundHistory: statusIdx >= 4 ? [{
                year: 2025,
                amount: 10000 + (i * 500),
                txId: `TXN${Date.now().toString().slice(-8)}${i}`,
                transferDate: `2025-0${(i % 9) + 1}-${String((i % 28) + 1).padStart(2, '0')}`
            }] : []
        };
    });
}

const SIM_STUDENTS = generateSimStudents();

// Simulated overview metrics
const SIM_METRICS = {
    totalStudents: 50,
    totalApplications: 120,
    pendingVerifications: 35,
    approvedApplications: 42,
    rejectedApplications: 8,
    fundsAllocated: 840000,
    fundsReleased: 520000,
};

export default function AdminPanel() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [users, setUsers] = useState<UserRow[]>([]);
    const [scholarships, setScholarships] = useState<ScholarshipRow[]>([]);
    const [applications, setApplications] = useState<FullApplication[]>([]);
    const [pendingDocs, setPendingDocs] = useState<PendingDocument[]>([]);
    const [scraperLogs, setScraperLogs] = useState<ScraperLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [scraperLoading, setScraperLoading] = useState(false);
    const [scraperResult, setScraperResult] = useState<{ added: number; skipped: number } | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'overview' | 'verifications' | 'applications' | 'scholarships' | 'users' | 'analytics' | 'students'>('overview');

    // Admin Document Verification Portal state
    const [studentDocsData, setStudentDocsData] = useState<StudentAppWithDocs[]>([]);
    const [reviewApp, setReviewApp] = useState<StudentAppWithDocs | null>(null);
    const [commentMap, setCommentMap] = useState<Record<string, string>>({});
    const [docActionLoading, setDocActionLoading] = useState<string | null>(null);
    const [docSearch, setDocSearch] = useState('');
    const [docFilterScholarship, setDocFilterScholarship] = useState('all');
    const [docFilterCommunity, setDocFilterCommunity] = useState('all');
    const [docFilterStatus, setDocFilterStatus] = useState('all');

    // Analytics state
    const [analyticsData, setAnalyticsData] = useState<AdminAnalyticsData | null>(null);
    const [analyticsFilterScholarship, setAnalyticsFilterScholarship] = useState('all');
    const [analyticsFilterYear, setAnalyticsFilterYear] = useState('all');
    const [analyticsFilterCommunity, setAnalyticsFilterCommunity] = useState('all');
    const [analyticsLoading, setAnalyticsLoading] = useState(false);

    // Student Management state
    const [studentSearch, setStudentSearch] = useState('');
    const [studentFilterCommunity, setStudentFilterCommunity] = useState('all');
    const [selectedStudentProfile, setSelectedStudentProfile] = useState<SimStudent | null>(null);

    useEffect(() => { if (!isLoading && !user) router.push('/login'); }, [user, isLoading, router]);

    const fetchData = () => {
        setLoading(true);
        Promise.all([
            api.get('/admin/stats'),
            api.get('/admin/users'),
            api.get('/admin/scholarships'),
            api.get('/admin/scraper-logs'),
            api.get('/admin/documents/pending'),
            api.get('/admin/applications'),
        ])
            .then(([s, u, sc, logs, pdocs, apps]) => {
                setStats(s.data);
                setUsers(u.data);
                setScholarships(sc.data);
                setScraperLogs(logs.data);
                setPendingDocs(pdocs.data);
                setApplications(apps.data.applications || []);
            })
            .catch(err => setError(err.response?.data?.message || 'Access denied — Admin only'))
            .finally(() => setLoading(false));
    };

    const fetchStudentDocuments = async (params?: { scholarship_id?: string; community?: string; doc_status?: string; student_name?: string }) => {
        try {
            const query = new URLSearchParams();
            if (params?.scholarship_id && params.scholarship_id !== 'all') query.set('scholarship_id', params.scholarship_id);
            if (params?.community && params.community !== 'all') query.set('community', params.community);
            if (params?.doc_status && params.doc_status !== 'all') query.set('doc_status', params.doc_status);
            if (params?.student_name) query.set('student_name', params.student_name);
            const res = await api.get(`/admin/students/documents?${query.toString()}`);
            setStudentDocsData(res.data);
        } catch { /* silent */ }
    };

    const fetchAdminAnalytics = async (filters?: { scholarship_id?: string; year?: string; community?: string }) => {
        setAnalyticsLoading(true);
        try {
            const query = new URLSearchParams();
            if (filters?.scholarship_id && filters.scholarship_id !== 'all') query.set('scholarship_id', filters.scholarship_id);
            if (filters?.year && filters.year !== 'all') query.set('year', filters.year);
            if (filters?.community && filters.community !== 'all') query.set('community', filters.community);
            const res = await api.get(`/analytics/admin?${query.toString()}`);
            setAnalyticsData(res.data);
        } catch (err: any) {
            console.error('Analytics error:', err);
        } finally {
            setAnalyticsLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchData();
            fetchStudentDocuments();
            fetchAdminAnalytics();
        }
    }, [user]);

    const triggerScraper = async () => {
        setScraperLoading(true);
        setScraperResult(null);
        try {
            const res = await api.post('/admin/scraper/trigger');
            setScraperResult({ added: res.data.added, skipped: res.data.skipped });
            fetchData();
        } catch (err: any) { alert(err.response?.data?.message || 'Scraper failed'); }
        finally { setScraperLoading(false); }
    };

    const deleteScholarship = async (id: string) => {
        if (!confirm('Delete this scholarship and all related applications?')) return;
        setDeletingId(id);
        try {
            await api.delete(`/admin/scholarships/${id}`);
            setScholarships(prev => prev.filter(s => s.id !== id));
        } catch { alert('Failed to delete'); }
        finally { setDeletingId(null); }
    };

    const handleVerifyAction = async (docId: string, status: 'verified' | 'rejected' | 'reupload_requested', notes?: string) => {
        setActionLoadingId(docId);
        try {
            await api.patch(`/documents/${docId}/verify`, { status, admin_notes: notes });
            setPendingDocs(prev => prev.filter(d => d.id !== docId));
            if (stats) setStats({ ...stats, pendingVerifications: Math.max(0, stats.pendingVerifications - 1) });
        } catch (err: any) { alert(err.response?.data?.message || 'Action failed'); }
        finally { setActionLoadingId(null); }
    };

    // Full document-portal verify action (updates studentDocsData state)
    const handlePortalDocAction = async (docId: string, status: 'verified' | 'rejected' | 'reupload_requested', comment: string) => {
        setDocActionLoading(docId);
        try {
            await api.patch(`/documents/${docId}/verify`, { status, admin_notes: comment || null });
            // Refresh the student docs portal data
            await fetchStudentDocuments({ scholarship_id: docFilterScholarship, community: docFilterCommunity, doc_status: docFilterStatus, student_name: docSearch });
            // Also refresh pending docs count
            const pdocsRes = await api.get('/admin/documents/pending');
            setPendingDocs(pdocsRes.data);
            if (stats) {
                const newPending = pdocsRes.data.length;
                setStats({ ...stats, pendingVerifications: newPending });
            }
            // Update reviewApp if open
            if (reviewApp) {
                const updatedApp = studentDocsData.find(a => a.applicationId === reviewApp.applicationId);
                if (updatedApp) setReviewApp(updatedApp);
            }
        } catch (err: any) { alert(err.response?.data?.message || 'Action failed'); }
        finally { setDocActionLoading(null); }
    };

    const advanceStatus = async (appId: string, currentStatus: string) => {
        const currentIdx = PIPELINE_STEPS.findIndex(s => s.id === currentStatus);
        if (currentIdx === -1 || currentIdx >= PIPELINE_STEPS.length - 1) return;
        const nextStatus = PIPELINE_STEPS[currentIdx + 1].id;

        setActionLoadingId(appId);
        try {
            await api.patch(`/admin/applications/${appId}/status`, { status: nextStatus, note: 'Admin manual advance' });
            setApplications(prev => prev.map(a => a.id === appId ? { ...a, status: nextStatus } : a));
            fetchData(); // Refresh stats just in case
        } catch (err: any) { alert(err.response?.data?.message || 'Action failed'); }
        finally { setActionLoadingId(null); }
    };

    const releaseFunds = async (appId: string) => {
        if (!confirm('Are you sure you want to release funds for this application?')) return;
        setActionLoadingId(appId);
        try {
            await api.post(`/admin/applications/${appId}/release-funds`);
            fetchData(); // Full refresh to get updated stats and logs
        } catch (err: any) { alert(err.response?.data?.message || 'Action failed'); }
        finally { setActionLoadingId(null); }
    };

    if (isLoading || !user) return null;

    const statCards = stats ? [
        { label: 'Total Students', value: SIM_METRICS.totalStudents, icon: Users, color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
        { label: 'Total Applications', value: SIM_METRICS.totalApplications, icon: BookOpen, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
        { label: 'Pending Verifications', value: SIM_METRICS.pendingVerifications, icon: FileText, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
        { label: 'Approved', value: SIM_METRICS.approvedApplications, icon: CheckCircle, color: '#a855f7', bg: 'rgba(168,85,247,0.12)' },
        { label: 'Rejected', value: SIM_METRICS.rejectedApplications, icon: X, color: '#f43f5e', bg: 'rgba(244,63,94,0.12)' },
        { label: 'Funds Allocated', value: `₹${SIM_METRICS.fundsAllocated.toLocaleString()}`, icon: DollarSign, color: '#0ea5e9', bg: 'rgba(14,165,233,0.12)' },
        { label: 'Funds Released', value: `₹${SIM_METRICS.fundsReleased.toLocaleString()}`, icon: TrendingUp, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
    ] : [];

    const tabStyle = (tab: string): React.CSSProperties => ({
        padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600,
        cursor: 'pointer', border: 'none',
        background: activeTab === tab ? 'rgba(99,102,241,0.15)' : 'transparent',
        color: activeTab === tab ? '#a5b4fc' : 'var(--text-secondary)',
        transition: 'all 0.15s',
    });

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Shield size={20} color="#a5b4fc" />
                    </div>
                    <div>
                        <h1 style={{ fontSize: 25, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Admin Dashboard</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0 }}>Manage applications, verifications, and funds</p>
                    </div>
                </div>

                {error && (
                    <div style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', color: '#fda4af', padding: '14px 18px', borderRadius: 12, fontSize: 14, marginBottom: 24 }}>
                        {error}
                    </div>
                )}

                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                            {[1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 96 }} />)}
                        </div>
                        <div className="skeleton" style={{ height: 300 }} />
                    </div>
                ) : stats ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {/* Stat Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                            {statCards.map(({ label, value, icon: Icon, color, bg }) => (
                                <div key={label} className="stat-card">
                                    <div className="stat-icon" style={{ background: bg }}><Icon size={20} color={color} /></div>
                                    <div>
                                        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 2 }}>{label}</div>
                                        <div style={{ fontSize: 24, fontWeight: 800 }}>{value}</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Tab Navigation */}
                        <div style={{ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: 4, width: 'fit-content', border: '1px solid rgba(255,255,255,0.06)', overflowX: 'auto', maxWidth: '100%' }}>
            {(['overview', 'students', 'verifications', 'applications', 'scholarships', 'users', 'analytics'] as const).map(tab => (
                                <button key={tab} style={tabStyle(tab)} onClick={() => {
                                    setActiveTab(tab);
                                    if (tab === 'verifications') fetchStudentDocuments();
                                    if (tab === 'analytics') fetchAdminAnalytics();
                                }}>
                                    {tab === 'verifications' ? `Verify Docs` : tab === 'analytics' ? '📊 Analytics' : tab === 'students' ? '👥 Students' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                                </button>
                            ))}
                        </div>

                        {/* Overview Tab */}
                        {activeTab === 'overview' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                {/* Simulated Analytics Summary Row */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                                    {[
                                        { label: 'Application Status', data: [
                                            { name: 'Submitted', value: 18, color: '#60a5fa' },
                                            { name: 'Doc Verification', value: 22, color: '#f59e0b' },
                                            { name: 'Bank Verification', value: 15, color: '#a78bfa' },
                                            { name: 'Allocated', value: 10, color: '#34d399' },
                                            { name: 'Sanctioned', value: 12, color: '#10b981' },
                                            { name: 'Fund Released', value: 35, color: '#4ade80' },
                                            { name: 'Rejected', value: 8, color: '#f43f5e' },
                                        ]},
                                    ].map(() => null)}
                                </div>

                                {/* Charts row for overview */}
                                {(() => {
                                    const chartTooltipStyle = { backgroundColor: '#1e2340', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f1f5f9', fontSize: 12 };
                                    const CHART_COLORS = ['#60a5fa','#f59e0b','#a78bfa','#34d399','#10b981','#4ade80','#f43f5e'];
                                    const statusPieData = [
                                        { name: 'Submitted', value: 18 },
                                        { name: 'Doc Verification', value: 22 },
                                        { name: 'Bank Verification', value: 15 },
                                        { name: 'Allocated', value: 10 },
                                        { name: 'Sanctioned', value: 12 },
                                        { name: 'Fund Released', value: 35 },
                                        { name: 'Rejected', value: 8 },
                                    ];
                                    const communityData = [
                                        { community: 'General', count: 15 },
                                        { community: 'OBC', count: 14 },
                                        { community: 'SC', count: 10 },
                                        { community: 'ST', count: 6 },
                                        { community: 'EWS', count: 5 },
                                    ];
                                    const scholarshipData = [
                                        { scholarship: 'Azim Premji', count: 12 },
                                        { scholarship: 'Sitaram Jindal', count: 10 },
                                        { scholarship: 'Central Sector', count: 9 },
                                        { scholarship: 'PM Scholarship', count: 8 },
                                        { scholarship: 'Nat. Means-cum-Merit', count: 6 },
                                        { scholarship: 'AICTE Pragati', count: 5 },
                                    ];
                                    const monthlyData = [
                                        { month: 'Oct 2024', count: 8 }, { month: 'Nov 2024', count: 12 },
                                        { month: 'Dec 2024', count: 6 }, { month: 'Jan 2025', count: 15 },
                                        { month: 'Feb 2025', count: 18 }, { month: 'Mar 2025', count: 22 },
                                        { month: 'Apr 2025', count: 14 }, { month: 'May 2025', count: 9 },
                                        { month: 'Jun 2025', count: 16 },
                                    ];
                                    const fundData = [
                                        { year: '2023', amount: 120000 },
                                        { year: '2024', amount: 280000 },
                                        { year: '2025', amount: 440000 },
                                    ];
                                    return (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
                                                {/* Pie chart */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1', display: 'inline-block' }} />
                                                        Application Status Distribution
                                                    </h3>
                                                    <div style={{ height: 240 }}>
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <PieChart>
                                                                <Pie data={statusPieData} cx="50%" cy="45%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                                                                    {statusPieData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                                                </Pie>
                                                                <Tooltip contentStyle={chartTooltipStyle} />
                                                                <Legend wrapperStyle={{ fontSize: 10 }} />
                                                            </PieChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                </div>
                                                {/* Community bar chart */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                                                        Community Distribution
                                                    </h3>
                                                    <div style={{ height: 240 }}>
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <BarChart data={communityData} barSize={38}>
                                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                                <XAxis dataKey="community" tick={{ fontSize: 11, fill: '#64748b' }} />
                                                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                                                                <Tooltip contentStyle={chartTooltipStyle} />
                                                                <Bar dataKey="count" radius={[6,6,0,0]}>
                                                                    {communityData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                                                </Bar>
                                                            </BarChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Horizontal bar – scholarship participation */}
                                            <div className="glass-card-static" style={{ padding: 22 }}>
                                                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
                                                    Scholarship Participation
                                                </h3>
                                                <div style={{ height: 200 }}>
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <BarChart data={scholarshipData} layout="vertical" barSize={18}>
                                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                                            <YAxis dataKey="scholarship" type="category" width={150} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                                                            <Tooltip contentStyle={chartTooltipStyle} />
                                                            <Bar dataKey="count" fill="#f59e0b" radius={[0,6,6,0]} />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
                                                {/* Monthly line chart */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#8b5cf6', display: 'inline-block' }} />
                                                        Application Growth Over Time
                                                    </h3>
                                                    <div style={{ height: 200 }}>
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <LineChart data={monthlyData}>
                                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                                <XAxis dataKey="month" tick={{ fontSize: 9, fill: '#64748b' }} />
                                                                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                                                <Tooltip contentStyle={chartTooltipStyle} />
                                                                <Line type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2.5} dot={{ fill: '#8b5cf6', r: 3 }} name="Applications" />
                                                            </LineChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                </div>
                                                {/* Fund allocation bar */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0ea5e9', display: 'inline-block' }} />
                                                        Fund Allocation by Year
                                                    </h3>
                                                    <div style={{ height: 200 }}>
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
                                    );
                                })()}

                                <div className="glass-card-static" style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                                    <div style={{ flex: 1, minWidth: 200 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
                                            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Scholarship Scraper Engine</span>
                                        </div>
                                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
                                            Fetches real Indian scholarships from NSP, Ministry of Education, AICTE & more.
                                            {scraperResult && (
                                                <span style={{ color: '#6ee7b7', fontWeight: 600, marginLeft: 6 }}>
                                                    ✓ {scraperResult.added} added, {scraperResult.skipped} already existed
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                    <button onClick={triggerScraper} disabled={scraperLoading} className="btn-primary" style={{ padding: '11px 20px', fontSize: 14, gap: 8 }}>
                                        <Play size={15} /> {scraperLoading ? 'Fetching...' : 'Fetch Scholarships'}
                                    </button>
                                </div>

                                {/* Pipeline Breakdown */}
                                <div className="glass-card-static" style={{ padding: 24 }}>
                                    <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Live Applications by Pipeline Stage</h3>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                        {stats!.applicationsByStatus.map(s => {
                                            const stepLabel = PIPELINE_STEPS.find(p => p.id === s.status)?.label || s.status;
                                            return (
                                                <div key={s.status} className="badge badge-slate" style={{ fontSize: 13, padding: '6px 14px' }}>
                                                    {stepLabel}: <strong style={{ marginLeft: 6, color: '#e2e8f0' }}>{s.count}</strong>
                                                </div>
                                            );
                                        })}
                                        {stats!.applicationsByStatus.length === 0 && (
                                            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No applications yet.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Verifications Tab — Full Document Verification Portal */}
                        {activeTab === 'verifications' && (() => {
                            const COMMUNITIES = ['all', 'SC', 'ST', 'OBC', 'General', 'Minority', 'Other'];
                            const DOC_STATUSES = ['all', 'pending_verification', 'verified', 'rejected', 'reupload_requested'];

                            // Derive summary counts
                            const allDocs = studentDocsData.flatMap(a => a.documents);
                            const pendingCount = allDocs.filter(d => d.status === 'pending_verification').length;
                            const verifiedCount = allDocs.filter(d => d.status === 'verified').length;
                            const rejectedCount = allDocs.filter(d => d.status === 'rejected' || d.status === 'reupload_requested').length;

                            const docBadge = (status: string) => {
                                switch (status) {
                                    case 'verified': return { label: 'Verified', color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)' };
                                    case 'rejected': return { label: 'Rejected', color: '#f43f5e', bg: 'rgba(244,63,94,0.12)', border: 'rgba(244,63,94,0.3)' };
                                    case 'reupload_requested': return { label: 'Reupload', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)' };
                                    default: return { label: 'Pending', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', border: 'rgba(96,165,250,0.3)' };
                                }
                            };

                            const overallStatus = (app: StudentAppWithDocs) => {
                                if (app.totalDocs === 0) return { label: 'No Docs', color: '#64748b', bg: 'rgba(100,116,139,0.1)' };
                                if (app.pendingDocs > 0) return { label: 'Pending Verification', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' };
                                if (app.rejectedDocs > 0) return { label: 'Has Rejections', color: '#f43f5e', bg: 'rgba(244,63,94,0.1)' };
                                if (app.verifiedDocs === app.totalDocs) return { label: 'All Verified', color: '#10b981', bg: 'rgba(16,185,129,0.1)' };
                                return { label: 'Partial', color: '#a5b4fc', bg: 'rgba(99,102,241,0.1)' };
                            };

                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    {/* Summary Cards */}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                                        {[
                                            { label: 'Pending Documents', val: pendingCount, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
                                            { label: 'Verified Documents', val: verifiedCount, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
                                            { label: 'Rejected / Reupload', val: rejectedCount, color: '#f43f5e', bg: 'rgba(244,63,94,0.12)' },
                                            { label: 'Total Students', val: studentDocsData.length, color: '#a5b4fc', bg: 'rgba(99,102,241,0.12)' },
                                        ].map(({ label, val, color, bg }) => (
                                            <div key={label} className="stat-card" style={{ padding: '14px 18px' }}>
                                                <div style={{ width: 34, height: 34, borderRadius: 9, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <FileText size={16} color={color} />
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 2 }}>{label}</div>
                                                    <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{val}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Filter / Search Bar */}
                                    <div className="glass-card-static" style={{ padding: '14px 18px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                                        <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 180 }}>
                                            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                            <input
                                                type="text" placeholder="Search student name..." value={docSearch}
                                                onChange={e => setDocSearch(e.target.value)}
                                                className="dark-input" style={{ paddingLeft: 32, fontSize: 13 }}
                                            />
                                        </div>
                                        <select value={docFilterScholarship} onChange={e => setDocFilterScholarship(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '7px 10px', minWidth: 170 }}>
                                            <option value="all">All Scholarships</option>
                                            {scholarships.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                                        </select>
                                        <select value={docFilterCommunity} onChange={e => setDocFilterCommunity(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '7px 10px', minWidth: 130 }}>
                                            {COMMUNITIES.map(c => <option key={c} value={c}>{c === 'all' ? 'All Communities' : c}</option>)}
                                        </select>
                                        <select value={docFilterStatus} onChange={e => setDocFilterStatus(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '7px 10px', minWidth: 150 }}>
                                            {DOC_STATUSES.map(s => <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s.replace(/_/g, ' ')}</option>)}
                                        </select>
                                        <button
                                            onClick={() => fetchStudentDocuments({ scholarship_id: docFilterScholarship, community: docFilterCommunity, doc_status: docFilterStatus, student_name: docSearch })}
                                            className="btn-primary" style={{ padding: '8px 14px', fontSize: 13, gap: 6 }}>
                                            <Filter size={13} /> Apply
                                        </button>
                                        <button onClick={() => { setDocSearch(''); setDocFilterScholarship('all'); setDocFilterCommunity('all'); setDocFilterStatus('all'); fetchStudentDocuments(); }} className="btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }}>
                                            <RefreshCw size={12} />
                                        </button>
                                    </div>

                                    {/* Student Application Cards */}
                                    {studentDocsData.length === 0 ? (
                                        <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center' }}>
                                            <FileText size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
                                            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>No applications with documents found.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                            {studentDocsData.map(app => {
                                                const statusInfo = overallStatus(app);
                                                return (
                                                    <div key={app.applicationId} className="glass-card-static" style={{
                                                        padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16,
                                                        flexWrap: 'wrap', cursor: 'pointer',
                                                        border: '1px solid rgba(255,255,255,0.06)',
                                                        transition: 'border-color 0.15s'
                                                    }}
                                                        onClick={() => { setReviewApp(app); setCommentMap({}); }}
                                                    >
                                                        {/* Avatar */}
                                                        <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
                                                            {app.student.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        {/* Student info */}
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', marginBottom: 2 }}>{app.student.name}</div>
                                                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                                {app.scholarship.title} · {app.community || 'General'} · Submitted {format(new Date(app.submissionDate), 'dd MMM yyyy')}
                                                            </div>
                                                        </div>
                                                        {/* Doc counts */}
                                                        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
                                                            <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(16,185,129,0.12)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.2)', fontWeight: 600 }}>
                                                                ✓ {app.verifiedDocs}
                                                            </span>
                                                            <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(245,158,11,0.12)', color: '#fcd34d', border: '1px solid rgba(245,158,11,0.2)', fontWeight: 600 }}>
                                                                ⏳ {app.pendingDocs}
                                                            </span>
                                                            {app.rejectedDocs > 0 && (
                                                                <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(244,63,94,0.12)', color: '#fda4af', border: '1px solid rgba(244,63,94,0.2)', fontWeight: 600 }}>
                                                                    ✗ {app.rejectedDocs}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {/* Status + Review button */}
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                                                            <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: statusInfo.bg, color: statusInfo.color }}>
                                                                {statusInfo.label}
                                                            </span>
                                                            <button
                                                                onClick={e => { e.stopPropagation(); setReviewApp(app); setCommentMap({}); }}
                                                                className="btn-ghost"
                                                                style={{ padding: '5px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}
                                                            >
                                                                <Eye size={13} /> Review
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Document Review Modal */}
                                    {reviewApp && (
                                        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '20px 16px', overflowY: 'auto' }}
                                            onClick={() => setReviewApp(null)}>
                                            <div style={{ background: '#0f1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 18, width: '100%', maxWidth: 760, boxShadow: '0 40px 100px rgba(0,0,0,0.8)', overflow: 'hidden', marginTop: 20 }}
                                                onClick={e => e.stopPropagation()}>
                                                {/* Modal Header */}
                                                <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: 'rgba(99,102,241,0.06)' }}>
                                                    <div>
                                                        <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>Document Review Panel</h2>
                                                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                                                            {reviewApp.student.name} — {reviewApp.scholarship.title}
                                                        </p>
                                                        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                                                            <span className="badge badge-slate" style={{ fontSize: 11 }}>{reviewApp.community || 'General'}</span>
                                                            <span className="badge badge-slate" style={{ fontSize: 11 }}>
                                                                Submitted {format(new Date(reviewApp.submissionDate), 'dd MMM yyyy')}
                                                            </span>
                                                            <span className="badge badge-slate" style={{ fontSize: 11 }}>{reviewApp.applicationStatus.replace(/_/g, ' ')}</span>
                                                        </div>
                                                    </div>
                                                    <button onClick={() => setReviewApp(null)} style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '6px 12px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13, flexShrink: 0 }}>
                                                        ✕ Close
                                                    </button>
                                                </div>

                                                {/* Documents list */}
                                                <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '70vh', overflowY: 'auto' }}>
                                                    {reviewApp.documents.length === 0 ? (
                                                        <p style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: '30px 0' }}>No documents uploaded yet.</p>
                                                    ) : reviewApp.documents.map(doc => {
                                                        const badge = docBadge(doc.status);
                                                        const comment = commentMap[doc.id] ?? (doc.admin_notes || '');
                                                        const isLoading = docActionLoading === doc.id;
                                                        const isVerified = doc.status === 'verified';
                                                        const isImage = doc.file_url?.startsWith('data:image');
                                                        const isPdf = doc.file_url?.startsWith('data:application/pdf');
                                                        return (
                                                            <div key={doc.id} style={{ background: 'rgba(255,255,255,0.025)', border: `1px solid ${badge.border}`, borderRadius: 12, overflow: 'hidden' }}>
                                                                {/* Doc header */}
                                                                <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                                                                        <div style={{ width: 32, height: 32, borderRadius: 8, background: badge.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                                            <FileText size={15} color={badge.color} />
                                                                        </div>
                                                                        <div>
                                                                            <p style={{ fontWeight: 700, fontSize: 14, margin: 0, color: 'var(--text-primary)' }}>{doc.document_type}</p>
                                                                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                                                                                Uploaded {format(new Date(doc.uploaded_at), 'dd MMM yyyy, hh:mm a')}
                                                                                {doc.verification_timestamp && ` · Reviewed ${format(new Date(doc.verification_timestamp), 'dd MMM yyyy')}`}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                                                                        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
                                                                            {badge.label}
                                                                        </span>
                                                                        {doc.file_url && (
                                                                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer" download className="btn-ghost" style={{ padding: '4px 10px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                                                                                <Download size={11} /> Download
                                                                            </a>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Preview */}
                                                                {doc.file_url && (
                                                                    <div style={{ padding: '12px 16px', background: 'rgba(0,0,0,0.2)' }}>
                                                                        {isImage ? (
                                                                            <img src={doc.file_url} alt={doc.document_type} style={{ maxWidth: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 6 }} />
                                                                        ) : isPdf ? (
                                                                            <iframe src={doc.file_url} title={doc.document_type} style={{ width: '100%', height: 180, border: 'none', borderRadius: 6 }} />
                                                                        ) : (
                                                                            <div style={{ padding: '14px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                                                                                <FileText size={24} style={{ margin: '0 auto 6px', opacity: 0.4 }} />
                                                                                Preview not available
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}

                                                                {/* Admin Comment + Actions */}
                                                                {!isVerified && (
                                                                    <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                                                                            <MessageSquare size={12} color="var(--text-muted)" />
                                                                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Admin Comment</span>
                                                                        </div>
                                                                        <input
                                                                            type="text"
                                                                            value={comment}
                                                                            onChange={e => setCommentMap(prev => ({ ...prev, [doc.id]: e.target.value }))}
                                                                            placeholder="Add a comment (optional)..."
                                                                            className="dark-input"
                                                                            style={{ fontSize: 12, padding: '7px 12px' }}
                                                                        />
                                                                        <div style={{ display: 'flex', gap: 8 }}>
                                                                            <button disabled={isLoading} onClick={() => handlePortalDocAction(doc.id, 'verified', comment)}
                                                                                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '8px 12px', fontSize: 12, fontWeight: 700, background: 'rgba(16,185,129,0.15)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 8, cursor: isLoading ? 'default' : 'pointer', opacity: isLoading ? 0.6 : 1 }}>
                                                                                <Check size={13} /> Approve
                                                                            </button>
                                                                            <button disabled={isLoading} onClick={() => handlePortalDocAction(doc.id, 'reupload_requested', comment)}
                                                                                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '8px 12px', fontSize: 12, fontWeight: 700, background: 'rgba(245,158,11,0.12)', color: '#fcd34d', border: '1px solid rgba(245,158,11,0.25)', borderRadius: 8, cursor: isLoading ? 'default' : 'pointer', opacity: isLoading ? 0.6 : 1 }}>
                                                                                <AlertCircle size={13} /> Request Reupload
                                                                            </button>
                                                                            <button disabled={isLoading} onClick={() => handlePortalDocAction(doc.id, 'rejected', comment)}
                                                                                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '8px 12px', fontSize: 12, fontWeight: 700, background: 'rgba(244,63,94,0.12)', color: '#fda4af', border: '1px solid rgba(244,63,94,0.25)', borderRadius: 8, cursor: isLoading ? 'default' : 'pointer', opacity: isLoading ? 0.6 : 1 }}>
                                                                                <X size={13} /> Reject
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                {isVerified && doc.admin_notes && (
                                                                    <div style={{ padding: '8px 16px', fontSize: 12, color: '#6ee7b7', borderTop: '1px solid rgba(16,185,129,0.1)' }}>
                                                                        Admin comment: {doc.admin_notes}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })()}

                        {/* Applications Tab */}
                        {activeTab === 'applications' && (
                            <div className="glass-card-static" style={{ overflow: 'hidden' }}>
                                <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                    <span style={{ fontSize: 14, fontWeight: 700 }}>All Core Applications ({applications.length})</span>
                                </div>
                                <div style={{ overflowX: 'auto' }}>
                                    <table className="dark-table">
                                        <thead>
                                            <tr>{['Student', 'Scholarship / Amt', 'Pipeline Stage', 'Actions'].map(h => <th key={h}>{h}</th>)}</tr>
                                        </thead>
                                        <tbody>
                                            {applications.map(app => {
                                                const currentStepIdx = PIPELINE_STEPS.findIndex(s => s.id === app.status);
                                                const currentLabel = PIPELINE_STEPS[currentStepIdx]?.label || app.status;
                                                const isFinal = app.status === 'fund_transferred';
                                                const canReleaseFunds = app.status === 'sanctioned';

                                                return (
                                                    <tr key={app.id}>
                                                        <td>
                                                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>{app.user.name}</div>
                                                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{app.user.community || 'General'} · {app.user.email}</div>
                                                        </td>
                                                        <td>
                                                            <div style={{ fontSize: 12, fontWeight: 500, color: '#e2e8f0', maxWidth: 180, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{app.scholarship.title}</div>
                                                            {app.scholarship.amount && <div style={{ fontSize: 11, color: '#a5b4fc', marginTop: 2 }}>₹{app.scholarship.amount.toLocaleString()}/yr</div>}
                                                        </td>
                                                        <td style={{ minWidth: 200 }}>
                                                            {/* Mini Pipeline */}
                                                            <div style={{ position: 'relative', height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2, marginBottom: 8, marginTop: 4 }}>
                                                                <div style={{
                                                                    position: 'absolute', top: 0, left: 0, height: 4, borderRadius: 2,
                                                                    width: `${Math.max(0, (currentStepIdx / (PIPELINE_STEPS.length - 1)) * 100)}%`,
                                                                    background: isFinal ? '#10b981' : '#6366f1'
                                                                }} />
                                                            </div>
                                                            <div style={{ fontSize: 11, color: isFinal ? '#34d399' : '#818cf8', fontWeight: 600, display: 'flex', justifyContent: 'space-between' }}>
                                                                <span>{currentLabel}</span>
                                                                <span>{currentStepIdx + 1}/{PIPELINE_STEPS.length}</span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div style={{ display: 'flex', gap: 8 }}>
                                                                {canReleaseFunds ? (
                                                                    <button onClick={() => releaseFunds(app.id)} disabled={actionLoadingId === app.id} className="btn-primary" style={{ padding: '6px 12px', fontSize: 11, background: '#10b981', border: '1px solid #34d399' }}>
                                                                        <Send size={12} style={{ marginRight: 4 }} /> Release Funds
                                                                    </button>
                                                                ) : !isFinal ? (
                                                                    <button onClick={() => advanceStatus(app.id, app.status)} disabled={actionLoadingId === app.id} className="btn-ghost" style={{ padding: '6px 12px', fontSize: 11, border: '1px solid rgba(255,255,255,0.1)' }}>
                                                                        Advance <ChevronRight size={12} style={{ marginLeft: 4 }} />
                                                                    </button>
                                                                ) : (
                                                                    <span style={{ fontSize: 11, color: '#34d399', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                                                                        <CheckCircle size={12} /> Transferred
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Scholarships Tab */}
                        {activeTab === 'scholarships' && (
                            <div className="glass-card-static" style={{ overflow: 'hidden' }}>
                                <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: 14, fontWeight: 700 }}>All Scholarships ({scholarships.length})</span>
                                </div>
                                <div style={{ overflowX: 'auto' }}>
                                    <table className="dark-table">
                                        <thead>
                                            <tr>{['Title', 'Provider', 'Category', 'Level', 'Amount', 'Deadline', ''].map(h => <th key={h}>{h}</th>)}</tr>
                                        </thead>
                                        <tbody>
                                            {scholarships.map(s => (
                                                <tr key={s.id}>
                                                    <td style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13, maxWidth: 180, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {s.created_by_admin && <Shield size={10} color="#a5b4fc" style={{ marginRight: 5 }} />}
                                                        {s.title}
                                                    </td>
                                                    <td style={{ fontSize: 12, maxWidth: 140, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.provider}</td>
                                                    <td>{s.category ? <span className={`badge ${CATEGORY_BADGE[s.category] || 'badge-slate'}`}>{s.category}</span> : '—'}</td>
                                                    <td>{s.education_level ? <span className="badge badge-slate">{s.education_level}</span> : '—'}</td>
                                                    <td style={{ fontWeight: 600, color: '#a5b4fc', fontSize: 13 }}>{s.amount ? `₹${s.amount.toLocaleString()}` : '—'}</td>
                                                    <td style={{ fontSize: 12 }}>{format(new Date(s.deadline), 'dd MMM yyyy')}</td>
                                                    <td>
                                                        <button
                                                            onClick={() => deleteScholarship(s.id)}
                                                            disabled={deletingId === s.id}
                                                            style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', color: '#fda4af', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600 }}
                                                        >
                                                            <Trash2 size={11} /> {deletingId === s.id ? '...' : 'Delete'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Students Tab */}
                        {activeTab === 'students' && (() => {
                            const COMM_BADGE: Record<string, string> = {
                                'General': '#6366f1', 'OBC': '#f59e0b', 'SC': '#10b981',
                                'ST': '#a855f7', 'EWS': '#0ea5e9',
                            };
                            const STATUS_LABELS: Record<string, { label: string; color: string }> = {
                                'submitted': { label: 'Submitted', color: '#60a5fa' },
                                'document_verification': { label: 'Doc Verify', color: '#f59e0b' },
                                'bank_verification': { label: 'Bank Verify', color: '#a78bfa' },
                                'allocated': { label: 'Allocated', color: '#34d399' },
                                'sanctioned': { label: 'Sanctioned', color: '#10b981' },
                                'fund_transferred': { label: 'Transferred', color: '#4ade80' },
                                'rejected': { label: 'Rejected', color: '#f43f5e' },
                            };
                            const filtered = SIM_STUDENTS.filter(s => {
                                const matchName = !studentSearch || s.name.toLowerCase().includes(studentSearch.toLowerCase()) || s.email.toLowerCase().includes(studentSearch.toLowerCase());
                                const matchComm = studentFilterCommunity === 'all' || s.community === studentFilterCommunity;
                                return matchName && matchComm;
                            });
                            const communityStats = COMMUNITIES.map(c => ({
                                label: c,
                                count: SIM_STUDENTS.filter(s => s.community === c).length,
                                color: COMM_BADGE[c] || '#6366f1'
                            }));

                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    {/* Community Distribution Summary */}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                                        {communityStats.map(({ label, count, color }) => (
                                            <div key={label} className="stat-card" style={{ padding: '12px 16px', cursor: 'pointer' }}
                                                onClick={() => setStudentFilterCommunity(label === studentFilterCommunity ? 'all' : label)}>
                                                <div style={{ width: 32, height: 32, borderRadius: 8, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <Users size={15} color={color} />
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</div>
                                                    <div style={{ fontSize: 20, fontWeight: 800, color: studentFilterCommunity === label ? color : 'var(--text-primary)' }}>{count}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Search & Filter bar */}
                                    <div className="glass-card-static" style={{ padding: '12px 16px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                                        <div style={{ position: 'relative', flex: '1 1 200px' }}>
                                            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                            <input type="text" placeholder="Search by name or email…" value={studentSearch}
                                                onChange={e => setStudentSearch(e.target.value)}
                                                className="dark-input" style={{ paddingLeft: 32, fontSize: 13 }} />
                                        </div>
                                        <select value={studentFilterCommunity} onChange={e => setStudentFilterCommunity(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '7px 10px' }}>
                                            <option value="all">All Communities</option>
                                            {COMMUNITIES.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{filtered.length} of 50 students</span>
                                    </div>

                                    {/* Student Table */}
                                    <div className="glass-card-static" style={{ overflow: 'hidden' }}>
                                        <div style={{ overflowX: 'auto' }}>
                                            <table className="dark-table">
                                                <thead>
                                                    <tr>
                                                        {['Student ID', 'Name', 'Email', 'Community', 'Scholarships Applied', 'Status', 'Docs', 'Verification', 'Actions'].map(h => <th key={h}>{h}</th>)}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {filtered.map(s => {
                                                        const st = STATUS_LABELS[s.applicationStatus] || { label: s.applicationStatus, color: '#94a3b8' };
                                                        const vColor = s.verificationStatus === 'verified' ? '#10b981' : s.verificationStatus === 'pending' ? '#f59e0b' : '#64748b';
                                                        const vLabel = s.verificationStatus === 'verified' ? 'Verified' : s.verificationStatus === 'pending' ? 'Pending' : 'Not Submitted';
                                                        return (
                                                            <tr key={s.id} style={{ cursor: 'pointer' }}
                                                                onClick={() => setSelectedStudentProfile(s)}>
                                                                <td style={{ fontSize: 11, fontWeight: 700, color: '#a5b4fc' }}>{s.id}</td>
                                                                <td>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                                                                            {s.name.charAt(0)}
                                                                        </div>
                                                                        <span style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</span>
                                                                    </div>
                                                                </td>
                                                                <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.email}</td>
                                                                <td>
                                                                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: `${COMM_BADGE[s.community] || '#6366f1'}22`, color: COMM_BADGE[s.community] || '#6366f1', fontWeight: 600 }}>
                                                                        {s.community}
                                                                    </span>
                                                                </td>
                                                                <td style={{ fontSize: 12 }}>{s.scholarshipsApplied.length}</td>
                                                                <td>
                                                                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: `${st.color}22`, color: st.color, fontWeight: 600 }}>{st.label}</span>
                                                                </td>
                                                                <td style={{ fontSize: 13, fontWeight: 600 }}>{s.docsSubmitted}/7</td>
                                                                <td>
                                                                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: `${vColor}22`, color: vColor, fontWeight: 600 }}>{vLabel}</span>
                                                                </td>
                                                                <td>
                                                                    <button onClick={e => { e.stopPropagation(); setSelectedStudentProfile(s); }} className="btn-ghost" style={{ padding: '4px 10px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                                                                        <UserCircle size={12} /> View
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Student Profile Modal */}
                                    {selectedStudentProfile && (() => {
                                        const s = selectedStudentProfile;
                                        const st = STATUS_LABELS[s.applicationStatus] || { label: s.applicationStatus, color: '#94a3b8' };
                                        const PIPELINE = ['submitted','document_verification','bank_verification','allocated','sanctioned','fund_transferred'];
                                        const pipeIdx = PIPELINE.indexOf(s.applicationStatus);
                                        const DOC_TYPES = ['Aadhaar Card','Income Certificate','Previous Academic Marksheet','Bonafide Certificate','Bank Passbook','Student Photo','Application Form'];
                                        return (
                                            <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '20px 16px', overflowY: 'auto' }}
                                                onClick={() => setSelectedStudentProfile(null)}>
                                                <div style={{ background: '#0f1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 18, width: '100%', maxWidth: 760, boxShadow: '0 40px 100px rgba(0,0,0,0.8)', overflow: 'hidden', marginTop: 20 }}
                                                    onClick={e => e.stopPropagation()}>
                                                    {/* Header */}
                                                    <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(99,102,241,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                                            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800, color: '#fff' }}>
                                                                {s.name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <h2 style={{ fontSize: 19, fontWeight: 800, margin: 0 }}>{s.name}</h2>
                                                                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '3px 0 0' }}>{s.id} · {s.institution}</p>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => setSelectedStudentProfile(null)} style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '6px 12px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13 }}>✕ Close</button>
                                                    </div>
                                                    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18, maxHeight: '75vh', overflowY: 'auto' }}>
                                                        {/* Personal Info */}
                                                        <div>
                                                            <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.7px', color: '#94a3b8', marginBottom: 12, fontWeight: 700 }}>Personal Information</h3>
                                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                                                                {[
                                                                    { label: 'Email', value: s.email },
                                                                    { label: 'Phone', value: s.phone },
                                                                    { label: 'Community', value: s.community },
                                                                    { label: 'Course', value: s.course },
                                                                    { label: 'Institution', value: s.institution },
                                                                ].map(({ label, value }) => (
                                                                    <div key={label} style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)' }}>
                                                                        <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>{label}</div>
                                                                        <div style={{ fontSize: 13, fontWeight: 600 }}>{value}</div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        {/* Scholarship Applications */}
                                                        <div>
                                                            <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.7px', color: '#94a3b8', marginBottom: 12, fontWeight: 700 }}>Scholarship Applications</h3>
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                                                {s.scholarshipsApplied.map((sc, i) => (
                                                                    <div key={i} style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                        <div>
                                                                            <div style={{ fontSize: 13, fontWeight: 600 }}>{sc}</div>
                                                                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Applied: {2025 + (i % 2)} · Stage: {i === 0 ? s.applicationStatus.replace(/_/g, ' ') : 'submitted'}</div>
                                                                        </div>
                                                                        <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: `${st.color}22`, color: st.color, fontWeight: 600 }}>
                                                                            {i === 0 ? st.label : 'Submitted'}
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        {/* Pipeline */}
                                                        <div>
                                                            <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.7px', color: '#94a3b8', marginBottom: 12, fontWeight: 700 }}>Application Pipeline</h3>
                                                            <div style={{ display: 'flex', gap: 0, overflowX: 'auto', paddingBottom: 4 }}>
                                                                {PIPELINE.map((step, idx) => {
                                                                    const done = idx <= pipeIdx;
                                                                    const active = idx === pipeIdx;
                                                                    return (
                                                                        <div key={step} style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 80 }}>
                                                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                                                                                <div style={{ width: 28, height: 28, borderRadius: '50%', background: done ? (active ? '#f59e0b' : '#10b981') : 'rgba(255,255,255,0.05)', border: `2px solid ${done ? (active ? '#f59e0b' : '#10b981') : 'rgba(255,255,255,0.15)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: '#fff', boxShadow: active ? '0 0 8px rgba(245,158,11,0.5)' : 'none' }}>
                                                                                    {done && !active ? '✓' : idx + 1}
                                                                                </div>
                                                                                <span style={{ fontSize: 9, marginTop: 4, textAlign: 'center', color: done ? (active ? '#fcd34d' : '#6ee7b7') : 'rgba(255,255,255,0.25)', fontWeight: done ? 700 : 400 }}>
                                                                                    {step.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                                                                </span>
                                                                            </div>
                                                                            {idx < PIPELINE.length - 1 && (
                                                                                <div style={{ flex: 0.5, height: 2, background: idx < pipeIdx ? '#10b981' : 'rgba(255,255,255,0.1)' }} />
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                        {/* Documents */}
                                                        <div>
                                                            <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.7px', color: '#94a3b8', marginBottom: 12, fontWeight: 700 }}>Documents ({s.docsSubmitted}/7)</h3>
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                                {DOC_TYPES.map((dt, i) => {
                                                                    const uploaded = i < s.docsSubmitted;
                                                                    const docStatus = uploaded ? (s.verificationStatus === 'verified' && i < s.docsSubmitted - 1 ? 'verified' : 'pending') : 'not_uploaded';
                                                                    const dColor = docStatus === 'verified' ? '#10b981' : docStatus === 'pending' ? '#f59e0b' : '#64748b';
                                                                    const dLabel = docStatus === 'verified' ? 'Verified' : docStatus === 'pending' ? 'Pending Verification' : 'Not Uploaded';
                                                                    return (
                                                                        <div key={dt} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 7, border: `1px solid ${dColor}33` }}>
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                                <FileText size={13} color={dColor} />
                                                                                <span style={{ fontSize: 13, fontWeight: 500 }}>{dt}</span>
                                                                            </div>
                                                                            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: `${dColor}22`, color: dColor, fontWeight: 600 }}>{dLabel}</span>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                        {/* Fund History */}
                                                        {s.fundHistory.length > 0 && (
                                                            <div>
                                                                <h3 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.7px', color: '#94a3b8', marginBottom: 12, fontWeight: 700 }}>Fund History</h3>
                                                                {s.fundHistory.map((f, i) => (
                                                                    <div key={i} style={{ padding: '12px 16px', background: 'rgba(16,185,129,0.06)', borderRadius: 10, border: '1px solid rgba(16,185,129,0.2)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                                                                        {[
                                                                            { label: 'Year', value: f.year },
                                                                            { label: 'Amount', value: `₹${f.amount.toLocaleString()}` },
                                                                            { label: 'Transaction ID', value: f.txId },
                                                                            { label: 'Transfer Date', value: f.transferDate },
                                                                        ].map(({ label, value }) => (
                                                                            <div key={label}>
                                                                                <div style={{ fontSize: 10, color: '#6ee7b7', fontWeight: 700, marginBottom: 3 }}>{label}</div>
                                                                                <div style={{ fontSize: 13, fontWeight: 600 }}>{String(value)}</div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            );
                        })()}

                        {/* Users Tab */}
                        {activeTab === 'users' && (                            <div className="glass-card-static" style={{ overflow: 'hidden' }}>
                                <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                    <span style={{ fontSize: 14, fontWeight: 700 }}>User Management ({users.length})</span>
                                </div>
                                <div style={{ overflowX: 'auto' }}>
                                    <table className="dark-table">
                                        <thead>
                                            <tr>{['User', 'Email', 'College', 'Role', 'Apps', 'Joined'].map(h => <th key={h}>{h}</th>)}</tr>
                                        </thead>
                                        <tbody>
                                            {users.map(u => (
                                                <tr key={u.id}>
                                                    <td>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                            <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                                                                {u.name.charAt(0).toUpperCase()}
                                                            </div>
                                                            <span style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 13 }}>{u.name}</span>
                                                        </div>
                                                    </td>
                                                    <td style={{ fontSize: 12 }}>{u.email}</td>
                                                    <td style={{ fontSize: 12 }}>{u.college || '—'}</td>
                                                    <td><span className={`badge ${u.role === 'ADMIN' ? 'badge-violet' : 'badge-slate'}`}>{u.role}</span></td>
                                                    <td style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>{u._count.applications}</td>
                                                    <td style={{ fontSize: 12 }}>{format(new Date(u.createdAt), 'dd MMM yyyy')}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Analytics Tab */}
                        {activeTab === 'analytics' && (() => {
                            const chartTooltipStyle = { backgroundColor: '#1e2340', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f1f5f9', fontSize: 12 };
                            const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#0ea5e9', '#ec4899'];
                            const COMMUNITIES_FILTER = ['all', 'SC', 'ST', 'OBC', 'General', 'Minority', 'Other'];

                            const metricCards = analyticsData ? [
                                { label: 'Total Students', val: analyticsData.metrics.totalStudents, color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
                                { label: 'Total Applications', val: analyticsData.metrics.totalApplications, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
                                { label: 'Pending Verifications', val: analyticsData.metrics.pendingVerifications, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
                                { label: 'Approved Applications', val: analyticsData.metrics.approvedApplications, color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
                                { label: 'Funds Allocated', val: `₹${(analyticsData.metrics.totalFundsAllocated || 0).toLocaleString()}`, color: '#0ea5e9', bg: 'rgba(14,165,233,0.12)' },
                            ] : [];

                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                                    {/* Filters */}
                                    <div className="glass-card-static" style={{ padding: '14px 18px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                                        <select value={analyticsFilterScholarship} onChange={e => setAnalyticsFilterScholarship(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '7px 10px', minWidth: 170 }}>
                                            <option value="all">All Scholarships</option>
                                            {(analyticsData?.filters.scholarships || []).map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                                        </select>
                                        <select value={analyticsFilterYear} onChange={e => setAnalyticsFilterYear(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '7px 10px', minWidth: 110 }}>
                                            <option value="all">All Years</option>
                                            {(analyticsData?.filters.years || []).map(y => <option key={y} value={String(y)}>{y}</option>)}
                                        </select>
                                        <select value={analyticsFilterCommunity} onChange={e => setAnalyticsFilterCommunity(e.target.value)} className="dark-input" style={{ fontSize: 12, padding: '7px 10px', minWidth: 140 }}>
                                            {COMMUNITIES_FILTER.map(c => <option key={c} value={c}>{c === 'all' ? 'All Communities' : c}</option>)}
                                        </select>
                                        <button onClick={() => fetchAdminAnalytics({ scholarship_id: analyticsFilterScholarship, year: analyticsFilterYear, community: analyticsFilterCommunity })}
                                            className="btn-primary" style={{ padding: '8px 14px', fontSize: 13, gap: 6 }}>
                                            <Filter size={13} /> Apply Filters
                                        </button>
                                        <button onClick={() => { setAnalyticsFilterScholarship('all'); setAnalyticsFilterYear('all'); setAnalyticsFilterCommunity('all'); fetchAdminAnalytics(); }} className="btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }}>
                                            <RefreshCw size={12} />
                                        </button>
                                    </div>

                                    {analyticsLoading ? (
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14 }}>
                                            {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 88 }} />)}
                                        </div>
                                    ) : analyticsData ? (
                                        <>
                                            {/* Metric Cards */}
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                                                {metricCards.map(({ label, val, color, bg }) => (
                                                    <div key={label} className="stat-card" style={{ padding: '14px 18px' }}>
                                                        <div style={{ width: 34, height: 34, borderRadius: 9, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            <BarChart2 size={16} color={color} />
                                                        </div>
                                                        <div>
                                                            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 2 }}>{label}</div>
                                                            <div style={{ fontSize: 21, fontWeight: 800, color: 'var(--text-primary)' }}>{val}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Charts row 1: Status Pie + Community Bar */}
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 18 }}>
                                                {/* Application Status Distribution */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1', display: 'inline-block' }} />
                                                        Application Status Distribution
                                                    </h3>
                                                    {analyticsData.charts.statusDistribution.length > 0 ? (
                                                        <div style={{ height: 240 }}>
                                                            <ResponsiveContainer width="100%" height="100%">
                                                                <PieChart>
                                                                    <Pie data={analyticsData.charts.statusDistribution} cx="50%" cy="45%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                                                                        {analyticsData.charts.statusDistribution.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                                                    </Pie>
                                                                    <Tooltip contentStyle={chartTooltipStyle} />
                                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                                </PieChart>
                                                            </ResponsiveContainer>
                                                        </div>
                                                    ) : <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No data</p>}
                                                </div>

                                                {/* Community Distribution */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                                                        Community Distribution
                                                    </h3>
                                                    {analyticsData.charts.communityDistribution.length > 0 ? (
                                                        <div style={{ height: 240 }}>
                                                            <ResponsiveContainer width="100%" height="100%">
                                                                <BarChart data={analyticsData.charts.communityDistribution} barSize={32}>
                                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                                    <XAxis dataKey="community" tick={{ fontSize: 11, fill: '#64748b' }} />
                                                                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                                                                    <Tooltip contentStyle={chartTooltipStyle} />
                                                                    <Bar dataKey="count" radius={[6,6,0,0]}>
                                                                        {analyticsData.charts.communityDistribution.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                                                    </Bar>
                                                                </BarChart>
                                                            </ResponsiveContainer>
                                                        </div>
                                                    ) : <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No data</p>}
                                                </div>
                                            </div>

                                            {/* Scholarship Participation Bar */}
                                            {analyticsData.charts.scholarshipParticipation.length > 0 && (
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
                                                        Scholarship Participation
                                                    </h3>
                                                    <div style={{ height: 220 }}>
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <BarChart data={analyticsData.charts.scholarshipParticipation} layout="vertical" barSize={18}>
                                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                                                <YAxis dataKey="scholarship" type="category" width={170} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                                                                <Tooltip contentStyle={chartTooltipStyle} />
                                                                <Bar dataKey="count" fill="#f59e0b" radius={[0,6,6,0]} />
                                                            </BarChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Monthly Trend + Fund Allocation */}
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 18 }}>
                                                {/* Monthly Application Growth */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#8b5cf6', display: 'inline-block' }} />
                                                        Application Growth Over Time
                                                    </h3>
                                                    {analyticsData.charts.monthlyTrend.length > 0 ? (
                                                        <div style={{ height: 220 }}>
                                                            <ResponsiveContainer width="100%" height="100%">
                                                                <LineChart data={analyticsData.charts.monthlyTrend}>
                                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} />
                                                                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                                                                    <Tooltip contentStyle={chartTooltipStyle} />
                                                                    <Line type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2.5} dot={{ fill: '#8b5cf6', r: 3 }} name="Applications" />
                                                                </LineChart>
                                                            </ResponsiveContainer>
                                                        </div>
                                                    ) : <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No data</p>}
                                                </div>

                                                {/* Fund Allocation by Year */}
                                                <div className="glass-card-static" style={{ padding: 22 }}>
                                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0ea5e9', display: 'inline-block' }} />
                                                        Fund Allocation by Year
                                                    </h3>
                                                    {analyticsData.charts.fundAllocation.length > 0 ? (
                                                        <div style={{ height: 220 }}>
                                                            <ResponsiveContainer width="100%" height="100%">
                                                                <BarChart data={analyticsData.charts.fundAllocation} barSize={38}>
                                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                                                                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}K`} />
                                                                    <Tooltip contentStyle={chartTooltipStyle} formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Amount']} />
                                                                    <Bar dataKey="amount" fill="#0ea5e9" radius={[6,6,0,0]} />
                                                                </BarChart>
                                                            </ResponsiveContainer>
                                                        </div>
                                                    ) : (
                                                        <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '40px 0' }}>
                                                            No fund transfers recorded yet.
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center' }}>
                                            <BarChart2 size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
                                            <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>No analytics data available.</p>
                                        </div>
                                    )}
                                </div>
                            );
                        })()}
                    </div>
                ) : null}
            </main>
        </div>
    );
}
