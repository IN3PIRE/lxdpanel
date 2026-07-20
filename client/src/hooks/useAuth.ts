import { useAuthStore } from '@/store/auth';

export function useAuth() {
  const store = useAuthStore();

  return {
    user: store.user,
    token: store.token,
    isLoading: store.isLoading,
    isAuthenticated: !!store.user && !!store.token,
    isAdmin: !!store.user,
    login: store.login,
    register: store.register,
    logout: store.logout,
    checkAuth: store.checkAuth,
    setUser: store.setUser,
  };
}
