import { useState, useEffect } from 'react';
import { Search, RefreshCw, Inbox, Loader2, Package, CheckCircle, Clock } from 'lucide-react';
import { supabase } from '../../config/supabaseClient';
import DonationCard from '../../components/cards/DonationCard';
import ClaimTrackerModal from '../../components/dashboard/ClaimTrackerModal';
import { useAuth } from '../../context/AuthContext';

export default function AvailableDonations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Read current user info from application scope context
  const { user } = useAuth();

  // Live real-time dashboard ledger metric counters
  const metrics = {
    total: donations.length,
    available: donations.filter(d => d.status === 'Available').length,
    accepted: donations.filter(d => d.status === 'Accepted').length,
    completed: donations.filter(d => d.status === 'Completed').length
  };

  const fetchDonations = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDonations(data || []);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to sync data with the cloud registry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  const handleClaimDonation = async (id) => {
    if (!user) {
      setErrorMsg('You must be securely authenticated to claim an active asset.');
      return;
    }

    setActionLoading(true);
    setErrorMsg('');
    try {
      // Securely register layout claim updates attached with user identities
      const { error } = await supabase
        .from('donations')
        .update({ 
          status: 'Accepted',
          claimed_by: user.id
        })
        .eq('id', id);

      if (error) throw error;
      await fetchDonations();
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to claim the donation item. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredDonations = donations.filter(donation => {
    const matchesSearch = 
      (donation.food_type?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (donation.restaurant_name?.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesFilter = statusFilter === 'All' || donation.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen bg-slate-50/50 pt-28 pb-16 px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-brand-dark tracking-tight">Available Claims Feed</h1>
            <p className="text-slate-500 text-sm mt-1">Monitor allocations, claim items, and perform secure collection handshakes.</p>
          </div>
          
          <button 
            onClick={() => { setSearchTerm(''); setStatusFilter('All'); fetchDonations(); }}
            className="flex items-center gap-2 px-4 py-2 text-xs bg-white text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 shadow-sm cursor-pointer font-bold shrink-0 self-start md:self-auto"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-brand-primary' : ''} />
            <span>Sync Live Assets</span>
          </button>
        </div>

        {/* Professional Feature Added: Analytics/Metrics Overview Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-100 p-3 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-slate-50 rounded-xl text-brand-dark"><Package size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Pooled</div>
              <div className="text-base font-black text-brand-dark">{metrics.total}</div>
            </div>
          </div>
          <div className="bg-white border border-slate-100 p-3 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600"><CheckCircle size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Live</div>
              <div className="text-base font-black text-emerald-700">{metrics.available}</div>
            </div>
          </div>
          <div className="bg-white border border-slate-100 p-3 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600"><Clock size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">In Transit</div>
              <div className="text-base font-black text-amber-700">{metrics.accepted}</div>
            </div>
          </div>
          <div className="bg-white border border-slate-100 p-3 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600"><CheckCircle size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Settled</div>
              <div className="text-base font-black text-indigo-700">{metrics.completed}</div>
            </div>
          </div>
        </div>

        {/* Filter Controls Dashboard */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Search by meal item type or restaurant source..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 text-sm rounded-xl border border-slate-200/60 focus:outline-none focus:border-brand-primary focus:bg-white text-brand-dark"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto py-1">
            {['All', 'Available', 'Accepted', 'Completed'].map((filterOpt) => (
              <button
                key={filterOpt}
                onClick={() => setStatusFilter(filterOpt)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === filterOpt ? 'bg-brand-primary text-white shadow-md' : 'bg-slate-50 text-slate-600 border border-slate-100 hover:bg-slate-100'
                }`}
              >
                {filterOpt}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-sm font-bold">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Main Grid View */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 size={36} className="animate-spin text-brand-primary" />
            <p className="text-xs font-semibold">Updating global ledger boards...</p>
          </div>
        ) : filteredDonations.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDonations.map((item) => (
              <DonationCard 
                key={item.id} 
                rawItem={item} 
                onClaim={handleClaimDonation}
                onVerifyClick={() => setSelectedDonation(item)}
                actionLoading={actionLoading}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 py-16 text-center max-w-md mx-auto space-y-4">
            <div className="p-4 bg-slate-50 rounded-full w-fit mx-auto text-slate-400">
              <Inbox size={32} />
            </div>
            <h3 className="text-lg font-bold text-brand-dark">No Matching Food Assets Found</h3>
          </div>
        )}

        {/* Verification Trigger Modal Container */}
        {selectedDonation && (
          <ClaimTrackerModal 
            donation={{
              id: selectedDonation.id,
              foodType: selectedDonation.food_type,
              restaurantName: selectedDonation.restaurant_name,
              quantity: selectedDonation.quantity,
              location: selectedDonation.location,
              status: selectedDonation.status
            }} 
            onClose={() => setSelectedDonation(null)} 
            onRefreshData={fetchDonations}
          />
        )}

      </div>
    </div>
  );
}