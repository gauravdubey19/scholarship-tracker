"use client";

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { format } from 'date-fns';
import {
    FileText, Upload, CheckCircle, XCircle, Clock, AlertCircle,
    Eye, Loader2, RefreshCw, ChevronDown, ChevronUp, Download
} from 'lucide-react';

// The 7 mandatory document types required for every scholarship application
const DEFAULT_REQUIRED_DOCS = [
    'Aadhaar Card',
    'Income Certificate',
    'Previous Academic Marksheet',
    'Bonafide Certificate',
    'Bank Passbook',
    'Student Photo',
    'Application Form'
];

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface DocRecord {
    id: string;
    document_type: string;
    file_url: string;
    status: string;
    uploaded_at: string;
    admin_notes?: string | null;
    verification_timestamp?: string | null;
    verified_by_admin: boolean;
}

interface Application {
    id: string;
    status: string;
    scholarship: {
        id: string;
        title: string;
        provider: string;
        required_documents: string | null;
        category: string | null;
    };
    scholarship_id: string;
}

function statusBadge(status: string) {
    switch (status) {
        case 'verified':
            return { label: 'Verified', color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', icon: CheckCircle };
        case 'rejected':
            return { label: 'Rejected', color: '#f43f5e', bg: 'rgba(244,63,94,0.12)', border: 'rgba(244,63,94,0.3)', icon: XCircle };
        case 'reupload_requested':
            return { label: 'Reupload Required', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)', icon: AlertCircle };
        case 'pending_verification':
            return { label: 'Uploaded', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', border: 'rgba(96,165,250,0.3)', icon: Clock };
        default:
            return { label: 'Not Uploaded', color: '#64748b', bg: 'rgba(100,116,139,0.08)', border: 'rgba(100,116,139,0.2)', icon: FileText };
    }
}

// Document preview modal
function PreviewModal({ doc, onClose }: { doc: DocRecord; onClose: () => void }) {
    const isImage = doc.file_url.startsWith('data:image');
    const isPdf = doc.file_url.startsWith('data:application/pdf');

    return (
        <div
            style={{
                position: 'fixed', inset: 0, zIndex: 1000,
                background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: '#111827', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 16, overflow: 'hidden',
                    maxWidth: 780, width: '100%', maxHeight: '90vh',
                    display: 'flex', flexDirection: 'column',
                    boxShadow: '0 30px 80px rgba(0,0,0,0.7)'
                }}
                onClick={e => e.stopPropagation()}
            >
                <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <p style={{ fontWeight: 700, fontSize: 15, margin: 0, color: 'var(--text-primary)' }}>{doc.document_type}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                            Uploaded {format(new Date(doc.uploaded_at), 'dd MMM yyyy, hh:mm a')}
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <a
                            href={doc.file_url}
                            download={`${doc.document_type.replace(/\s+/g, '_')}.${isImage ? 'jpg' : 'pdf'}`}
                            style={{
                                background: 'rgba(99,102,241,0.15)', color: '#a5b4fc',
                                border: '1px solid rgba(99,102,241,0.3)', borderRadius: 8,
                                padding: '6px 12px', fontSize: 12, fontWeight: 600,
                                display: 'flex', alignItems: 'center', gap: 5, textDecoration: 'none'
                            }}
                        >
                            <Download size={13} /> Download
                        </a>
                        <button
                            onClick={onClose}
                            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '6px 12px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13 }}
                        >
                            Close
                        </button>
                    </div>
                </div>
                <div style={{ flex: 1, overflow: 'auto', padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a0f', minHeight: 400 }}>
                    {isImage ? (
                        <img src={doc.file_url} alt={doc.document_type} style={{ maxWidth: '100%', maxHeight: 600, borderRadius: 8, objectFit: 'contain' }} />
                    ) : isPdf ? (
                        <iframe src={doc.file_url} title={doc.document_type} style={{ width: '100%', height: 500, border: 'none', borderRadius: 8 }} />
                    ) : (
                        <div style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                            <FileText size={48} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                            <p>Cannot preview this file type.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// Single document row card
function DocRow({
    docType, docRecord, onUpload, isUploading
}: {
    docType: string;
    docRecord?: DocRecord;
    onUpload: (file: File) => void;
    isUploading: boolean;
}) {
    const [previewDoc, setPreviewDoc] = useState<DocRecord | null>(null);
    const badge = statusBadge(docRecord?.status || '');
    const { icon: BadgeIcon } = badge;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!ALLOWED_TYPES.includes(file.type)) {
            alert('Only PDF, JPG, and PNG files are allowed.');
            return;
        }
        if (file.size > MAX_SIZE_BYTES) {
            alert('File size must not exceed 5 MB.');
            return;
        }
        onUpload(file);
        // Reset input so same file can be re-selected
        e.target.value = '';
    };

    return (
        <>
            {previewDoc && <PreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />}
            <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto auto auto',
                gap: 12,
                alignItems: 'center',
                padding: '14px 16px',
                background: 'rgba(255,255,255,0.02)',
                border: `1px solid ${docRecord ? badge.border : 'rgba(255,255,255,0.06)'}`,
                borderRadius: 10,
                transition: 'background 0.15s'
            }}>
                {/* Document Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                        width: 34, height: 34, borderRadius: 8,
                        background: docRecord ? badge.bg : 'rgba(255,255,255,0.04)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                    }}>
                        <BadgeIcon size={16} color={docRecord ? badge.color : '#64748b'} />
                    </div>
                    <div>
                        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{docType}</p>
                        {docRecord ? (
                            <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                                Uploaded {format(new Date(docRecord.uploaded_at), 'dd MMM yyyy')}
                                {docRecord.verification_timestamp && ` · Reviewed ${format(new Date(docRecord.verification_timestamp), 'dd MMM yyyy')}`}
                            </p>
                        ) : (
                            <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>Not uploaded yet</p>
                        )}
                    </div>
                </div>

                {/* Status Badge */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 5,
                    padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                    background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`,
                    whiteSpace: 'nowrap'
                }}>
                    <BadgeIcon size={11} />
                    {badge.label}
                </div>

                {/* View Button */}
                {docRecord?.file_url ? (
                    <button
                        onClick={() => setPreviewDoc(docRecord)}
                        style={{
                            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: 8, padding: '6px 12px', color: '#94a3b8',
                            fontSize: 12, fontWeight: 600, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: 5
                        }}
                    >
                        <Eye size={13} /> View
                    </button>
                ) : (
                    <div style={{ width: 70 }} />
                )}

                {/* Upload Button */}
                {docRecord?.status === 'verified' ? (
                    <div style={{
                        padding: '6px 12px', borderRadius: 8,
                        background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
                        color: '#34d399', fontSize: 12, fontWeight: 600,
                        display: 'flex', alignItems: 'center', gap: 5
                    }}>
                        <CheckCircle size={13} /> Verified
                    </div>
                ) : (
                    <label style={{ cursor: isUploading ? 'default' : 'pointer', display: 'block' }}>
                        <div style={{
                            padding: '6px 14px', borderRadius: 8,
                            background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                            color: '#a5b4fc', fontSize: 12, fontWeight: 600,
                            display: 'flex', alignItems: 'center', gap: 5,
                            opacity: isUploading ? 0.6 : 1, whiteSpace: 'nowrap'
                        }}>
                            {isUploading ? (
                                <><Loader2 size={13} className="spin" /> Uploading...</>
                            ) : (
                                <><Upload size={13} /> {docRecord ? 'Re-upload' : 'Upload'}</>
                            )}
                        </div>
                        <input
                            type="file"
                            style={{ display: 'none' }}
                            disabled={isUploading}
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={handleFileChange}
                        />
                    </label>
                )}
            </div>

            {/* Admin notes */}
            {docRecord?.admin_notes && (
                <div style={{
                    marginTop: -6, padding: '8px 16px',
                    background: docRecord.status === 'verified' ? 'rgba(16,185,129,0.05)' : 'rgba(244,63,94,0.06)',
                    border: `1px solid ${docRecord.status === 'verified' ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.2)'}`,
                    borderTop: 'none', borderRadius: '0 0 10px 10px',
                    fontSize: 12, color: docRecord.status === 'verified' ? '#6ee7b7' : '#fca5a5'
                }}>
                    Admin comment: {docRecord.admin_notes}
                </div>
            )}
        </>
    );
}

export default function DocumentsPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [applications, setApplications] = useState<Application[]>([]);
    const [docsMap, setDocsMap] = useState<Record<string, DocRecord[]>>({});
    const [loading, setLoading] = useState(true);
    const [uploadingMap, setUploadingMap] = useState<Record<string, boolean>>({});
    const [expandedApp, setExpandedApp] = useState<string | null>(null);

    useEffect(() => {
        if (!isLoading && !user) router.push('/login');
    }, [user, isLoading, router]);

    const fetchAll = useCallback(async () => {
        try {
            const res = await api.get('/applications');
            const apps: Application[] = res.data;
            setApplications(apps);
            if (apps.length > 0) setExpandedApp(apps[0].id);

            const map: Record<string, DocRecord[]> = {};
            await Promise.all(apps.map(async (app) => {
                const docsRes = await api.get(`/documents/application/${app.id}`);
                map[app.id] = docsRes.data;
            }));
            setDocsMap(map);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { if (user) fetchAll(); }, [user, fetchAll]);

    const handleUpload = async (appId: string, scholarshipId: string, docType: string, file: File) => {
        const key = `${appId}::${docType}`;
        setUploadingMap(prev => ({ ...prev, [key]: true }));

        const reader = new FileReader();
        reader.onloadend = async () => {
            try {
                const base64 = reader.result as string;
                const res = await api.post('/documents/upload', {
                    application_id: appId,
                    scholarship_id: scholarshipId,
                    document_type: docType,
                    file_url: base64
                });
                setDocsMap(prev => {
                    const existing = prev[appId] || [];
                    const idx = existing.findIndex(d => d.document_type === docType);
                    if (idx >= 0) {
                        const updated = [...existing];
                        updated[idx] = res.data;
                        return { ...prev, [appId]: updated };
                    }
                    return { ...prev, [appId]: [...existing, res.data] };
                });
            } catch {
                alert('Upload failed. Please try again.');
            } finally {
                setUploadingMap(prev => ({ ...prev, [key]: false }));
            }
        };
        reader.readAsDataURL(file);
    };

    if (isLoading || !user) return null;

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                <div style={{ marginBottom: 28 }}>
                    <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Required Documents</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '4px 0 0' }}>
                        Upload and manage verification documents for each scholarship application.
                        Accepted formats: PDF, JPG, PNG · Max size: 5 MB
                    </p>
                </div>

                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 200, borderRadius: 16 }} />)}
                    </div>
                ) : applications.length === 0 ? (
                    <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.12)' }}>
                        <FileText size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
                        <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 20 }}>
                            You haven't applied for any scholarships yet.
                        </p>
                        <button onClick={() => router.push('/scholarships')} className="btn-primary">
                            Browse Scholarships
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {applications.map(app => {
                            const appDocs = docsMap[app.id] || [];
                            const scholarshipDocs: string[] = app.scholarship.required_documents
                                ? JSON.parse(app.scholarship.required_documents)
                                : [];
                            // Merge scholarship-specific docs with the default 7 required docs
                            const allRequiredDocs = [...new Set([...DEFAULT_REQUIRED_DOCS, ...scholarshipDocs])];
                            const isExpanded = expandedApp === app.id;

                            const verifiedCount = appDocs.filter(d => d.status === 'verified').length;
                            const uploadedCount = appDocs.length;
                            const progressPct = allRequiredDocs.length > 0
                                ? Math.round((uploadedCount / allRequiredDocs.length) * 100)
                                : 0;

                            return (
                                <div key={app.id} className="glass-card-static" style={{ overflow: 'hidden' }}>
                                    {/* Application Header */}
                                    <div
                                        style={{ padding: '20px 24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}
                                        onClick={() => setExpandedApp(isExpanded ? null : app.id)}
                                    >
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                                <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                                                    {app.scholarship.title}
                                                </h3>
                                                {app.scholarship.category && (
                                                    <span className="badge badge-indigo" style={{ fontSize: 11 }}>
                                                        {app.scholarship.category}
                                                    </span>
                                                )}
                                            </div>
                                            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                                                {app.scholarship.provider}
                                            </p>
                                        </div>

                                        {/* Progress summary */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexShrink: 0 }}>
                                            <div style={{ textAlign: 'right' }}>
                                                <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: verifiedCount === allRequiredDocs.length ? '#10b981' : 'var(--text-primary)' }}>
                                                    {verifiedCount}/{allRequiredDocs.length}
                                                </p>
                                                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>Verified</p>
                                            </div>
                                            <div style={{ width: 48, height: 48, position: 'relative' }}>
                                                <svg width="48" height="48" viewBox="0 0 48 48">
                                                    <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
                                                    <circle
                                                        cx="24" cy="24" r="20" fill="none"
                                                        stroke={progressPct === 100 ? '#10b981' : '#6366f1'}
                                                        strokeWidth="4" strokeLinecap="round"
                                                        strokeDasharray={`${2 * Math.PI * 20}`}
                                                        strokeDashoffset={`${2 * Math.PI * 20 * (1 - progressPct / 100)}`}
                                                        transform="rotate(-90 24 24)"
                                                    />
                                                </svg>
                                                <span style={{
                                                    position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    fontSize: 10, fontWeight: 700, color: 'var(--text-primary)'
                                                }}>
                                                    {progressPct}%
                                                </span>
                                            </div>
                                            {isExpanded ? <ChevronUp size={18} color="var(--text-muted)" /> : <ChevronDown size={18} color="var(--text-muted)" />}
                                        </div>
                                    </div>

                                    {/* Progress bar */}
                                    <div style={{ height: 2, background: 'rgba(255,255,255,0.06)' }}>
                                        <div style={{
                                            height: 2,
                                            width: `${progressPct}%`,
                                            background: progressPct === 100 ? '#10b981' : 'linear-gradient(90deg,#6366f1,#8b5cf6)',
                                            transition: 'width 0.5s ease'
                                        }} />
                                    </div>

                                    {/* Document list */}
                                    {isExpanded && (
                                        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                                <p style={{ margin: 0, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-muted)' }}>
                                                    Required Documents ({allRequiredDocs.length})
                                                </p>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); fetchAll(); }}
                                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                                                >
                                                    <RefreshCw size={12} /> Refresh
                                                </button>
                                            </div>
                                            {allRequiredDocs.map(docType => {
                                                const docRecord = appDocs.find(d => d.document_type === docType);
                                                const key = `${app.id}::${docType}`;
                                                return (
                                                    <DocRow
                                                        key={docType}
                                                        docType={docType}
                                                        docRecord={docRecord}
                                                        onUpload={(file) => handleUpload(app.id, app.scholarship_id, docType, file)}
                                                        isUploading={!!uploadingMap[key]}
                                                    />
                                                );
                                            })}

                                            {verifiedCount === allRequiredDocs.length && allRequiredDocs.length > 0 && (
                                                <div style={{
                                                    marginTop: 8, padding: '12px 16px',
                                                    background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
                                                    borderRadius: 10, color: '#6ee7b7', fontSize: 13, fontWeight: 600,
                                                    display: 'flex', alignItems: 'center', gap: 8
                                                }}>
                                                    <CheckCircle size={16} />
                                                    All documents verified! Your application is progressing to the next stage.
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
