// Đường dẫn — giữ y hệt AppRoutes của bản Flutter để link cũ vẫn dùng được.

export const Routes = {
  authWelcome: "/auth/welcome",
  authLogin: "/auth/login",
  authSignup: "/auth/signup",
  authForgotPassword: "/auth/forgot-password",
  /** ?email= */
  authVerifyOtp: "/auth/verify-otp",
  /** ?email= */
  authResetPassword: "/auth/reset-password",
  maintenance: "/maintenance",
  onboarding: "/onboarding",
  profileSetup: "/profile/setup",
  profileEdit: "/profile/edit",
  profileChangePassword: "/profile/change-password",
  mainHome: "/main/home",
  mainStats: "/main/stats",
  mainCamera: "/main/camera",
  mainMessages: "/main/messages",
  mainProfile: "/main/profile",
  /** Ảnh truyền qua store (useCaptureStore), không qua URL. */
  mainNutrition: "/main/nutrition",
  pro: "/pro",
  /** ?cycle=MONTHLY|YEARLY */
  proCheckout: "/pro/checkout",
  proPayment: "/pro/payment",
  /** ?cycle= */
  proSuccess: "/pro/success",
} as const;

/** Chỉ số nav 0..4 (home, stats, camera, coach, profile) → route. */
export const NAV_ROUTES = [Routes.mainHome, Routes.mainStats, Routes.mainCamera, Routes.mainMessages, Routes.mainProfile];
