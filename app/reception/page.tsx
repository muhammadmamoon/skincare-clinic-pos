'use client';
import { useState, useEffect } from 'react';
import ThermalToken from '../components/ThermalToken';

export default function ReceptionModule() {
  const [queue, setQueue] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [form, setForm] = useState({ customer_name: '', customer_phone: '' });
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]); 
  const [printData, setPrintData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchQueue = async () => {
    try {
      const res = await fetch('/api/queue');
      const data = await res.json();
      setQueue(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setQueue([]);
    }
  };

  useEffect(() => {
    fetchQueue();
    fetch('/api/services').then(res => res.json()).then(data => setServices(data));
  }, []);

  const handleServiceCheckboxChange = (id: number) => {
    if (selectedServiceIds.includes(id)) {
      setSelectedServiceIds(selectedServiceIds.filter(sId => sId !== id));
    } else {
      setSelectedServiceIds([...selectedServiceIds, id]);
    }
  };

  const executeTokenRegistry = async (triggerPrint: boolean) => {
    if (!form.customer_name || !form.customer_phone) {
      alert('Meharbani karke Customer Name aur Phone Number lazmi darj karein.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          service_ids: selectedServiceIds 
        }),
      });
      
      const newQueueEntry = await res.json();

      if (!res.ok) {
        alert(`Token save nahi ho saka: ${newQueueEntry.error}`);
        setLoading(false);
        return;
      }
      
      // =========================================================================
      // 🔥 STEP 1: GUARANTEED PRINT OBJECT (Form reset hone se pehle data lock karna)
      // =========================================================================
      const selectedNames = services
        .filter((s: any) => selectedServiceIds.includes(s.id))
        .map((s: any) => s.name)
        .join(', ');

      const guaranteedPrintData = {
        token_number: newQueueEntry.token_number || '00',
        customer_name: form.customer_name, // Direct input se utha liya
        customer_phone: form.customer_phone, // Direct input se utha liya
        pre_service_name: selectedNames || 'Walk-In / Open Counter'
      };

      // Print state ko secure data provide kar diya
      setPrintData(guaranteedPrintData);
      // =========================================================================
      
      // Step 2: Ab tasalli se inputs ko khali (reset) karein, data loss nahi hoga
      setForm({ customer_name: '', customer_phone: '' });
      setSelectedServiceIds([]);
      await fetchQueue();

      if (triggerPrint) {
        setTimeout(() => { 
          window.print(); 
        }, 700);
      } else {
        alert(`Token #${newQueueEntry.token_number} kamyabi se live queue matrix mein shamil ho gaya hai!`);
      }
    } catch (err) {
      console.error(err);
      alert('System Error! Token save nahi ho saka.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* SURGICAL CSS FOR PRINTING VISIBILITY */}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          #thermal-token-target, #thermal-token-target * { visibility: visible; }
          #thermal-token-target { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start no-print">
        
        {/* Entry Panel Form */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm sticky top-24">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">New Registration</h2>
            <p className="text-xs text-slate-500 mt-0.5">Customer token entries aur live pipeline routing.</p>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Customer Name</label>
              <input 
                type="text" required value={form.customer_name} 
                onChange={e => setForm({...form, customer_name: e.target.value})} 
                placeholder="e.g., Ayesha Khan"
                className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm font-medium" 
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Phone Number</label>
              <input 
                type="text" required value={form.customer_phone} 
                onChange={e => setForm({...form, customer_phone: e.target.value})} 
                placeholder="e.g., 03001234567"
                className="w-full border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm font-medium" 
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Select Services (Multiple)</label>
              <div className="space-y-1.5 max-h-44 overflow-y-auto border border-slate-200 p-2.5 rounded-xl bg-slate-50/50">
                {services.map((s: any) => (
                  <label key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-100 hover:border-emerald-200 cursor-pointer select-none text-xs transition-all">
                    <div className="flex items-center gap-2.5">
                      <input 
                        type="checkbox" 
                        className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer" 
                        checked={selectedServiceIds.includes(s.id)}
                        onChange={() => handleServiceCheckboxChange(s.id)}
                      />
                      <span className="font-semibold text-slate-700">{s.name}</span>
                    </div>
                    <span className="font-bold text-emerald-600">${(Number(s.selling_price) || Number(s.price) || 0).toFixed(2)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-3">
              <button 
                type="button" disabled={loading} onClick={() => executeTokenRegistry(false)}
                className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all duration-200 active:scale-95 shadow-sm"
              >
                💾 Just Add Token
              </button>
              
              <button 
                type="button" disabled={loading} onClick={() => executeTokenRegistry(true)}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black rounded-xl text-xs transition-all duration-200 active:scale-95 shadow-md flex justify-center items-center gap-1"
              >
                🎟️ Save & Print
              </button>
            </div>
          </div>
        </div>

        {/* Active Live Queue Visual Feed */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Today's Live Queue Matrix</h2>
              <p className="text-xs text-slate-500 mt-0.5">Real-time terminal workspace checks.</p>
            </div>
            <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">
              Live Active: {queue.filter((q:any)=>q.status !== 'Completed').length}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase text-[11px] font-bold tracking-wider">
                  <th className="p-4">Token</th>
                  <th className="p-4">Customer Details</th>
                  <th className="p-4">Pre-Linked Service</th>
                  <th className="p-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm font-medium">
                {queue.map((q: any) => (
                  <tr key={q.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-black text-emerald-600 text-lg">#{String(q.token_number).padStart(2, '0')}</td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{q.customer_name}</div>
                      <div className="text-xs text-slate-400 font-semibold">{q.customer_phone}</div>
                    </td>
                    <td className="p-4 text-xs font-bold text-slate-600">
                      <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg block max-w-xs truncate">
                        {q.pre_service_name || 'Walk-In / Open Counter'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tracking-wide ${q.status === 'Completed' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700 animate-pulse'}`}>
                        {q.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
      </div>
      
      {/* Token Component container div target binding hook */}
      {printData && (
        <div id="thermal-token-target">
          <ThermalToken data={printData} />
        </div>
      )}
    </div>
  );
}