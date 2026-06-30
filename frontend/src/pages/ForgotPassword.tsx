import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AlertCircle, MailOpen } from 'lucide-react';

export const ForgotPassword: React.FC = () => {
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await forgotPassword(email);
      setSuccess(true);
    } catch (err: any) {
      setError(err || 'Failed to request password reset link');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--app-bg)] p-4 font-sans">
        <div className="w-full max-w-md ent-card p-10 text-center animate-in zoom-in-95 duration-300">
          <div className="w-16 h-16 bg-[var(--color-primary-500)]/10 text-[var(--color-primary-500)] rounded-full flex items-center justify-center mx-auto mb-6">
            <MailOpen className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-3 text-[var(--text-main)]">Request Processed</h2>
          <p className="text-sm text-[var(--text-soft)] mb-8">
            If the email address `{email}` exists in our system, a password reset link has been sent to it.
          </p>
          <Link to="/login" className="inline-block w-full py-3 ent-btn-primary">
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--app-bg)] p-4 font-sans">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-primary opacity-[0.08] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-secondary opacity-[0.08] rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md ent-card p-10 relative z-10 animate-in fade-in zoom-in-95 duration-300">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[var(--color-primary-500)] flex items-center justify-center text-white font-bold text-3xl shadow-md shadow-[#2563EB]/30 mb-5">
            P
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-main)] text-center">
            Forgot Password
          </h1>
          <p className="text-sm text-[var(--text-soft)] mt-2">We'll help you reset it securely</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-[#EF4444]/10 border border-[#EF4444]/20 text-[#EF4444] rounded-xl flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-[13px] font-semibold text-[var(--text-soft)] mb-1.5 tracking-wide">Registered Email</label>
            <input
              type="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 ent-input"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 ent-btn-primary disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Requesting...
                </>
              ) : 'Request Reset Link'}
            </button>
          </div>
        </form>

        <div className="text-center mt-8 text-sm text-[var(--text-soft)] border-t border-[var(--border-subtle)] pt-6">
          Remembered your password?{' '}
          <Link to="/login" className="text-[var(--color-primary-500)] font-semibold hover:underline">
            Log in here
          </Link>
        </div>
      </div>
    </div>
  );
};
