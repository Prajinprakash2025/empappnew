'use client';

import React, { useState } from 'react';
import {
  Bike,
  Receipt,
  ChevronDown,
  ChevronUp,
  Banknote,
  CheckCircle,
} from 'lucide-react';
import { DeliveryAssignment } from '../types/deliveryTypes';
import SwipeToConfirm from './SwipeToConfirm';
import RouteNavigationCard from './RouteNavigationCard';

interface ActiveDeliveryCardProps {
  delivery: DeliveryAssignment;
  onOpenCompleteModal: () => void;
  isCompleting: boolean;
  orderIndex?: number;
  totalOrders?: number;
}

export default function ActiveDeliveryCard({
  delivery,
  onOpenCompleteModal,
  isCompleting,
  orderIndex = 1,
  totalOrders = 1,
}: ActiveDeliveryCardProps) {
  const [showItems, setShowItems] = useState(false);
  const order = delivery.order_details;

  if (!order) return null;

  const isCOD = order.payment_status === 'pending';

  const formattedTime = new Date(order.created_at).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <article className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Order Header */}
      <div className="bg-emerald-700 text-white px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Bike size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight truncate">
              Order #{order.id}
              {totalOrders > 1 ? ` (${orderIndex} of ${totalOrders})` : ''}
            </div>
            <div className="text-xs text-emerald-100 mt-0.5 tabular-nums">
              Out for delivery · {formattedTime}
            </div>
          </div>
        </div>

        <span className="text-base font-extrabold tabular-nums whitespace-nowrap shrink-0">
          ₹{order.total_price}
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* Payment Alert — High Contrast for Outdoor Scanning */}
        {isCOD ? (
          <div className="bg-amber-500 text-slate-950 rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
              <Banknote size={22} />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold block leading-tight">
                Cash on Delivery (COD)
              </span>
              <span className="text-lg font-extrabold tabular-nums block leading-tight mt-0.5">
                Collect ₹{order.total_price} cash
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center gap-3 text-emerald-950">
            <div className="w-9 h-9 rounded-xl bg-emerald-200/80 text-emerald-900 flex items-center justify-center shrink-0">
              <CheckCircle size={20} />
            </div>
            <div>
              <span className="text-xs font-bold text-emerald-800 block leading-tight">
                Paid Online
              </span>
              <span className="text-sm font-semibold text-emerald-950 block mt-0.5">
                Do not collect cash from customer
              </span>
            </div>
          </div>
        )}

        {/* Route & Quick Contact */}
        <RouteNavigationCard order={order} />

        {/* Collapsible Items List */}
        <div className="border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={() => setShowItems(!showItems)}
            aria-expanded={showItems}
            className="w-full min-h-[44px] px-2 flex items-center justify-between text-sm font-semibold text-slate-700 hover:text-slate-900 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Receipt size={16} className="text-slate-500" />
              <span className="tabular-nums">{order.items?.length || 0} Order Items</span>
            </span>
            {showItems ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {showItems && (
            <div className="px-2 pb-2 divide-y divide-slate-100 text-sm">
              {order.items?.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                      {item.quantity}x
                    </span>
                    <div className="min-w-0">
                      <p className="text-slate-900 font-semibold truncate">{item.item_name}</p>
                      {item.variant_name && (
                        <p className="text-xs text-slate-500 truncate">{item.variant_name}</p>
                      )}
                    </div>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums shrink-0">
                    ₹{item.line_total}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Swipe to Deliver + Glove-Friendly Tap Fallback */}
        <div className="space-y-2 pt-1">
          <SwipeToConfirm
            onConfirm={onOpenCompleteModal}
            loading={isCompleting}
            label={isCOD ? `Swipe to Deliver · ₹${order.total_price}` : 'Swipe to Deliver Order'}
            successLabel="Order Delivered!"
          />
          <button
            type="button"
            onClick={onOpenCompleteModal}
            disabled={isCompleting}
            className="w-full min-h-[44px] rounded-xl text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
          >
            Or tap here to complete delivery
          </button>
        </div>
      </div>
    </article>
  );
}
