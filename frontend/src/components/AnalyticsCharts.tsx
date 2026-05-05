import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface ApplicationStats { status: string; _count: number; }

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#0ea5e9'];

const tooltipStyle = {
    backgroundColor: '#1e2340',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 8,
    color: '#f1f5f9',
    fontSize: 12,
};

export default function AnalyticsCharts({ stats }: { stats: ApplicationStats[] }) {
    const pieData = stats.map(s => ({ name: s.status, value: s._count }));

    return (
        <div className="glass-card-static" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 20 }}>Application Status Overview</h3>

            {stats.length === 0 ? (
                <div style={{ padding: '32px 0', textAlign: 'center' }}>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No analytics data yet. Start tracking applications!</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    {/* Pie */}
                    <div style={{ height: 180 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                                    {pieData.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={tooltipStyle} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Legend */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                        {pieData.map((entry, index) => (
                            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-secondary)' }}>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[index % COLORS.length], display: 'inline-block' }} />
                                {entry.name}: <strong style={{ color: 'var(--text-primary)' }}>{entry.value}</strong>
                            </div>
                        ))}
                    </div>

                    {/* Bar */}
                    <div style={{ height: 120 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={pieData} layout="vertical" margin={{ left: 0 }}>
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#475569' }} />
                                <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}
        </div>
    );
}
