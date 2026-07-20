import { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  RefreshCw, 
  Inbox, 
  Loader2, 
  Package, 
  CheckCircle, 
  Clock, 
  Plus, 
  Camera, 
  X, 
  Upload, 
  KeyRound 
} from 'lucide-react';
import { supabase } from '../../config/supabaseClient';
import DonationCard from '../../components/cards/DonationCard';
import { useAuth } from '../../context/AuthContext';

export default function AvailableDonations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionLoading, setActionLoading] = useState(false);

  // Modal State for Posting New Food
  const [showPostModal, setShowPostModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields State
  const [foodType, setFoodType] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState('');
  const [expiryHours, setExpiryHours] = useState('4');
  const [foodImage, setFoodImage] = useState(null);

  // Camera Capture State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // OTP Verification Modal State
  const [otpInputModal, setOtpInputModal] = useState(null);
  const [enteredOtp, setEnteredOtp] = useState('');

  const { user, userProfile } = useAuth();

  // Metrics Counters
  const metrics = {
    total: donations.length,
    available: donations.filter(d => (d.status || '').toLowerCase() === 'available').length,
    pending: donations.filter(d => ['claim requested', 'pickup pending'].includes((d.status || '').toLowerCase())).length,
    completed: donations.filter(d => (d.status || '').toLowerCase() === 'completed').length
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
      console.error('Fetch error:', err);
      setErrorMsg('Failed to sync data with Supabase registry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  // --- CAMERA HANDLERS ---
  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera access error:', err);
      alert('Unable to access camera. Please grant camera permissions or upload an image instead.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject;
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageData = canvas.toDataURL('image/jpeg');
      setFoodImage(imageData);
      stopCamera();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFoodImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // --- 1. POST NEW FOOD ---
  const handlePostFood = async (e) => {
    e.preventDefault();
    if (!foodType.trim() || !quantity.trim()) {
      alert('Food item and quantity are required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const calculatedExpiry = new Date(Date.now() + parseInt(expiryHours) * 60 * 60 * 1000).toISOString();
      const autoRestaurant = restaurantName.trim() || userProfile?.orgName || 'Local Kitchen';
      const autoLocation = location.trim() || userProfile?.address || 'Davanagere Main Hub';

      const newBatch = {
        title: foodType.trim(),
        food_type: foodType.trim(),
        restaurant_name: autoRestaurant,
        quantity: quantity.trim(),
        pickup_address: autoLocation,
        location: autoLocation,
        expires_at: calculatedExpiry,
        expires_in: `${expiryHours} Hours`,
        image: foodImage || null,
        image_url: foodImage || null,
        user_id: user?.id || null,
        status: 'Available',
        created_at: new Date().toISOString()
      };

      const { error } = await supabase.from('donations').insert([newBatch]).select();
      if (error) throw error;

      setFoodType('');
      setRestaurantName('');
      setQuantity('');
      setLocation('');
      setFoodImage(null);
      stopCamera();
      setShowPostModal(false);

      await fetchDonations();
    } catch (err) {
      console.error('Post creation error:', err);
      alert(`Database Insert Error: ${err.message || 'Check database permissions or schema.'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- 2. CLAIM DONATION ---
  const handleClaimDonation = async (id) => {
    if (!user) {
      setErrorMsg('You must be logged in to claim an active food batch.');
      return;
    }

    setActionLoading(true);
    setErrorMsg('');
    try {
      const { error } = await supabase
        .from('donations')
        .update({ 
          status: 'Claim Requested',
          claimed_by: user.id,
          claimed_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      await fetchDonations();
      alert('Claim requested! Waiting for restaurant review & approval.');
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to submit claim request.');
    } finally {
      setActionLoading(false);
    }
  };

  // --- 3. ACCEPT CLAIM & GENERATE OTP ---
  const handleAcceptClaim = async (id) => {
    setActionLoading(true);
    try {
      const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const deadline = new Date(Date.now() + 45 * 60 * 1000).toISOString();

      const { error } = await supabase
        .from('donations')
        .update({
          status: 'Pickup Pending',
          otp_code: generatedOtp,
          pickup_deadline: deadline
        })
        .eq('id', id);

      if (error) throw error;
      await fetchDonations();
      alert(`Claim Approved! Handover OTP generated: ${generatedOtp}`);
    } catch (err) {
      alert(`Error approving claim: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // --- 4. VERIFY OTP ---
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpInputModal) return;

    if (enteredOtp.trim() !== otpInputModal.otp_code) {
      alert('❌ Invalid OTP! Please verify the 4-digit code shown on the NGO Pickup Pass.');
      return;
    }

    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('donations')
        .update({ status: 'Completed' })
        .eq('id', otpInputModal.id);

      if (error) throw error;

      alert('🎉 OTP Verified successfully! Donation marked as Completed.');
      setOtpInputModal(null);
      setEnteredOtp('');
      await fetchDonations();
    } catch (err) {
      alert(`Verification Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredDonations = donations.filter(donation => {
    const itemFoodType = donation.food_type || donation.title || '';
    const itemRestName = donation.restaurant_name || '';

    const matchesSearch = 
      itemFoodType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      itemRestName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      statusFilter === 'All' || 
      (donation.status || '').toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen bg-slate-50/50 pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">Restaurant Portal</h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">Real-time surplus food dispatch, claim tracking & OTP handover verification.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => { setSearchTerm(''); setStatusFilter('All'); fetchDonations(); }}
              className="flex items-center gap-2 px-4 py-2.5 text-xs bg-slate-50 text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-100 shadow-sm cursor-pointer font-bold shrink-0"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin text-emerald-600' : ''} />
              <span>Sync</span>
            </button>

            <button
              onClick={() => setShowPostModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-md cursor-pointer shrink-0"
            >
              <Plus size={16} />
              <span>Post New Food Batch</span>
            </button>
          </div>
        </div>

        {/* Analytics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-slate-100 rounded-xl text-slate-700"><Package size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Listed</div>
              <div className="text-base font-black text-slate-800">{metrics.total}</div>
            </div>
          </div>
          <div className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600"><CheckCircle size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Available</div>
              <div className="text-base font-black text-emerald-700">{metrics.available}</div>
            </div>
          </div>
          <div className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600"><Clock size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">In Progress</div>
              <div className="text-base font-black text-amber-700">{metrics.pending}</div>
            </div>
          </div>
          <div className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600"><CheckCircle size={16} /></div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Completed</div>
              <div className="text-base font-black text-indigo-700">{metrics.completed}</div>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Search by food name or restaurant..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-800"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto py-1">
            {['All', 'Available', 'Claim Requested', 'Pickup Pending', 'Completed'].map((filterOpt) => (
              <button
                key={filterOpt}
                onClick={() => setStatusFilter(filterOpt)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === filterOpt ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-50 text-slate-600 border border-slate-100 hover:bg-slate-100'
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

        {/* Main Grid Feed with DonationCard Component */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 size={36} className="animate-spin text-emerald-600" />
            <p className="text-xs font-semibold">Updating donation registry...</p>
          </div>
        ) : filteredDonations.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDonations.map((item) => (
              <DonationCard
                key={item.id}
                rawItem={item}
                onClaim={() => handleClaimDonation(item.id)}
                onAccept={() => handleAcceptClaim(item.id)}
                onVerifyClick={() => setOtpInputModal(item)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 py-16 text-center max-w-md mx-auto space-y-4">
            <Inbox size={32} className="mx-auto text-slate-400" />
            <h3 className="text-lg font-bold text-slate-800">No Donations Found</h3>
          </div>
        )}

        {/* MODAL 1:  FOOD */}
        {showPostModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-6 my-8">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-800">Post Surplus Food Batch</h3>
                <button onClick={() => { stopCamera(); setShowPostModal(false); }} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handlePostFood} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Inspection Photo</label>
                  {isCameraActive ? (
                    <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                      <button type="button" onClick={capturePhoto} className="absolute bottom-4 px-5 py-2 bg-emerald-600 text-white font-bold text-xs rounded-full">
                        Capture Photo
                      </button>
                    </div>
                  ) : foodImage ? (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-video">
                      <img src={foodImage} alt="Preview" className="w-full h-full object-cover" />
                      <button type="button" onClick={() => setFoodImage(null)} className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-full">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center space-y-3 bg-slate-50">
                      <div className="flex justify-center gap-3">
                        <button type="button" onClick={startCamera} className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-2">
                          <Camera size={16} /> Camera
                        </button>
                        <label className="px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer">
                          <Upload size={16} /> Upload
                          <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                        </label>
                      </div>
                    </div>
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <input type="text" required placeholder="Food Item (e.g. 15 Meals)" value={foodType} onChange={(e) => setFoodType(e.target.value)} className="p-3 bg-slate-50 border rounded-xl text-xs" />
                  <input type="text" placeholder="Restaurant Name" value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} className="p-3 bg-slate-50 border rounded-xl text-xs" />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <input type="text" required placeholder="Quantity (e.g. 8kg / 15 boxes)" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="p-3 bg-slate-50 border rounded-xl text-xs" />
                  <select value={expiryHours} onChange={(e) => setExpiryHours(e.target.value)} className="p-3 bg-slate-50 border rounded-xl text-xs">
                    <option value="2">Expires in 2 Hours</option>
                    <option value="4">Expires in 4 Hours</option>
                    <option value="6">Expires in 6 Hours</option>
                  </select>
                </div>

                <input type="text" placeholder="Pickup Address" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-xs" />

                <div className="pt-2 flex gap-3">
                  <button type="button" onClick={() => setShowPostModal(false)} className="w-1/2 py-3 bg-slate-100 font-bold text-xs rounded-xl">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="w-1/2 py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl">
                    {isSubmitting ? 'Posting...' : 'Submit Food Batch'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: OTP VERIFICATION MODAL */}
        {otpInputModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center pb-2 border-b">
                <h3 className="font-black text-slate-800 text-base">Verify Handover OTP</h3>
                <button onClick={() => setOtpInputModal(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              <p className="text-xs text-slate-500 font-medium">
                Ask the NGO representative for their 4-digit Pickup Pass code to complete the transfer:
              </p>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <input 
                  type="text" 
                  maxLength={4}
                  required
                  placeholder="Enter 4-Digit OTP" 
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value)}
                  className="w-full text-center text-2xl font-black tracking-widest p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:outline-none"
                />

                <button 
                  type="submit" 
                  disabled={actionLoading}
                  className="w-full py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 shadow-md cursor-pointer"
                >
                  {actionLoading ? 'Verifying...' : 'Confirm Handover & Complete'}
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}