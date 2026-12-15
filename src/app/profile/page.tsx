import NativeAuthGuard from '@/components/common/NativeAuthGuard';
import ProfileMainPage from '@/features/profile/ProfileMainPage';

export default function DeliveryProfilePage() {
  return (
    <NativeAuthGuard>
      <ProfileMainPage />
    </NativeAuthGuard>
  );
}
