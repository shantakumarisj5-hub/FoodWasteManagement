import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isVerifiedProfile } from '../../constants/auth';
import { supabase } from '../../config/supabaseClient';
import { AlertCircle } from 'lucide-react';

export default function ProtectedRoute({ allowedRoles = [], requireVerified = false }) {
  const { user, userProfile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-light">
        <div className="h-6 w-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!userProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl max-w-sm w-full space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle size={24} />
          </div>
          <h2 className="text-lg font-black text-slate-800">Profile Not Synchronized</h2>
          <p className="text-slate-500 text-xs leading-relaxed">
            Your login was successful, but we could not find or access your organization profile. 
            Please ensure you ran the Supabase SQL database schema setup first, or sign out and try registering again.
          </p>
          <button
            onClick={() => supabase.auth.signOut()}
            className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer"
          >
            Sign Out & Retry
          </button>
        </div>
      </div>
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(userProfile?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (requireVerified && !isVerifiedProfile(userProfile)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
