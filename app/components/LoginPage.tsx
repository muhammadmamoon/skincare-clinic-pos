'use client';
import { useState } from 'react';

export default function LoginPage({ onLoginSuccess }: { onLoginSuccess: () => void }) {
  const [form, setForm] = useState({ username: '', password: '', role: 'FrontDesk' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    let data: any;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      data = await res.json();
    } catch {
      setLoading(false);
      setError('Server se jawab nahi aaya. Thori der baad dobara try karein.');
      return;
    }
    setLoading(false);
    
    if (data.success) {
      localStorage.setItem('user', JSON.stringify(data.user));
      onLoginSuccess(); // Layout ko batane ke liye ke user login ho gaya hai
    } else {
      setError(data.error);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-100 flex items-center justify-center p-4 z-[9999]">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full relative overflow-hidden">
        <div className="absolute top-0 left-0 h-1.5 w-full bg-gradient-to-r from-emerald-500 to-teal-600"></div>
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">AURA CLINIC</h1>
          <p className="text-xs text-slate-400 mt-1">Please login to unlock terminal</p>
        </div>

        {error && <div className="bg-rose-50 text-rose-600 p-2.5 rounded-xl text-xs font-bold mb-4 text-center">{error}</div>}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-wider">Role</label>
            <select className="w-full border p-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-50" value={form.role} onChange={e=>setForm({...form, role: e.target.value})}>
              <option value="FrontDesk">🎟️ Front Desk / Seller</option>
              <option value="Admin">⚙️ System Administrator</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-wider">Username</label>
            <input type="text" required className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20" value={form.username} onChange={e=>setForm({...form, username: e.target.value})} placeholder="Enter username" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-wider">Password</label>
            <input type="password" required className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20" value={form.password} onChange={e=>setForm({...form, password: e.target.value})} placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-3 rounded-xl text-sm shadow-md hover:opacity-90 transition-all">
            {loading ? 'Verifying...' : 'Unlock System'}
          </button>
        </form>
      </div>
    </div>
  );
}