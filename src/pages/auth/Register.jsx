import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../config/supabaseClient';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [address, setAddress] = useState('');
  const [role, setRole] = useState('restaurant'); // Default role: 'restaurant' or 'ngo'
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault(); // Prevent double form trigger
    
    if (!email || !password || !orgName || !address) {
      alert('Please fill out all fields.');
      return;
    }

    if (password.length < 6) {
      alert('Password must be at least 6 characters long.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      // 1. Create account with metadata included
      const { data, error } = await signUp(email, password, {
        role,
        orgName,
        address
      });
      
      if (error) throw error;
      
      if (data?.user) {
        // 2. Insert into profiles table
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: data.user.id,
              organization_name: orgName,
              role: role, // Dynamic role selected by user
              address: address
            }
          ]);

        if (profileError) {
          console.error("Profile Table Sync Error:", profileError);
          alert(`Database Insert Error: ${profileError.message}`);
          setSubmitting(false);
          return;
        }
      }
      
      // 3. Clear session and navigate to login
      await supabase.auth.signOut();
      alert('Account and profile created successfully! Please sign in using your new credentials.');
      navigate('/login');
    } catch (err) {
      console.error("Supabase Error Details:", err);
      setErrorMsg(err.message || 'Error executing account registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-brand-light pt-20 pb-12">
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
        
        <form onSubmit={handleRegister} className="space-y-4">
          {/* ROLE SELECTOR */}
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Account Type</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('restaurant')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                  role === 'restaurant'
                    ? 'border-brand-primary bg-rose-50 text-brand-primary shadow-sm'
                    : 'border-slate-200 text-slate-500 bg-slate-50'
                }`}
              >
                🍽️ Restaurant / Hotel
              </button>
              <button
                type="button"
                onClick={() => setRole('ngo')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                  role === 'ngo'
                    ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-sm'
                    : 'border-slate-200 text-slate-500 bg-slate-50'
                }`}
              >
                🏛️ NGO / Shelter
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">
              {role === 'restaurant' ? 'Restaurant / Business Name' : 'NGO / Shelter Name'}
            </label>
            <input 
              type="text" 
              required 
              value={orgName} 
              onChange={(e) => setOrgName(e.target.value)} 
              className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" 
              placeholder={role === 'restaurant' ? 'e.g. Royal Palace Hotel' : 'e.g. Hope Shelter'} 
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Physical Address</label>
            <input 
              type="text" 
              required 
              value={address} 
              onChange={(e) => setAddress(e.target.value)} 
              className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" 
              placeholder="e.g. PB Road, Davanagere" 
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Email Address</label>
            <input 
              type="email" 
              required 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" 
              placeholder="name@organization.com" 
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Password</label>
            <input 
              type="password" 
              required 
              minLength="6"
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" 
              placeholder="••••••••" 
            />
          </div>

          <button 
            type="submit" 
            disabled={submitting} 
            className="w-full py-3.5 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 block text-center mt-2"
          >
            {submitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500">
          Already have an account? <Link to="/login" className="text-brand-primary font-bold hover:underline">Sign In</Link>
        </div>
      </div>
    </div>
  );
}