import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { USER_ROLES } from '../../constants/auth';

export default function DashboardHub() {
  const { userProfile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && userProfile) {
      if (userProfile.role === USER_ROLES.NGO) {
        navigate('/dashboard/ngo', { replace: true });
      } else {
        navigate('/dashboard/restaurant', { replace: true });
      }
    }
  }, [userProfile, loading, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}