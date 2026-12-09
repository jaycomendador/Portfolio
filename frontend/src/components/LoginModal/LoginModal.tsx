import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X, LogIn, Mail, Lock } from 'lucide-react';
import { PORTFOLIO_ADMIN_EMAIL } from '../../lib/portfolio';
import { supabase } from '../../lib/supabase';

export default function LoginModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      const mountTimer = window.setTimeout(() => setIsMounted(true), 0);
      return () => window.clearTimeout(mountTimer);
    }

    const timeout = window.setTimeout(() => setIsMounted(false), 220);
    return () => window.clearTimeout(timeout);
  }, [isOpen]);

  if (!isMounted && !isOpen) return null;

  const handleClose = () => {
    setIsSubmitting(false);
    setFeedback(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    setIsSubmitting(true);
    setFeedback(null);

    try {
      if (!supabase) throw new Error('Supabase is not configured. Contact the site administrator.');
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      if (data.user.email?.toLowerCase() !== PORTFOLIO_ADMIN_EMAIL) {
        await supabase.auth.signOut();
        throw new Error('This account is not authorized to access the portfolio dashboard.');
      }

      setFeedback({ type: 'success', message: 'Signed in successfully.' });
      window.location.assign('/dashboard');
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to sign in. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`login-modal-backdrop fixed inset-0 z-50 flex items-center justify-center${isOpen ? ' is-open' : ' is-closing'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Login"
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal Card */}
      <div
        className="login-modal-card relative w-full max-w-md mx-4 bg-[#101010] border border-[#333333] rounded-2xl shadow-2xl shadow-black/60 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2a2a] bg-[#151515]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#252525] flex items-center justify-center text-white">
              <LogIn size={20} strokeWidth={2} />
            </div>
            <h2 className="text-lg font-bold text-[#eeeeee]">Sign In</h2>
          </div>
          <button type="button" onClick={handleClose} className="w-8 h-8 rounded-lg hover:bg-[#242424] text-[#aaaaaa] hover:text-white transition-colors" aria-label="Close login">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-6">
          <p className="text-[#aaaaaa] text-sm mb-6">
            Welcome back. Please enter your credentials to access your portfolio dashboard.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="login-email" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#999999]">
                <Mail size={14} strokeWidth={1.5} />
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="w-full px-4 py-3 rounded-lg bg-[#101010] border border-[#383838] text-[#eeeeee] placeholder-[#777777] focus:outline-none focus:border-[#aaaaaa] focus:ring-1 focus:ring-[#aaaaaa] transition-all"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="login-password" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#999999]">
                <Lock size={14} strokeWidth={1.5} />
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className="w-full px-4 py-3 rounded-lg bg-[#101010] border border-[#383838] text-[#eeeeee] placeholder-[#777777] focus:outline-none focus:border-[#aaaaaa] focus:ring-1 focus:ring-[#aaaaaa] transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || feedback?.type === 'success'}
              className="w-full py-3.5 rounded-lg bg-[#eeeeee] text-[#111111] font-bold text-sm hover:bg-white transition-colors disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? 'Signing in…' : feedback?.type === 'success' ? 'Signed in' : 'Sign in'}
              {!isSubmitting && feedback?.type !== 'success' && <LogIn size={16} strokeWidth={2} className="ml-2" />}
            </button>
            {feedback && (
              <p
                className={`text-sm ${feedback.type === 'error' ? 'text-red-300' : 'text-green-300'}`}
                role={feedback.type === 'error' ? 'alert' : 'status'}
              >
                {feedback.message}
              </p>
            )}
          </form>
        </div>

      </div>
    </div>
  );
}
