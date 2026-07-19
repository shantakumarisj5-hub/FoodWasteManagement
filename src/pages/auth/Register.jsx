import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../config/supabaseClient';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState(''); // Added field for profile mapping
  const [address, setAddress] = useState(''); // New state variable to track the address input
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    if (e) e.preventDefault();
    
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
      // 1. Create the user authentication account
      const { data, error } = await signUp(email, password);
      
      if (error) throw error;
      
      if (data?.user) {
        // 2. Insert user metadata row directly into the public.profiles table
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: data.user.id, // Links perfectly with the generated UUID
              organization_name: orgName,
              role: 'ngo', // Updated from 'NGO' to lowercase to pass 'profiles_role_check'
              address: address // Now passing the real address state variable instead of ''
            }
          ]);

        if (profileError) {
          console.error("Profile Table Sync Error:", profileError);
          // Highlight structural or policy exceptions explicitly to the administrator
          alert(`Database Insert Error: ${profileError.message} (Code: ${profileError.code})`);
          setSubmitting(false);
          return; // Prevent structural navigation steps until DB insertion succeeds
        }
      }
      
      // 3. Forcefully clear the auto-login session to respect the manual login request
      await supabase.auth.signOut();

      alert('Account and profile created successfully! Please sign in using your new credentials.');
      navigate('/login');
    } catch (err) {
      console.error("Supabase Error Details:", err);
      setErrorMsg(err.message || 'Error executing account registration.');
      alert(`Registration Failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-brand-light pt-20">
      <div className="w-full max-w-md bg-white border border-slate-100 p-8 rounded-3xl shadow-xl space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-black text-brand-dark tracking-tight">Create Account</h2>
        </div>
        
        {errorMsg && (
          <div className="p-3 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl border border-rose-100">
            ⚠️ {errorMsg}
          </div>
        )}
        
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Organization Name</label>
            <input 
              type="text" 
              required 
              value={orgName} 
              onChange={(e) => setOrgName(e.target.value)} 
              className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" 
              placeholder="e.g. Hope Foundation" 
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
              placeholder="e.g. 123 Main St, City" 
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Email</label>
            <input 
              type="email" 
              required 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-brand-dark" 
              placeholder="name@domain.com" 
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
            onClick={handleRegister}
            disabled={submitting} 
            className="w-full py-3 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 block text-center"
          >
            {submitting ? 'Creating...' : 'Register'}
          </button>
        </form>
        <div className="text-center text-xs text-slate-500">
          Already have an account? <Link to="/login" className="text-brand-primary font-bold hover:underline">Sign In</Link>
        </div>
      </div>
    </div>
  );
}