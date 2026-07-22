import { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  RefreshCw, 
  Inbox, 
  Loader2, 
  Package, 
  CheckCircle, 
  Clock, 
  Plus, 
  X, 
  MapPin 
} from 'lucide-react';
import { supabase } from '../../config/supabaseClient';
import DonationCard from '../../components/cards/DonationCard';
import { useAuth } from '../../context/AuthContext';

// Leaflet Dynamic Map Imports for Route Optimization & Tracking
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet marker icon asset paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

const normalizeStatus = (status) =>
  String(status || 'available').trim().toLowerCase().replace(/\s+/g, '_');

const generatePickupOtp = () => String(Math.floor(1000 + Math.random() * 9000));

export default function AvailableDonations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionLoading, setActionLoading] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); 

  const [userLocationCoords, setUserLocationCoords] = useState([13.4674, 75.9218]); 
  const [selectedDestination, setSelectedDestination] = useState(null);

  const [showPostModal, setShowPostModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [foodType, setFoodType] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState('');
  const expiryHours = '4';
  const [foodCategory, setFoodCategory] = useState('Veg'); 
  const [preparedTime, setPreparedTime] = useState('');
  const [foodImage, setFoodImage] = useState(null);

  const [postLat, setPostLat] = useState(null);
  const [postLng, setPostLng] = useState(null);

  const [otpInputModal, setOtpInputModal] = useState(null);
  const [enteredOtp, setEnteredOtp] = useState('');

  const { user, userProfile } = useAuth();

  const metrics = {
    total: donations.length,
    available: donations.filter(d => (d.status || '').toLowerCase() === 'available').length,
    pending: donations.filter(d => ['claim_requested', 'claimed', 'pickup_pending'].includes(normalizeStatus(d.status))).length,
    completed: donations.filter(d => normalizeStatus(d.status) === 'completed').length
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocationCoords([position.coords.latitude, position.coords.longitude]);
        },
        (err) => {
          console.warn('Geolocation access denied', err);
        },
        { enableHighAccuracy: true }
      );
    }
  }, []);

  const fetchDonations = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      
      const processedData = (data || []).map((item, idx) => ({
        ...item,
        lat: item.lat || userLocationCoords[0] + (Math.sin(idx) * 0.02),
        lng: item.lng || userLocationCoords[1] + (Math.cos(idx) * 0.02),
      }));

      setDonations(processedData);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sync data.');
    } finally {
      setLoading(false);
    }
  }, [userLocationCoords]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDonations(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchDonations]);

  // Compress image to prevent base64 payload size bloating and database statement timeouts
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 600;
          const MAX_HEIGHT = 600;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          
          // Compress to JPEG with 0.7 quality to keep string lightweight
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
          setFoodImage(compressedDataUrl);
        };
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUseCurrentLocationForPost = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setPostLat(lat);
          setPostLng(lng);
          setLocation(`Current GPS Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
        },
        () => alert('Unable to retrieve your location via GPS.')
      );
    }
  };

  const handlePostFood = async (e) => {
    e.preventDefault();
    if (!foodType.trim() || !quantity.trim()) return alert('Food item and quantity required.');

    setIsSubmitting(true);
    try {
      const calculatedExpiry = new Date(Date.now() + parseInt(expiryHours) * 3600000).toISOString();
      
      // Lightweight payload structure to prevent statement timeouts
      const newBatch = {
        title: foodType.trim(),
        food_type: foodType.trim(),
        restaurant_name: restaurantName.trim() || userProfile?.orgName || 'Local Kitchen',
        quantity: quantity.trim(),
        pickup_address: location.trim() || userProfile?.address || 'Davanagere Hub',
        location: location.trim() || userProfile?.address || 'Davanagere Hub',
        expires_at: calculatedExpiry,
        expires_in: `${expiryHours} Hours`,
        food_category: foodCategory,
        prepared_time: preparedTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        image_url: foodImage || null,
        user_id: user?.id || null,
        status: 'available',
        lat: postLat !== null ? postLat : userLocationCoords[0],
        lng: postLng !== null ? postLng : userLocationCoords[1],
        latitude: postLat !== null ? postLat : userLocationCoords[0],
        longitude: postLng !== null ? postLng : userLocationCoords[1],
        created_at: new Date().toISOString()
      };

      const { error } = await supabase.from('donations').insert([newBatch]);
      if (error) throw error;

      setFoodType(''); setRestaurantName(''); setQuantity(''); setLocation('');
      setPreparedTime(''); setFoodCategory('Veg'); setFoodImage(null); setPostLat(null); setPostLng(null);
      setShowPostModal(false);
      await fetchDonations(true);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Capture NGO live GPS coordinates on claim
  const handleClaimDonation = async (id) => {
    if (!user) return setErrorMsg('Must be logged in.');
    setActionLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await executeClaim(id, position.coords.latitude, position.coords.longitude);
      },
      async () => {
        await executeClaim(id, userLocationCoords[0], userLocationCoords[1]);
      },
      { enableHighAccuracy: true }
    );
  };

  const executeClaim = async (id, ngoLat, ngoLng) => {
    try {
      const { error } = await supabase
        .from('donations')
        .update({ 
          status: 'claim_requested', 
          claimed_by: user.id, 
          claimed_at: new Date().toISOString(),
          ngo_lat: ngoLat,
          ngo_lng: ngoLng,
          ngo_latitude: ngoLat,
          ngo_longitude: ngoLng
        })
        .eq('id', id);
      if (error) throw error;
      await fetchDonations(true);
      alert('Claim requested successfully with your live GPS location!');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptClaim = async (id) => {
    setActionLoading(true);
    try {
      const item = donations.find(d => d.id === id);
      const fallbackOtp = item?.otp_code || item?.pickup_otp || generatePickupOtp();
      const { data: generatedOtp, error } = await supabase
        .rpc('approve_claim', { donation_id_param: id });
      if (error) {
        const approvalPayload = { status: 'pickup_pending', otp_code: fallbackOtp, pickup_otp: fallbackOtp };
        let { error: updateError } = await supabase
          .from('donations')
          .update(approvalPayload)
          .eq('id', id);

        if (updateError && /otp_code|pickup_otp/i.test(updateError.message || '')) {
          ({ error: updateError } = await supabase
            .from('donations')
            .update({ status: 'pickup_pending' })
            .eq('id', id));
        }

        if (updateError) throw updateError;
      }
      await fetchDonations(true);
      alert(`Claim Approved! Secure Handover OTP: ${generatedOtp || fallbackOtp}`);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectClaim = async (id, reason) => {
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('donations')
        .update({ 
          status: 'rejected', 
          rejection_reason: reason || 'No reason provided by restaurant',
          claimed_by: null,
          claimed_at: null,
          ngo_lat: null,
          ngo_lng: null,
          ngo_latitude: null,
          ngo_longitude: null,
          ngo_id: null,
          ngo_name: null,
          ngo_phone: null
        })
        .eq('id', id);
      if (error) throw error;
      await fetchDonations(true);
      alert('Claim rejected successfully.');
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpInputModal) return;
    setActionLoading(true);
    try {
      const { data: isValid, error: rpcError } = await supabase
        .rpc('verify_pickup_otp', { 
          donation_id_param: otpInputModal.id, 
          entered_otp: enteredOtp.trim() 
        });
      if (rpcError) throw rpcError;
      
      if (!isValid) {
        alert('Invalid OTP code!');
        return;
      }

      const { error } = await supabase
        .from('donations')
        .update({ status: 'completed', condition_status: 'Verified Fresh and Collected' })
        .eq('id', otpInputModal.id);
      if (error) throw error;

      alert('Donation marked as Completed!');
      setOtpInputModal(null); setEnteredOtp('');
      await fetchDonations(true);
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredDonations = donations.filter(d => {
    const matchesSearch = (d.food_type || d.title || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = statusFilter === 'All' || normalizeStatus(d.status) === normalizeStatus(statusFilter);
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen bg-slate-50/50 pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">Restaurant Portal & Route Dispatch</h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">Real-time surplus food dispatch, interactive route optimization, and OTP handover verification.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1">
              <button onClick={() => setViewMode('grid')} className={`px-3 py-1.5 text-xs font-bold rounded-lg ${viewMode === 'grid' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>Grid Feed</button>
              <button onClick={() => setViewMode('map')} className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 ${viewMode === 'map' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500'}`}><MapPin size={14} /> Map & Routes</button>
            </div>
            <button onClick={fetchDonations} className="flex items-center gap-2 px-4 py-2 text-xs bg-slate-50 border rounded-xl font-bold"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Sync</button>
            <button onClick={() => setShowPostModal(true)} className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md"><Plus size={16} /> Post New Food Batch</button>
          </div>
        </div>

        {/* Analytics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border p-3.5 rounded-2xl flex items-center gap-3"><Package size={16} /><div><div className="text-[10px] uppercase text-slate-400">Total</div><div className="text-base font-black">{metrics.total}</div></div></div>
          <div className="bg-white border p-3.5 rounded-2xl flex items-center gap-3"><CheckCircle size={16} className="text-emerald-600"/><div><div className="text-[10px] uppercase text-slate-400">Available</div><div className="text-base font-black text-emerald-700">{metrics.available}</div></div></div>
          <div className="bg-white border p-3.5 rounded-2xl flex items-center gap-3"><Clock size={16} className="text-amber-600"/><div><div className="text-[10px] uppercase text-slate-400">In Progress</div><div className="text-base font-black text-amber-700">{metrics.pending}</div></div></div>
          <div className="bg-white border p-3.5 rounded-2xl flex items-center gap-3"><CheckCircle size={16} className="text-indigo-600"/><div><div className="text-[10px] uppercase text-slate-400">Completed</div><div className="text-base font-black text-indigo-700">{metrics.completed}</div></div></div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" placeholder="Search food..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 text-sm rounded-xl border" />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
            {['All', 'Available', 'Claim Requested', 'Pickup Pending', 'Completed', 'Rejected'].map((opt) => (
              <button key={opt} onClick={() => setStatusFilter(opt)} className={`px-4 py-2 rounded-xl text-xs font-semibold ${statusFilter === opt ? 'bg-emerald-600 text-white' : 'bg-slate-50 border'}`}>{opt}</button>
            ))}
          </div>
        </div>

        {errorMsg && <div className="p-4 bg-rose-50 text-rose-700 rounded-xl text-sm font-bold">{errorMsg}</div>}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 size={36} className="animate-spin text-emerald-600" /></div>
        ) : viewMode === 'map' ? (
          <div className="bg-white rounded-3xl border p-4 space-y-4">
            <div className="h-[500px] w-full rounded-2xl overflow-hidden relative">
              <MapContainer center={userLocationCoords} zoom={14} style={{ height: '100%', width: '100%' }}>
                <MapRecenter center={userLocationCoords} />
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={userLocationCoords}><Popup>Your Position</Popup></Marker>
                {filteredDonations.map((item) => (
                  <Marker key={item.id} position={[item.lat, item.lng]} eventHandlers={{ click: () => setSelectedDestination([item.lat, item.lng]) }}>
                    <Popup>{item.food_type || item.title} - Qty: {item.quantity}</Popup>
                  </Marker>
                ))}
                {selectedDestination && <Polyline positions={[userLocationCoords, selectedDestination]} color="#059669" weight={4} />}
              </MapContainer>
            </div>
          </div>
        ) : filteredDonations.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDonations.map((item) => (
              <DonationCard
                key={item.id}
                rawItem={item}
                onClaim={() => handleClaimDonation(item.id)}
                onAccept={() => handleAcceptClaim(item.id)}
                onReject={(id, reason) => handleRejectClaim(id, reason)}
                onVerifyClick={() => setOtpInputModal(item)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed py-16 text-center"><Inbox size={32} className="mx-auto text-slate-400" /><h3 className="text-lg font-bold">No Donations</h3></div>
        )}

        {/* Modal: Post Food */}
        {showPostModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-3 border-b"><h3 className="text-xl font-black">Post Surplus Food</h3><button onClick={() => setShowPostModal(false)}><X size={20} /></button></div>
              <form onSubmit={handlePostFood} className="space-y-4">
                <input type="text" required placeholder="Food Item Name" value={foodType} onChange={e => setFoodType(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-xs" />
                <input type="text" placeholder="Restaurant Name" value={restaurantName} onChange={e => setRestaurantName(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-xs" />
                <input type="text" required placeholder="Quantity (e.g. 10 boxes)" value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-xs" />
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFoodCategory('Veg')}
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${foodCategory === 'Veg' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-500 bg-white'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Veg
                  </button>
                  <button
                    type="button"
                    onClick={() => setFoodCategory('Non-Veg')}
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${foodCategory === 'Non-Veg' ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-500 bg-white'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Non-Veg
                  </button>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Prepared Time</span>
                  <input type="time" value={preparedTime} onChange={e => setPreparedTime(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-xs" />
                </div>
                
                {/* Image Upload Input with Compression */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Food Inspection Image</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="w-full p-2 bg-slate-50 border rounded-xl text-xs" />
                  {foodImage && <img src={foodImage} alt="Preview" className="h-20 w-full object-cover rounded-xl mt-2" />}
                </div>

                <div className="flex justify-between items-center"><span className="text-[10px] font-bold uppercase text-slate-500">Location</span><button type="button" onClick={handleUseCurrentLocationForPost} className="text-xs text-emerald-600 font-bold flex items-center gap-1"><MapPin size={12} /> Use Current GPS Location</button></div>
                <input type="text" placeholder="Pickup Address" value={location} onChange={e => setLocation(e.target.value)} className="w-full p-3 bg-slate-50 border rounded-xl text-xs" />
                <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl">{isSubmitting ? 'Posting...' : 'Submit Food Batch'}</button>
              </form>
            </div>
          </div>
        )}

        {/* Modal: OTP Verification */}
        {otpInputModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-black">Verify OTP</h3><button onClick={() => setOtpInputModal(null)}><X size={18} /></button></div>
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <input type="text" maxLength={4} required placeholder="4-Digit OTP" value={enteredOtp} onChange={e => setEnteredOtp(e.target.value)} className="w-full text-center text-2xl font-black p-3 bg-slate-50 border rounded-xl" />
                <button type="submit" disabled={actionLoading} className="w-full py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl">Confirm & Complete</button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
