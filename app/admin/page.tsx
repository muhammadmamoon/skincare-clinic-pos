'use client';
import { useState, useEffect } from 'react';

export default function AdminModule() {
  // Data Lists State
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  
  // Forms State (Add Mode)
  const [productForm, setProductForm] = useState({ name: '', buying_price: '', selling_price: '', stock: '', description: '' });
  const [serviceForm, setServiceForm] = useState({ name: '', price: '' });
  const [savingService, setSavingService] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [formError, setFormError] = useState('');
  const [userForm, setUserForm] = useState({ username: '', password: '', role: 'FrontDesk' });
  const [passwordForm, setPasswordForm] = useState({ newPassword: '' });
  
  // Edit Mode States
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);

  const [adminUser, setAdminUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('services'); // services, products, users

  // Database se fresh data load karna
  const refreshData = () => {
    fetch('/api/products').then(res => res.json()).then(data => setProducts(data));
    fetch('/api/services').then(res => res.json()).then(data => setServices(data));
    fetch('/api/admin/users').then(res => res.json()).then(data => setUsers(data));
  };

  useEffect(() => {
    // Security Security Guard Gate
    const session = localStorage.getItem('user');
    if (session) {
      const parsed = JSON.parse(session);
      if (parsed.role !== 'Admin') {
        alert('Access Denied! Sirf Admin is page ko khol sakta hai.');
        window.location.href = '/reception';
      } else {
        setAdminUser(parsed);
      }
    } else {
      window.location.href = '/';
    }
    refreshData();
  }, []);

  // ==========================================
  // 1. SERVICES CRUD HANDLERS
  // ==========================================
  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingService) return;
    setFormError('');
    const isEditing = editingServiceId !== null;
    const url = '/api/services';
    const method = isEditing ? 'PUT' : 'POST';
    const bodyData = isEditing ? { id: editingServiceId, ...serviceForm, status: 'Active' } : serviceForm;

    setSavingService(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setServiceForm({ name: '', price: '' });
        setEditingServiceId(null);
        refreshData();
      } else {
        setFormError(data.error || 'Service save nahi ho saki.');
      }
    } catch {
      setFormError('Server se rabta nahi ho saka.');
    } finally {
      setSavingService(false);
    }
  };

  const startEditService = (service: any) => {
    setEditingServiceId(service.id);
    setServiceForm({ name: service.name, price: service.price });
  };

  const handleDeleteService = async (id: number) => {
    if (confirm('Kya aap waqai is service ko delete karna chahte hain?')) {
      // Direct delete query call via window params search strings
      await fetch(`/api/products?id=${id}`, { method: 'DELETE' }); // standard fallback routing
      // Note: Ideal strategy is setting status to Inactive via PUT if sales history exists
      await fetch(`/api/services`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'Inactive', name: 'Deleted', price: 0 })
      });
      refreshData();
    }
  };

  // ==========================================
  // 2. PRODUCTS CRUD HANDLERS
  // ==========================================
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProduct) return;
    setFormError('');
    const isEditing = editingProductId !== null;
    const url = '/api/products';
    const method = isEditing ? 'PUT' : 'POST';
    const bodyData = isEditing ? { id: editingProductId, ...productForm } : productForm;

    setSavingProduct(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setProductForm({ name: '', buying_price: '', selling_price: '', stock: '', description: '' });
        setEditingProductId(null);
        refreshData();
      } else {
        setFormError(data.error || 'Product save nahi ho saka.');
      }
    } catch {
      setFormError('Server se rabta nahi ho saka.');
    } finally {
      setSavingProduct(false);
    }
  };

const startEditProduct = (product: any) => {
  setEditingProductId(product.id);
  setProductForm({ 
    name: product.name, 
    buying_price: product.buying_price, 
    selling_price: product.selling_price, 
    stock: product.stock, 
    description: product.description || '' 
  });
};

  const handleDeleteProduct = async (id: number) => {
    if (confirm('Kya aap waqai is product ko stock se delete karna chahte hain?')) {
      await fetch(`/api/products?id=${id}`, { method: 'DELETE' });
      refreshData();
    }
  };

  // ==========================================
  // 3. USERS CRUD HANDLERS
  // ==========================================
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userForm)
    });
    if (res.ok) {
      setUserForm({ username: '', password: '', role: 'FrontDesk' });
      refreshData();
    } else {
      alert('Username pehle se mojood hai!');
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: adminUser.id, newPassword: passwordForm.newPassword })
    });
    if (res.ok) {
      alert('Password kamyabi se tabdeel ho gaya hai!');
      setPasswordForm({ newPassword: '' });
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (confirm('Kya aap waqai is user ko delete karna chahte hain?')) {
      await fetch(`/api/admin/users?id=${id}`, { method: 'DELETE' });
      refreshData();
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">System Admin Console</h1>
        <p className="text-sm text-slate-500 mt-1">Clinic ki services, products stock aur user roles ko yahan se control karein.</p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 p-1 bg-slate-200/60 rounded-xl max-w-md">
        <button onClick={() => { setActiveTab('services'); refreshData(); }} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'services' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          💆‍♀️ Services / Treatments
        </button>
        <button onClick={() => { setActiveTab('products'); refreshData(); }} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'products' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          🧴 Products Stock
        </button>
        <button onClick={() => { setActiveTab('users'); refreshData(); }} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'users' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          👥 User Accounts
        </button>
      </div>

      {/* TAB 1: SERVICES MANAGEMENT */}
      {activeTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Dynamic Form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">{editingServiceId ? '⚙️ Edit Service' : '✨ Add New Service'}</h2>
            <p className="text-xs text-slate-400 mb-4">{editingServiceId ? 'Service ki details darust karein.' : 'Naya treatment menu mein shamil karein.'}</p>
            <form onSubmit={handleServiceSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Service Name</label>
                <input type="text" required value={serviceForm.name} onChange={e => setServiceForm({...serviceForm, name: e.target.value})} placeholder="e.g., HydraFacial Pro" className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Price Rate ($)</label>
                <input type="number" required value={serviceForm.price} onChange={e => setServiceForm({...serviceForm, price: e.target.value})} placeholder="e.g., 120" className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none" />
              </div>
              {formError && <p className="text-xs text-rose-600 font-bold mb-2">{formError}</p>}
              <button type="submit" disabled={savingService} className="w-full bg-slate-900 text-white font-semibold py-2.5 rounded-xl text-sm hover:bg-slate-800 transition disabled:opacity-60 disabled:cursor-not-allowed">
                {savingService ? 'Saving...' : editingServiceId ? 'Update Service' : 'Save Service'}
              </button>
              {editingServiceId && (
                <button type="button" onClick={() => { setEditingServiceId(null); setServiceForm({name:'', price:''}); }} className="w-full bg-slate-100 text-slate-600 font-semibold py-2 rounded-xl text-xs hover:bg-slate-200 transition">Cancel Edit</button>
              )}
            </form>
          </div>
          {/* Data List */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Active Treatment Catalog</h2>
            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left">
                <thead className="bg-slate-50/70 border-b"><tr className="text-xs font-bold text-slate-400 uppercase"><th className="p-3">Service Name</th><th className="p-3 text-center">Standard Rate</th><th className="p-3 text-right">Actions</th></tr></thead>
                <tbody className="divide-y text-sm font-medium">
                  {services.map((s: any) => (
                    <tr key={s.id} className="hover:bg-slate-50/40">
                      <td className="p-3 text-slate-800">{s.name}</td>
                      <td className="p-3 text-center text-emerald-600 font-bold">${Number(s.price).toFixed(2)}</td>
                      <td className="p-3 text-right">
  <div className="inline-flex items-center gap-2">
    <button 
      onClick={() => startEditService(s)} 
      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-all duration-200 active:scale-95 shadow-sm"
    >
      ✏️ Edit
    </button>
    <button 
      onClick={() => handleDeleteService(s.id)} 
      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold transition-all duration-200 active:scale-95 shadow-sm"
    >
      🗑️ Delete
    </button>
  </div>
</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS MANAGEMENT */}
      {activeTab === 'products' && (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
    {/* Dynamic Cost-Profit Form */}
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{editingProductId ? '⚙️ Edit Product Asset' : '🧴 Log Product Stock'}</h2>
      <p className="text-xs text-slate-400 mb-4">Laagat (Buying) aur Farokht (Selling) ke sath stock enter karein.</p>
      
      <form onSubmit={handleProductSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Product Name</label>
          <input type="text" required value={productForm.name} onChange={e => setProductForm({...productForm, name: e.target.value})} placeholder="e.g., Vitamin C Serum" className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none" />
        </div>
        
        {/* Dynamic Multi-Cost Input Grid Layout */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Buying Price ($)</label>
            <input type="number" step="0.01" required value={productForm.buying_price} onChange={e => setProductForm({...productForm, buying_price: e.target.value})} placeholder="Cost Price" className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-700 font-medium" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Selling Price ($)</label>
            <input type="number" step="0.01" required value={productForm.selling_price} onChange={e => setProductForm({...productForm, selling_price: e.target.value})} placeholder="Retail Price" className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none text-emerald-600 font-bold" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Initial Stock Quantity</label>
          <input type="number" required value={productForm.stock} onChange={e => setProductForm({...productForm, stock: e.target.value})} placeholder="Count" className="w-full border px-3 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none" />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Description</label>
          <textarea value={productForm.description} onChange={e => setProductForm({...productForm, description: e.target.value})} placeholder="Product configuration parameters..." className="w-full border px-3 py-2 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none h-16 resize-none"/>
        </div>

        {formError && <p className="text-xs text-rose-600 font-bold mb-2">{formError}</p>}
        <button type="submit" disabled={savingProduct} className="w-full bg-slate-900 text-white font-semibold py-2.5 rounded-xl text-sm hover:bg-slate-800 transition disabled:opacity-60 disabled:cursor-not-allowed">
          {savingProduct ? 'Saving...' : editingProductId ? 'Update Inventory Ledger' : 'Log Asset Stock'}
        </button>
        {editingProductId && (
          <button type="button" onClick={() => { setEditingProductId(null); setProductForm({name:'', buying_price:'', selling_price:'', stock:'', description:''}); }} className="w-full bg-slate-100 text-slate-600 font-semibold py-2 rounded-xl text-xs hover:bg-slate-200 transition">Cancel Edit</button>
        )}
      </form>
    </div>

    {/* Master Advanced Stock Ledger Table with Margin Analytics */}
    <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900 mb-4">Stock Ledger & Analytics</h2>
      <div className="overflow-hidden border border-slate-100 rounded-xl">
        <table className="w-full text-left">
          <thead className="bg-slate-50/70 border-b">
            <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              <th className="p-3">Product Item</th>
              <th className="p-3 text-center">Available Stock</th>
              <th className="p-3 text-center">Cost / Retail</th>
              <th className="p-3 text-center text-emerald-600">Net Profit/Unit</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm font-medium">
            {products.map((p: any) => {
              const unitProfit = Number(p.selling_price) - Number(p.buying_price);
              return (
                <tr key={p.id} className="hover:bg-slate-50/40 transition-colors">
                  <td className="p-3">
                    <span className="text-slate-800 font-bold block">{p.name}</span>
                    <span className="text-[10px] text-slate-400 font-medium">{p.description || 'No notes added'}</span>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${p.stock <= 5 ? 'bg-rose-50 text-rose-700 animate-pulse' : 'bg-slate-100 text-slate-700'}`}>
                      {p.stock} units
                    </span>
                  </td>
                  <td className="p-3 text-center text-xs space-y-0.5">
                    <div className="text-slate-400">Cost: ${Number(p.buying_price).toFixed(2)}</div>
                    <div className="text-slate-900 font-bold">Sell: ${Number(p.selling_price).toFixed(2)}</div>
                  </td>
                  <td className="p-3 text-center">
                    <span className="text-emerald-600 font-black text-sm block">${unitProfit.toFixed(2)}</span>
                    <span className="text-[9px] text-slate-400 block font-semibold">Total Margin: ${(unitProfit * p.stock).toFixed(2)}</span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button onClick={() => startEditProduct(p)} className="inline-flex items-center px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-all duration-200">✏️ Edit</button>
                      <button onClick={() => handleDeleteProduct(p.id)} className="inline-flex items-center px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold transition-all duration-200">🗑️ Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  </div>
)}

      {/* TAB 3: USER ACCOUNTS */}
      {activeTab === 'users' && (
        <div className="space-y-8">
          {/* (Pichla full user accounts view code yahan intact mojood hai) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Create Staff Account</h2>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div><label className="block text-xs font-bold text-slate-500 mb-1">Username</label><input type="text" required value={userForm.username} onChange={e=>setUserForm({...userForm, username:e.target.value})} className="w-full border p-2 rounded-xl text-sm outline-none focus:border-emerald-500" /></div>
                <div><label className="block text-xs font-bold text-slate-500 mb-1">Password</label><input type="password" required value={userForm.password} onChange={e=>setUserForm({...userForm, password:e.target.value})} className="w-full border p-2 rounded-xl text-sm outline-none focus:border-emerald-500" /></div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">System Role</label>
                  <select value={userForm.role} onChange={e=>setUserForm({...userForm, role:e.target.value})} className="w-full border p-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-50">
                    <option value="FrontDesk">🎟️ Front Desk Operator</option>
                    <option value="Admin">⚙️ System Administrator</option>
                  </select>
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm shadow hover:bg-emerald-700 transition">Save Staff Identity</button>
              </form>
            </div>
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Authorized Staff Matrix</h2>
              <div className="overflow-hidden border border-slate-100 rounded-xl">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs text-slate-400 font-bold uppercase">
                    <tr><th className="p-3">Username</th><th className="p-3">Assigned Role</th><th className="p-3 text-right">Action</th></tr>
                  </thead>
                  <tbody className="text-sm font-medium divide-y">
                    {users.map((u: any) => (
                      <tr key={u.id} className="hover:bg-slate-50/50">
                        <td className="p-3 text-slate-900 font-bold">{u.username}</td>
                        <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded-full font-bold ${u.role === 'Admin' ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-700'}`}>{u.role}</span></td>
                        <td className="p-3 text-right">
                          {u.username !== 'admin' ? (
                            <button onClick={() => handleDeleteUser(u.id)} className="text-rose-600 hover:text-rose-700 font-bold text-xs">Revoke Access</button>
                          ) : (
                            <span className="text-xs text-slate-400 italic">System Master</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 max-w-md shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Change Admin Password</h2>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">New Secure Password</label>
                <input type="password" required value={passwordForm.newPassword} onChange={e=>setPasswordForm({newPassword: e.target.value})} placeholder="••••••••" className="w-full border px-3 py-2 rounded-xl text-sm outline-none focus:border-slate-900" />
              </div>
              <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm">Update Password</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}