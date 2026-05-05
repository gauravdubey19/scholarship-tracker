"use client";

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { format } from 'date-fns';
import {
    User, Mail, Phone, MapPin, BookOpen, Building2, Edit3,
    CheckCircle, Clock, XCircle, AlertCircle, FileText, DollarSign,
    Save, X, Loader2, ChevronDown, ChevronUp, RefreshCw
} from 'lucide-react';

interface ProfileUser {
    id: string; name: string; email: string; phone: string | null;
    college: string | null; degree: string | null; field_of_study: string | null;
    country: string | null; gpa: number | null; community?: string | null;
    role: string; createdAt: string;
}

interface Application {
    id: string; status: string; applied_date: string | null; community: string | null;
    scholarship: { id: string; title: string; provider: string; amount: number | null; category: string | null };
    fund_status: string | null; transfer_date: string | null; transaction_reference: string | null; amount_per_year: number | null;
}

interface DocRecord {
    id: string; document_type: string; file_url: string; status: string;
    uploaded_at: string; admin_notes: string | null; verification_timestamp: string | null;
}

interface TrackingEntry {
    id: string; stage_name: string; stage_status: string; admin_notes: string | null; update_timestamp: string;
}

const PIPELINE_STEPS = [
    { id: 'submitted',             label: 'Application Submitted' },
    { id: 'document_verification', label: 'Document Verification' },
    { id: 'bank_verification',     label: 'Bank Verification' },
    { id: 'allocated',             label: 'Scholarship Allocation' },
    { id: 'sanctioned',            label: 'Scholarship Sanctioned' },
    { id: 'fund_transferred',      label: 'Fund Released' },
];

function docStatusBadge(status: string) {
    switch (status) {
        case 'verified':            return { label: 'Verified',           color: '#10b981', bg: 'rgba(16,185,129,0.12)', icon: CheckCircle };
        case 'rejected':            return { label: 'Rejected',           color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',  icon: XCircle };
        case 'reupload_requested':  return { label: 'Reupload Required',  color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', icon: AlertCircle };
        case 'pending_verification':return { label: 'Pending Verification', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', icon: Clock };
        default:                    return { label: 'Not Uploaded',       color: '#64748b', bg: 'rgba(100,116,139,0.08)', icon: FileText };
    }
}

function appStatusColor(status: string) {
    const map: Record<string, string> = {
        'submitted': '#60a5fa', 'document_verification': '#f59e0b',
        'bank_verification': '#a78bfa', 'allocated': '#34d399',
        'sanctioned': '#10b981', 'fund_transferred': '#4ade80', 'rejected': '#f43f5e',
    };
    return map[status] || '#94a3b8';
}

export default function ProfilePage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [profile, setProfile] = useState<ProfileUser | null>(null);
    const [applications, setApplications] = useState<Application[]>([]);
    const [docsMap, setDocsMap] = useState<Record<string, DocRecord[]>>({});
    const [trackingMap, setTrackingMap] = useState<Record<string, TrackingEntry[]>>({});
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editForm, setEditForm] = useState<Partial<ProfileUser>>({});
    const [expandedApp, setExpandedApp] = useState<string | null>(null);
    const [activeSection, setActiveSection] = useState<'info' | 'applications' | 'documents' | 'funds'>('info');

    useEffect(() => { if (!isLoading && !user) router.push('/login'); }, [user, isLoading, router]);

    const fetchProfile = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        try {
            const [profileRes, appsRes] = await Promise.all([
                api.get('/auth/me'),
                api.get('/applications'),
            ]);
            setProfile(profileRes.data);
            setEditForm(profileRes.data);
            const apps: Application[] = appsRes.data;
            setApplications(apps);

            const dMap: Record<string, DocRecord[]> = {};
            const tMap: Record<string, TrackingEntry[]> = {};
            await Promise.all(apps.map(async app => {
                const [docsRes, trkRes] = await Promise.all([
                    api.get(`/documents/application/${app.id}`).catch(() => ({ data: [] })),
                    api.get(`/admin/applications/${app.id}/tracking`).catch(() => ({ data: [] })),
                ]);
                dMap[app.id] = docsRes.data;
                tMap[app.id] = trkRes.data;
            }));
            setDocsMap(dMap);
            setTrackingMap(tMap);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => { fetchProfile(); }, [fetchProfile]);

    const handleSave = async () => {
        if (!profile) return;
        setSaving(true);
        try {
            const res = await api.patch('/auth/profile', {
                name: editForm.name,
                phone: editForm.phone,
                college: editForm.college,
                degree: editForm.degree,
                field_of_study: editForm.field_of_study,
                country: editForm.country,
                gpa: editForm.gpa ? parseFloat(String(editForm.gpa)) : null,
            });
            setProfile(res.data);
            setEditing(false);
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    if (isLoading || !user) return null;

    const allDocs = Object.values(docsMap).flat();
    const fundApps = applications.filter(a => a.fund_status === 'transferred' || a.status === 'fund_transferred');

    const sectionBtn = (id: typeof activeSection, label: string) => (
        <button
            key={id}
            onClick={() => setActiveSection(id)}
            style={{
                padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: 'none',
                background: activeSection === id ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: activeSection === id ? '#a5b4fc' : 'var(--text-secondary)',
                transition: 'all 0.15s',
            }}
        >{label}</button>
    );

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 28, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
                            {profile?.name?.charAt(0)?.toUpperCase() || user?.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div>
                            <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>{profile?.name || user?.name}</h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '3px 0 0' }}>
                                {profile?.email} · {profile?.role === 'ADMIN' ? 'Administrator' : 'Student'}
                            </p>
                            {profile?.createdAt && (
                                <p style={{ color: 'var(--text-muted)', fontSize: 11, margin: '2px 0 0' }}>
                                    Member since {format(new Date(profile.createdAt), 'MMMM yyyy')}
                                </p>
                            )}
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={fetchProfile} className="btn-ghost" style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <RefreshCw size={14} />
                        </button>
                        {!editing ? (
                            <button onClick={() => setEditing(true)} className="btn-primary" style={{ padding: '9px 18px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Edit3 size={14} /> Edit Profile
                            </button>
                        ) : (
                            <div style={{ display: 'flex', gap: 8 }}>
                                <button onClick={() => { setEditing(false); setEditForm(profile || {}); }} className="btn-ghost" style={{ padding: '9px 14px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <X size={14} /> Cancel
                                </button>
                                <button onClick={handleSave} disabled={saving} className="btn-primary" style={{ padding: '9px 18px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    {saving ? <><Loader2 size={14} className="spin" /> Saving…</> : <><Save size={14} /> Save</>}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Section Navigation */}
                <div style={{ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: 4, marginBottom: 20, width: 'fit-content', border: '1px solid rgba(255,255,255,0.06)' }}>
                    {sectionBtn('info', '👤 Personal Info')}
                    {sectionBtn('applications', `📋 Applications (${applications.length})`)}
                    {sectionBtn('documents', `📄 Documents (${allDocs.length})`)}
                    {sectionBtn('funds', `💰 Fund History (${fundApps.length})`)}
                </div>

                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 12 }} />)}
                    </div>
                ) : (
                    <>
                        {/* ── Personal Info Section ── */}
                        {activeSection === 'info' && (
                            <div className="glass-card-static" style={{ padding: 28 }}>
                                <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <User size={16} color="#a5b4fc" /> Personal Information
                                </h2>
                                {editing ? (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                                        {[
                                            { label: 'Full Name', key: 'name', icon: User },
                                            { label: 'Phone', key: 'phone', icon: Phone },
                                            { label: 'Institution / College', key: 'college', icon: Building2 },
                                            { label: 'Degree', key: 'degree', icon: BookOpen },
                                            { label: 'Field of Study', key: 'field_of_study', icon: BookOpen },
                                            { label: 'Country', key: 'country', icon: MapPin },
                                        ].map(({ label, key, icon: Icon }) => (
                                            <div key={key}>
                                                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                                                    <Icon size={11} /> {label}
                                                </label>
                                                <input
                                                    type="text"
                                                    className="dark-input"
                                                    value={String((editForm as any)[key] || '')}
                                                    onChange={e => setEditForm(prev => ({ ...prev, [key]: e.target.value }))}
                                                    style={{ fontSize: 13 }}
                                                />
                                            </div>
                                        ))}
                                        <div>
                                            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: 6 }}>GPA</label>
                                            <input
                                                type="number" step="0.01" min="0" max="10"
                                                className="dark-input"
                                                value={editForm.gpa ?? ''}
                                                onChange={e => setEditForm(prev => ({ ...prev, gpa: e.target.value ? parseFloat(e.target.value) : null }))}
                                                style={{ fontSize: 13 }}
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                                        {[
                                            { label: 'Name', value: profile?.name, icon: User },
                                            { label: 'Email', value: profile?.email, icon: Mail },
                                            { label: 'Phone', value: profile?.phone || '—', icon: Phone },
                                            { label: 'Institution', value: profile?.college || '—', icon: Building2 },
                                            { label: 'Degree', value: profile?.degree || '—', icon: BookOpen },
                                            { label: 'Field of Study', value: profile?.field_of_study || '—', icon: BookOpen },
                                            { label: 'Country', value: profile?.country || '—', icon: MapPin },
                                            { label: 'GPA', value: profile?.gpa ? String(profile.gpa) : '—', icon: BookOpen },
                                        ].map(({ label, value, icon: Icon }) => (
                                            <div key={label} style={{ padding: '14px 16px', background: 'rgba(255,255,255,0.025)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
                                                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                                                    <Icon size={11} /> {label}
                                                </div>
                                                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{value}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ── Applications Section ── */}
                        {activeSection === 'applications' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {applications.length === 0 ? (
                                    <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center' }}>
                                        <BookOpen size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
                                        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>No scholarship applications yet.</p>
                                        <button onClick={() => router.push('/scholarships')} className="btn-primary" style={{ marginTop: 16 }}>Browse Scholarships</button>
                                    </div>
                                ) : applications.map(app => {
                                    const sColor = appStatusColor(app.status);
                                    const tracking = trackingMap[app.id] || [];
                                    const pipeIdx = PIPELINE_STEPS.findIndex(s => s.id === app.status);
                                    const isExpanded = expandedApp === app.id;
                                    return (
                                        <div key={app.id} className="glass-card-static" style={{ overflow: 'hidden' }}>
                                            <div style={{ padding: '18px 20px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14, cursor: 'pointer', flexWrap: 'wrap' }}
                                                onClick={() => setExpandedApp(isExpanded ? null : app.id)}>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                                                        <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>{app.scholarship.title}</h3>
                                                        {app.scholarship.category && (
                                                            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', fontWeight: 600 }}>{app.scholarship.category}</span>
                                                        )}
                                                    </div>
                                                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                                                        {app.scholarship.provider}
                                                        {app.applied_date && ` · Applied ${format(new Date(app.applied_date), 'dd MMM yyyy')}`}
                                                        {app.scholarship.amount && ` · ₹${app.scholarship.amount.toLocaleString()}/yr`}
                                                    </p>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                    <span style={{ fontSize: 12, padding: '4px 12px', borderRadius: 20, background: `${sColor}22`, color: sColor, fontWeight: 700, border: `1px solid ${sColor}44` }}>
                                                        {app.status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                                    </span>
                                                    {isExpanded ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
                                                </div>
                                            </div>

                                            {/* Progress bar */}
                                            <div style={{ height: 2, background: 'rgba(255,255,255,0.06)' }}>
                                                <div style={{ height: 2, width: `${Math.max(6, ((pipeIdx + 1) / PIPELINE_STEPS.length) * 100)}%`, background: app.status === 'fund_transferred' ? '#10b981' : '#6366f1', transition: 'width 0.5s ease' }} />
                                            </div>

                                            {/* Expanded timeline */}
                                            {isExpanded && (
                                                <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                                                    {PIPELINE_STEPS.map((step, idx) => {
                                                        const state = idx < pipeIdx ? 'completed' : idx === pipeIdx ? 'in_progress' : 'pending';
                                                        const trkEntry = tracking.find(t => t.stage_name === step.id);
                                                        const dotColor = state === 'completed' ? '#10b981' : state === 'in_progress' ? '#f59e0b' : 'rgba(255,255,255,0.1)';
                                                        return (
                                                            <div key={step.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                                                                <div style={{ width: 18, height: 18, borderRadius: '50%', background: dotColor, border: `2px solid ${dotColor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontWeight: 800, color: '#fff', flexShrink: 0, marginTop: 2 }}>
                                                                    {state === 'completed' ? '✓' : state === 'in_progress' ? '●' : idx + 1}
                                                                </div>
                                                                <div>
                                                                    <div style={{ fontSize: 13, fontWeight: 600, color: state === 'pending' ? 'rgba(255,255,255,0.3)' : state === 'in_progress' ? '#fcd34d' : '#e2e8f0' }}>
                                                                        {step.label}
                                                                        {trkEntry?.update_timestamp && (
                                                                            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 10, fontWeight: 400 }}>
                                                                                {format(new Date(trkEntry.update_timestamp), 'dd MMM yyyy')}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {trkEntry?.admin_notes && (
                                                                        <p style={{ fontSize: 12, color: '#c4b5fd', margin: '3px 0 0', padding: '4px 8px', background: 'rgba(99,102,241,0.07)', borderRadius: 5 }}>
                                                                            Admin: {trkEntry.admin_notes}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* ── Documents Section ── */}
                        {activeSection === 'documents' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {allDocs.length === 0 ? (
                                    <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center' }}>
                                        <FileText size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
                                        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>No documents uploaded yet.</p>
                                        <button onClick={() => router.push('/documents')} className="btn-primary" style={{ marginTop: 16 }}>Upload Documents</button>
                                    </div>
                                ) : (
                                    <div className="glass-card-static" style={{ overflow: 'hidden' }}>
                                        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                            <span style={{ fontSize: 14, fontWeight: 700 }}>Uploaded Documents ({allDocs.length})</span>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '16px 20px' }}>
                                            {allDocs.map(doc => {
                                                const badge = docStatusBadge(doc.status);
                                                const { icon: BadgeIcon } = badge;
                                                return (
                                                    <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: 9, border: `1px solid ${badge.color}33`, flexWrap: 'wrap' }}>
                                                        <div style={{ width: 32, height: 32, borderRadius: 8, background: badge.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                            <BadgeIcon size={15} color={badge.color} />
                                                        </div>
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{doc.document_type}</p>
                                                            <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                                                                Uploaded {format(new Date(doc.uploaded_at), 'dd MMM yyyy')}
                                                                {doc.verification_timestamp && ` · Reviewed ${format(new Date(doc.verification_timestamp), 'dd MMM yyyy')}`}
                                                            </p>
                                                        </div>
                                                        <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: badge.bg, color: badge.color, fontWeight: 700, border: `1px solid ${badge.color}44`, whiteSpace: 'nowrap' }}>
                                                            {badge.label}
                                                        </span>
                                                        {doc.admin_notes && (
                                                            <p style={{ width: '100%', fontSize: 12, color: doc.status === 'verified' ? '#6ee7b7' : '#fca5a5', margin: '4px 0 0', padding: '5px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 6 }}>
                                                                Admin: {doc.admin_notes}
                                                            </p>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ── Fund History Section ── */}
                        {activeSection === 'funds' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {fundApps.length === 0 ? (
                                    <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center' }}>
                                        <DollarSign size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
                                        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>No fund transfers recorded yet.</p>
                                    </div>
                                ) : fundApps.map(app => (
                                    <div key={app.id} className="glass-card-static" style={{ padding: 20, border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.04)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                                            <div>
                                                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#6ee7b7' }}>{app.scholarship.title}</h3>
                                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '4px 0 0' }}>{app.scholarship.provider}</p>
                                            </div>
                                            <div style={{ fontSize: 22, fontWeight: 800, color: '#34d399' }}>
                                                ₹{(app.amount_per_year || app.scholarship.amount || 0).toLocaleString()}
                                            </div>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginTop: 14 }}>
                                            {[
                                                { label: 'Transfer Date', value: app.transfer_date ? format(new Date(app.transfer_date), 'dd MMM yyyy') : '—' },
                                                { label: 'Transaction ID', value: app.transaction_reference || '—' },
                                                { label: 'Fund Status', value: app.fund_status || 'transferred' },
                                            ].map(({ label, value }) => (
                                                <div key={label} style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 7 }}>
                                                    <div style={{ fontSize: 10, color: '#6ee7b7', fontWeight: 700, marginBottom: 3 }}>{label}</div>
                                                    <div style={{ fontSize: 13, fontWeight: 600 }}>{value}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
