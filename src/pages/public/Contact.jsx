import { Mail, Phone, MapPin, Send } from 'lucide-react';

export default function Contact() {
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
          
          <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Full Name</label>
                <input type="text" placeholder="John Doe" className="w-full text-sm px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Email Address</label>
                <input type="email" placeholder="john@company.com" className="w-full text-sm px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Message Context</label>
              <textarea rows={4} placeholder="Describe your request..." className="w-full text-sm px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark resize-none"></textarea>
            </div>

            <button type="submit" className="w-full py-3 bg-brand-primary text-white font-bold text-sm rounded-xl hover:bg-pink-600 shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer">
              <Send size={14} />
              <span>Send Message</span>
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}