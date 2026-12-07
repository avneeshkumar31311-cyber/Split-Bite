import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  History,
  Home,
  LogOut,
  PlusCircle,
  Settings,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { DemoModeBanner } from '../components/DemoModeBanner';
import { useAuthStore } from '../store/authStore';

export function AppLayout() {
  const { user, clearSession } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearSession();
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/restaurants', label: 'Restaurants', icon: UtensilsCrossed },
    { to: '/rooms/create', label: 'New Order', icon: PlusCircle },
    { to: '/history', label: 'History', icon: History },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] pb-20 md:pb-0">
      <DemoModeBanner />

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#EFECE6]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
              S
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-[#1C1917]">
                Split<span className="text-brand-600">Bite</span>
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/settings"
                  className="p-2 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100"
                  title="Settings"
                >
                  <Settings className="w-4 h-4" />
                </Link>
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 text-xs font-semibold text-stone-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>{user.name}</span>
                  {user.isGuest && (
                    <span className="text-[10px] uppercase tracking-wider text-stone-500">
                      Guest
                    </span>
                  )}
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-sm font-semibold text-stone-700 hover:text-stone-900"
                >
                  Sign In
                </Link>
                <Link
                  to="/guest"
                  className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
                >
                  Quick Guest
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* Mobile Bottom Nav */}
      {user && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#EFECE6] px-2 py-1.5 flex justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
                  active ? 'text-brand-600' : 'text-stone-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
