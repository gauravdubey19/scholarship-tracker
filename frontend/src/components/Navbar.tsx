"use client";

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { useState } from 'react';
import { Bell, LayoutDashboard, BookOpen, Calendar, BarChart3, Shield, LogOut, User, Briefcase, Menu, X } from 'lucide-react';

export default function Navbar() {
    const { user, logout } = useAuth();
    const { isConnected } = useSocket();
    const [mobileOpen, setMobileOpen] = useState(false);

    const navLinks = [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/scholarships', label: 'Scholarships', icon: BookOpen },
        { href: '/applications', label: 'Tracker', icon: Briefcase },
        { href: '/calendar', label: 'Calendar', icon: Calendar },
        { href: '/analytics', label: 'Analytics', icon: BarChart3 },
    ];

    return (
        <nav style={{
            background: 'rgba(8, 12, 24, 0.85)',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            position: 'sticky',
            top: 0,
            zIndex: 50,
        }}>
            <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 64 }}>

                    {/* Logo */}
                    <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                            width: 32, height: 32, borderRadius: 8,
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 0 12px rgba(99,102,241,0.4)',
                        }}>
                            <BookOpen size={16} color="white" />
                        </div>
                        <span className="gradient-text" style={{ fontWeight: 800, fontSize: 18, letterSpacing: '-0.3px' }}>
                            SmartScholar
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    {user && (
                        <div className="hidden sm:flex" style={{ alignItems: 'center', gap: 2 }}>
                            {navLinks.map(({ href, label, icon: Icon }) => (
                                <Link key={href} href={href} style={{
                                    display: 'flex', alignItems: 'center', gap: 6,
                                    padding: '6px 12px', borderRadius: 8,
                                    fontSize: 14, fontWeight: 500,
                                    color: 'rgba(148,163,184,1)',
                                    textDecoration: 'none',
                                    transition: 'color 0.15s, background 0.15s',
                                }}
                                    onMouseEnter={e => {
                                        (e.currentTarget as HTMLElement).style.color = '#f1f5f9';
                                        (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)';
                                    }}
                                    onMouseLeave={e => {
                                        (e.currentTarget as HTMLElement).style.color = 'rgba(148,163,184,1)';
                                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                                    }}
                                >
                                    <Icon size={15} />
                                    {label}
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Right Side */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {user ? (
                            <>
                                {/* Connection Status */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <div style={{
                                        width: 7, height: 7, borderRadius: '50%',
                                        background: isConnected ? '#10b981' : '#f43f5e',
                                        boxShadow: isConnected ? '0 0 6px #10b981' : '0 0 6px #f43f5e',
                                    }} />
                                    <span style={{ fontSize: 11, color: 'rgba(148,163,184,0.7)' }}>
                                        {isConnected ? 'Live' : 'Offline'}
                                    </span>
                                </div>

                                {/* Bell */}
                                <Link href="/notifications" style={{ position: 'relative', color: 'rgba(148,163,184,0.8)', textDecoration: 'none' }}>
                                    <Bell size={19} />
                                    <span style={{
                                        position: 'absolute', top: -4, right: -4,
                                        width: 10, height: 10, borderRadius: '50%',
                                        background: '#f43f5e',
                                        boxShadow: '0 0 6px rgba(244,63,94,0.6)',
                                        border: '1.5px solid #080c18',
                                    }} />
                                </Link>

                                {/* Admin Shield */}
                                {user.role === 'ADMIN' && (
                                    <Link href="/admin" title="Admin Panel" style={{ color: 'rgba(148,163,184,0.8)', textDecoration: 'none' }}>
                                        <Shield size={18} />
                                    </Link>
                                )}

                                {/* User */}
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: 8,
                                    paddingLeft: 12, borderLeft: '1px solid rgba(255,255,255,0.08)',
                                }}>
                                    <div style={{
                                        width: 30, height: 30, borderRadius: '50%',
                                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: 12, fontWeight: 700, color: 'white',
                                    }}>
                                        {user.name?.charAt(0).toUpperCase()}
                                    </div>
                                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
                                        {user.name.split(' ')[0]}
                                    </span>
                                    <button
                                        onClick={logout}
                                        title="Logout"
                                        style={{
                                            background: 'none', border: 'none', cursor: 'pointer',
                                            color: 'rgba(148,163,184,0.6)', padding: 4,
                                            borderRadius: 6, display: 'flex', alignItems: 'center',
                                            transition: 'color 0.15s',
                                        }}
                                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = '#f43f5e')}
                                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'rgba(148,163,184,0.6)')}
                                    >
                                        <LogOut size={15} />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <Link href="/login" className="btn-ghost" style={{ padding: '7px 16px', fontSize: 13 }}>
                                    Sign In
                                </Link>
                                <Link href="/register" className="btn-primary" style={{ padding: '7px 16px', fontSize: 13 }}>
                                    Get Started
                                </Link>
                            </>
                        )}

                        {/* Mobile toggle */}
                        {user && (
                            <button
                                className="sm:hidden"
                                onClick={() => setMobileOpen(!mobileOpen)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}
                            >
                                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                            </button>
                        )}
                    </div>
                </div>

                {/* Mobile Menu */}
                {user && mobileOpen && (
                    <div style={{
                        borderTop: '1px solid rgba(255,255,255,0.06)',
                        paddingBottom: 16,
                    }}>
                        {navLinks.map(({ href, label, icon: Icon }) => (
                            <Link key={href} href={href}
                                onClick={() => setMobileOpen(false)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 10,
                                    padding: '10px 8px', borderRadius: 8,
                                    fontSize: 14, fontWeight: 500,
                                    color: 'var(--text-secondary)',
                                    textDecoration: 'none',
                                }}
                            >
                                <Icon size={16} />
                                {label}
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </nav>
    );
}
