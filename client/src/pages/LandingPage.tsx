import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { DemoModeBanner } from '../components/DemoModeBanner';
import { useAuthStore } from '../store/authStore';

export function LandingPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1917]">
      <DemoModeBanner />

      <header className="bg-white border-b border-[#EFECE6]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-lg">
              S
            </div>
            <span className="font-extrabold text-xl tracking-tight">
              Split<span className="text-brand-600">Bite</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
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
                  Start Ordering
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 py-14 md:py-20 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold border border-brand-100 mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Built for hostels, roommates & campus squads
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-[#1C1917]">
            Group order.
            <br />
            <span className="text-brand-600">Fairly settled.</span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
            Stop doing late-night mental math on WhatsApp. Create a shared food room,
            let everyone add their own dishes or split shared pizzas, and get an exact,
            paisa-reconciled UPI split in seconds.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={user ? '/rooms/create' : '/guest?redirect=/rooms/create'}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 text-white font-semibold hover:bg-brand-700 transition-colors shadow-sm"
            >
              Start a Group Order
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/join"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-stone-200 text-stone-800 font-semibold hover:bg-stone-50 transition-colors"
            >
              Join with Code
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-stone-500">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              No signup required to join
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Exact integer-paise math
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              1-tap UPI links
            </span>
          </div>
        </div>

        {/* Transparent Bill Illustration Card */}
        <div className="bg-white rounded-2xl border border-[#EFECE6] shadow-sm p-6">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                Sample Group Receipt
              </p>
              <h3 className="font-bold text-lg text-[#1C1917]">Nawab Biryani Express</h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
              Reconciled ₹880.00
            </span>
          </div>

          <div className="py-4 space-y-3 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Food Subtotal (4 friends)</span>
              <span className="tabular-nums font-medium text-stone-900">₹840.00</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Taxes & Shared Charges</span>
              <span className="tabular-nums font-medium text-stone-900">+ ₹120.00</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Coupon (CAMPUS80)</span>
              <span className="tabular-nums font-medium">- ₹80.00</span>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 space-y-2.5">
            {[
              { name: 'Avneesh (Host)', items: '₹220.00', final: '₹230.48' },
              { name: 'Rahul', items: '₹250.00', final: '₹261.90' },
              { name: 'Priya', items: '₹140.00', final: '₹146.67' },
              { name: 'Aman', items: '₹230.00', final: '₹240.95' },
            ].map((row) => (
              <div
                key={row.name}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF8F5] text-sm"
              >
                <div>
                  <span className="font-semibold text-stone-800">{row.name}</span>
                  <span className="ml-2 text-xs text-stone-500">Items {row.items}</span>
                </div>
                <span className="font-bold tabular-nums text-brand-700">{row.final}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-stone-400 text-center">
            Proportional tax & discount with Hamilton Largest Remainder rounding
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white border-y border-[#EFECE6] py-14">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl font-extrabold text-center mb-10">
            How SplitBite Works
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: Users,
                title: 'Create & Invite',
                desc: 'Pick a restaurant, get an 8-character room code or QR, and share it with your hostel group.',
              },
              {
                step: '02',
                icon: Receipt,
                title: 'Order & Share Dishes',
                desc: 'Everyone adds their own food in real time. Mark pizzas, fries, or drinks as shared with custom splits.',
              },
              {
                step: '03',
                icon: Wallet,
                title: 'Settle via UPI',
                desc: 'Lock the cart, generate an exact paisa-verified bill, and collect 1-tap UPI reimbursements.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#EFECE6]"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold text-stone-400">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                  <p className="text-sm text-stone-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: 'Server-Authoritative Math',
              desc: 'Every calculation runs in integer paise on the backend. Sum of shares always equals the grand total.',
            },
            {
              icon: Users,
              title: 'Real-Time Socket.IO Sync',
              desc: 'See friends join, add dishes, and update shared splits live without refreshing.',
            },
            {
              icon: Receipt,
              title: 'Immutable Bill Snapshots',
              desc: 'Once finalized, your receipt is locked in PostgreSQL so menu price changes never alter past bills.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="p-5 rounded-2xl bg-white border border-[#EFECE6]">
                <Icon className="w-5 h-5 text-brand-600 mb-3" />
                <h3 className="font-bold text-base mb-1">{f.title}</h3>
                <p className="text-sm text-stone-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="mt-auto border-t border-[#EFECE6] bg-white py-6 px-4 text-center text-xs text-stone-500">
        SplitBite — Student-first group ordering & transparent bill splitting. Not a payment gateway or escrow service.
      </footer>
    </div>
  );
}
