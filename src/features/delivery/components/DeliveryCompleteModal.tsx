'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { DeliveryOrder } from '../types/deliveryTypes';

interface DeliveryCompleteModalProps {
  order: DeliveryOrder | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
}

export default function DeliveryCompleteModal({
  order,
  isOpen,
  onClose,
  onConfirm,
  loading,
}: DeliveryCompleteModalProps) {
  if (!isOpen || !order) return null;

  const isCOD = order.payment_status === 'pending';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Confirm delivery completion for order ${order.id}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-4 pb-safe"
    >
      <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 space-y-5 border border-slate-200">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close confirmation dialog"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full text-slate-400 hover:text-slate-700 flex items-center justify-center transition cursor-pointer"
        >
          <X size={20} />
        </button>

        <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 size={30} />
        </div>

        <div className="text-center space-y-1.5">
          <h3 className="text-lg font-extrabold text-slate-900">Confirm Delivery</h3>
          <p className="text-sm text-slate-600">
            Mark Order <span className="font-bold tabular-nums">#{order.id}</span> for{' '}
            <span className="font-semibold text-slate-900">{order.customer_name}</span> as
            delivered?
          </p>
        </div>

        {isCOD ? (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-left text-amber-950 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-xs text-amber-800">
              <AlertTriangle size={15} className="text-amber-600 shrink-0" />
              <span>Cash Collection Check</span>
            </div>
            <p className="text-sm font-semibold leading-snug">
              Confirm you collected{' '}
              <span className="text-base font-extrabold tabular-nums">₹{order.total_price}</span>{' '}
              cash from the customer.
            </p>
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-left text-emerald-950 text-sm font-medium">
            Already paid online — hand over the order and confirm.
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="w-full min-h-[50px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Confirming...' : 'Yes, Mark Delivered'}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-full min-h-[46px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
