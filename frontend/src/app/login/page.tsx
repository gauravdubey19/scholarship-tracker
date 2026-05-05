"use client";

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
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
            const res = await api.post('/auth/login', { email, password });
            login(res.data.token, res.data.user);
            router.push('/dashboard');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to login');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
            {/* Left Panel */}
            <div style={{
                flex: '0 0 45%', display: 'none',
                flexDirection: 'column', justifyContent: 'center', padding: '60px 48px',
                background: 'linear-gradient(145deg, #0d1224 0%, #1a1040 60%, #0d1224 100%)',
                borderRight: '1px solid rgba(255,255,255,0.07)',
                position: 'relative', overflow: 'hidden',
            }}
                className="md-left-panel"
            >
                {/* Glow orbs */}
                <div style={{
                    position: 'absolute', width: 400, height: 400, borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)',
                    top: '-100px', left: '-100px',
                }} />
                <div style={{
                    position: 'absolute', width: 300, height: 300, borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(139,92,246,0.10) 0%, transparent 70%)',
                    bottom: '50px', right: '-50px',
                }} />

                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 56 }}>
                        <div style={{
                            width: 36, height: 36, borderRadius: 10,
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <BookOpen size={18} color="white" />
                        </div>
                        <span className="gradient-text" style={{ fontWeight: 800, fontSize: 20 }}>SmartScholar</span>
                    </div>

                    <h2 style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.2, marginBottom: 16, letterSpacing: '-0.5px' }}>
                        Welcome back to your
                        <br /><span className="gradient-text">scholarship journey</span>
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 15, lineHeight: 1.7, maxWidth: 380 }}>
                        Track applications, hit deadlines, and maximize your chances of winning scholarships.
                    </p>

                    <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {[
                            'Real-time deadline reminders',
                            'Smart priority sorting',
                            'Application analytics dashboard',
                        ].map(item => (
                            <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 14 }}>
                                <div style={{
                                    width: 6, height: 6, borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                }} />
                                {item}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px 24px' }}>
                <div style={{ width: '100%', maxWidth: 420 }}>
                    {/* Mobile brand */}
                    <div style={{ textAlign: 'center', marginBottom: 40 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <div style={{
                                width: 32, height: 32, borderRadius: 8,
                                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <BookOpen size={16} color="white" />
                            </div>
                            <span className="gradient-text" style={{ fontWeight: 800, fontSize: 18 }}>SmartScholar</span>
                        </div>
                        <h1 style={{ fontSize: 26, fontWeight: 800, margin: '8px 0 4px', letterSpacing: '-0.3px' }}>Sign in to continue</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                            Don&apos;t have an account?{' '}
                            <Link href="/register" style={{ color: 'var(--indigo)', textDecoration: 'none', fontWeight: 600 }}>
                                Register here
                            </Link>
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {error && (
                            <div style={{
                                background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
                                color: '#fda4af', padding: '12px 16px', borderRadius: 10, fontSize: 14,
                            }}>
                                {error}
                            </div>
                        )}

                        <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                                Email address
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="dark-input"
                                    style={{ paddingLeft: 36 }}
                                />
                            </div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                                Password
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type={showPass ? 'text' : 'password'}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    className="dark-input"
                                    style={{ paddingLeft: 36, paddingRight: 40 }}
                                />
                                <button type="button" onClick={() => setShowPass(!showPass)} style={{
                                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
                                    display: 'flex', padding: 0,
                                }}>
                                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                            </div>
                        </div>

                        <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '12px', fontSize: 15, marginTop: 4 }}>
                            {loading ? 'Signing in...' : (<>Sign In <ArrowRight size={16} /></>)}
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
