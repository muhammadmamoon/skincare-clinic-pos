'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import '@/app/globals.css';
import LoginPage from './components/LoginPage';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  useEffect(() => {
    // 1. Automatic database backup check trigger
    fetch('/api/init', { method: 'POST' }).catch((err) => console.error('Auto Backup Failed', err));

    // 2. Client-side state security check
    const session = localStorage.getItem('user');
    if (session) {
      const parsedUser = JSON.parse(session);
      setUser(parsedUser);

      // Security Check: FrontDesk user Admin ya Management pages par na ja sakay
      if (parsedUser.role === 'FrontDesk' && (pathname === '/admin' || pathname === '/' || pathname === '/management')) {
        window.location.href = '/reception';
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    window.location.href = '/'; // System reset to root path
  };

  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-800 min-h-screen antialiased font-sans">
        
        {/* State Node 1: Agar system check kar raha hai to loading state wrapper */}
        {loading ? (
          <div className="flex items-center justify-center min-h-screen bg-slate-50">
            <div className="text-sm font-bold text-slate-400 animate-pulse tracking-widest uppercase">
              Securing Aura POS...
            </div>
          </div>
        ) : 
        
        /* State Node 2: Agar user login nahi hai, to html/body ke andar sirf login screen render ho */
        !user ? (
          <LoginPage onLoginSuccess={() => window.location.reload()} />
        ) : 
        
        /* State Node 3: Agar user authenticated hai, to main operational portal dikhao */
        (
          <>
            {/* Protected Navigation Header bar */}
            <header className="bg-white border-b border-slate-200/80 sticky top-0 z-50 no-print backdrop-blur-md bg-white/90">
              <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
                    A
                  </div>
                  <div>
                    <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                      AURA
                    </span>
                    <span className="text-xs font-semibold text-emerald-600 block -mt-1 tracking-wider uppercase">
                      Terminal
                    </span>
                  </div>
                </div>
                
                <nav className="flex items-center gap-1 font-medium text-sm text-slate-600">
                  {/* Sirf Admin ko core links show hongey */}
                  {user.role === 'Admin' && (
                    <>
                      <a href="/" className={`px-4 py-2 rounded-lg transition-all ${pathname === '/' ? 'bg-slate-100 text-slate-900 font-bold' : 'hover:bg-slate-50'}`}>Dashboard</a>
                      <a href="/admin" className={`px-4 py-2 rounded-lg transition-all ${pathname === '/admin' ? 'bg-slate-100 text-slate-900 font-bold' : 'hover:bg-slate-50'}`}>Inventory Admin</a>
                      <a href="/management" className={`px-4 py-2 rounded-lg transition-all ${pathname === '/management' ? 'bg-slate-100 text-slate-900 font-bold' : 'hover:bg-slate-50'}`}>Management</a>
                      <a href="/reports" className={`px-4 py-2 rounded-lg transition-all ${pathname === '/reports' ? 'bg-slate-100 text-slate-900 font-bold' : 'hover:bg-slate-50'}`}>Reports Hub</a>
                    </>
                  )}
                  
                  <a href="/reception" className={`px-4 py-2 rounded-lg transition-all ${pathname === '/reception' ? 'bg-slate-100 text-slate-900 font-bold' : 'hover:bg-slate-50'}`}>Front Desk</a>
                  <a href="/billing" className={`px-4 py-2 rounded-lg transition-all ${pathname === '/billing' ? 'bg-emerald-50 text-emerald-700 font-bold' : 'hover:bg-slate-50'}`}>POS Billing</a>
                  
                  {/* Dynamic Logout Gateway Button */}
                  <button onClick={handleLogout} className="ml-4 px-3 py-1.5 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-100 transition-colors">
                    🚪 Logout ({user.username})
                  </button>
                </nav>
              </div>
            </header>

            {/* Secure Workspace Injector */}
            <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
          </>
        )}

      </body>
    </html>
  );
}