"use client";

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Mail, Lock, User, Eye, EyeOff, ArrowRight, GraduationCap } from 'lucide-react';

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', gpa: '',
        country: '', degree: '', field_of_study: ''
    });
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await api.post('/auth/register', formData);
            login(res.data.token, res.data.user);
            router.push('/dashboard');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to register');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 7 };
    const iconWrap: React.CSSProperties = { position: 'relative' };
    const iconStyle: React.CSSProperties = { position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
            {/* Left Panel */}
            <div style={{
                flex: '0 0 42%', display: 'none', flexDirection: 'column',
                justifyContent: 'center', padding: '60px 48px',
                background: 'linear-gradient(145deg, #0d1224 0%, #1a1040 60%, #0d1224 100%)',
                borderRight: '1px solid rgba(255,255,255,0.07)',
                position: 'relative', overflow: 'hidden',
            }} className="md-left-panel">
                <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', top: '-100px', left: '-100px' }} />
                <div style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.10) 0%, transparent 70%)', bottom: '50px', right: '-50px' }} />

                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 56 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <BookOpen size={18} color="white" />
                        </div>
                        <span className="gradient-text" style={{ fontWeight: 800, fontSize: 20 }}>SmartScholar</span>
                    </div>

                    <h2 style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.2, marginBottom: 16, letterSpacing: '-0.5px' }}>
                        Begin your<br /><span className="gradient-text">scholarship journey</span>
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 15, lineHeight: 1.7, maxWidth: 360 }}>
                        Set up your profile once and get matched with scholarships that fit your eligibility automatically.
                    </p>

                    <div style={{ marginTop: 48, padding: '20px 24px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 14 }}>
                        <div className="gradient-text" style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Free Forever</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>No credit card required. Start tracking scholarships today.</div>
                    </div>
                </div>
            </div>

            {/* Right Panel */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px 24px', overflowY: 'auto' }}>
                <div style={{ width: '100%', maxWidth: 440 }}>
                    <div style={{ textAlign: 'center', marginBottom: 32 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <div style={{ width: 30, height: 30, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <BookOpen size={15} color="white" />
                            </div>
                            <span className="gradient-text" style={{ fontWeight: 800, fontSize: 16 }}>SmartScholar</span>
                        </div>
                        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '8px 0 4px', letterSpacing: '-0.3px' }}>Create your account</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                            Already have an account?{' '}
                            <Link href="/login" style={{ color: 'var(--indigo)', textDecoration: 'none', fontWeight: 600 }}>Sign in</Link>
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {error && (
                            <div style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', color: '#fda4af', padding: '10px 14px', borderRadius: 10, fontSize: 13 }}>
                                {error}
                            </div>
                        )}

                        {/* Full Name */}
                        <div>
                            <label style={labelStyle}>Full Name</label>
                            <div style={iconWrap}>
                                <User size={14} style={iconStyle} />
                                <input name="name" type="text" required value={formData.name} onChange={handleChange} placeholder="Jane Doe" className="dark-input" style={{ paddingLeft: 34 }} />
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <label style={labelStyle}>Email address</label>
                            <div style={iconWrap}>
                                <Mail size={14} style={iconStyle} />
                                <input name="email" type="email" required value={formData.email} onChange={handleChange} placeholder="you@example.com" className="dark-input" style={{ paddingLeft: 34 }} />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label style={labelStyle}>Password</label>
                            <div style={iconWrap}>
                                <Lock size={14} style={iconStyle} />
                                <input name="password" type={showPass ? 'text' : 'password'} required value={formData.password} onChange={handleChange} placeholder="Create a strong password" className="dark-input" style={{ paddingLeft: 34, paddingRight: 40 }} />
                                <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: 0 }}>
                                    {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                            </div>
                        </div>

                        {/* GPA + Country */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <div>
                                <label style={labelStyle}>GPA (Optional)</label>
                                <input name="gpa" type="number" step="0.01" min="0" max="10" value={formData.gpa} onChange={handleChange} placeholder="e.g. 3.8" className="dark-input" />
                            </div>
                            <div>
                                <label style={labelStyle}>Country</label>
                                <input name="country" type="text" value={formData.country} onChange={handleChange} placeholder="e.g. India" className="dark-input" />
                            </div>
                        </div>

                        {/* Degree + Field */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <div>
                                <label style={labelStyle}>Degree Level</label>
                                <select name="degree" value={formData.degree} onChange={handleChange} className="dark-input">
                                    <option value="">Select...</option>
                                    <option value="Bachelors">Bachelors</option>
                                    <option value="Masters">Masters</option>
                                    <option value="PhD">PhD</option>
                                    <option value="Diploma">Diploma</option>
                                </select>
                            </div>
                            <div>
                                <label style={labelStyle}>Field of Study</label>
                                <div style={iconWrap}>
                                    <GraduationCap size={14} style={iconStyle} />
                                    <input name="field_of_study" type="text" value={formData.field_of_study} onChange={handleChange} placeholder="e.g. Computer Science" className="dark-input" style={{ paddingLeft: 34 }} />
                                </div>
                            </div>
                        </div>

                        <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '12px', fontSize: 15, marginTop: 4 }}>
                            {loading ? 'Creating account...' : (<>Create Account <ArrowRight size={16} /></>)}
                        </button>
                    </form>
                </div>
            </div>

            <style>{`
                @media (min-width: 768px) {
                    .md-left-panel { display: flex !important; }
                }
            `}</style>
        </div>
    );
}
