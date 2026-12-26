import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AlertCircle, Copy, MessageCircle } from 'lucide-react';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../services/demoAccess';

import { CONTACT_ADMIN } from '../services/demoApi';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState("");
  const copy = async (value: string, label: string) => { try { await navigator.clipboard.writeText(value); setCopied(label); } catch { setCopied("Select and copy manually"); } };

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err || 'Failed to sign in. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--app-bg)] p-4 py-8 font-sans">
      
      {/* Background Ornaments */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-primary opacity-[0.08] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-secondary opacity-[0.08] rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md ent-card p-10 relative z-10 animate-in fade-in zoom-in-95 duration-300">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[var(--color-primary-500)] flex items-center justify-center text-white font-bold text-3xl shadow-md shadow-[#2563EB]/30 mb-5">
            P
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-main)] text-center">
            Welcome to PipelineOS
          </h1>
          <p className="text-sm text-[var(--text-soft)] mt-2">Sign in to your enterprise workspace</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-[#EF4444]/10 border border-[#EF4444]/20 text-[#EF4444] rounded-xl flex items-center gap-2 text-sm animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="login-email" className="block text-[13px] font-semibold text-[var(--text-soft)] mb-1.5 tracking-wide">Work Email</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 ent-input"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="login-password" className="block text-[13px] font-semibold text-[var(--text-soft)] tracking-wide">Password</label>
              <Link to="/forgot-password" className="text-xs text-[var(--color-primary-500)] font-medium hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 ent-input"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 ent-btn-primary disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Authenticating...
                </>
              ) : 'Sign In'}
            </button>
          </div>
        </form>

        <section className="mt-6 rounded-xl border border-blue-500/25 bg-blue-500/5 p-4">
          <h2 className="font-semibold text-sm text-[var(--text-main)]">Explore PipelineOS</h2>
          <p className="text-xs mt-1 text-[var(--text-soft)]">Sign in with these demo credentials to explore the client workspace with sample data.</p>
          <dl className="text-xs mt-3 space-y-2">
            {[['Demo email',DEMO_EMAIL],['Demo password',DEMO_PASSWORD]].map(([label,value])=><div key={label}><dt className="text-[var(--text-soft)]">{label}</dt><dd className="flex items-center justify-between gap-2"><span className="font-mono break-all text-[var(--text-main)]">{value}</span><button type="button" aria-label={'Copy '+label} onClick={()=>copy(value,label)} className="shrink-0 flex items-center gap-1 rounded border border-blue-500/30 px-2 py-1"><Copy size={12}/>{copied===label?'Copied':'Copy'}</button></dd></div>)}
          </dl>
          <button type="button" className="mt-3 w-full rounded-lg border border-blue-500/40 px-3 py-2 text-sm font-semibold text-[var(--color-primary-500)]" onClick={()=>{setEmail(DEMO_EMAIL);setPassword(DEMO_PASSWORD);setError('');}}>Use demo details</button>
          <a href={CONTACT_ADMIN} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-600"><MessageCircle size={18}/> Interested in a real workspace? Contact the administrator on WhatsApp.</a>
        </section>

        <div className="text-center mt-8 text-sm text-[var(--text-soft)] border-t border-[var(--border-subtle)] pt-6">
          Real workspace access requires administrator approval and a private invitation.{' '}
          <Link to="/signup" className="text-[var(--color-primary-500)] font-semibold hover:underline">
            Request access
          </Link>
        </div>
      </div>
    </div>
  );
};
