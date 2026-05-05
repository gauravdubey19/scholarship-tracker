"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { format } from 'date-fns';
import { BellRing, Info, CheckCheck, Inbox } from 'lucide-react';

interface Notification {
    id: string; message: string; type: string;
    scheduled_time: string; is_read: boolean; createdAt: string;
}

export default function NotificationsPage() {
    const { user, isLoading } = useAuth();
    const { socket } = useSocket();
    const router = useRouter();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { if (!isLoading && !user) router.push('/login'); }, [user, isLoading, router]);

    const fetchNotifications = () => {
        api.get('/notifications').then(res => setNotifications(res.data)).catch(console.error).finally(() => setLoading(false));
    };

    useEffect(() => { if (user) fetchNotifications(); }, [user]);

    useEffect(() => {
        if (socket) {
            socket.on('new_notification', (newNotif: Notification) => {
                setNotifications(prev => [newNotif, ...prev]);
            });
            return () => { socket.off('new_notification'); };
        }
    }, [socket]);

    const markAsRead = async (id: string) => {
        try {
            await api.patch(`/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
        } catch { console.error('Failed to mark as read'); }
    };

    if (isLoading || !user) return null;

    const unreadCount = notifications.filter(n => !n.is_read).length;

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content" style={{ maxWidth: 760 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Notifications</h1>
                        {unreadCount > 0 && (
                            <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '4px 0 0' }}>
                                <span className="badge badge-indigo">{unreadCount} unread</span>
                            </p>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 72 }} />)}
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="glass-card-static" style={{ padding: '60px 24px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.12)' }}>
                        <Inbox size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
                        <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>You&apos;re all caught up! No notifications yet.</p>
                    </div>
                ) : (
                    <div className="glass-card-static" style={{ overflow: 'hidden' }}>
                        {notifications.map((notif, idx) => (
                            <div
                                key={notif.id}
                                className={!notif.is_read ? 'notif-unread' : ''}
                                style={{
                                    display: 'flex', alignItems: 'flex-start', gap: 14,
                                    padding: '16px 20px',
                                    borderBottom: idx < notifications.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                                    background: notif.is_read ? 'transparent' : 'rgba(99,102,241,0.04)',
                                    transition: 'background 0.15s',
                                }}
                            >
                                <div style={{
                                    width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: notif.is_read ? 'rgba(255,255,255,0.04)' : 'rgba(99,102,241,0.12)',
                                }}>
                                    {notif.type === 'Reminder'
                                        ? <BellRing size={16} color={notif.is_read ? '#475569' : '#a5b4fc'} />
                                        : <Info size={16} color={notif.is_read ? '#475569' : '#a5b4fc'} />
                                    }
                                </div>

                                <div style={{ flex: 1 }}>
                                    <p style={{
                                        margin: '0 0 4px', fontSize: 14, lineHeight: 1.5,
                                        color: notif.is_read ? 'var(--text-secondary)' : 'var(--text-primary)',
                                        fontWeight: notif.is_read ? 400 : 500,
                                    }}>
                                        {notif.message}
                                    </p>
                                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                                        {format(new Date(notif.scheduled_time), 'MMM dd, yyyy · h:mm a')}
                                    </p>
                                </div>

                                {!notif.is_read && (
                                    <button
                                        onClick={() => markAsRead(notif.id)}
                                        style={{
                                            background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
                                            borderRadius: 8, cursor: 'pointer', color: '#a5b4fc',
                                            fontSize: 12, fontWeight: 600, padding: '5px 10px',
                                            display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0,
                                            transition: 'background 0.15s',
                                        }}
                                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.2)')}
                                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.1)')}
                                    >
                                        <CheckCheck size={13} /> Read
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
