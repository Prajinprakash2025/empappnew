import NativeAuthGuard from '@/components/common/NativeAuthGuard';
import DeliveryMainPage from '@/features/delivery/DeliveryMainPage';

export default function DeliveryPage() {
  return (
    <NativeAuthGuard>
      <DeliveryMainPage />
    </NativeAuthGuard>
  );
}
