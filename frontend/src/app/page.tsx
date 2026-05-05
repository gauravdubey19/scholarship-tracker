import Link from 'next/link';
import { BookOpen, Bell, BarChart3, Calendar, Shield, ArrowRight, CheckCircle } from 'lucide-react';

const features = [
  {
    icon: BookOpen,
    title: 'Scholarship Explorer',
    desc: 'Browse hundreds of scholarships with eligibility matching and smart filtering.',
    color: '#6366f1',
    glow: 'rgba(99,102,241,0.2)',
  },
  {
    icon: Bell,
    title: 'Deadline Reminders',
    desc: 'Never miss a deadline. Get automated reminders days before applications close.',
    color: '#8b5cf6',
    glow: 'rgba(139,92,246,0.2)',
  },
  {
    icon: BarChart3,
    title: 'Smart Analytics',
    desc: 'Track your success rate, acceptance trends, and top-performing scholarships.',
    color: '#10b981',
    glow: 'rgba(16,185,129,0.2)',
  },
  {
    icon: Calendar,
    title: 'Deadline Calendar',
    desc: 'Visual calendar view of all your upcoming scholarship deadlines.',
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.2)',
  },
  {
    icon: Shield,
    title: 'Priority Sorting',
    desc: 'AI-powered priority scores help you focus on the most impactful applications.',
    color: '#0ea5e9',
    glow: 'rgba(14,165,233,0.2)',
  },
  {
    icon: CheckCircle,
    title: 'Status Tracking',
    desc: 'Track every application from Not Started → Applied → Accepted in real time.',
    color: '#a855f7',
    glow: 'rgba(168,85,247,0.2)',
  },
];

export default function Home() {
  return (
    <div className="page-container" style={{ overflowX: 'hidden' }}>
      {/* Nav Bar Strip */}
      <nav style={{
        background: 'rgba(8,12,24,0.9)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(20px)',
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 12px rgba(99,102,241,0.4)',
            }}>
              <BookOpen size={16} color="white" />
            </div>
            <span className="gradient-text" style={{ fontWeight: 800, fontSize: 18 }}>SmartScholar</span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link href="/login" className="btn-ghost" style={{ padding: '7px 16px', fontSize: 13 }}>Sign In</Link>
            <Link href="/register" className="btn-primary" style={{ padding: '7px 16px', fontSize: 13 }}>Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero-bg" style={{ padding: '100px 24px 80px', position: 'relative' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)',
            borderRadius: 9999, padding: '6px 14px', marginBottom: 32,
            fontSize: 13, color: '#a5b4fc', fontWeight: 500,
          }}>
            <span style={{ fontSize: 10 }}>✦</span>
            Smart Scholarship Management Platform
          </div>

          <h1 style={{
            fontSize: 'clamp(40px, 7vw, 72px)',
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: '-2px',
            marginBottom: 24,
            color: '#f1f5f9',
          }}>
            Win More{' '}
            <span className="gradient-text">Scholarships</span>
            <br />with Smart Tracking
          </h1>

          <p style={{
            fontSize: 18, lineHeight: 1.7,
            color: 'var(--text-secondary)', maxWidth: 620,
            margin: '0 auto 48px', fontWeight: 400,
          }}>
            Track deadlines, manage applications, get reminded automatically, and analyze
            your success rate — all in one beautifully crafted dashboard.
          </p>

          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/register" className="btn-primary" style={{ padding: '13px 28px', fontSize: 15, gap: 8 }}>
              Start for Free
              <ArrowRight size={17} />
            </Link>
            <Link href="/login" className="btn-ghost" style={{ padding: '13px 28px', fontSize: 15 }}>
              Sign In
            </Link>
          </div>

          {/* Stats bar */}
          <div style={{
            display: 'flex', gap: 40, justifyContent: 'center',
            marginTop: 64, flexWrap: 'wrap',
          }}>
            {[
              { value: '500+', label: 'Scholarships' },
              { value: '10K+', label: 'Students Helped' },
              { value: '93%', label: 'Deadline Hit Rate' },
              { value: '$2M+', label: 'Awards Won' },
            ].map(stat => (
              <div key={stat.label} style={{ textAlign: 'center' }}>
                <div className="gradient-text" style={{ fontSize: 28, fontWeight: 800 }}>{stat.value}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '80px 24px', background: 'var(--bg-secondary)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, marginBottom: 12, letterSpacing: '-0.5px' }}>
              Everything you need to{' '}
              <span className="gradient-text">succeed</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 520, margin: '0 auto' }}>
              Built for students who take scholarship applications seriously.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {features.map(({ icon: Icon, title, desc, color, glow }) => (
              <div key={title} className="glass-card" style={{ padding: 28 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: glow, border: `1px solid ${color}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 20,
                }}>
                  <Icon size={22} color={color} />
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 10, color: 'var(--text-primary)' }}>{title}</h3>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '80px 24px' }}>
        <div style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center' }}>
          <div className="glass-card" style={{ padding: '52px 40px' }}>
            <h2 style={{ fontSize: 36, fontWeight: 800, marginBottom: 14, letterSpacing: '-0.5px' }}>
              Ready to <span className="gradient-text">maximize</span> your scholarship success?
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 32 }}>
              Join thousands of students tracking their scholarships smarter.
            </p>
            <Link href="/register" className="btn-primary" style={{ padding: '13px 32px', fontSize: 15 }}>
              Create Free Account <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid rgba(255,255,255,0.05)',
        padding: '24px',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: 13,
      }}>
        © 2026 SmartScholar. Built for students, by students.
      </footer>
    </div>
  );
}
