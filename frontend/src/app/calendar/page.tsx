"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar, Info, Circle } from 'lucide-react';

interface CalendarEvent {
    id: string;
    type: 'deadline' | 'application' | 'verification' | 'fund_transfer' | 'bank_verification' | 'sanctioned';
    title: string;
    date: string;
}

const EVENT_STYLES: Record<string, { bg: string; color: string; label: string }> = {
    'deadline':          { bg: 'rgba(244,63,94,0.15)',   color: '#fda4af', label: 'Deadline' },
    'application':       { bg: 'rgba(96,165,250,0.15)',  color: '#93c5fd', label: 'Application Submitted' },
    'verification':      { bg: 'rgba(74,222,128,0.15)',  color: '#86efac', label: 'Document Submitted/Verified' },
    'bank_verification': { bg: 'rgba(196,181,253,0.15)', color: '#c4b5fd', label: 'Bank Verification' },
    'sanctioned':        { bg: 'rgba(250,204,21,0.15)',  color: '#fde047', label: 'Sanctioned' },
    'fund_transfer':     { bg: 'rgba(245,158,11,0.15)',  color: '#fcd34d', label: 'Fund Released' },
};

// 20 simulated admin-visible events for March 2026
const SIMULATED_EVENTS: CalendarEvent[] = [
    { id: 'e1',  type: 'application',       date: '2026-03-05', title: 'Application Submitted – Rahul Sharma – PM Scholarship' },
    { id: 'e2',  type: 'application',       date: '2026-03-05', title: 'Application Submitted – Priya Singh – Central Sector Scholarship' },
    { id: 'e3',  type: 'verification',      date: '2026-03-07', title: 'Documents Submitted – Meena Lakshmi – Azim Premji Scholarship' },
    { id: 'e4',  type: 'verification',      date: '2026-03-08', title: 'Documents Submitted – Vikram Patel – Sitaram Jindal Scholarship' },
    { id: 'e5',  type: 'verification',      date: '2026-03-10', title: 'Documents Verified – Arjun Kumar – National Means-cum-Merit' },
    { id: 'e6',  type: 'application',       date: '2026-03-11', title: 'Application Submitted – Anjali Reddy – AICTE Pragati Scholarship' },
    { id: 'e7',  type: 'bank_verification', date: '2026-03-12', title: 'Bank Verification – Sitaram Jindal Scholarship – Rohit Gupta' },
    { id: 'e8',  type: 'bank_verification', date: '2026-03-13', title: 'Bank Verification – PM Scholarship – Deepa Menon' },
    { id: 'e9',  type: 'verification',      date: '2026-03-14', title: 'Documents Verified – Suresh Nair – Central Sector Scholarship' },
    { id: 'e10', type: 'sanctioned',        date: '2026-03-15', title: 'Scholarship Sanctioned – National Means-cum-Merit – Kavita Joshi' },
    { id: 'e11', type: 'application',       date: '2026-03-16', title: 'Application Submitted – Amit Tiwari – Azim Premji Foundation' },
    { id: 'e12', type: 'deadline',          date: '2026-03-17', title: 'Deadline: Azim Premji Foundation Scholarship' },
    { id: 'e13', type: 'verification',      date: '2026-03-18', title: 'Documents Submitted – Sunita Yadav – PM Scholarship' },
    { id: 'e14', type: 'bank_verification', date: '2026-03-19', title: 'Bank Verification – AICTE Pragati – Pooja Agarwal' },
    { id: 'e15', type: 'fund_transfer',     date: '2026-03-20', title: 'Funds Released – Azim Premji Foundation – Rahul Sharma' },
    { id: 'e16', type: 'fund_transfer',     date: '2026-03-20', title: 'Funds Released – National Means-cum-Merit – Kavita Joshi' },
    { id: 'e17', type: 'sanctioned',        date: '2026-03-22', title: 'Scholarship Sanctioned – PM Scholarship – Meena Lakshmi' },
    { id: 'e18', type: 'verification',      date: '2026-03-24', title: 'Documents Verified – Rajesh Iyer – Central Sector Scholarship' },
    { id: 'e19', type: 'bank_verification', date: '2026-03-26', title: 'Bank Verification – Sitaram Jindal – Nisha Pillai' },
    { id: 'e20', type: 'fund_transfer',     date: '2026-03-28', title: 'Funds Released – Central Sector Scholarship – Arjun Kumar' },
];

export default function CalendarPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [currentMonth, setCurrentMonth] = useState(new Date('2026-03-01'));
    const [events, setEvents] = useState<CalendarEvent[]>(SIMULATED_EVENTS);
    const [loading, setLoading] = useState(false);

    useEffect(() => { if (!isLoading && !user) router.push('/login'); }, [user, isLoading, router]);

    useEffect(() => {
        if (user) {
            // Merge live API events with simulated data
            api.get('/calendar/events').then(res => {
                const apiEvents: CalendarEvent[] = res.data || [];
                // Combine, deduplicate by id
                const combined = [...SIMULATED_EVENTS];
                for (const e of apiEvents) {
                    if (!combined.find(s => s.id === e.id)) combined.push(e);
                }
                setEvents(combined);
            }).catch(() => {
                // Fall back to simulated events only
                setEvents(SIMULATED_EVENTS);
            });
        }
    }, [user]);

    if (isLoading || !user) return null;

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startDay = monthStart.getDay();
    const paddedDays: (Date | null)[] = [...Array(startDay).fill(null), ...days];

    const getEventsForDay = (date: Date) => events.filter(e => isSameDay(new Date(e.date), date));

    return (
        <div className="page-container">
            <Navbar />
            <main className="main-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
                    <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Timeline Events</h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="btn-ghost" style={{ padding: '7px 10px' }}>
                            <ChevronLeft size={16} />
                        </button>
                        <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', minWidth: 130, textAlign: 'center' }}>
                            {format(currentMonth, 'MMMM yyyy')}
                        </span>
                        <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="btn-ghost" style={{ padding: '7px 10px' }}>
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>

                {/* Legend */}
                <div style={{ display: 'flex', gap: 14, marginBottom: 20, flexWrap: 'wrap', background: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                        <Info size={14} /> Legend:
                    </div>
                    {Object.entries(EVENT_STYLES).map(([key, style]) => (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: style.color }}>
                            <Circle size={10} fill={style.color} color={style.color} />
                            {style.label}
                        </div>
                    ))}
                </div>

                {loading ? (
                    <div className="skeleton" style={{ height: 500 }} />
                ) : (
                    <div className="glass-card-static" style={{ overflow: 'hidden' }}>
                        {/* Day headers */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                                <div key={day} style={{
                                    padding: '10px 8px', textAlign: 'center',
                                    fontSize: 11, fontWeight: 600, letterSpacing: '0.5px',
                                    color: 'var(--text-muted)', textTransform: 'uppercase',
                                    background: 'rgba(255,255,255,0.02)',
                                }}>{day}</div>
                            ))}
                        </div>

                        {/* Calendar grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                            {paddedDays.map((day, idx) => {
                                if (!day) return (
                                    <div key={`empty-${idx}`} style={{
                                        minHeight: 100, borderRight: '1px solid rgba(255,255,255,0.04)',
                                        borderBottom: '1px solid rgba(255,255,255,0.04)',
                                        background: 'rgba(0,0,0,0.2)',
                                    }} />
                                );

                                const dayEvents = getEventsForDay(day);
                                const isToday = isSameDay(day, new Date());

                                return (
                                    <div key={day.toISOString()} className={isToday ? 'calendar-day today' : 'calendar-day'} style={{ minHeight: 100 }}>
                                        <div style={{
                                            fontSize: 12, fontWeight: isToday ? 700 : 500, marginBottom: 6,
                                            color: isToday ? '#a5b4fc' : 'var(--text-secondary)',
                                            display: 'inline-flex',
                                            ...(isToday ? {
                                                background: 'rgba(99,102,241,0.25)',
                                                width: 22, height: 22, borderRadius: '50%',
                                                alignItems: 'center', justifyContent: 'center',
                                            } : {}),
                                        }}>
                                            {format(day, 'd')}
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                            {dayEvents.map(e => {
                                                const style = EVENT_STYLES[e.type] || EVENT_STYLES['deadline'];
                                                return (
                                                    <div key={e.id} style={{
                                                        fontSize: 10, padding: '4px 6px', borderRadius: 4,
                                                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                                        background: style.bg, color: style.color, borderLeft: `2px solid ${style.color}`
                                                    }} title={`${e.title} (${style.label})`}>
                                                        {e.title}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Empty state implicitly handled by grid structure (won't be visually empty like before), but we can still show a message if month is fully empty */}
                        {events.length === 0 && (
                            <div style={{ padding: '40px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                <Calendar size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
                                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>No events tracked in this namespace yet.</p>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}
