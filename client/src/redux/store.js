import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import authReducer, { logout, setCredentials } from './authSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
  },
});

let refreshPromise = null;

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/api/auth/login') &&
      !originalRequest.url?.includes('/api/auth/refresh-token')
    ) {
      const storedRefresh = localStorage.getItem('refreshToken');
      if (!storedRefresh) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post('/api/auth/refresh-token', { token: storedRefresh })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const { data } = await refreshPromise;
        const currentUser = store.getState().auth.user;
        store.dispatch(setCredentials({
          user: currentUser,
          token: data.accessToken,
          refreshToken: storedRefresh
        }));
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers['Authorization'] = `Bearer ${data.accessToken}`;
        return axios(originalRequest);
      } catch (refreshError) {
        store.dispatch(logout());
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

