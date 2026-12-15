export default function DashboardHome() {
  return (
    <div className="max-w-4xl mx-auto mt-10">
      <h1 className="text-3xl font-extrabold text-slate-800 mb-2">Clinic Operations Management</h1>
      <p className="text-slate-500 mb-8">Offline POS & Queue Router Portal Engine.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <a href="/reception" className="bg-white p-6 rounded-xl shadow hover:shadow-md transition border border-slate-200 block">
          <span className="text-2xl mb-2 block">🎟️</span>
          <h3 className="font-bold text-lg text-emerald-800">Front Desk Hub</h3>
          <p className="text-sm text-slate-500 mt-1">Issue sequential clinic tokens and client queue entries.</p>
        </a>
        <a href="/billing" className="bg-white p-6 rounded-xl shadow hover:shadow-md transition border border-slate-200 block">
          <span className="text-2xl mb-2 block">💰</span>
          <h3 className="font-bold text-lg text-emerald-800">POS Checkout</h3>
          <p className="text-sm text-slate-500 mt-1">Process service execution, product purchases, and issue receipts.</p>
        </a>
        <a href="/admin" className="bg-white p-6 rounded-xl shadow hover:shadow-md transition border border-slate-200 block">
          <span className="text-2xl mb-2 block">⚙️</span>
          <h3 className="font-bold text-lg text-emerald-800">Stock & Master Admin</h3>
          <p className="text-sm text-slate-500 mt-1">Manage active clinical services pricing and inventory counts.</p>
        </a>
      </div>
    </div>
  );
}