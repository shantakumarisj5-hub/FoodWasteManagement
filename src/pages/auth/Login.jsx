import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const { error } = await signIn(email, password);
      if (error) throw error;
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid authorization credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-brand-light pt-20">
      <div className="w-full max-w-md bg-white border border-slate-100 p-8 rounded-3xl shadow-xl space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-black text-brand-dark tracking-tight">Sign In</h2>
        </div>
        {errorMsg && <div className="p-3 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl">⚠️ {errorMsg}</div>}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" placeholder="name@domain.com" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={submitting} className="w-full py-3 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50">
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
        <div className="text-center text-xs text-slate-500">
          Don't have an account? <Link to="/register" className="text-brand-primary font-bold hover:underline">Register</Link>
        </div>
      </div>
    </div>
  );
}