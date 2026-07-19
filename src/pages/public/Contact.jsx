import { useState } from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { supabase } from "../../config/supabaseClient.js";// ✅ Replace with this// Make sure this path points to your supabaseClient file

export default function Contact() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    messageContext: '',
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', text: '' });

    try {
      const { error } = await supabase
        .from('messages')
        .insert([
          {
            full_name: formData.fullName,
            email: formData.email,
            message_context: formData.messageContext,
          },
        ]);

      if (error) {
        console.error('Supabase Error Details:', error);
        throw error;
      }

      setStatus({ type: 'success', text: 'Message sent successfully!' });
      setFormData({ fullName: '', email: '', messageContext: '' });
    } catch (error) {
      console.error('Error sending message:', error);
      setStatus({ type: 'error', text: 'Failed to send message. Check console for details.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 pt-28 pb-16 px-6">
      <div className="max-w-5xl mx-auto grid md:grid-cols-12 gap-8 items-stretch">
        
        {/* Contact info details pane */}
        <div className="md:col-span-5 bg-brand-dark text-white rounded-3xl p-8 flex flex-col justify-between relative overflow-hidden shadow-xl">
          <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-brand-primary/20 rounded-full blur-2xl pointer-events-none" />
          
          <div className="space-y-4">
            <h2 className="text-2xl font-black tracking-tight">Get in Touch</h2>
            <p className="text-slate-400 text-sm font-light leading-relaxed">
              Have organizational logistics issues or want to enroll a commercial hospitality branch? Let's connect.
            </p>
          </div>

          <div className="space-y-6 my-8 text-sm font-medium">
            <div className="flex items-center gap-3">
              <Mail size={16} className="text-brand-primary" />
              <span>operations@foodbridge.org</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone size={16} className="text-brand-primary" />
              <span>+1 (555) 234-9876</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin size={16} className="text-brand-primary" />
              <span className="text-slate-300">Downtown Innovation Hub, Ste 402</span>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Available Mon - Fri, 8:00 AM - 6:00 PM network operational hours.
          </div>
        </div>

        {/* Action input contact box sheet */}
        <div className="md:col-span-7 bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6">
          <h3 className="text-xl font-bold text-brand-dark">Send a Message</h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Full Name</label>
                <input 
                  type="text" 
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  placeholder="John Doe" 
                  className="w-full text-sm px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark" 
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Email Address</label>
                <input 
                  type="email" 
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="john@company.com" 
                  className="w-full text-sm px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark" 
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Message Context</label>
              <textarea 
                rows={4} 
                name="messageContext"
                value={formData.messageContext}
                onChange={handleChange}
                required
                placeholder="Describe your request..." 
                className="w-full text-sm px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark resize-none"
              ></textarea>
            </div>

            {status.text && (
              <div className={`p-3 rounded-xl text-xs font-semibold ${status.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-rose-50 text-rose-600 border border-rose-200'}`}>
                {status.text}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3 bg-brand-primary text-white font-bold text-sm rounded-xl hover:bg-pink-600 shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span>{loading ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}