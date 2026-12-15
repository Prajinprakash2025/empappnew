'use client';

import React from 'react';
import {
  PackageCheck,
  MapPin,
  ArrowRight,
  Loader2,
  UtensilsCrossed,
} from 'lucide-react';
import { DeliveryOrder } from '../types/deliveryTypes';

interface AvailablePickupsListProps {
  orders: DeliveryOrder[];
  onAccept: (orderId: number) => void;
  isAccepting: number | null;
  isOnDuty: boolean;
}

export default function AvailablePickupsList({
  orders,
  onAccept,
  isAccepting,
  isOnDuty,
}: AvailablePickupsListProps) {
  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
          <UtensilsCrossed size={26} />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">
            {isOnDuty ? 'No Pickups Ready Yet' : 'You Are Offline'}
          </h3>
          <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
            {isOnDuty
              ? 'New orders from Empire Plaza Kitchen will appear here automatically as soon as they are packed.'
              : 'Tap Go Online above to start receiving ready kitchen orders.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-bold text-slate-800 tabular-nums">
          Ready for Pickup ({orders.length})
        </h3>
        <span className="text-xs font-medium text-emerald-700">Tap to accept</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {orders.map((order) => {
          const isCOD = order.payment_status === 'pending';
          const itemsSummary = order.items
            ?.map((i) => `${i.quantity}x ${i.item_name}`)
            .join(', ');

          const formattedTime = new Date(order.created_at).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          });

          return (
            <div
              key={order.id}
              className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between space-y-3.5"
            >
              <div className="space-y-3">
                {/* Order Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                      <PackageCheck size={19} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-base font-bold text-slate-900 tabular-nums leading-tight">
                        Order #{order.id}
                      </h4>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {formattedTime}
                        {order.delivery_distance_km && order.delivery_distance_km > 0
                          ? ` · ${order.delivery_distance_km} km`
                          : ''}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-base font-extrabold text-slate-900 tabular-nums block leading-tight">
                      ₹{order.total_price}
                    </span>
                    <span
                      className={`text-xs font-bold block mt-0.5 ${
                        isCOD ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {isCOD ? 'Cash (COD)' : 'Paid Online'}
                    </span>
                  </div>
                </div>

                {/* Delivery Address — 2-line readable */}
                <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-700 flex items-start gap-2.5">
                  <MapPin size={16} className="text-red-500 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <span className="font-bold block text-slate-900 leading-snug">
                      {order.customer_name}
                    </span>
                    <p className="text-slate-600 text-xs leading-relaxed line-clamp-2 mt-0.5">
                      {order.delivery_address}
                    </p>
                  </div>
                </div>

                {/* Items summary */}
                {itemsSummary && (
                  <p className="text-xs text-slate-600 line-clamp-2 px-0.5">
                    <span className="font-semibold text-slate-800">Items: </span>
                    {itemsSummary}
                  </p>
                )}
              </div>

              {/* Accept Button (48px min height) */}
              <button
                type="button"
                onClick={() => onAccept(order.id)}
                disabled={isAccepting === order.id || !isOnDuty}
                className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {isAccepting === order.id ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Accepting...</span>
                  </>
                ) : (
                  <>
                    <span>Accept Order</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
