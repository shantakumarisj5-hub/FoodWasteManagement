import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Key, Loader2, Building, MapPin, Phone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../config/supabaseClient';
import { USER_ROLES } from '../../constants/auth';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState(USER_ROLES.RESTAURANT);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { signUp } = useAuth();
  const navigate = useNavigate();

  // Field validation and strength validation helper
  const getPasswordStrength = () => {
    if (!password) return { label: '', color: 'bg-slate-200' };
    if (password.length < 8) return { label: 'Too Short (Min 8 chars)', color: 'bg-rose-500' };
    const hasLetters = /[a-zA-Z]/.test(password);
    const hasNumbers = /[0-9]/.test(password);
    if (hasLetters && hasNumbers) return { label: 'Strong Password', color: 'bg-emerald-500' };
    return { label: 'Medium (Include letters & numbers)', color: 'bg-amber-500' };
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password || !confirmPassword || !orgName.trim() || !address.trim() || !phone.trim()) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    // Email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    // Phone validation regex
    const phoneRegex = /^[+]?[0-9\s-]{8,15}$/;
    if (!phoneRegex.test(phone.trim())) {
      setErrorMsg('Please enter a valid phone number (digits and spaces only).');
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Use at least 8 characters for your password.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const { data, error } = await signUp(email.trim(), password, {
        role,
        organization_name: orgName.trim(),
        orgName: orgName.trim(),
        address: address.trim(),
        phone: phone.trim(),
      });

      if (error) throw error;
      if (data?.session) await supabase.auth.signOut();

      setSuccessMsg('Account created! You can sign in and start using the food network now. Redirecting to login...');
      window.setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      console.error('Registration error:', err);
      let msg = 'Registration failed. Please try again.';
      if (err) {
        if (typeof err.message === 'string' && err.message.trim() !== '') {
          msg = err.message;
        } else if (typeof err.message === 'object') {
          msg = JSON.stringify(err.message);
        } else if (err.error_description) {
          msg = err.error_description;
        } else {
          msg = JSON.stringify(err);
        }
      }
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const strength = getPasswordStrength();

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-slate-50 pt-24 pb-12">
      <div className="w-full max-w-md bg-white border border-slate-100 p-8 rounded-3xl shadow-xl space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-brand-dark tracking-tight">Create Account</h2>
          <p className="text-xs text-slate-500">Join the food redistribution network</p>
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

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Account Type</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole(USER_ROLES.RESTAURANT)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  role === USER_ROLES.RESTAURANT
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 shadow-sm'
                    : 'border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                Restaurant / Hotel
              </button>
              <button
                type="button"
                onClick={() => setRole(USER_ROLES.NGO)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  role === USER_ROLES.NGO
                    ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-sm'
                    : 'border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                NGO / Shelter
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">
              {role === USER_ROLES.RESTAURANT ? 'Restaurant / Business Name' : 'NGO / Shelter Name'}
            </label>
            <div className="relative">
              <Building size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium"
                placeholder={role === USER_ROLES.RESTAURANT ? 'e.g. Royal Palace Hotel' : 'e.g. Hope Shelter'}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Physical Address</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium"
                placeholder="e.g. PB Road, Davanagere"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Phone Number</label>
            <div className="relative">
              <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium"
                placeholder="e.g. +91 9876543210"
              />
            </div>
          </div>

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
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Password</label>
            <div className="relative">
              <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-11 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium"
                placeholder="At least 8 characters"
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {password && (
              <div className="mt-2 space-y-1">
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${strength.color} transition-all duration-300`} style={{ width: password.length < 8 ? '30%' : (strength.label.includes('Strong') ? '100%' : '65%') }}></div>
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{strength.label}</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Confirm Password</label>
            <div className="relative">
              <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-11 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark focus:border-brand-primary font-medium"
                placeholder="Repeat your password"
              />
              <button 
                type="button" 
                onClick={() => setShowConfirmPassword(!showConfirmPassword)} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mt-2 shadow"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Register'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500">
          Already have an account? <Link to="/login" className="text-brand-primary font-bold hover:underline">Sign In</Link>
        </div>
      </div>
    </div>
  );
}
