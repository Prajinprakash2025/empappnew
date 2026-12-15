import axiosInstance from "@/lib/axios";

export interface LoginCredentials {
  identifier: string;
  password: string;
}

// 🔐 Delivery Boy Login API (accepts 10-digit mobile number / username + password)
export const deliveryLoginApi = async (credentials: LoginCredentials) => {
  const cleanIdentifier = credentials.identifier.trim();
  const response = await axiosInstance.post("/accounts/delivery-boy/login", {
    identifier: cleanIdentifier,
    username: cleanIdentifier,
    password: credentials.password,
  });
  return response.data;
};

// 🔄 Token Refresh API
export const deliveryRefreshTokenApi = async () => {
  const response = await axiosInstance.post("/accounts/token/refresh");
  return response.data;
};

// 🚪 Logout API (Clears HttpOnly Cookies from backend)
export const deliveryLogoutApi = async () => {
  const response = await axiosInstance.post("/accounts/logout");
  return response.data;
};