import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // 1. Added import
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../config/supabaseClient';
import PostDonation from '../restaurant/PostDonation';
import RestaurantDashboard from '../restaurant/RestaurantDashboard';
import NgoDashboard from '../ngo/NgoDashboard';
import { Utensils } from 'lucide-react';

export default function DashboardHub() {
  const { userProfile } = useAuth();
  const navigate = useNavigate(); // 2. Initialized navigate
  const isNGO = userProfile?.role === 'ngo';

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState(null);

  // Fetch live donations list from Supabase
  const fetchDonations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('donations')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) setDonations(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchDonations();
    
    const channel = supabase
      .channel('donations_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'donations' }, () => {
        fetchDonations();
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  if (editingItem) {
    return (
      <div className="pt-28 pb-16 px-6 min-h-screen bg-slate-50">
        <PostDonation 
          editListing={editingItem} 
          onCancelEdit={() => setEditingItem(null)} 
          onSuccessCallback={() => { setEditingItem(null); fetchDonations(); }} 
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 pt-28 pb-16 px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* DASHBOARD HEADER */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${isNGO ? 'bg-purple-100 text-purple-700' : 'bg-emerald-100 text-emerald-700'}`}>
              {isNGO ? '🏛️ NGO Portal' : '🍽️ Restaurant Portal'}
            </span>
            <h1 className="text-2xl font-black text-slate-800 mt-2">{userProfile?.orgName || 'Dashboard'}</h1>
            <p className="text-slate-500 text-xs mt-1">Real-time surplus food redistribution tracking network.</p>
          </div>
          
          {!isNGO && (
            <button 
              onClick={() => navigate('/donations')} // 3. Updated onClick to redirect
              className="px-5 py-3 bg-slate-800 text-white rounded-2xl text-xs font-bold hover:bg-slate-900 transition-all flex items-center gap-2"
            >
              <Utensils size={16} /> Post New Food Batch
            </button>
          )}
        </div>

        {/* FEED SECTION */}
        <div className="space-y-4">
          <h2 className="text-lg font-black text-slate-800 tracking-tight">
            {isNGO ? 'Available Food Listings & Active Claims' : 'Your Managed Food Inventory'}
          </h2>

          {loading ? (
            <div className="text-center py-12 text-slate-400 font-medium">Loading live feed...</div>
          ) : donations.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border border-dashed text-slate-400 font-medium">
              No food listings available at the moment.
            </div>
          ) : isNGO ? (
            <NgoDashboard 
              donations={donations} 
              userProfile={userProfile} 
              onRefresh={fetchDonations}
            />
          ) : (
            <RestaurantDashboard 
              donations={donations} 
              onRefresh={fetchDonations} 
              onEditItem={(item) => setEditingItem(item)}
            />
          )}
        </div>

      </div>
    </div>
  );
}