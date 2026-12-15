'use client';

interface TokenProps {
  data: { 
    token_number: number; 
    customer_name: string; 
    customer_phone: string; 
    created_at?: string; 
    pre_service_name?: string; // Target dynamic parameter hook
  };
}

export default function ThermalToken({ data }: TokenProps) {
  return (
    <div className="hidden print:block bg-white p-4 text-center text-black w-[58mm] mx-auto font-sans">
      <h2 className="text-sm font-black uppercase tracking-wider">AURA SKIN CLINIC</h2>
      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">Queue Token Slip</p>
      
      <div className="border-b border-dashed border-black my-2"></div>
      
      {/* Big Token Row */}
      <h1 className="text-5xl font-black my-2 tracking-tighter">
        #{String(data.token_number).padStart(2, '0')}
      </h1>
      
      <div className="border-b border-dashed border-black my-2"></div>
      
      {/* Patient & Linked Treatments Row Panel */}
      <div className="text-left text-[11px] space-y-1.5 font-medium">
        <p><span className="font-bold">Client:</span> {data.customer_name}</p>
        {/* <p><span className="font-bold">Phone:</span> {data.customer_phone}</p> */}
        
        {/* 🔥 SELECTED SERVICES DISPLAY ENGINE */}
        <div className="pt-1 mt-1 border-t border-slate-100">
          <span className="font-bold block text-[10px] text-slate-500 uppercase">Selected Treatments:</span>
          <p className="leading-tight text-slate-900 font-bold mt-0.5 text-xs">
            {data.pre_service_name || 'Walk-In / Open Counter'}
          </p>
        </div>
      </div>
      
      <div className="border-b border-dashed border-black my-3"></div>
      
      {/* Print Footer Matrix */}
      <p className="text-[9px] text-slate-600">{new Date().toLocaleString()}</p>
      <p className="text-[9px] mt-1 tracking-tight font-bold italic">Please wait for your turn.</p>
    </div>
  );
}