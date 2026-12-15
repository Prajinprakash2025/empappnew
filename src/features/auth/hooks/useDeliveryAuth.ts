import { useState } from "react";
import { useRouter } from "next/navigation";
import { deliveryLoginApi, LoginCredentials } from "../api/authApi";
import { toast } from "sonner";
import { extractErrorMessages } from "@/utils/extractErrorMessages";
import { isCapacitorAppBuild, notifyAuthStateChanged } from "@/lib/capacitorBridge";

export const useDeliveryAuth = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (credentials: LoginCredentials) => {
    setLoading(true);
    setError(null);

    try {
      const data = await deliveryLoginApi(credentials);

      const user = data?.user;
      const role = user?.role || "delivery_boy";
      const username = user?.username || user?.first_name || credentials.identifier;
      const employeeId = user?.employee_id || "";

      if (typeof window !== "undefined") {
        localStorage.setItem("user_role", role);
        localStorage.setItem("username", username);
        if (employeeId) {
          localStorage.setItem("employee_id", employeeId);
        }
        document.cookie = `user_role=${role}; path=/; max-age=2592000; SameSite=Lax`;
      }

      toast.success(`Welcome back, ${username}!`);

      // On Android APK, switch straight to Dashboard in-memory (zero reload / zero flicker)
      if (isCapacitorAppBuild()) {
        notifyAuthStateChanged();
        return;
      }

      // On Web, hard navigation ensures browser commits HttpOnly cookies cleanly
      if (typeof window !== "undefined") {
        window.location.href = "/";
      } else {
        router.push("/");
        router.refresh();
      }
    } catch (err: unknown) {
      const errorMessage = extractErrorMessages(err);
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return {
    login,
    loading,
    error,
  };
};