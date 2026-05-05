"use client";

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { format, differenceInDays } from 'date-fns';
import {
    Search, Plus, ExternalLink, Tag, Filter,
    CheckCircle2, ChevronDown, ChevronUp, FileText, X, CheckSquare, Square
} from 'lucide-react';

interface Scholarship {
    id: string; title: string; provider: string; deadline: string;
    amount: number | null; eligibility_rules: string | null;
    application_link: string | null; category: string | null;
    required_documents: string | null; mode: string | null;
    min_marks: number | null; max_income: number | null;
    education_level: string | null; created_by_admin: boolean;
}

function deadlineBadge(deadline: string) {
    const days = differenceInDays(new Date(deadline), new Date());
    if (days < 0) return { label: 'Expired', cls: 'badge-slate' };
    if (days <= 3) return { label: `${days}d left`, cls: 'badge-rose' };
    if (days <= 7) return { label: `${days}d left`, cls: 'badge-amber' };
    return { label: `${days}d left`, cls: 'badge-emerald' };
}

const CATEGORIES = ['All', 'Merit Based', 'Need Based', 'SC/ST/OBC', 'Girl Student', 'Minority', 'Sports', 'General'];
const LEVELS = ['All', 'School', 'Undergraduate', 'Postgraduate', 'PhD', 'Diploma'];
const SORTS = [
    { value: 'deadline_asc', label: 'Earliest Deadline' },
    { value: 'amount_desc', label: 'Highest Amount' },
    { value: 'amount_asc', label: 'Lowest Amount' },
];

function categoryBadgeClass(cat: string | null): string {
    const map: Record<string, string> = {
        'Merit Based': 'badge-indigo', 'Need Based': 'badge-amber',
        'SC/ST/OBC': 'badge-violet', 'Girl Student': 'badge-sky',
        'Minority': 'badge-emerald', 'Sports': 'badge-rose', 'General': 'badge-slate',
    };
    return map[cat || ''] || 'badge-slate';
}

// ── Apply Modal ──────────────────────────────────────────────────────────────
function ApplyModal({
    scholarship, onClose, onConfirm, applying
}: {
    scholarship: Scholarship;
    onClose: () => void;
    onConfirm: () => void;
    applying: boolean;
}) {
    const docs: string[] = scholarship.required_documents ? JSON.parse(scholarship.required_documents) : [];
    const [checked, setChecked] = useState<Record<string, boolean>>({});

    const toggle = (doc: string) => setChecked(prev => ({ ...prev, [doc]: !prev[doc] }));
    const allChecked = docs.length === 0 || docs.every(d => checked[d]);

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 999,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        }} onClick={onClose}>
            <div style={{
                background: '#111827', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 16, padding: 28, maxWidth: 480, width: '100%',
                boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
            }} onClick={e => e.stopPropagation()}>

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                    <div>
                        <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>Apply for Scholarship</h2>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '4px 0 0' }}>{scholarship.title}</p>
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}>
                        <X size={18} />
                    </button>
                </div>

                {/* Scholarship info */}
                <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 10, padding: '12px 14px', marginBottom: 20 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                        {scholarship.amount && <span className="badge badge-indigo">₹{scholarship.amount.toLocaleString()}/yr</span>}
                        {scholarship.category && <span className={`badge ${categoryBadgeClass(scholarship.category)}`}>{scholarship.category}</span>}
                        {scholarship.education_level && <span className="badge badge-slate">{scholarship.education_level}</span>}
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                        Deadline: <strong>{format(new Date(scholarship.deadline), 'dd MMM yyyy')}</strong>
                        {scholarship.min_marks ? ` · Min. ${scholarship.min_marks}%` : ''}
                        {scholarship.max_income ? ` · Income ≤ ₹${scholarship.max_income}L` : ''}
                    </p>
                </div>

                {/* Eligibility rules */}
                {scholarship.eligibility_rules && (
                    <div style={{ marginBottom: 20 }}>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Eligibility</p>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>{scholarship.eligibility_rules}</p>
                    </div>
                )}

                {/* Document checklist */}
                {docs.length > 0 && (
                    <div style={{ marginBottom: 22 }}>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
                            Required Documents — tick what you have ready
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                            {docs.map(doc => (
                                <button key={doc} type="button" onClick={() => toggle(doc)} style={{
                                    display: 'flex', alignItems: 'center', gap: 10, background: checked[doc]
                                        ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.02)',
                                    border: `1px solid ${checked[doc] ? 'rgba(16,185,129,0.25)' : 'rgba(255,255,255,0.06)'}`,
                                    borderRadius: 8, padding: '8px 12px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
                                }}>
                                    {checked[doc]
                                        ? <CheckSquare size={15} color="#10b981" />
                                        : <Square size={15} color="rgba(148,163,184,0.5)" />}
                                    <span style={{ fontSize: 13, color: checked[doc] ? '#6ee7b7' : 'var(--text-secondary)', fontWeight: 500 }}>{doc}</span>
                                </button>
                            ))}
                        </div>
                        {!allChecked && (
                            <p style={{ fontSize: 12, color: '#fcd34d', marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                                ⚠ Tick all documents before applying (recommended)
                            </p>
                        )}
                    </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: 10 }}>
                    <button onClick={onClose} className="btn-ghost" style={{ flex: 1 }}>Cancel</button>
                    <button
                        onClick={onConfirm}
                        disabled={applying}
                        className="btn-primary"
                        style={{ flex: 2, gap: 8, justifyContent: 'center' }}
                    >
                        <ExternalLink size={14} />
                        {applying ? 'Tracking...' : 'Apply & Track'}
                    </button>
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 10, textAlign: 'center' }}>
                    You'll be redirected to the official application portal. Your application will be recorded in your tracker.
                </p>
            </div>
        </div>
    );
}

// ── Detail Modal ─────────────────────────────────────────────────────────────
function DetailModal({
    scholarship, onClose, onApply, alreadyApplied, applied, expired
}: {
    scholarship: Scholarship;
    onClose: () => void;
    onApply: () => void;
    alreadyApplied: boolean;
    applied: boolean;
    expired: boolean;
}) {
    const docs: string[] = scholarship.required_documents ? JSON.parse(scholarship.required_documents) : [];
    const { label: dLabel, cls: dCls } = deadlineBadge(scholarship.deadline);

    const communityMap: Record<string, { label: string; color: string }> = {
        'SC/ST/OBC': { label: 'SC / ST / OBC students', color: '#8b5cf6' },
        'Need Based': { label: 'Economically weaker sections', color: '#f59e0b' },
        'Girl Student': { label: 'Female students', color: '#ec4899' },
        'Minority': { label: 'Minority communities', color: '#0ea5e9' },
        'Merit Based': { label: 'All communities (merit)', color: '#10b981' },
        'Sports': { label: 'Athletes / sportspersons', color: '#f43f5e' },
        'General': { label: 'All communities', color: '#64748b' },
    };
    const communityInfo = communityMap[scholarship.category || ''] ?? { label: 'All communities', color: '#64748b' };

    const APPLICATION_STEPS = [
        'Check eligibility criteria below',
        'Gather all required documents',
        `Click "Apply & Track" to open the official portal`,
        'Submit the official form with your documents',
        'Track your status in the Application Tracker',
    ];

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 999,
            background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        }} onClick={onClose}>
            <div style={{
                background: '#111827', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 18, width: '100%', maxWidth: 600,
                boxShadow: '0 30px 80px rgba(0,0,0,0.7)',
                maxHeight: '90vh', display: 'flex', flexDirection: 'column',
            }} onClick={e => e.stopPropagation()}>

                {/* Sticky header */}
                <div style={{ padding: '22px 24px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, marginRight: 12 }}>
                            <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 4px', color: 'var(--text-primary)', lineHeight: 1.25 }}>{scholarship.title}</h2>
                            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>{scholarship.provider}</p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className={`badge ${dCls}`}>{dLabel}</span>
                            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}>
                                <X size={18} />
                            </button>
                        </div>
                    </div>

                    {/* Quick chip row */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                        {scholarship.category && <span className={`badge ${categoryBadgeClass(scholarship.category)}`}>{scholarship.category}</span>}
                        {scholarship.education_level && <span className="badge badge-slate">{scholarship.education_level}</span>}
                        {scholarship.mode && <span className="badge badge-slate">{scholarship.mode}</span>}
                        {scholarship.amount && <span className="badge badge-indigo">₹{scholarship.amount.toLocaleString()}/yr</span>}
                    </div>
                </div>

                {/* Scrollable body */}
                <div style={{ overflowY: 'auto', padding: '20px 24px', flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>

                    {/* Community eligibility */}
                    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: communityInfo.color, flexShrink: 0 }} />
                        <div>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 2px' }}>Community Eligibility</p>
                            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, fontWeight: 500 }}>{communityInfo.label}</p>
                        </div>
                        {scholarship.min_marks && (
                            <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                                <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 2px' }}>Min. Marks</p>
                                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{scholarship.min_marks}%</p>
                            </div>
                        )}
                        {scholarship.max_income && (
                            <div style={{ marginLeft: scholarship.min_marks ? 16 : 'auto', textAlign: 'right' }}>
                                <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 2px' }}>Max. Income</p>
                                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>₹{scholarship.max_income}L/yr</p>
                            </div>
                        )}
                    </div>

                    {/* Eligibility rules */}
                    {scholarship.eligibility_rules && (
                        <div>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Eligibility Criteria</p>
                            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.65 }}>{scholarship.eligibility_rules}</p>
                        </div>
                    )}

                    {/* Required Documents */}
                    {docs.length > 0 && (
                        <div>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
                                Required Documents ({docs.length})
                            </p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                                {docs.map((doc, i) => (
                                    <div key={i} style={{
                                        display: 'flex', alignItems: 'center', gap: 8,
                                        background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.18)',
                                        borderRadius: 8, padding: '9px 12px',
                                    }}>
                                        <FileText size={13} color="#818cf8" style={{ flexShrink: 0 }} />
                                        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>{doc}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Scholarship duration info */}
                    <div style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 10, padding: '13px 16px' }}>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Scholarship Details</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
                            <span><strong style={{ color: 'var(--text-primary)' }}>Deadline:</strong> {format(new Date(scholarship.deadline), 'dd MMMM yyyy')}</span>
                            {scholarship.amount && <span><strong style={{ color: 'var(--text-primary)' }}>Amount:</strong> ₹{scholarship.amount.toLocaleString()} per year</span>}
                            {scholarship.mode && <span><strong style={{ color: 'var(--text-primary)' }}>Mode:</strong> {scholarship.mode}</span>}
                            {scholarship.education_level && <span><strong style={{ color: 'var(--text-primary)' }}>Level:</strong> {scholarship.education_level}</span>}
                        </div>
                    </div>

                    {/* Application Steps */}
                    <div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>How to Apply</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {APPLICATION_STEPS.map((step, i) => (
                                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                                    <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#818cf8', flexShrink: 0 }}>
                                        {i + 1}
                                    </div>
                                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '2px 0 0', lineHeight: 1.4 }}>{step}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Sticky footer actions */}
                <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: 10, flexShrink: 0 }}>
                    {scholarship.application_link && (
                        <a href={scholarship.application_link} target="_blank" rel="noopener noreferrer"
                            className="btn-ghost" style={{ flex: 1, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13, padding: '11px 14px' }}>
                            <ExternalLink size={14} /> Official Site
                        </a>
                    )}
                    {!expired && (
                        alreadyApplied ? (
                            <div style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#6ee7b7' }}>
                                <CheckCircle2 size={14} /> Already Tracking
                            </div>
                        ) : (
                            <button onClick={onApply} disabled={applied} className="btn-primary"
                                style={{ flex: 2, padding: '11px 14px', fontSize: 13, gap: 8, justifyContent: 'center' }}>
                                <ExternalLink size={14} />
                                {applied ? 'Starting…' : 'Apply & Track'}
                            </button>
                        )
                    )}
                    {expired && (
                        <div style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, fontSize: 13, color: 'var(--text-muted)', padding: '11px 14px' }}>
                            Application Closed
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function ScholarshipList() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [scholarships, setScholarships] = useState<Scholarship[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All');
    const [level, setLevel] = useState('All');
    const [sort, setSort] = useState('deadline_asc');
    const [showFilters, setShowFilters] = useState(false);
    const [applyTarget, setApplyTarget] = useState<Scholarship | null>(null);
    const [applying, setApplying] = useState(false);
    const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
    const [detailTarget, setDetailTarget] = useState<Scholarship | null>(null);

    const isAdmin = (user as any)?.role === 'ADMIN';

    useEffect(() => {
        if (!isLoading && !user) router.push('/login');
    }, [user, isLoading, router]);

    useEffect(() => {
        if (!user) return;
        setLoading(true);
        const params = new URLSearchParams();
        if (category !== 'All') params.set('category', category);
        if (level !== 'All') params.set('education_level', level);
        params.set('sort', sort);
        Promise.all([
            api.get(`/scholarships?${params.toString()}`),
            api.get('/applications'),
        ]).then(([sc, apps]) => {
            setScholarships(sc.data);
            setAppliedIds(new Set(apps.data.map((a: any) => a.scholarship_id)));
        }).catch(console.error).finally(() => setLoading(false));
    }, [user, category, level, sort]);

    const isEligible = (s: Scholarship): boolean | null => {
        if (!user) return null;
        const u = user as any;
        if (s.min_marks && u.gpa && u.gpa * 10 < s.min_marks) return false;
        return true;
    };

    const filtered = useMemo(() =>
        scholarships.filter(s =>
            s.title.toLowerCase().includes(search.toLowerCase()) ||
            s.provider.toLowerCase().includes(search.toLowerCase())
        ), [scholarships, search]);

    const handleApplyConfirm = async () => {
        if (!applyTarget) return;
        setApplying(true);
        try {
            await api.post('/applications', { scholarship_id: applyTarget.id, status: 'In Progress' });
            setAppliedIds(prev => new Set([...prev, applyTarget.id]));
            // Open official application link in new tab
            if (applyTarget.application_link) {
                window.open(applyTarget.application_link, '_blank', 'noopener,noreferrer');
            }
            setApplyTarget(null);
        } catch (err: any) {
            alert(err.response?.data?.message || 'Error starting application');
        } finally {
            setApplying(false);
        }
    };

    if (isLoading || !user) return null;

    const eligibleCount = filtered.filter(s => isEligible(s) === true).length;

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                {/* Apply Modal */}
                {applyTarget && (
                    <ApplyModal
                        scholarship={applyTarget}
                        onClose={() => setApplyTarget(null)}
                        onConfirm={handleApplyConfirm}
                        applying={applying}
                    />
                )}

                {/* Detail Modal */}
                {detailTarget && (
                    <DetailModal
                        scholarship={detailTarget}
                        onClose={() => setDetailTarget(null)}
                        onApply={() => { setApplyTarget(detailTarget); setDetailTarget(null); }}
                        alreadyApplied={appliedIds.has(detailTarget.id)}
                        applied={applying}
                        expired={differenceInDays(new Date(detailTarget.deadline), new Date()) < 0}
                    />
                )}

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
                    <div>
                        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Scholarship Explorer</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '4px 0 0' }}>
                            {filtered.length} scholarships available
                            {eligibleCount > 0 && (
                                <span className="badge badge-emerald" style={{ marginLeft: 8, fontSize: 12 }}>
                                    <CheckCircle2 size={11} style={{ marginRight: 3 }} />
                                    {eligibleCount} likely eligible
                                </span>
                            )}
                        </p>
                    </div>
                    {/* Only admins see Add Scholarship */}
                    {isAdmin && (
                        <button onClick={() => router.push('/scholarships/add')} className="btn-primary">
                            <Plus size={15} /> Add Scholarship
                        </button>
                    )}
                </div>

                {/* Search + Filter bar */}
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
                    <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 200 }}>
                        <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text" placeholder="Search scholarships..." value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="dark-input" style={{ paddingLeft: 36 }}
                        />
                    </div>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="btn-ghost"
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 13 }}
                    >
                        <Filter size={14} /> Filters {showFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                </div>

                {/* Expanded Filters */}
                {showFilters && (
                    <div className="glass-card-static" style={{ padding: '16px 20px', marginBottom: 20, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 6 }}>Category</label>
                            <select value={category} onChange={e => setCategory(e.target.value)} className="dark-input" style={{ fontSize: 13, padding: '7px 10px', minWidth: 160 }}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 6 }}>Education Level</label>
                            <select value={level} onChange={e => setLevel(e.target.value)} className="dark-input" style={{ fontSize: 13, padding: '7px 10px', minWidth: 160 }}>
                                {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 6 }}>Sort By</label>
                            <select value={sort} onChange={e => setSort(e.target.value)} className="dark-input" style={{ fontSize: 13, padding: '7px 10px', minWidth: 180 }}>
                                {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </select>
                        </div>
                        {(category !== 'All' || level !== 'All' || sort !== 'deadline_asc') && (
                            <button onClick={() => { setCategory('All'); setLevel('All'); setSort('deadline_asc'); }} className="btn-ghost" style={{ fontSize: 12, padding: '7px 12px' }}>
                                Clear Filters
                            </button>
                        )}
                    </div>
                )}

                {/* Cards */}
                {loading ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                        {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="skeleton" style={{ height: 220 }} />)}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.12)' }}>
                        <Tag size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
                        <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>No scholarships match your filters.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 16 }}>
                        {filtered.map(s => {
                            const { label: dLabel, cls: dCls } = deadlineBadge(s.deadline);
                            const eligible = isEligible(s);
                            const docs: string[] = s.required_documents ? JSON.parse(s.required_documents) : [];
                            const alreadyApplied = appliedIds.has(s.id);
                            const expired = differenceInDays(new Date(s.deadline), new Date()) < 0;

                            return (
                                <div key={s.id} className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column' }}>
                                    {/* Title row */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                                                {eligible === true && <span title="Likely eligible"><CheckCircle2 size={14} color="#10b981" /></span>}
                                                <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0, lineHeight: 1.3 }}>{s.title}</h3>
                                            </div>
                                            <p style={{ color: 'var(--text-muted)', fontSize: 12, margin: 0 }}>{s.provider}</p>
                                        </div>
                                        <span className={`badge ${dCls}`} style={{ flexShrink: 0, alignSelf: 'flex-start' }}>{dLabel}</span>
                                    </div>

                                    {/* Badges */}
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                                        {s.category && <span className={`badge ${categoryBadgeClass(s.category)}`}>{s.category}</span>}
                                        {s.education_level && <span className="badge badge-slate">{s.education_level}</span>}
                                        {s.mode && <span className="badge badge-slate">{s.mode}</span>}
                                        {s.amount && <span className="badge badge-indigo">₹{s.amount.toLocaleString()}/yr</span>}
                                    </div>

                                    {/* Meta */}
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                                        <span>Deadline: {format(new Date(s.deadline), 'dd MMM yyyy')}</span>
                                        {s.min_marks && <span>Min. {s.min_marks}%</span>}
                                        {s.max_income && <span>Income: ≤₹{s.max_income}L</span>}
                                    </div>

                                    {/* Docs indicator */}
                                    {docs.length > 0 && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                                            <FileText size={12} />
                                            {docs.length} documents required
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto', flexWrap: 'wrap' }}>
                                        <button
                                            onClick={() => setDetailTarget(s)}
                                            className="btn-ghost"
                                            style={{ flex: '1 1 90px', padding: '10px 12px', fontSize: 13, gap: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                        >
                                            <FileText size={13} /> Details
                                        </button>
                                        {s.application_link && (
                                            <a href={s.application_link} target="_blank" rel="noopener noreferrer" className="btn-ghost" style={{ flex: '1 1 90px', padding: '10px 12px', fontSize: 13, gap: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                                                <ExternalLink size={13} /> Site
                                            </a>
                                        )}
                                        {alreadyApplied ? (
                                            <button
                                                onClick={() => router.push('/applications')}
                                                style={{
                                                    flex: '1 1 90px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                                                    background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
                                                    borderRadius: 10, padding: '10px 12px', color: '#6ee7b7',
                                                    fontSize: 13, fontWeight: 600, cursor: 'pointer',
                                                }}
                                            >
                                                <CheckCircle2 size={14} /> Tracking
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => !expired && setApplyTarget(s)}
                                                disabled={expired}
                                                className="btn-primary"
                                                style={{ flex: '1 1 90px', padding: '10px 12px', fontSize: 13, opacity: expired ? 0.4 : 1, cursor: expired ? 'not-allowed' : 'pointer' }}
                                            >
                                                <ExternalLink size={13} />
                                                {expired ? 'Expired' : 'Apply'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
