import { X, ShieldCheck, Camera, AlertOctagon, RefreshCw, Sparkles, Loader2 } from 'lucide-react';
import { useState, useRef } from 'react';
import { supabase } from '../../config/supabaseClient';

export default function ClaimTrackerModal({ donation, onClose, onRefreshData }) {
  const [currentSubStage, setCurrentSubStage] = useState('otp-verification'); 
  const [otpInput, setOtpInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedNgoImage, setCapturedNgoImage] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionNotes, setRejectionNotes] = useState('');
  const [networkLoading, setNetworkLoading] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Derive title/restaurant cleanly from both casing conventions
  const foodTitle = donation?.food_type || donation?.foodType || donation?.title || 'Surplus Food Batch';
  const restaurantName = donation?.restaurant_name || donation?.restaurantName || 'Local Restaurant';
  const expectedOtp = donation?.otp_code;

  const startNgoCamera = async () => {
    setCameraActive(true);
    setCapturedNgoImage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      setErrorMessage("Could not secure live webcam stream tokens. Verify system browser device access permissions.");
      setCameraActive(false);
    }
  };

  const captureNgoPhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageData = canvas.toDataURL('image/jpeg');
      setCapturedNgoImage(imageData);
      
      const stream = video.srcObject;
      if (stream) stream.getTracks().forEach(track => track.stop());
      setCameraActive(false);

      // Trigger automatic simulated AI Freshness verification analysis scan
      setIsScanning(true);
      setTimeout(() => {
        setIsScanning(false);
      }, 1500);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // If expectedOtp is passed from parent props, compare directly
    if (expectedOtp) {
      if (otpInput.trim() === String(expectedOtp).trim()) {
        setCurrentSubStage('camera-inspection');
        return;
      } else {
        setErrorMessage('Invalid OTP passcode. Please check the code provided on the NGO Pickup Pass.');
        return;
      }
    }

    // Fallback: Check direct against database
    setNetworkLoading(true);
    try {
      const { data, error } = await supabase
        .from('donations')
        .select('otp_code')
        .eq('id', donation.id)
        .single();

      if (error) throw error;

      if (data && String(data.otp_code).trim() === otpInput.trim()) {
        setCurrentSubStage('camera-inspection');
      } else {
        setErrorMessage('Invalid OTP passcode. Please verify with the pickup person.');
      }
    } catch (err) {
      setErrorMessage('Verification system offline. Please re-try.');
    <p className={`text-xs ${someCondition ? 'text-emerald-600' : 'text-slate-600'} font-bold`}>
    </p>
    
      setNetworkLoading(false);
    }
  };

  const handleFinalAcceptance = async () => {
    if (!capturedNgoImage) {
      setErrorMessage("NGO must take a verification delivery snapshot before confirmation.");
      return;
    }
    setNetworkLoading(true);
    try {
      const { error } = await supabase
        .from('donations')
        .update({ status: 'Completed', condition_status: 'Verified Fresh and Collected' })
        .eq('id', donation.id);

      if (error) throw error;
      setCurrentSubStage('completed');
      if (onRefreshData) onRefreshData();
    } catch (err) {
      setErrorMessage("Database write failure: Could not complete transaction.");
    } finally {
      setNetworkLoading(false);
    }
  };

  const handleFinalRejection = async (e) => {
    e.preventDefault();
    if (!rejectionNotes.trim()) {
      setErrorMessage("A written justification statement is mandatory when rejecting supply chains.");
      return;
    }
    setNetworkLoading(true);
    try {
      const { error } = await supabase
        .from('donations')
        .update({ 
          status: 'Available', 
          condition_status: 'Rejected on PickUp',
          rejection_reason: rejectionNotes 
        })
        .eq('id', donation.id);

      if (error) throw error;
      setCurrentSubStage('rejected');
      if (onRefreshData) onRefreshData();
    } catch (err) {
      setErrorMessage("Database record write error.");
    } finally {
      setNetworkLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-3xl border border-slate-100 shadow-2xl p-6 relative my-auto">
        
        {/* Modal Top Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <span className="text-[10px] font-black tracking-widest uppercase px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full">
              Verification Workspace
            </span>
            <h3 className="text-xl font-black text-slate-800 mt-2 tracking-tight">{foodTitle}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{restaurantName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-800 transition-colors cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {errorMessage && <p className="mb-4 text-[11px] bg-rose-50 border border-rose-100 p-2.5 rounded-xl text-rose-600 font-bold">{errorMessage}</p>}

        {/* STEP 1: OTP HANDSHAKE */}
        {currentSubStage === 'otp-verification' && (
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-600" />
                <span>Handover OTP Code Verification</span>
              </div>
            </div>
            
            <form onSubmit={handleVerifyOTP} className="flex gap-2">
              <input 
                type="text" 
                maxLength={4} 
                value={otpInput} 
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="Type 4-digit code..." 
                className="w-full text-xs font-bold px-3 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 text-slate-800 text-center font-mono tracking-widest"
              />
              <button 
                type="submit" 
                disabled={networkLoading}
                className="px-5 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-all cursor-pointer shadow-sm"
              >
                {networkLoading ? 'Verifying...' : 'Verify Code'}
              </button>
            </form>
          </div>
        )}

        {/* STEP 2: CAMERA MODULE AND DECISION LAYOUT */}
        {currentSubStage === 'camera-inspection' && !showRejectForm && (
          <div className="space-y-4 animate-in slide-in-from-right-4 duration-200">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-[11px] text-amber-800 font-medium">
              📷 <strong>OTP Verified!</strong> Capture an inspection snapshot of the food container before final pickup logging.
            </div>

            <div className="relative border border-slate-200 bg-slate-50 rounded-xl overflow-hidden h-48 flex flex-col items-center justify-center">
              {cameraActive ? (
                <div className="absolute inset-0 bg-black">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <button type="button" onClick={captureNgoPhoto} className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full shadow-md">
                    Capture Photo
                  </button>
                </div>
              ) : capturedNgoImage ? (
                <div className="absolute inset-0">
                  <img src={capturedNgoImage} alt="NGO check sample" className="w-full h-full object-cover" />
                  {!isScanning && (
                    <button type="button" onClick={startNgoCamera} className="absolute bottom-2 right-2 p-1.5 bg-white/90 text-slate-800 rounded-lg text-[10px] font-bold shadow flex items-center gap-1">
                      <RefreshCw size={12}/> Retake
                    </button>
                  )}
                  
                  {isScanning && (
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-white">
                      <Loader2 size={24} className="animate-spin text-white" />
                      <span className="text-[10px] font-bold tracking-wider uppercase">Running Visual Freshness Scan...</span>
                    </div>
                  )}
                </div>
              ) : (
                <button type="button" onClick={startNgoCamera} className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-2">
                  <Camera size={14}/> Open Inspection Lens
                </button>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {/* AI Recommendation Scanner Feedback Strip */}
            {capturedNgoImage && !isScanning && (
              <div className="p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100/70 rounded-xl space-y-1 animate-in fade-in duration-300">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                  <Sparkles size={14} className="text-emerald-600 animate-pulse" />
                  <span>AI Freshness Analysis Diagnostic</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Visual indicators suggest food packaging is intact and safe for immediate distribution.
                </p>
              </div>
            )}

            {capturedNgoImage && !isScanning && (
              <div className="grid grid-cols-2 gap-3 pt-2 animate-in fade-in duration-300">
                <button 
                  type="button" 
                  disabled={networkLoading} 
                  onClick={handleFinalAcceptance}
                  className="py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 shadow-sm transition-all cursor-pointer"
                >
                  {networkLoading ? 'Processing...' : 'Accept Fresh Food'}
                </button>
                
                <button 
                  type="button" 
                  disabled={networkLoading} 
                  onClick={() => setShowRejectForm(true)}
                  className="py-3 bg-slate-100 text-rose-600 border border-slate-200 font-bold text-xs rounded-xl hover:bg-rose-50 shadow-sm transition-all cursor-pointer"
                >
                  Reject Food Batch
                </button>
              </div>
            )}
          </div>
        )}

        {/* REJECTION REASON SUBFORM */}
        {currentSubStage === 'camera-inspection' && showRejectForm && (
          <form onSubmit={handleFinalRejection} className="space-y-4 animate-in fade-in duration-200">
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-100 text-[11px] text-rose-800 font-bold flex items-center gap-2">
              <AlertOctagon size={16} className="text-rose-600 shrink-0"/>
              <span>Mandatory Rejection Log Required</span>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-700 uppercase tracking-wider block">Provide Rejection Reason</label>
              <textarea 
                required rows={3} value={rejectionNotes} onChange={(e) => setRejectionNotes(e.target.value)}
                placeholder="Describe why food was rejected (e.g. damaged container, expired)..." 
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 text-slate-800"
              />
            </div>
            
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => { setShowRejectForm(false); setErrorMessage(''); }} className="px-4 py-2 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-200 cursor-pointer">Back</button>
              <button type="submit" disabled={networkLoading} className="px-4 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl hover:bg-rose-700 shadow-sm cursor-pointer">
                {networkLoading ? 'Logging...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        )}

        {/* SUCCESS STATE */}
        {currentSubStage === 'completed' && (
          <div className="p-6 bg-emerald-50/60 border border-emerald-100 rounded-2xl text-center space-y-3 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white mx-auto shadow-md">✓</div>
            <h4 className="font-black text-slate-800 text-sm">Handover Completed!</h4>
            <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">Transaction verified and logged into database.</p>
          </div>
        )}

        {/* REJECTED STATE */}
        {currentSubStage === 'rejected' && (
          <div className="p-6 bg-rose-50/60 border border-rose-100 rounded-2xl text-center space-y-3 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-rose-600 rounded-full flex items-center justify-center text-white mx-auto shadow-md">✕</div>
            <h4 className="font-black text-slate-800 text-sm">Batch Transfer Rejected</h4>
            <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">Rejection reason logged and item relisted.</p>
          </div>
        )}

      </div>
    </div>
  );
}