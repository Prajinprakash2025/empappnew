'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  BellRing,
  MapPin,
  Utensils,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  Store,
  Banknote,
  CheckCircle,
} from 'lucide-react';
import { DeliveryOrder } from '../types/deliveryTypes';
import { startIncomingOrderLoop, stopIncomingOrderLoop } from '../utils/deliveryAudio';

interface IncomingOrderModalProps {
  order: DeliveryOrder | null;
  isOpen: boolean;
  onAccept: (orderId: number) => void;
  onDismiss: () => void;
  isAccepting: boolean;
  activeCount: number;
  maxBatchLimit: number;
}

export default function IncomingOrderModal({
  order,
  isOpen,
  onAccept,
  onDismiss,
  isAccepting,
  activeCount,
  maxBatchLimit,
}: IncomingOrderModalProps) {
  const [timeLeft, setTimeLeft] = useState(30);
  const [isMuted, setIsMuted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isOpen && order) {
      setTimeLeft(30);
      if (!isMuted) {
        startIncomingOrderLoop();
      }

      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopIncomingOrderLoop();
            if (timerRef.current) clearInterval(timerRef.current);
            onDismiss();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      stopIncomingOrderLoop();
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      stopIncomingOrderLoop();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, order, onDismiss, isMuted]);

  const handleToggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      startIncomingOrderLoop();
    } else {
      setIsMuted(true);
      stopIncomingOrderLoop();
    }
  };

  const handleAcceptClick = () => {
    if (!order) return;
    stopIncomingOrderLoop();
    onAccept(order.id);
  };

  const handleDismissClick = () => {
    stopIncomingOrderLoop();
    onDismiss();
  };

  if (!isOpen || !order) return null;

  const isCOD = order.payment_status === 'pending';
  const progressPercent = (timeLeft / 30) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`New delivery offer for order ${order.id}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="relative w-full max-w-md bg-slate-900 border-t border-slate-700 sm:border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-white pb-safe">
        {/* Countdown Progress Bar */}
        <div className="h-1.5 w-full bg-slate-800">
          <div
            className={`h-full transition-all duration-1000 linear ${
              timeLeft > 10 ? 'bg-emerald-500' : 'bg-red-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Bottom Sheet Drag Handle (Mobile) */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1.5 bg-slate-700 rounded-full" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-emerald-600/25 text-emerald-300 flex items-center justify-center shrink-0">
              <BellRing size={20} />
            </span>
            <div className="min-w-0">
              <span className="text-sm font-bold block leading-tight">New Delivery Offer</span>
              <span className="text-xs text-slate-300 tabular-nums block mt-0.5">
                Order #{order.id} · {timeLeft}s remaining
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute alert sound' : 'Mute alert sound'}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition cursor-pointer"
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button
              type="button"
              onClick={handleDismissClick}
              aria-label="Dismiss order offer"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* Amount & Payment Type */}
          <div className="bg-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs text-slate-400 block">Order Total</span>
              <span className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                ₹{order.total_price}
              </span>
            </div>

            <div className="text-right">
              {isCOD ? (
                <div className="inline-flex items-center gap-1.5 text-amber-300 font-bold text-sm">
                  <Banknote size={16} />
                  <span>Cash on Delivery</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-emerald-300 font-bold text-sm">
                  <CheckCircle size={16} />
                  <span>Paid Online</span>
                </div>
              )}
              <span className="text-xs text-slate-400 block mt-0.5">
                {isCOD ? 'Collect cash from customer' : 'Do not collect cash'}
              </span>
            </div>
          </div>

          {/* Route Summary */}
          <div className="bg-slate-950/70 rounded-2xl p-4 space-y-3 border border-slate-800">
            <div className="flex items-start gap-3">
              <Store size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300">
                <span className="text-slate-400">Pickup · </span>
                <span className="font-semibold text-white">Empire Plaza Kitchen, Cheruvathur</span>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3 flex items-start gap-3">
              <MapPin size={16} className="text-red-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white">{order.customer_name}</p>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 mt-0.5">
                  {order.delivery_address}
                </p>
              </div>
            </div>
          </div>

          {/* Items & Active Run Info */}
          <div className="flex items-center justify-between gap-3 text-xs text-slate-300 px-1">
            <span className="flex items-center gap-1.5 truncate">
              <Utensils size={14} className="text-amber-400 shrink-0" />
              <span className="truncate">
                {order.items?.length || 0} items ·{' '}
                {order.items?.map((i) => `${i.quantity}x ${i.item_name}`).join(', ')}
              </span>
            </span>
            <span className="font-semibold text-slate-200 tabular-nums shrink-0">
              Run {activeCount}/{maxBatchLimit}
            </span>
          </div>

          {/* Thumb-Zone Actions */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleAcceptClick}
              disabled={isAccepting}
              className="w-full min-h-[52px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              <span>{isAccepting ? 'Accepting Order...' : 'Accept Order'}</span>
              <ArrowRight size={19} />
            </button>

            <button
              type="button"
              onClick={handleDismissClick}
              disabled={isAccepting}
              className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition cursor-pointer"
            >
              Skip Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
