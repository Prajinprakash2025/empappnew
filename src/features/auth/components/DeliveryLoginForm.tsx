'use client';

import React, { useState } from 'react';
import {
  Lock,
  Phone,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Shield,
  Bike,
  Package,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDeliveryAuth } from '../hooks/useDeliveryAuth';
import PWAInstallButton from '@/components/common/PWAInstallButton';

export default function DeliveryLoginForm() {
  const { login, loading, error } = useDeliveryAuth();

  const [credentials, setCredentials] = useState({
    identifier: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(credentials);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col lg:flex-row font-sans antialiased empire-geometric-bg bg-[#015a41] relative pt-safe pb-safe">
      {/* Desktop Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 text-brand-cream flex-col justify-between p-10 xl:p-16 relative overflow-hidden">
        <div className="flex items-center gap-4 z-10 shrink-0">
          <div className="w-13 h-13 rounded-2xl bg-brand-gold/15 border border-brand-gold/40 flex items-center justify-center font-serif font-black text-brand-gold text-2xl shrink-0">
            ep
          </div>
          <div className="flex flex-col text-left">
            <span className="font-serif font-black text-brand-cream tracking-widest text-2xl xl:text-3xl leading-none uppercase">
              Empire Plaza
            </span>
            <span className="text-xs text-brand-gold tracking-[0.25em] font-semibold uppercase mt-1.5">
              Delivery Partner
            </span>
          </div>
        </div>

        <div className="my-auto z-10 max-w-lg space-y-5">
          <h1 className="text-3xl xl:text-5xl font-extrabold text-brand-cream leading-[1.15] tracking-tight text-balance">
            Fast &amp; Reliable <span className="text-brand-gold">Delivery</span> Operations.
          </h1>

          <p className="text-brand-cream/85 text-sm leading-relaxed">
            Sign in to go online, accept ready kitchen orders, open turn-by-turn maps, and confirm
            deliveries on the go.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-3">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-brand-gold/15 border border-brand-gold/30 flex items-center justify-center text-brand-gold">
                <Bike size={20} />
              </div>
              <h4 className="text-sm font-bold text-brand-cream">Live Route Handoff</h4>
              <p className="text-xs text-brand-cream/70">
                One-tap Google Maps directions and customer calling.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-brand-gold/15 border border-brand-gold/30 flex items-center justify-center text-brand-gold">
                <Package size={20} />
              </div>
              <h4 className="text-sm font-bold text-brand-cream">Instant Order Alerts</h4>
              <p className="text-xs text-brand-cream/70">
                Real-time pickup offers with clear COD cash checks.
              </p>
            </div>
          </div>
        </div>

        <div className="z-10 text-xs text-brand-cream/60 font-medium pt-6 shrink-0">
          © {new Date().getFullYear()} Empire Plaza
        </div>
      </div>

      {/* Desktop Divider */}
      <div className="hidden lg:block w-px h-96 bg-gradient-to-b from-transparent via-brand-gold/60 to-transparent z-20 shrink-0 my-auto" />

      {/* Mobile / Right Form Panel */}
      <div className="flex-1 w-full flex flex-col items-center justify-center px-4 py-8 sm:p-6 xl:p-12 relative">
        <div className="max-w-md w-full flex flex-col items-center gap-4 z-10">
          {/* Mobile Brand Lockup */}
          <div className="flex lg:hidden items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-brand-gold/20 border border-brand-gold/40 flex items-center justify-center font-serif font-black text-brand-gold text-lg shrink-0">
              ep
            </div>
            <div className="text-left">
              <span className="font-serif font-black text-brand-cream tracking-widest text-base leading-none uppercase block">
                Empire Plaza
              </span>
              <span className="text-[11px] text-brand-gold tracking-wider font-semibold block mt-1">
                Delivery Partner
              </span>
            </div>
          </div>

          {/* Login Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full bg-black/25 border border-brand-gold/40 p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-xl space-y-6"
          >
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-black/40 text-brand-gold border border-brand-gold/40 flex items-center justify-center">
                <Bike size={26} />
              </div>
              <header className="space-y-1">
                <h2 className="text-2xl font-extrabold tracking-tight text-brand-gold">
                  Rider Sign In
                </h2>
                <p className="text-brand-cream/80 text-xs sm:text-sm">
                  Enter your 10-digit mobile number and password
                </p>
              </header>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div
                      role="alert"
                      className="w-full p-3 bg-red-950/90 border border-red-400/50 rounded-xl flex items-center gap-2.5 text-left"
                    >
                      <AlertCircle size={16} className="text-red-300 shrink-0" />
                      <p className="text-red-100 text-xs font-semibold leading-snug">{error}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Mobile Number Input (16px font prevents mobile auto-zoom) */}
              <div className="space-y-1.5 text-left">
                <label
                  htmlFor="rider-mobile"
                  className="text-xs font-semibold text-brand-gold block"
                >
                  Mobile Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-gold">
                    <Phone size={18} />
                  </div>
                  <input
                    id="rider-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    autoComplete="tel"
                    placeholder="Enter 10-digit mobile number"
                    value={credentials.identifier}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setCredentials({ ...credentials, identifier: digitsOnly });
                    }}
                    className="w-full min-h-[48px] pl-11 pr-4 py-3 text-base bg-black/40 border border-brand-gold/35 rounded-xl focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/30 transition font-medium text-brand-cream outline-none placeholder:text-brand-cream/45"
                  />
                </div>
              </div>

              {/* Password Input (16px font prevents iOS Safari auto-zoom) */}
              <div className="space-y-1.5 text-left">
                <label
                  htmlFor="rider-password"
                  className="text-xs font-semibold text-brand-gold block"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-gold">
                    <Lock size={18} />
                  </div>
                  <input
                    id="rider-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={credentials.password}
                    onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                    className="w-full min-h-[48px] pl-11 pr-12 py-3 text-base bg-black/40 border border-brand-gold/35 rounded-xl focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/30 transition font-medium text-brand-cream outline-none placeholder:text-brand-cream/45"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-brand-gold/80 hover:text-brand-gold transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[50px] bg-brand-gold hover:bg-[#d89c28] text-brand-green-dark py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60 transition shadow-lg cursor-pointer mt-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin text-brand-green-dark" size={18} />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-brand-cream/70 text-xs pt-1">
                <Shield size={13} className="text-brand-gold shrink-0" />
                <span>Authorized Empire Plaza riders only</span>
              </div>
            </form>
          </motion.div>

          {/* In-App PWA Install Button */}
          <div className="w-full">
            <PWAInstallButton variant="login" />
          </div>
        </div>
      </div>
    </div>
  );
}