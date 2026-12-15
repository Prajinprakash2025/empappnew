'use client';

import React from 'react';
import {
  MapPin,
  Store,
  Navigation,
  Phone,
  MessageSquare,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { DeliveryOrder } from '../types/deliveryTypes';
import { getNavigationUrl } from '@/lib/capacitorBridge';

interface RouteNavigationCardProps {
  order: DeliveryOrder;
}

export default function RouteNavigationCard({ order }: RouteNavigationCardProps) {
  const mapsNavigationUrl = getNavigationUrl(order.delivery_address || 'Empire Plaza');

  const cleanPhone = order.customer_phone ? order.customer_phone.replace(/\D/g, '') : '';
  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const whatsappUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    `Hello ${order.customer_name}, I am your Empire Plaza delivery partner for Order #${order.id}. I am on my way to your location.`
  )}`;

  return (
    <div className="bg-slate-900 rounded-2xl p-4 text-white space-y-4">
      {/* Pickup & Drop-off Summary */}
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
            <Store size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-400">
              Pickup · Empire Plaza Kitchen, Cheruvathur
            </div>
            {order.delivery_distance_km !== undefined && order.delivery_distance_km > 0 && (
              <div className="text-xs text-amber-300 font-semibold tabular-nums mt-0.5">
                {order.delivery_distance_km} km to customer
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-800 pt-3 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-500/20 text-red-300 flex items-center justify-center shrink-0 mt-0.5">
            <MapPin size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-400">Deliver To</div>
            <h4 className="text-base font-bold text-white leading-snug mt-0.5">
              {order.customer_name}
            </h4>
            <p className="text-sm text-slate-200 leading-relaxed mt-1">
              {order.delivery_address}
            </p>
          </div>
        </div>
      </div>

      {/* Customer Instructions */}
      {order.special_instructions && (
        <div className="bg-amber-950/60 border border-amber-500/40 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-100">
          <AlertCircle size={16} className="text-amber-300 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="font-bold text-amber-300 block">Delivery Note</span>
            <span className="leading-relaxed">{order.special_instructions}</span>
          </div>
        </div>
      )}

      {/* Primary One-Hand Action Buttons (48px minimum height) */}
      <div className="space-y-2.5 pt-1">
        <a
          href={mapsNavigationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[48px] px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition active:scale-[0.98]"
        >
          <Navigation size={18} />
          <span>Navigate in Google Maps</span>
          <ExternalLink size={15} className="opacity-80" />
        </a>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={`tel:${order.customer_phone}`}
            className="min-h-[46px] px-3 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            <Phone size={16} />
            <span>Call</span>
          </a>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-3 bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/40 text-teal-200 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            <MessageSquare size={16} />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
