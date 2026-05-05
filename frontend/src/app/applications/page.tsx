"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { format, differenceInDays } from 'date-fns';
import {
    Briefcase, AlertCircle, ExternalLink, ChevronDown,
    ChevronUp, FileText, CheckCircle, XCircle, Clock, Upload, Loader2,
    ClipboardList, History
} from 'lucide-react';

interface Document {
    id: string;
    document_type: string;
    status: string; // pending_verification | verified | rejected | reupload_requested
    file_url: string;
    admin_notes?: string;
}

interface Document {
    id: string;
    document_type: string;
    status: string;
    file_url: string;
    admin_notes?: string;
}

interface Application {
    id: string;
    status: string;
    scholarship: {
        id: string; title: string; provider: string; deadline: string;
        amount: number | null; application_link: string | null;
        required_documents: string | null; category: string | null;
    };
    scholarship_id: string;
}

interface TrackingEntry {
    id: string;
    stage_name: string;
    stage_status: string;     // completed | in_progress | pending
    admin_notes: string | null;
    update_timestamp: string;
    updated_by: string | null;
}

const PIPELINE_STEPS = [
    { id: 'submitted',              label: 'Application Submitted',   shortLabel: 'Submitted'    },
    { id: 'document_verification',  label: 'Document Verification',   shortLabel: 'Doc Verify'   },
    { id: 'bank_verification',      label: 'Bank Verification',       shortLabel: 'Bank Verify'  },
    { id: 'allocated',              label: 'Scholarship Allocation',  shortLabel: 'Allocated'    },
    { id: 'sanctioned',             label: 'Scholarship Sanctioned',  shortLabel: 'Sanctioned'   },
    { id: 'fund_transferred',       label: 'Fund Transfer',           shortLabel: 'Transferred'  },
];

export default function ApplicationTracker() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [applications, setApplications] = useState<Application[]>([]);
    const [documentsMap, setDocumentsMap] = useState<Record<string, Document[]>>({});
    const [trackingMap, setTrackingMap] = useState<Record<string, TrackingEntry[]>>({});
    const [loading, setLoading] = useState(true);
    const [docModalAppId, setDocModalAppId] = useState<string | null>(null);
    const [expandedTimeline, setExpandedTimeline] = useState<string | null>(null);
    const [uploadingDoc, setUploadingDoc] = useState<{ appId: string, type: string } | null>(null);

    useEffect(() => {
        if (!isLoading && !user) router.push('/login');
    }, [user, isLoading, router]);

    const fetchApplications = async () => {
        try {
            const res = await api.get('/applications');
            const apps = res.data;
            setApplications(apps);

            // Fetch documents and tracking history for each application in parallel
            const docsMap: Record<string, Document[]> = {};
            const trkMap: Record<string, TrackingEntry[]> = {};
            await Promise.all(apps.map(async (app: Application) => {
                const [docsRes, trkRes] = await Promise.all([
                    api.get(`/documents/application/${app.id}`),
                    api.get(`/admin/applications/${app.id}/tracking`).catch(() => ({ data: [] })),
                ]);
                docsMap[app.id] = docsRes.data;
                trkMap[app.id] = trkRes.data;
            }));
            setDocumentsMap(docsMap);
            setTrackingMap(trkMap);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { if (user) fetchApplications(); }, [user]);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, appId: string, scholarshipId: string, docType: string) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingDoc({ appId, type: docType });

        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64String = reader.result as string;
            try {
                const res = await api.post('/documents/upload', {
                    application_id: appId,
                    scholarship_id: scholarshipId,
                    document_type: docType,
                    file_url: base64String
                });

                // Update local state
                setDocumentsMap(prev => {
                    const appDocs = prev[appId] || [];
                    const existingIdx = appDocs.findIndex(d => d.document_type === docType);
                    if (existingIdx >= 0) {
                        const newDocs = [...appDocs];
                        newDocs[existingIdx] = res.data;
                        return { ...prev, [appId]: newDocs };
                    }
                    return { ...prev, [appId]: [...appDocs, res.data] };
                });
            } catch (error) {
                alert('Failed to upload document.');
            } finally {
                setUploadingDoc(null);
            }
        };
        reader.readAsDataURL(file);
    };

    if (isLoading || !user) return null;

    const getStatusIndex = (status: string) => {
        return PIPELINE_STEPS.findIndex(s => s.id === status);
    };

    const getDocStatusIcon = (status: string) => {
        switch (status) {
            case 'verified': return <CheckCircle size={14} color="#10b981" />;
            case 'rejected': return <XCircle size={14} color="#f43f5e" />;
            case 'reupload_requested': return <AlertCircle size={14} color="#f59e0b" />;
            default: return <Clock size={14} color="#60a5fa" />;
        }
    };

    const total = applications.length;

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
                    <div>
                        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Application Tracker</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '4px 0 0' }}>
                            {total} applications tracked
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 12 }} />)}
                    </div>
                ) : applications.length === 0 ? (
                    <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.12)' }}>
                        <Briefcase size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
                        <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 20 }}>No applications tracked yet.</p>
                        <button onClick={() => router.push('/scholarships')} className="btn-primary">
                            Browse Scholarships
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {applications.map(app => {
                            const days = differenceInDays(new Date(app.scholarship.deadline), new Date());
                            const isOverdue = days < 0;
                            const requiredDocs: string[] = app.scholarship.required_documents ? JSON.parse(app.scholarship.required_documents) : [];
                            const isTimelineExpanded = expandedTimeline === app.id;
                            const appDocs = documentsMap[app.id] || [];
                            const appTracking = trackingMap[app.id] || [];

                            const currentStepIdx = getStatusIndex(app.status);
                            const isTransferred = app.status === 'fund_transferred';

                            // Determine stage status for each step
                            const getStageState = (idx: number): 'completed' | 'in_progress' | 'pending' => {
                                if (idx < currentStepIdx) return 'completed';
                                if (idx === currentStepIdx) return 'in_progress';
                                return 'pending';
                            };

                            const getStageTracking = (stepId: string): TrackingEntry | undefined =>
                                appTracking.find(t => t.stage_name === stepId);

                            const stageDotStyle = (state: 'completed' | 'in_progress' | 'pending') => {
                                if (state === 'completed') return { bg: '#10b981', border: '#10b981', shadow: '0 0 0 3px rgba(16,185,129,0.18)' };
                                if (state === 'in_progress') return { bg: '#f59e0b', border: '#f59e0b', shadow: '0 0 0 4px rgba(245,158,11,0.22)' };
                                return { bg: '#1e1e24', border: 'rgba(255,255,255,0.15)', shadow: 'none' };
                            };

                            return (
                                <div key={app.id} className="glass-card-static" style={{
                                    overflow: 'hidden',
                                    border: isTransferred ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.06)'
                                }}>
                                    <div style={{ padding: '20px' }}>
                                        {/* Header Row */}
                                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                                            <div>
                                                <h3 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 6px 0', color: '#fff' }}>
                                                    {app.scholarship.title}
                                                </h3>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: 13, color: 'var(--text-secondary)' }}>
                                                    <span>{app.scholarship.provider}</span>
                                                    <span style={{ color: isOverdue ? '#fca5a5' : 'var(--text-secondary)' }}>
                                                        {isOverdue ? 'Expired ' : 'Due '}
                                                        {format(new Date(app.scholarship.deadline), 'dd MMM yyyy')}
                                                    </span>
                                                    {app.scholarship.amount && (
                                                        <span style={{ color: '#a5b4fc', fontWeight: 600 }}>₹{app.scholarship.amount.toLocaleString()}/yr</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                                {app.scholarship.application_link && (
                                                    <a href={app.scholarship.application_link} target="_blank" rel="noopener noreferrer" className="btn-ghost" style={{ padding: '6px 12px', fontSize: 13 }}>
                                                        <ExternalLink size={14} style={{ marginRight: 6 }} /> Official Site
                                                    </a>
                                                )}
                                                <button onClick={() => setExpandedTimeline(isTimelineExpanded ? null : app.id)} style={{
                                                    background: isTimelineExpanded ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.05)',
                                                    border: `1px solid ${isTimelineExpanded ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.1)'}`,
                                                    borderRadius: 8, padding: '6px 12px', color: isTimelineExpanded ? '#a5b4fc' : '#e2e8f0',
                                                    fontSize: 13, gap: 6, display: 'flex', alignItems: 'center', cursor: 'pointer'
                                                }}>
                                                    <History size={14} /> Timeline
                                                    {isTimelineExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                </button>
                                                {requiredDocs.length > 0 && (
                                                    <button onClick={() => setDocModalAppId(app.id)} style={{
                                                        background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)',
                                                        borderRadius: 8, padding: '6px 14px', color: '#a5b4fc', fontSize: 13, gap: 6, display: 'flex', alignItems: 'center', cursor: 'pointer'
                                                    }}>
                                                        <Upload size={14} /> Upload Documents
                                                        <span style={{ fontSize: 11, color: 'rgba(165,180,252,0.7)' }}>({appDocs.filter(d => d.status === 'verified').length}/{requiredDocs.length} verified)</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Compact Visual Pipeline Bar */}
                                        <div style={{ marginTop: 20, position: 'relative' }}>
                                            <div style={{ position: 'absolute', top: 10, left: '4%', right: '4%', height: 2, background: 'rgba(255,255,255,0.08)', zIndex: 0 }} />
                                            <div style={{
                                                position: 'absolute', top: 10, left: '4%',
                                                width: currentStepIdx === 0 ? '0%' : `${Math.min(92, (currentStepIdx / (PIPELINE_STEPS.length - 1)) * 92)}%`,
                                                height: 2,
                                                background: isTransferred ? 'linear-gradient(90deg,#10b981,#34d399)' : 'linear-gradient(90deg,#6366f1,#a78bfa)',
                                                zIndex: 1, transition: 'width 0.6s ease'
                                            }} />
                                            <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 2 }}>
                                                {PIPELINE_STEPS.map((step, idx) => {
                                                    const state = getStageState(idx);
                                                    const dot = stageDotStyle(state);
                                                    return (
                                                        <div key={step.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                                                            <div style={{
                                                                width: 22, height: 22, borderRadius: '50%',
                                                                background: dot.bg, border: `2px solid ${dot.border}`,
                                                                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                fontSize: 9, fontWeight: 700, marginBottom: 6,
                                                                boxShadow: dot.shadow, transition: 'all 0.3s'
                                                            }}>
                                                                {state === 'completed' ? '✓' : state === 'in_progress' ? '●' : idx + 1}
                                                            </div>
                                                            <span style={{
                                                                fontSize: 9.5, textAlign: 'center', lineHeight: 1.3,
                                                                color: state === 'completed' ? '#6ee7b7' : state === 'in_progress' ? '#fcd34d' : 'rgba(255,255,255,0.35)',
                                                                fontWeight: state === 'in_progress' ? 700 : 400,
                                                            }}>
                                                                {step.shortLabel}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Current Status Banner */}
                                        <div style={{
                                            marginTop: 14, padding: '8px 14px', borderRadius: 8,
                                            background: isTransferred ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.07)',
                                            border: `1px solid ${isTransferred ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.18)'}`,
                                            display: 'flex', alignItems: 'center', gap: 8
                                        }}>
                                            {isTransferred
                                                ? <CheckCircle size={14} color="#10b981" />
                                                : <Clock size={14} color="#f59e0b" />
                                            }
                                            <span style={{ fontSize: 12, fontWeight: 600, color: isTransferred ? '#6ee7b7' : '#fcd34d' }}>
                                                Current Stage: {PIPELINE_STEPS[currentStepIdx]?.label || app.status}
                                            </span>
                                            {appTracking.length > 0 && (
                                                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                                                    Updated {format(new Date(appTracking[appTracking.length - 1]?.update_timestamp || Date.now()), 'dd MMM yyyy')}
                                                </span>
                                            )}
                                        </div>

                                        {/* Detailed Timeline History (Expandable) */}
                                        {isTimelineExpanded && (
                                            <div style={{ marginTop: 16, padding: '14px 16px', background: 'rgba(0,0,0,0.25)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
                                                <h4 style={{ margin: '0 0 16px 0', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <ClipboardList size={13} /> Application Progress Timeline
                                                </h4>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                                                    {PIPELINE_STEPS.map((step, idx) => {
                                                        const state = getStageState(idx);
                                                        const trkEntry = getStageTracking(step.id);
                                                        const dot = stageDotStyle(state);
                                                        const isLast = idx === PIPELINE_STEPS.length - 1;
                                                        return (
                                                            <div key={step.id} style={{ display: 'flex', gap: 14 }}>
                                                                {/* Left: dot + line */}
                                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, width: 24 }}>
                                                                    <div style={{
                                                                        width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                                                                        background: dot.bg, border: `2px solid ${dot.border}`,
                                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                        fontSize: 8, fontWeight: 800, color: '#fff',
                                                                        boxShadow: dot.shadow, zIndex: 1
                                                                    }}>
                                                                        {state === 'completed' ? '✓' : state === 'in_progress' ? '●' : idx + 1}
                                                                    </div>
                                                                    {!isLast && (
                                                                        <div style={{
                                                                            width: 2, flex: 1, minHeight: 28,
                                                                            background: state === 'completed' ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.07)',
                                                                            margin: '2px 0'
                                                                        }} />
                                                                    )}
                                                                </div>
                                                                {/* Right: content */}
                                                                <div style={{ paddingBottom: isLast ? 0 : 16, flex: 1 }}>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                                        <span style={{
                                                                            fontSize: 13, fontWeight: 700,
                                                                            color: state === 'completed' ? '#e2e8f0' : state === 'in_progress' ? '#fcd34d' : 'rgba(255,255,255,0.35)'
                                                                        }}>
                                                                            {step.label}
                                                                        </span>
                                                                        <span style={{
                                                                            fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 20,
                                                                            background: state === 'completed' ? 'rgba(16,185,129,0.15)' : state === 'in_progress' ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.05)',
                                                                            color: state === 'completed' ? '#6ee7b7' : state === 'in_progress' ? '#fcd34d' : 'rgba(255,255,255,0.3)',
                                                                            border: `1px solid ${state === 'completed' ? 'rgba(16,185,129,0.25)' : state === 'in_progress' ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.07)'}`,
                                                                        }}>
                                                                            {state === 'completed' ? 'Completed' : state === 'in_progress' ? 'In Progress' : 'Pending'}
                                                                        </span>
                                                                        {trkEntry?.update_timestamp && (
                                                                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                                                                {format(new Date(trkEntry.update_timestamp), 'dd MMM yyyy, hh:mm a')}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {trkEntry?.admin_notes && (
                                                                        <div style={{
                                                                            marginTop: 5, padding: '5px 10px', borderRadius: 6, fontSize: 12,
                                                                            background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)',
                                                                            color: '#c4b5fd'
                                                                        }}>
                                                                            Admin note: {trkEntry.admin_notes}
                                                                        </div>
                                                                    )}
                                                                    {state === 'pending' && !trkEntry && (
                                                                        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', margin: '3px 0 0' }}>Awaiting previous stages to complete</p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}


                                    </div>
                                </div>
                            );
                })}
                    </div>
                )}

                {/* ── Document Upload Modal ── */}
                {docModalAppId && (() => {
                    const modalApp = applications.find(a => a.id === docModalAppId);
                    if (!modalApp) return null;
                    const reqDocs: string[] = modalApp.scholarship.required_documents ? JSON.parse(modalApp.scholarship.required_documents) : [];
                    const modalDocs = documentsMap[docModalAppId] || [];
                    const verifiedAll = modalDocs.filter(d => d.status === 'verified').length === reqDocs.length && reqDocs.length > 0;

                    return (
                        <div style={{
                            position: 'fixed', inset: 0, zIndex: 9999,
                            background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
                        }} onClick={e => { if (e.target === e.currentTarget) setDocModalAppId(null); }}>
                            <div style={{
                                background: '#0f1117', border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: 18, width: '100%', maxWidth: 680, maxHeight: '90vh',
                                overflow: 'hidden', display: 'flex', flexDirection: 'column',
                                boxShadow: '0 24px 64px rgba(0,0,0,0.6)'
                            }}>
                                {/* Modal Header */}
                                <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#fff' }}>Upload Documents</h2>
                                        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>{modalApp.scholarship.title}</p>
                                    </div>
                                    <button onClick={() => setDocModalAppId(null)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', color: '#94a3b8', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                                </div>

                                {/* Progress bar */}
                                <div style={{ padding: '10px 24px 0' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 5 }}>
                                        <span>{modalDocs.filter(d => d.status === 'verified').length} of {reqDocs.length} verified</span>
                                        <span>{Math.round((modalDocs.filter(d => d.status !== 'Not Uploaded').length / reqDocs.length) * 100)}% uploaded</span>
                                    </div>
                                    <div style={{ height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 4, overflow: 'hidden' }}>
                                        <div style={{
                                            height: '100%', borderRadius: 4, transition: 'width 0.4s',
                                            background: verifiedAll ? '#10b981' : 'linear-gradient(90deg,#6366f1,#a78bfa)',
                                            width: `${Math.round((modalDocs.length / reqDocs.length) * 100)}%`
                                        }} />
                                    </div>
                                </div>

                                {/* Document cards */}
                                <div style={{ padding: 24, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
                                    {reqDocs.map(docType => {
                                        const docStatus = modalDocs.find(d => d.document_type === docType);
                                        const statusLabel = docStatus?.status === 'pending_verification' ? 'Uploaded – Pending Review'
                                            : docStatus?.status === 'verified' ? 'Verified'
                                            : docStatus?.status === 'rejected' ? 'Rejected'
                                            : docStatus?.status === 'reupload_requested' ? 'Reupload Required'
                                            : 'Not Uploaded';
                                        const statusColor = docStatus?.status === 'verified' ? '#10b981'
                                            : docStatus?.status === 'rejected' ? '#f43f5e'
                                            : docStatus?.status === 'reupload_requested' ? '#f59e0b'
                                            : docStatus?.status === 'pending_verification' ? '#60a5fa'
                                            : 'rgba(255,255,255,0.35)';
                                        const isUploading = uploadingDoc?.appId === docModalAppId && uploadingDoc?.type === docType;

                                        return (
                                            <div key={docType} style={{
                                                background: 'rgba(255,255,255,0.03)', border: `1px solid ${docStatus?.status === 'verified' ? 'rgba(16,185,129,0.25)' : docStatus?.status === 'rejected' ? 'rgba(244,63,94,0.2)' : 'rgba(255,255,255,0.08)'}`,
                                                borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10
                                            }}>
                                                {/* Doc type + status */}
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            <FileText size={16} color="#818cf8" />
                                                        </div>
                                                        <span style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0', lineHeight: 1.3 }}>{docType}</span>
                                                    </div>
                                                    <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 7px', borderRadius: 20, background: `${statusColor}18`, color: statusColor, border: `1px solid ${statusColor}33`, whiteSpace: 'nowrap', flexShrink: 0 }}>
                                                        {statusLabel}
                                                    </span>
                                                </div>

                                                {/* Preview link */}
                                                {docStatus?.file_url && docStatus.status !== 'rejected' && (
                                                    <a
                                                        href={docStatus.file_url.startsWith('data:') ? '#' : docStatus.file_url}
                                                        target={docStatus.file_url.startsWith('data:') ? undefined : '_blank'}
                                                        rel="noopener noreferrer"
                                                        style={{ fontSize: 11, color: '#60a5fa', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
                                                    >
                                                        <ExternalLink size={11} /> View uploaded file
                                                    </a>
                                                )}

                                                {/* Admin note */}
                                                {docStatus?.admin_notes && (
                                                    <div style={{ fontSize: 11, color: '#fca5a5', background: 'rgba(244,63,94,0.08)', padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(244,63,94,0.15)' }}>
                                                        Admin: {docStatus.admin_notes}
                                                    </div>
                                                )}

                                                {/* Upload button */}
                                                {docStatus?.status === 'verified' ? (
                                                    <div style={{ fontSize: 12, color: '#10b981', background: 'rgba(16,185,129,0.08)', padding: '8px 12px', borderRadius: 8, textAlign: 'center', border: '1px solid rgba(16,185,129,0.2)' }}>
                                                        ✓ Verified by Admin
                                                    </div>
                                                ) : (
                                                    <label style={{
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                                                        padding: '9px 12px', borderRadius: 8,
                                                        border: '1.5px dashed rgba(99,102,241,0.35)',
                                                        cursor: isUploading ? 'default' : 'pointer',
                                                        fontSize: 13, fontWeight: 600,
                                                        color: isUploading ? '#64748b' : '#a5b4fc',
                                                        background: isUploading ? 'rgba(255,255,255,0.02)' : 'rgba(99,102,241,0.06)',
                                                        transition: 'all 0.2s'
                                                    }}>
                                                        {isUploading ? (
                                                            <><Loader2 size={14} className="spin" /> Uploading...</>
                                                        ) : (
                                                            <><Upload size={14} /> {docStatus ? 'Re-upload' : 'Upload File'}</>
                                                        )}
                                                        <input
                                                            type="file"
                                                            style={{ display: 'none' }}
                                                            disabled={isUploading}
                                                            accept=".pdf,.jpg,.jpeg,.png"
                                                            onChange={(e) => handleFileUpload(e, docModalAppId, modalApp.scholarship_id, docType)}
                                                        />
                                                    </label>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Footer */}
                                <div style={{ padding: '14px 24px', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    {verifiedAll && (
                                        <span style={{ fontSize: 13, color: '#10b981', display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <CheckCircle size={14} /> All documents verified!
                                        </span>
                                    )}
                                    <div style={{ marginLeft: 'auto' }}>
                                        <button onClick={() => setDocModalAppId(null)} className="btn-primary" style={{ padding: '8px 20px', fontSize: 13 }}>Done</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}
            </main>
        </div>
    );
}
