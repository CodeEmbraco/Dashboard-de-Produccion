import adminHttpClient, {
  clearStoredAdminToken,
  setStoredAdminToken
} from './adminHttpClient';

export const adminAuthService = {
  login: async ({ username, password }) => {
    const response = await adminHttpClient.post('/api/auth/login', {
      username,
      password
    });
    const payload = response.data?.data;
    if (payload?.token) {
      setStoredAdminToken(payload.token);
    }
    return payload;
  },

  logout: async () => {
    try {
      await adminHttpClient.post('/api/auth/logout');
    } finally {
      clearStoredAdminToken();
    }
  },

  getMe: async () => {
    const response = await adminHttpClient.get('/api/auth/me');
    return response.data?.data?.user || null;
  }
};

export default adminAuthService;
