'use client';

import React, { useState } from 'react';
import { Package, CheckCircle2, Layers, Banknote } from 'lucide-react';
import { useDeliveryPartner } from './hooks/useDeliveryPartner';
import ActiveDeliveryCard from './components/ActiveDeliveryCard';
import AvailablePickupsList from './components/AvailablePickupsList';
import DutyStatusBanner from './components/DutyStatusBanner';
import DeliveryCompleteModal from './components/DeliveryCompleteModal';
import IncomingOrderModal from './components/IncomingOrderModal';
import { DeliveryOrder } from './types/deliveryTypes';

export default function DeliveryMainPage() {
  const {
    profile,
    isOnDuty,
    wakeLockActive,
    gpsStatus,
    backgroundGpsActive,
    activeDeliveries,
    availableOrders,
    incomingOrderOffer,
    loading,
    refreshing,
    isAccepting,
    isCompleting,
    isTogglingDuty,
    maxBatchLimit,
    canAcceptMore,
    handleRefresh,
    handleToggleDuty,
    handleAcceptOrder,
    handleCompleteDelivery,
    dismissIncomingOffer,
  } = useDeliveryPartner();

  const [selectedOrderToComplete, setSelectedOrderToComplete] = useState<DeliveryOrder | null>(
    null
  );
  const [selectedTabOrderIndex, setSelectedTabOrderIndex] = useState<number | 'all'>('all');

  const handleConfirmComplete = async () => {
    if (!selectedOrderToComplete) return;
    await handleCompleteDelivery(selectedOrderToComplete.id);
    setSelectedOrderToComplete(null);
  };

  // Total COD cash to collect across active deliveries
  const totalCodToCollect = activeDeliveries.reduce((sum, del) => {
    if (del.order_details?.payment_status === 'pending') {
      return sum + Number(del.order_details.total_price || 0);
    }
    return sum;
  }, 0);

  const displayedDeliveries =
    selectedTabOrderIndex === 'all'
      ? activeDeliveries
      : activeDeliveries.filter((_, idx) => idx === selectedTabOrderIndex);

  return (
    <div className="space-y-4">
      {/* Online / Offline Duty Bar with GPS & Wake Lock status */}
      <DutyStatusBanner
        isOnDuty={isOnDuty}
        onToggleDuty={handleToggleDuty}
        isToggling={isTogglingDuty}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        wakeLockActive={wakeLockActive}
        gpsStatus={gpsStatus}
        backgroundGpsActive={backgroundGpsActive}
      />

      {/* Shift Stats Quick Bar */}
      {profile && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Package size={18} />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-500 block leading-tight">
                Today
              </span>
              <span className="text-base font-extrabold text-slate-900 tabular-nums">
                {profile.today_delivered} Delivered
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-500 block leading-tight">
                Total Orders
              </span>
              <span className="text-base font-extrabold text-slate-900 tabular-nums">
                {profile.total_delivered} Done
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 animate-pulse space-y-4">
          <div className="h-6 w-40 bg-slate-200 rounded-lg" />
          <div className="h-4 w-56 bg-slate-100 rounded-md" />
          <div className="h-32 bg-slate-100 rounded-2xl" />
          <div className="h-12 bg-slate-200 rounded-xl" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Deliveries Section (up to 4 batched orders) */}
          {activeDeliveries.length > 0 && (
            <section className="space-y-3.5">
              {/* Active Run Summary Strip */}
              <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2 tabular-nums">
                    <Layers size={16} className="text-emerald-400" />
                    <span>
                      Active Run ({activeDeliveries.length}/{maxBatchLimit})
                    </span>
                  </h2>
                  <span className="text-xs font-medium text-slate-300 tabular-nums">
                    {canAcceptMore
                      ? `${maxBatchLimit - activeDeliveries.length} slots open`
                      : 'Batch full'}
                  </span>
                </div>

                {totalCodToCollect > 0 && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-sm">
                    <span className="text-slate-300 flex items-center gap-1.5 font-medium">
                      <Banknote size={16} className="text-amber-400" />
                      <span>Total Cash to Collect</span>
                    </span>
                    <span className="text-base font-extrabold text-amber-300 tabular-nums">
                      ₹{totalCodToCollect}
                    </span>
                  </div>
                )}
              </div>

              {/* Multi-Order Segmented Tabs */}
              {activeDeliveries.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedTabOrderIndex('all')}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition shrink-0 whitespace-nowrap cursor-pointer tabular-nums ${
                      selectedTabOrderIndex === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    All ({activeDeliveries.length})
                  </button>

                  {activeDeliveries.map((del, idx) => (
                    <button
                      type="button"
                      key={del.id}
                      onClick={() => setSelectedTabOrderIndex(idx)}
                      className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition shrink-0 whitespace-nowrap flex items-center gap-1.5 cursor-pointer tabular-nums ${
                        selectedTabOrderIndex === idx
                          ? 'bg-emerald-700 text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <span>#{del.order_details?.id || del.order}</span>
                      <span className="opacity-80">· ₹{del.order_details?.total_price}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Active Delivery Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedDeliveries.map((delivery) => {
                  const originalIndex = activeDeliveries.findIndex((d) => d.id === delivery.id);
                  return (
                    <ActiveDeliveryCard
                      key={delivery.id}
                      delivery={delivery}
                      orderIndex={originalIndex + 1}
                      totalOrders={activeDeliveries.length}
                      onOpenCompleteModal={() => setSelectedOrderToComplete(delivery.order_details)}
                      isCompleting={
                        isCompleting === delivery.order ||
                        isCompleting === delivery.order_details?.id
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Available Orders for Pickup */}
          {canAcceptMore ? (
            <div className="space-y-3">
              {activeDeliveries.length > 0 && (
                <div className="border-t border-slate-200 pt-4 flex items-center justify-between px-1 text-xs text-slate-600 tabular-nums">
                  <span className="font-semibold text-slate-800">Add More Pickups</span>
                  <span>
                    {activeDeliveries.length} of {maxBatchLimit} active
                  </span>
                </div>
              )}
              <AvailablePickupsList
                orders={availableOrders}
                onAccept={handleAcceptOrder}
                isAccepting={isAccepting}
                isOnDuty={isOnDuty}
              />
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center space-y-1">
              <span className="text-sm font-bold text-amber-950 block tabular-nums">
                Batch Full ({maxBatchLimit}/{maxBatchLimit} Active Orders)
              </span>
              <p className="text-xs text-amber-800">
                Complete one of your current deliveries to accept another pickup.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Incoming Order Bottom Sheet */}
      <IncomingOrderModal
        order={incomingOrderOffer}
        isOpen={Boolean(incomingOrderOffer)}
        onAccept={handleAcceptOrder}
        onDismiss={dismissIncomingOffer}
        isAccepting={Boolean(isAccepting && isAccepting === incomingOrderOffer?.id)}
        activeCount={activeDeliveries.length}
        maxBatchLimit={maxBatchLimit}
      />

      {/* Delivery Completion Confirmation Modal */}
      <DeliveryCompleteModal
        order={selectedOrderToComplete}
        isOpen={Boolean(selectedOrderToComplete)}
        onClose={() => setSelectedOrderToComplete(null)}
        onConfirm={handleConfirmComplete}
        loading={Boolean(isCompleting)}
      />
    </div>
  );
}
