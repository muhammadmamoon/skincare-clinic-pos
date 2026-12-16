'use client';
import { useState, useEffect } from 'react';
import ThermalInvoice from '../components/ThermalInvoice';

export default function CheckoutModule() {
  const [tokens, setTokens] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  const [selectedToken, setSelectedToken] = useState<any>(null);
  const [selectedServices, setSelectedServices] = useState<any[]>([]);
  const [cartProducts, setCartProducts] = useState<any[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [discount, setDiscount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // API load karne ka fresh function
  const refreshBillingData = () => {
    fetch('/api/queue').then(res => res.json()).then(data => {
      setTokens(Array.isArray(data) ? data.filter((t: any) => t.status !== 'Completed') : []);
    });
    fetch('/api/products').then(res => res.json()).then(data => setProducts(data));
    fetch('/api/services').then(res => res.json()).then(data => setServices(data));
  };

  useEffect(() => {
    refreshBillingData();
  }, []);

  const handleTokenSelection = (tokenIdStr: string) => {
    if (!tokenIdStr) {
      setSelectedToken(null);
      setSelectedServices([]);
      return;
    }
    
    const token: any = tokens.find((t: any) => String(t.id) === String(tokenIdStr));
    setSelectedToken(token);

    if (token && (token.pre_service_ids || token.service_ids)) {
      const rawIds = token.pre_service_ids || token.service_ids;
      const preLinkedIds = String(rawIds).split(',').map((id: string) => String(id).trim());
      const matchedServices = services.filter((s: any) => preLinkedIds.includes(String(s.id)));
      setSelectedServices(matchedServices);
    } else {
      setSelectedServices([]);
    }
  };

  const handleAddProduct = (prodId: string) => {
    if (!prodId) return;
    const matched: any = products.find((p: any) => p.id === parseInt(prodId));
    if (!matched) return;

    const existingItem = cartProducts.find(item => item.id === matched.id);
    if (existingItem) {
      if (existingItem.quantity >= matched.stock) {
        alert(`Stock limit reached! Available: ${matched.stock}`);
        return;
      }
      setCartProducts(cartProducts.map(item => item.id === matched.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCartProducts([...cartProducts, { ...matched, quantity: 1 }]);
    }
  };

  const handleQuantityChange = (id: number, delta: number) => {
    const originalProduct: any = products.find((p: any) => p.id === id);
    setCartProducts(cartProducts.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        if (newQty <= 0) return null;
        if (newQty > originalProduct.stock) {
          alert(`Maximum operational stock limit is ${originalProduct.stock} units.`);
          return item;
        }
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(Boolean) as any[]);
  };

  const handleToggleService = (svc: any) => {
    if (selectedServices.find(s => String(s.id) === String(svc.id))) {
      setSelectedServices(selectedServices.filter(s => String(s.id) !== String(svc.id)));
    } else {
      setSelectedServices([...selectedServices, svc]);
    }
  };

  // Safe variables calculations
  const servicesTotal = selectedServices.reduce((acc, s) => acc + (Number(s.selling_price) || Number(s.price) || 0), 0);
  const productsTotal = cartProducts.reduce((acc, p) => acc + ((Number(p.selling_price) || Number(p.price) || 0) * p.quantity), 0);
  const subtotal = servicesTotal + productsTotal;
  const finalTotal = Math.max(0, subtotal - discount);

  const executeCheckout = async (triggerPrint: boolean) => {
    if (!selectedToken) return alert('Meharbani karke pehle customer ka Active Token select karein.');
    if (finalTotal <= 0 && subtotal > 0) return alert('Applied discount cannot drop grand total balance below zero values.');

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queue_id: selectedToken.id,
          products: cartProducts,
          services: selectedServices,
          payment_method: paymentMethod,
          discount: discount
        })
      });

      if (res.ok) {
        if (triggerPrint) {
          // 🔥 STEP 1: Pehle print dialog active karein bina hard reload ke
          setTimeout(() => { 
            window.print(); 
            
            // 🔥 STEP 2: SOFT RESET (Print hone ke baad states khali karein taake data crash na ho)
            setSelectedToken(null);
            setSelectedServices([]);
            setCartProducts([]);
            setDiscount(0);
            setIsSubmitting(false);
            refreshBillingData(); // Dropdown refresh ho jayega bina page totey
          }, 700);
        } else {
          alert('Invoice successfully saved without print layout logs!');
          setSelectedToken(null);
          setSelectedServices([]);
          setCartProducts([]);
          setDiscount(0);
          setIsSubmitting(false);
          refreshBillingData();
        }
      } else {
        const errorData = await res.json();
        alert(`Checkout failed: ${errorData.error || errorData.details}`);
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error(err);
      alert('System Error! Checkout process complete nahi ho saka.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 🔥 STEP 3: SURGICAL CSS FOR INVOICE PRINTING TARGET */}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          #thermal-invoice-target, #thermal-invoice-target * { visibility: visible; }
          #thermal-invoice-target { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
      
      {/* Main content wrapped safely under no-print */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 no-print">
        
        {/* Box A: Client & Service Assignment Stack */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 xl:col-span-1">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><span>1.</span> Patient Mapping</h2>
            <p className="text-xs text-slate-400 mt-0.5">Active registration check-in selector link.</p>
          </div>
          <select 
            className="w-full border border-slate-200 px-3 py-2.5 rounded-xl font-semibold text-sm text-slate-700 bg-slate-50 outline-none focus:border-emerald-500 cursor-pointer"
            value={selectedToken?.id || ""}
            onChange={e => handleTokenSelection(e.target.value)}
          >
            <option value="">-- Dropdown Active Queue Slots --</option>
            {tokens.map((t: any) => (
              <option key={t.id} value={t.id}>Token #{t.token_number} - {t.customer_name}</option>
            ))}
          </select>

          <div className="pt-2 border-t border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><span>2.</span> Clinical Operations</h2>
            <p className="text-xs text-slate-400 mt-0.5">Applied surgical/skincare treatments list.</p>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto border border-slate-100 p-2 rounded-xl bg-slate-50/50">
            {services.map((s: any) => (
              <label key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-100 hover:border-emerald-200 cursor-pointer select-none text-xs transition-all">
                <div className="flex items-center gap-2.5">
                  <input 
                    type="checkbox" 
                    className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer h-4 w-4" 
                    checked={selectedServices.some(selected => String(selected.id) === String(s.id))}
                    onChange={() => handleToggleService(s)} 
                  />
                  <span className="font-semibold text-slate-700">{s.name}</span>
                </div>
                <span className="font-bold text-emerald-600">
                  ${(Number(s.selling_price) || Number(s.price) || 0).toFixed(2)}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Box B: Wide Multi-Item Cart Rows */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 xl:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><span>3.</span> Pharmacy Counter</h2>
              <p className="text-xs text-slate-400 mt-0.5">Log retail cosmetics and home care items.</p>
            </div>
            <select 
              className="border border-slate-200 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-50 outline-none focus:border-emerald-500 sm:w-64 cursor-pointer"
              onChange={e => { handleAddProduct(e.target.value); e.target.value = ""; }}
            >
              <option value="">-- Pick Skin Product to Cart --</option>
              {products.filter((p: any) => p.stock > 0).map((p: any) => (
                <option key={p.id} value={p.id}>{p.name} (${(Number(p.selling_price) || Number(p.price) || 0).toFixed(2)})</option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto bg-slate-50/50 rounded-xl border border-slate-100 p-3">
            {cartProducts.length === 0 ? (
              <div className="text-center py-16 text-xs font-medium text-slate-400 italic">Cart khali hai. Dropdown se skin care items select karein.</div>
            ) : (
              cartProducts.map((cp, i) => {
                const currentPrice = (Number(cp.selling_price) || Number(cp.price) || 0);
                return (
                  <div key={i} className="py-2.5 flex justify-between items-center text-xs first:pt-0 last:pb-0">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-800 text-sm tracking-tight">{cp.name}</span>
                      <span className="text-slate-400 font-semibold text-[10px] block">Price: ${currentPrice.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex items-center border border-slate-200 rounded-xl bg-white overflow-hidden shadow-sm">
                        <button type="button" onClick={() => handleQuantityChange(cp.id, -1)} className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 font-black border-r border-slate-200/80">-</button>
                        <span className="px-3 font-bold text-slate-800 text-xs min-w-[20px] text-center">{cp.quantity}</span>
                        <button type="button" onClick={() => handleQuantityChange(cp.id, 1)} className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 font-black border-l border-slate-200/80">+</button>
                      </div>
                      <span className="font-extrabold text-slate-700 text-right min-w-[60px] text-sm">${(currentPrice * cp.quantity).toFixed(2)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* ROW 2: Wide Master Ledger Summary Block Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-lg relative overflow-hidden grid grid-cols-1 lg:grid-cols-3 gap-6 items-center no-print">
        <div className="absolute left-0 top-0 h-full w-1.5 bg-gradient-to-b from-emerald-500 to-teal-600"></div>
        
        {/* Payment Parameters */}
        <div className="space-y-3 lg:border-r lg:border-slate-100 lg:pr-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Payment Routing</h3>
            <p className="text-[11px] text-slate-400">Select transactional processing source channel.</p>
          </div>
          <select 
            className="w-full border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white outline-none"
            value={paymentMethod} 
            onChange={e => setPaymentMethod(e.target.value)}
          >
            <option value="Cash">💵 Cash Drawer Account</option>
            <option value="Card">💳 Digital Swipe Terminal</option>
            <option value="Digital Wallet">📱 Mobile Wallet App Transfer</option>
          </select>
        </div>

        {/* Discount & Pricing Computations */}
        <div className="grid grid-cols-2 gap-4 items-center lg:border-r lg:border-slate-100 lg:pr-6">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide">Discount Amt ($)</label>
            <input 
              type="number" min="0" value={discount || ''} 
              onChange={e => setDiscount(Math.max(0, Number(e.target.value)))}
              placeholder="0.00" 
              className="w-full border border-slate-200 px-3 py-2 rounded-xl text-sm font-bold text-rose-600 focus:ring-2 focus:ring-rose-500/10 outline-none"
            />
          </div>
          <div className="text-right space-y-0.5">
            <span className="text-xs font-semibold text-slate-400 block">Subtotal: ${subtotal.toFixed(2)}</span>
            <span className="text-[10px] font-bold text-rose-500 block">- Discount: ${discount.toFixed(2)}</span>
            <span className="text-xl font-black text-emerald-600 block tracking-tight">Net Total: ${finalTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Action Triggers Array */}
        <div className="flex flex-col sm:flex-row gap-3 w-full justify-end">
          <button 
            type="button" onClick={() => executeCheckout(false)} 
            disabled={isSubmitting || !selectedToken}
            className="flex-1 lg:flex-none px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all disabled:opacity-40"
          >
            💾 Just Add Invoice
          </button>
          
          <button 
            type="button" onClick={() => executeCheckout(true)} 
            disabled={isSubmitting || !selectedToken}
            className="flex-1 lg:flex-none px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black rounded-xl text-xs shadow-md shadow-emerald-100 hover:shadow-xl transition-all disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
          >
            🖨️ Save & Print Invoice
          </button>
        </div>

      </div>

      {/* 🔥 STEP 4: INVOICE PRINT ELEMENT OUTSIDE NO-PRINT WRAPPER */}
      {selectedToken && (
        <div id="thermal-invoice-target">
          <ThermalInvoice activeToken={selectedToken} products={cartProducts} services={selectedServices} totalBill={finalTotal} />
        </div>
      )}
    </div>
  );
}