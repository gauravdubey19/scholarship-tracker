"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { ArrowLeft, Plus, X } from 'lucide-react';

const CATEGORIES = ['Merit Based', 'Need Based', 'SC/ST/OBC', 'Girl Student', 'Minority', 'Sports', 'General'];
const LEVELS = ['School', 'Undergraduate', 'Postgraduate', 'PhD', 'Diploma'];
const MODES = ['Online', 'Offline'];

const REQUIRED_DOCS_PRESETS = [
    'Aadhaar Card', 'Income Certificate', 'Caste Certificate', 'Previous Marksheet',
    'Bank Passbook', 'Bonafide Certificate', 'Admission Letter', 'Photo',
    'School Transfer Certificate', 'UGC-NET/JRF Score Card',
];

export default function AddScholarship() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [formData, setFormData] = useState({
        title: '', provider: '', deadline: '', eligibility_rules: '',
        application_link: '', amount: '', category: '',
        mode: '', min_marks: '', max_income: '', education_level: '',
    });
    const [docs, setDocs] = useState<string[]>([]);
    const [customDoc, setCustomDoc] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => { if (!isLoading && !user) router.push('/login'); }, [user, isLoading, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.post('/scholarships', { ...formData, required_documents: JSON.stringify(docs) });
            router.push('/scholarships');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Error occurred');
        } finally {
            setLoading(false);
        }
    };

    const toggleDoc = (doc: string) => {
        setDocs(prev => prev.includes(doc) ? prev.filter(d => d !== doc) : [...prev, doc]);
    };

    const addCustomDoc = () => {
        const d = customDoc.trim();
        if (d && !docs.includes(d)) { setDocs(prev => [...prev, d]); setCustomDoc(''); }
    };

    if (isLoading || !user) return null;

    const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 7 };

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content" style={{ maxWidth: 720 }}>
                <button onClick={() => router.back()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 24, padding: 0 }}>
                    <ArrowLeft size={14} /> Back
                </button>

                <div className="glass-card-static" style={{ padding: 32 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Plus size={20} color="#a5b4fc" />
                        </div>
                        <div>
                            <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Add New Scholarship</h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0 }}>Fill in structured details for accurate matching</p>
                        </div>
                    </div>

                    {error && (
                        <div style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', color: '#fda4af', padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 20 }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {/* Core fields */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                            <div>
                                <label style={labelStyle}>Scholarship Title *</label>
                                <input required type="text" className="dark-input" placeholder="e.g. Central Sector Scholarship" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                            </div>
                            <div>
                                <label style={labelStyle}>Provider *</label>
                                <input required type="text" className="dark-input" placeholder="e.g. Ministry of Education" value={formData.provider} onChange={e => setFormData({ ...formData, provider: e.target.value })} />
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                            <div>
                                <label style={labelStyle}>Deadline *</label>
                                <input required type="datetime-local" className="dark-input" value={formData.deadline} onChange={e => setFormData({ ...formData, deadline: e.target.value })} />
                            </div>
                            <div>
                                <label style={labelStyle}>Amount (₹/year)</label>
                                <input type="number" className="dark-input" placeholder="e.g. 12000" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                            </div>
                            <div>
                                <label style={labelStyle}>Category</label>
                                <select className="dark-input" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                                    <option value="">Select...</option>
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                            <div>
                                <label style={labelStyle}>Education Level</label>
                                <select className="dark-input" value={formData.education_level} onChange={e => setFormData({ ...formData, education_level: e.target.value })}>
                                    <option value="">Any level</option>
                                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={labelStyle}>Min. Marks (%)</label>
                                <input type="number" className="dark-input" placeholder="e.g. 80" min="0" max="100" value={formData.min_marks} onChange={e => setFormData({ ...formData, min_marks: e.target.value })} />
                            </div>
                            <div>
                                <label style={labelStyle}>Max Income (₹ lakh)</label>
                                <input type="number" className="dark-input" placeholder="e.g. 8" step="0.5" value={formData.max_income} onChange={e => setFormData({ ...formData, max_income: e.target.value })} />
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                            <div>
                                <label style={labelStyle}>Application Mode</label>
                                <select className="dark-input" value={formData.mode} onChange={e => setFormData({ ...formData, mode: e.target.value })}>
                                    <option value="">Any</option>
                                    {MODES.map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={labelStyle}>Application Link</label>
                                <input type="url" className="dark-input" placeholder="https://scholarships.gov.in" value={formData.application_link} onChange={e => setFormData({ ...formData, application_link: e.target.value })} />
                            </div>
                        </div>

                        <div>
                            <label style={labelStyle}>Eligibility Rules</label>
                            <textarea rows={3} className="dark-input" placeholder="e.g. Family income below ₹8 lakh. Pursuing Undergraduate studies." value={formData.eligibility_rules} onChange={e => setFormData({ ...formData, eligibility_rules: e.target.value })} style={{ resize: 'vertical' }} />
                        </div>

                        {/* Required Documents */}
                        <div>
                            <label style={labelStyle}>Required Documents</label>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                                {REQUIRED_DOCS_PRESETS.map(doc => (
                                    <button key={doc} type="button" onClick={() => toggleDoc(doc)} style={{
                                        padding: '5px 10px', borderRadius: 8, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                                        border: docs.includes(doc) ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.08)',
                                        background: docs.includes(doc) ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)',
                                        color: docs.includes(doc) ? '#a5b4fc' : 'var(--text-secondary)',
                                        transition: 'all 0.15s',
                                    }}>
                                        {doc}
                                    </button>
                                ))}
                            </div>

                            {/* Selected docs */}
                            {docs.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                                    {docs.map(doc => (
                                        <span key={doc} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#c4b5fd', padding: '3px 8px', borderRadius: 6, fontSize: 12 }}>
                                            {doc}
                                            <button type="button" onClick={() => setDocs(prev => prev.filter(d => d !== doc))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', color: 'rgba(196,181,253,0.6)' }}>
                                                <X size={11} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}

                            {/* Custom doc input */}
                            <div style={{ display: 'flex', gap: 8 }}>
                                <input type="text" className="dark-input" placeholder="Add custom document..." value={customDoc} onChange={e => setCustomDoc(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomDoc(); } }} style={{ flex: 1 }} />
                                <button type="button" onClick={addCustomDoc} className="btn-ghost" style={{ padding: '10px 14px', fontSize: 13 }}>Add</button>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                            <button type="button" onClick={() => router.back()} className="btn-ghost">Cancel</button>
                            <button type="submit" disabled={loading} className="btn-primary">
                                <Plus size={15} />
                                {loading ? 'Saving...' : 'Save Scholarship'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}
