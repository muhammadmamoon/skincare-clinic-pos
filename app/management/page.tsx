'use client';
import { useState, useEffect } from 'react';

export default function ManagementModule() {
  const [activeTab, setActiveTab] = useState('attendance'); // attendance, salaries, expenses
  
  // Data States
 const [staffList, setStaffList] = useState<any[]>([]);
const [todayAttendance, setTodayAttendance] = useState<any[]>([]);
const [expenseList, setExpenseList] = useState<any[]>([]);
const [salaryList, setSalaryList] = useState<any[]>([]);

  // Form States
  const [staffForm, setStaffForm] = useState({ name: '', designation: '', phone: '', base_salary: '' });
  const [expenseForm, setExpenseForm] = useState({ title: '', category: 'Utilities', amount: '' });
  const [salaryForm, setSalaryForm] = useState({ staff_id: '', amount: '', salary_month: 'June 2026' });
  const [attendanceSheet, setAttendanceSheet] = useState<{ [key: number]: string }>({});

  const reloadAllData = () => {
    fetch('/api/management/staff').then(res => res.json()).then(data => {
      setStaffList(data);
      // Attendance sheet state initialize karein
      const sheet: any = {};
      data.forEach((s: any) => { sheet[s.id] = 'Present'; });
      setAttendanceSheet(sheet);
    });
    
    fetch('/api/management/attendance').then(res => res.json()).then(data => setTodayAttendance(data));
    fetch('/api/management/expenses').then(res => res.json()).then(data => {
      setExpenseList(data.expenses);
      setSalaryList(data.salaries);
    });
  };

  useEffect(() => { reloadAllData(); }, []);

  // Handlers
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/management/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(staffForm) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) { alert(data.error || 'Staff save nahi hua.'); return; }
    setStaffForm({ name: '', designation: '', phone: '', base_salary: '' });
    reloadAllData();
  };

  const handleSaveAttendance = async () => {
    const records = Object.keys(attendanceSheet).map(id => ({
      staff_id: parseInt(id),
      status: attendanceSheet[parseInt(id)]
    }));
    const res = await fetch('/api/management/attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ records }) });
    if(res.ok) { alert('Aaj ki attendance kamyabi se lock ho gayi!'); reloadAllData(); }
  };

  const handleLogExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/management/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'expense', ...expenseForm }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) { alert(data.error || 'Expense save nahi hua.'); return; }
    setExpenseForm({ title: '', category: 'Utilities', amount: '' });
    reloadAllData();
  };

  const handlePaySalary = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/management/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'salary', ...salaryForm }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) { alert(data.error || 'Salary save nahi hui.'); return; }
    setSalaryForm({ staff_id: '', amount: '', salary_month: 'June 2026' });
    reloadAllData();
  };

  return (
    <div className="space-y-8">
      {/* Upper Module Banner */}
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Staff & Expense Management</h1>
        <p className="text-sm text-slate-500 mt-1">Clinic ki internal administration, haazri, aur monthly cash expenses yahan se record karein.</p>
      </div>

      {/* Row Tab Selection Navigation */}
      <div className="flex gap-2 p-1 bg-slate-200/60 rounded-xl max-w-lg">
        <button onClick={() => setActiveTab('attendance')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'attendance' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>📋 Attendance</button>
        <button onClick={() => setActiveTab('salaries')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'salaries' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>💰 Staff Salaries</button>
        <button onClick={() => setActiveTab('expenses')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'expenses' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>📉 Clinic Expenses</button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ATTENDANCE BLOCK */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Add Staff form block */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Add New Staff Member</h2>
            <form onSubmit={handleAddStaff} className="space-y-4 mt-4">
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Full Name</label><input type="text" required value={staffForm.name} onChange={e=>setStaffForm({...staffForm, name: e.target.value})} placeholder="e.g., Dr. Sara" className="w-full border px-3 py-2 rounded-xl text-sm" /></div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Designation</label><input type="text" required value={staffForm.designation} onChange={e=>setStaffForm({...staffForm, designation: e.target.value})} placeholder="e.g., Dermatologist" className="w-full border px-3 py-2 rounded-xl text-sm" /></div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Phone Number</label><input type="text" required value={staffForm.phone} onChange={e=>setStaffForm({...staffForm, phone: e.target.value})} placeholder="e.g., 03001234567" className="w-full border px-3 py-2 rounded-xl text-sm" /></div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Base Salary ($)</label><input type="number" required value={staffForm.base_salary} onChange={e=>setStaffForm({...staffForm, base_salary: e.target.value})} className="w-full border px-3 py-2 rounded-xl text-sm" /></div>
              <button type="submit" className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl text-xs">Register Staff</button>
            </form>
          </div>

          {/* Daily Attendance Sheet Marker */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">Daily Attendance Tracker</h2>
                <p className="text-xs text-slate-400">Aaj ki tarikh: {new Date().toLocaleDateString()}</p>
              </div>
              <button onClick={handleSaveAttendance} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm transition">🔒 Lock Attendance Sheet</button>
            </div>

            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs font-bold text-slate-400 uppercase">
                  <tr><th className="p-3">Staff Name</th><th className="p-3">Designation</th><th className="p-3 text-right">Status Radio Button</th></tr>
                </thead>
                <tbody className="divide-y text-sm font-medium text-slate-700">
                  {staffList.map((s: any) => (
                    <tr key={s.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900">{s.name}</td>
                      <td className="p-3 text-slate-400 text-xs">{s.designation}</td>
                      <td className="p-3 text-right">
                        <select 
                          value={attendanceSheet[s.id] || 'Present'} 
                          onChange={e => setAttendanceSheet({ ...attendanceSheet, [s.id]: e.target.value })}
                          className={`text-xs font-bold px-2 py-1 rounded-lg border outline-none ${
                            attendanceSheet[s.id] === 'Present' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            attendanceSheet[s.id] === 'Absent' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          <option value="Present">🟢 Present</option>
                          <option value="Absent">🔴 Absent</option>
                          <option value="Leave">🟡 Leave</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: SALARIES MANAGEMENT */}
      {activeTab === 'salaries' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Pay Salary Slip Form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Record Salary Payout</h2>
            <form onSubmit={handlePaySalary} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Select Staff Employee</label>
                <select required className="w-full border p-2 rounded-xl text-sm font-semibold" value={salaryForm.staff_id} onChange={e=>setSalaryForm({...salaryForm, staff_id: e.target.value})}>
                  <option value="">-- Choose Member --</option>
                  {staffList.map((s:any)=>(<option key={s.id} value={s.id}>{s.name} (Base: ${s.base_salary})</option>))}
                </select>
              </div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Salary Month</label><input type="text" required value={salaryForm.salary_month} onChange={e=>setSalaryForm({...salaryForm, salary_month: e.target.value})} placeholder="e.g., June 2026" className="w-full border px-3 py-2 rounded-xl text-sm" /></div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Amount Released ($)</label><input type="number" required value={salaryForm.amount} onChange={e=>setSalaryForm({...salaryForm, amount: e.target.value})} className="w-full border px-3 py-2 rounded-xl text-sm font-bold text-emerald-600" /></div>
              <button type="submit" className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl text-xs">Log Payout Ledger</button>
            </form>
          </div>

          {/* Salaries History Matrix */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Salary Disbursal Logs</h2>
            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs font-bold text-slate-400 uppercase">
                  <tr><th className="p-3">Employee Name</th><th className="p-3 text-center">Target Month</th><th className="p-3 text-right">Net Released</th></tr>
                </thead>
                <tbody className="divide-y text-sm font-medium">
                  {salaryList.map((sal: any) => (
                    <tr key={sal.id} className="hover:bg-slate-50/50"><td className="p-3 font-bold text-slate-900">{sal.name}</td><td className="p-3 text-center text-slate-500 text-xs">{sal.salary_month}</td><td className="p-3 text-right text-emerald-600 font-extrabold">${Number(sal.amount_paid).toFixed(2)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: CLINIC EXPENSES */}
      {activeTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* New Expense Form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Log Clinic Expense</h2>
            <form onSubmit={handleLogExpense} className="space-y-4 mt-4">
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Expense Title/Details</label><input type="text" required value={expenseForm.title} onChange={e=>setExpenseForm({...expenseForm, title: e.target.value})} placeholder="e.g., Electric Bill Room 1" className="w-full border px-3 py-2 rounded-xl text-sm" /></div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Category Group</label>
                <select value={expenseForm.category} onChange={e=>setExpenseForm({...expenseForm, category: e.target.value})} className="w-full border p-2 rounded-xl text-sm font-semibold">
                  <option value="Rent">🏢 Building Rent</option>
                  <option value="Utilities">⚡ Utility & Electricity Bills</option>
                  <option value="Supplies">🩺 Clinical/Medical Supplies</option>
                  <option value="Marketing">📢 Advertisement & Marketing</option>
                  <option value="Other">📦 Other Miscellaneous</option>
                </select>
              </div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1">Cash Voucher Amount ($)</label><input type="number" required value={expenseForm.amount} onChange={e=>setExpenseForm({...expenseForm, amount: e.target.value})} className="w-full border px-3 py-2 rounded-xl text-sm font-bold text-rose-600" /></div>
              <button type="submit" className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl text-xs">Commit Cash Outflow</button>
            </form>
          </div>

          {/* Expenses Dashboard List View */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center bg-rose-50 border border-rose-100 p-4 rounded-xl">
              <span className="text-sm font-bold text-rose-800">Cumulative Recorded Expense Total:</span>
              <span className="text-xl font-black text-rose-600">${expenseList.reduce((acc, curr: any) => acc + Number(curr.amount), 0).toFixed(2)}</span>
            </div>

            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs font-bold text-slate-400 uppercase">
                  <tr><th className="p-3">Expense Voucher Detail</th><th className="p-3 text-center">Category</th><th className="p-3 text-right">Charged</th></tr>
                </thead>
                <tbody className="divide-y text-sm font-medium">
                  {expenseList.map((exp: any) => (
                    <tr key={exp.id} className="hover:bg-slate-50/50">
                      <td className="p-3"><span className="font-bold text-slate-900 block">{exp.title}</span><span className="text-[10px] text-slate-400 font-semibold">{new Date(exp.date).toLocaleDateString()}</span></td>
                      <td className="p-3 text-center"><span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">{exp.category}</span></td>
                      <td className="p-3 text-right text-rose-600 font-bold">${Number(exp.amount).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}