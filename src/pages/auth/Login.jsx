import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../config/supabaseClient';
import { Eye, EyeOff, Mail, Key, Loader2, ArrowLeft } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const { error } = await signIn(email.trim(), password);
      if (error) {
        // If the email is unverified, show resend trigger
        if (error.message.includes('Email not confirmed') || error.status === 400) {
          setErrorMsg('Email not verified. Please verify your email address or click below to resend confirmation.');
          return;
        }
        throw error;
      }
      navigate('/dashboard');
    } catch (err) {
      console.error("Login Error:", err);
      setErrorMsg(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Please enter your email address to reset password.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw error;
      setSuccessMsg('A password reset link has been sent to your email address.');
    } catch (err) {
      console.error("Reset Error:", err);
      setErrorMsg(err.message || 'Failed to send reset link. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim()) {
      setErrorMsg('Please enter your email first to resend verification.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setResendLoading(true);

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      });
      if (error) throw error;
      setSuccessMsg('Verification email has been resent. Check your inbox.');
    } catch (err) {
      console.error("Resend Error:", err);
      setErrorMsg(err.message || 'Failed to resend confirmation email.');
    } finally {
      setResendLoading(false);
    }
  };

  if (forgotMode) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-slate-50 pt-20 pb-12">
        <div className="w-full max-w-md bg-white border border-slate-100 p-8 rounded-3xl shadow-xl space-y-6">
          <button 
            type="button" 
            onClick={() => { setForgotMode(false); setErrorMsg(''); setSuccessMsg(''); }} 
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Sign In
          </button>
          
          <div className="text-center space-y-1">
            <h2 className="text-2xl font-black text-brand-dark tracking-tight">Reset Password</h2>
            <p className="text-xs text-slate-500">Enter your email and we'll send you a password reset link</p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl border border-rose-100">
              ⚠️ {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-100">
              ✓ {successMsg}
            </div>
          )}

          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="email" 
                  required 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium" 
                  placeholder="name@organization.com" 
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={submitting} 
              className="w-full py-3.5 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Send Reset Link'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-slate-50 pt-20 pb-12">
      <div className="w-full max-w-md bg-white border border-slate-100 p-8 rounded-3xl shadow-xl space-y-6">
        
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-brand-dark tracking-tight">Welcome Back</h2>
          <p className="text-xs text-slate-500">Sign in to manage your food redistribution network</p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl border border-rose-100 space-y-2">
            <div className="flex items-start gap-1.5">
              <span className="shrink-0">⚠️</span>
              <span>{errorMsg}</span>
            </div>
            {errorMsg.includes('verified') && (
              <button 
                type="button" 
                onClick={handleResendVerification} 
                disabled={resendLoading}
                className="text-[11px] text-emerald-600 hover:text-emerald-700 font-extrabold underline block disabled:opacity-50"
              >
                {resendLoading ? 'Resending...' : 'Resend Verification Email'}
              </button>
            )}
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-100">
            ✓ {successMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="email" 
                required 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium" 
                placeholder="name@organization.com" 
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase">Password</label>
              <button 
                type="button" 
                onClick={() => setForgotMode(true)} 
                className="text-[11px] text-brand-primary hover:underline font-bold"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                className="w-full pl-10 pr-11 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium" 
                placeholder="••••••••" 
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)} 
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={submitting} 
            className="w-full py-3.5 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mt-2 shadow"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500">
          Don't have an account? <Link to="/register" className="text-brand-primary font-bold hover:underline">Register Now</Link>
        </div>

      </div>
    </div>
  );
}