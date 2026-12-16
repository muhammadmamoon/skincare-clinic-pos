'use client';
import { useState, useEffect } from 'react';

export default function ReportsHubModule() {
  const [reportType, setReportType] = useState('sales');
  // Dates client par set hote hain (current month ka pehla din se aaj tak), taake default range hamesha current rahe
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const datesReady = startDate !== '' && endDate !== '';
  const [threshold, setThreshold] = useState(5);
  const [reportData, setReportData] = useState<any[]>([]); // TypeScript Array safe template
  const [loading, setLoading] = useState(false);

  const compileReportData = async () => {
    setLoading(true);
    try {
      const queryUrl = `/api/reports?type=${reportType}&startDate=${startDate}&endDate=${endDate}&threshold=${threshold}`;
      const res = await fetch(queryUrl);
      const data = await res.json();
      setReportData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const now = new Date();
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setStartDate(fmt(new Date(now.getFullYear(), now.getMonth(), 1)));
    setEndDate(fmt(now));
  }, []);

  useEffect(() => {
    if (datesReady) compileReportData();
  }, [reportType, threshold, datesReady]);

  // Dynamic Column Total Calculator
  const sumField = (key: string) => reportData.reduce((acc, row) => acc + (Number(row[key]) || 0), 0);

  const triggerPDFPrint = () => {
    window.print(); // Direct automated print command call
  };

  return (
    <div className="space-y-6">
      
      {/* 🔥 STEP 1: BULLETPROOF SURGICAL CSS FOR PDF EXPORT */}
      <style jsx global>{`
        @media print {
          /* Poore dashboard page ki visibility band karein */
          body * { visibility: hidden; }
          /* Sirf report print sheet container ko target karke visible karein */
          #report-print-target, #report-print-target * { visibility: visible; }
          #report-print-target { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100% !important; 
            background: #fff !important; 
            color: #000 !important;
          }
          /* Controls elements print mein bilkul hide rahein */
          .no-print-element { display: none !important; }
          table { width: 100% !important; border-collapse: collapse !important; }
          th, td { border: 1px solid #cbd5e1 !important; padding: 6px !important; }
        }
      `}</style>

      {/* Control parameters row */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6 no-print">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Business Intelligence Hub</h1>
          <p className="text-xs text-slate-400 mt-0.5">Clinic performance metrics, financial balance audit indices, and profits tracker.</p>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full xl:w-auto items-end">
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Report Matrix</label>
            <select value={reportType} onChange={e => { setReportType(e.target.value); setReportData([]); }} className="w-full border border-slate-200 p-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 outline-none focus:border-emerald-500 cursor-pointer">
              <option value="sales">📊 Sales Ledger Sheet</option>
              <option value="summary">📈 Consolidated Profit & Loss</option>
              <option value="stock">⚠️ Stock Level Analytics</option>
              <option value="activity">📦 Product Volume Velocity</option>
              <option value="customers">👥 Customer CRM Directory</option>
              <option value="expenses">📉 Cash Outflow Expenses</option>
              <option value="salaries">💵 Payroll Disbursal Logs</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Start Date</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full border border-slate-200 p-2 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer" />
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">End Date</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full border border-slate-200 p-2 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer" />
          </div>

          <button onClick={compileReportData} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-4 rounded-xl text-xs transition shadow-sm h-[34px]">
            🔄 Run Audit
          </button>
        </div>
      </div>

      {/* 🔥 STEP 2: ASSIGNED UNIQUE BINDING ID HOOK TARGET */}
      <div id="report-print-target" className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-6">
        
        {/* Print Only Header Banner */}
        <div className="hidden print:block border-b-2 border-slate-900 pb-3 text-center">
          <h1 className="text-2xl font-black tracking-wider text-slate-900">AURA SKIN CARE CLINIC</h1>
          <p className="text-xs uppercase font-bold text-slate-500 mt-0.5">Official Audit Report Sheet Statement</p>
          <p className="text-[10px] text-slate-400 mt-1">Scope Interval: {startDate} to {endDate} | Generated: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="flex justify-between items-center no-print-element">
          <h2 className="text-base font-bold text-slate-900 uppercase tracking-wider">
            {reportType === 'summary' ? 'Financial Profit & Loss Statement Matrix' : 'Audit Logs Sheet List'}
          </h2>
          <button onClick={triggerPDFPrint} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2 rounded-xl shadow transition-all flex items-center gap-1.5">
            📥 Export PDF Report
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20 text-xs font-bold text-slate-400 tracking-widest uppercase animate-pulse">Compiling operational logs matrix arrays...</div>
        ) : reportData.length === 0 ? (
          <div className="text-center py-20 text-xs font-medium text-slate-400 italic">Is interval range criteria ke andar koi data record nahi mila.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  {reportType === 'sales' && (<><th className="p-3">Invoice ID</th><th className="p-3">Customer Reference</th><th className="p-3">Method</th><th className="p-3 text-right">Net Bill Outflow</th></>)}
                  {reportType === 'stock' && (<><th className="p-3">Product Name Variant</th><th className="p-3 text-center">Current Stock Status</th><th className="p-3 text-center">Buying Cost</th><th className="p-3 text-center">Selling Retail</th><th className="p-3 text-right">Total Expected Profit</th></>)}
                  {reportType === 'activity' && (<><th className="p-3">Item Variant Title</th><th className="p-3 text-center">Total Quantities Sold</th><th className="p-3 text-right">Gross Income Yield</th></>)}
                  {reportType === 'customers' && (<><th className="p-3">Customer Directory CRM</th><th className="p-3">Contact String</th><th className="p-3 text-center">Visit Metrics</th><th className="p-3 text-right">Last Visit Date</th></>)}
                  {reportType === 'expenses' && (<><th className="p-3">Voucher Details</th><th className="p-3 text-center">Category Group</th><th className="p-3 text-right">Expense Paid</th></>)}
                  {reportType === 'salaries' && (<><th className="p-3">Employee Worker Title</th><th className="p-3 text-center">Target Disbursal Month</th><th className="p-3 text-right">Salary Released</th></>)}
                  
                  {reportType === 'summary' && (
                    <>
                      <th className="p-3 text-center text-rose-700 bg-rose-50/40">Product Purchase (Cost)</th>
                      <th className="p-3 text-center text-emerald-700 bg-emerald-50/40">Product Sell</th>
                      <th className="p-3 text-center text-emerald-700 bg-emerald-50/40">Service Sell</th>
                      <th className="p-3 text-center text-amber-700 bg-amber-50/40">Discount Given</th>
                      <th className="p-3 text-center text-rose-700 bg-rose-50/40">Clinic Expenses</th>
                      <th className="p-3 text-center text-rose-700 bg-rose-50/40">Staff Salaries</th>
                      <th className="p-3 text-right text-slate-900 bg-slate-100 font-black">Net Profit Result</th>
                    </>
                  )}
                </tr>
              </thead>
              
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {reportData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/30 transition-colors">
                    {reportType === 'sales' && (
                      <>
                        <td className="p-3 font-mono text-slate-400">#INV-{row.id}</td>
                        <td className="p-3"><div className="font-bold text-slate-900">{row.customer_name || 'Walk-In'}</div><div className="text-[10px] text-slate-400">{row.customer_phone}</div></td>
                        <td className="p-3"><span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold">{row.payment_method}</span></td>
                        <td className="p-3 text-right font-bold text-emerald-600">${Number(row.total_bill).toFixed(2)}</td>
                      </>
                    )}
                    {reportType === 'stock' && (
                      <>
                        <td className="p-3 font-bold text-slate-900">{row.name}</td>
                        <td className="p-3 text-center"><span className="bg-slate-100 font-bold px-2.5 py-0.5 rounded-full">{row.stock} units</span></td>
                        <td className="p-3 text-center text-slate-400">${Number(row.buying_price).toFixed(2)}</td>
                        <td className="p-3 text-center text-slate-900 font-bold">${Number(row.selling_price).toFixed(2)}</td>
                        <td className="p-3 text-right font-black text-emerald-600">${Number(row.total_expected_margin).toFixed(2)}</td>
                      </>
                    )}
                    {reportType === 'activity' && (
                      <>
                        <td className="p-3 font-bold text-slate-900">{row.name}</td>
                        <td className="p-3 text-center font-mono font-bold">{row.total_units_sold} items</td>
                        <td className="p-3 text-right font-bold text-emerald-600">${Number(row.total_revenue_generated).toFixed(2)}</td>
                      </>
                    )}
                    {reportType === 'customers' && (
                      <>
                        <td className="p-3 font-bold text-slate-900">{row.customer_name}</td>
                        <td className="p-3 font-mono text-slate-400">{row.customer_phone}</td>
                        <td className="p-3 text-center font-bold">{row.total_visits} entries</td>
                        <td className="p-3 text-right text-slate-400">{new Date(row.last_visit_date).toLocaleDateString()}</td>
                      </>
                    )}
                    {reportType === 'expenses' && (
                      <>
                        <td className="p-3"><div className="font-bold text-slate-900">{row.title}</div><div className="text-[9px] text-slate-400">{new Date(row.date).toLocaleDateString()}</div></td>
                        <td className="p-3 text-center"><span className="bg-slate-100 px-2 py-0.5 rounded-full text-[10px] font-bold">{row.category}</span></td>
                        <td className="p-3 text-right font-bold text-rose-600">${Number(row.amount).toFixed(2)}</td>
                      </>
                    )}
                    {reportType === 'salaries' && (
                      <>
                        <td className="p-3"><div className="font-bold text-slate-900">{row.staff_name}</div><div className="text-[10px] text-slate-400">{row.designation}</div></td>
                        <td className="p-3 text-center text-slate-500 font-bold">{row.salary_month}</td>
                        <td className="p-3 text-right font-black text-emerald-600">${Number(row.amount_paid).toFixed(2)}</td>
                      </>
                    )}
                    {reportType === 'summary' && (
                      <>
                        <td className="p-3 text-center font-bold text-rose-600 bg-rose-50/10">${Number(row.purchase).toFixed(2)}</td>
                        <td className="p-3 text-center font-bold text-emerald-600 bg-emerald-50/10">${Number(row.product_sell).toFixed(2)}</td>
                        <td className="p-3 text-center font-bold text-emerald-600 bg-emerald-50/10">${Number(row.service_sell).toFixed(2)}</td>
                        <td className="p-3 text-center font-bold text-amber-600 bg-amber-50/10">${Number(row.discount).toFixed(2)}</td>
                        <td className="p-3 text-center font-bold text-rose-600 bg-rose-50/10">${Number(row.expenses).toFixed(2)}</td>
                        <td className="p-3 text-center font-bold text-rose-600 bg-rose-50/10">${Number(row.salaries).toFixed(2)}</td>
                        <td className={`p-3 text-right font-black text-sm ${row.net_profit >= 0 ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'}`}>
                          ${Number(row.net_profit).toFixed(2)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>

              <tfoot className="bg-slate-900 text-white font-black border-t-2 border-slate-900 text-xs shadow-sm">
                <tr>
                  {reportType === 'sales' && (<><td colSpan={3} className="p-3 text-right uppercase tracking-wider">Total Sales Ledger Billing:</td><td className="p-3 text-right text-emerald-400 font-black text-sm">${sumField('total_bill').toFixed(2)}</td></>)}
                  {reportType === 'stock' && (<><td className="p-3 uppercase">Total Combined Valuation:</td><td className="p-3 text-center font-mono">${sumField('stock')} units</td><td colSpan={2}></td><td className="p-3 text-right text-emerald-400 font-black text-sm">${sumField('total_expected_margin').toFixed(2)}</td></>)}
                  {reportType === 'activity' && (<><td className="p-3 uppercase">Total Consolidated Volume sold:</td><td className="p-3 text-center font-mono">${sumField('total_units_sold')} items</td><td className="p-3 text-right text-emerald-400 font-black text-sm">${sumField('total_revenue_generated').toFixed(2)}</td></>)}
                  {reportType === 'customers' && (<><td colSpan={2} className="p-3 uppercase">Total Accumulated Customer Traffic database:</td><td className="p-3 text-center text-sm text-emerald-400 font-black">${sumField('total_visits')} visits</td><td></td></>)}
                  {reportType === 'expenses' && (<><td colSpan={2} className="p-3 text-right uppercase">Total Accumulated Expenses Outflow:</td><td className="p-3 text-right text-rose-400 font-black text-sm">${sumField('amount').toFixed(2)}</td></>)}
                  {reportType === 'salaries' && (<><td colSpan={2} className="p-3 text-right uppercase">Total Accumulated Salaries Paid:</td><td className="p-3 text-right text-emerald-400 font-black text-sm">${sumField('amount_paid').toFixed(2)}</td></>)}
                  
                  {reportType === 'summary' && (
                    <>
                      <td className="p-3 text-center text-rose-300 font-black">${sumField('purchase').toFixed(2)}</td>
                      <td className="p-3 text-center text-emerald-400 font-black">${sumField('product_sell').toFixed(2)}</td>
                      <td className="p-3 text-center text-emerald-400 font-black">${sumField('service_sell').toFixed(2)}</td>
                      <td className="p-3 text-center text-amber-300 font-black">${sumField('discount').toFixed(2)}</td>
                      <td className="p-3 text-center text-rose-300 font-black">${sumField('expenses').toFixed(2)}</td>
                      <td className="p-3 text-center text-rose-300 font-black">${sumField('salaries').toFixed(2)}</td>
                      <td className={`p-3 text-right font-black text-sm ${sumField('net_profit') >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        ${sumField('net_profit').toFixed(2)}
                      </td>
                    </>
                  )}
                </tr>
              </tfoot>

            </table>
          </div>
        )}
      </div>

    </div>
  );
}