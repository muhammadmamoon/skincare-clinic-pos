'use client';

interface InvoiceProps {
  activeToken: any;
  products: any[];
  services: any[];
  totalBill: number;
}

export default function ThermalInvoice({ activeToken, products, services, totalBill }: InvoiceProps) {
  return (
    /* 🔥 FIXED: 'hidden' ko 'print:block' se badla aur 58mm thermal rolls ke liye width lock ki */
    <div className="hidden print:block bg-white p-4 text-black text-xs font-mono w-[58mm] mx-auto">
      <h2 className="text-center text-sm font-black uppercase tracking-tight">DERMA CLINIC & SPA</h2>
      <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tax Invoice / Receipt</p>
      
      <div className="border-b border-dashed border-black my-2"></div>
      
      {/* Patient Ledger Header Meta */}
      <div className="space-y-0.5 text-[11px] font-medium">
        <p><span className="font-bold">Token Ref:</span> #{activeToken?.token_number ? String(activeToken.token_number).padStart(2, '0') : 'N/A'}</p>
        <p><span className="font-bold">Customer:</span> {activeToken?.customer_name || 'Walk-In Client'}</p>
        <p><span className="font-bold">Date:</span> {new Date().toLocaleDateString()}</p>
      </div>
      
      <div className="border-b border-dashed border-black my-2"></div>
      
      {/* Items Calculation Matrix Table */}
      <table className="w-full text-left text-[11px] border-collapse">
        <thead>
          <tr className="border-b border-black text-[10px] uppercase font-bold">
            <th className="pb-1">Item</th>
            <th className="text-right pb-1">Qty</th>
            <th className="text-right pb-1">Price</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          
          {/* A. Services Mapping List with Strict Fallbacks */}
          {services.map((s, idx) => {
            const svcPrice = (Number(s.selling_price) || Number(s.price) || 0);
            return (
              <tr key={`s-${idx}`}>
                <td className="py-1 max-w-[110px] truncate">{s.name} (Svc)</td>
                <td className="text-right py-1">1</td>
                <td className="text-right py-1">${svcPrice.toFixed(2)}</td>
              </tr>
            );
          })}
          
          {/* B. Products Mapping List with Strict Fallbacks */}
          {products.map((p, idx) => {
            const prodPrice = (Number(p.selling_price) || Number(p.price) || 0);
            return (
              <tr key={`p-${idx}`}>
                <td className="py-1 max-w-[110px] truncate">{p.name}</td>
                <td className="text-right py-1">{p.quantity}</td>
                <td className="text-right py-1">${(prodPrice * p.quantity).toFixed(2)}</td>
              </tr>
            );
          })}
          
        </tbody>
      </table>
      
      <div className="border-b border-dashed border-black my-2"></div>
      
      {/* Grand Total Final Display Box */}
      <div className="flex justify-between font-black text-sm tracking-tight">
        <span>TOTAL DUE:</span>
        <span>${Number(totalBill || 0).toFixed(2)}</span>
      </div>
      
      <div className="border-b border-dashed border-black my-2"></div>
      <p className="text-center text-[9px] mt-3 font-bold italic tracking-wide">Thank you for visiting!</p>
    </div>
  );
}