import { createSlice } from '@reduxjs/toolkit';
import axios from 'axios';

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
};

const token = localStorage.getItem('token');
const refreshToken = localStorage.getItem('refreshToken');
const user = readStoredUser();

if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

const initialState = {
  user,
  token,
  refreshToken,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user: nextUser, token: nextToken, refreshToken: nextRefreshToken } = action.payload;
      state.user = nextUser;
      state.token = nextToken;
      if (nextRefreshToken !== undefined) {
        state.refreshToken = nextRefreshToken;
        if (nextRefreshToken) {
          localStorage.setItem('refreshToken', nextRefreshToken);
        } else {
          localStorage.removeItem('refreshToken');
        }
      }
      state.error = null;
      if (nextToken) {
        localStorage.setItem('token', nextToken);
        axios.defaults.headers.common['Authorization'] = `Bearer ${nextToken}`;
      }
      localStorage.setItem('user', JSON.stringify(nextUser));
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.error = null;
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      delete axios.defaults.headers.common['Authorization'];
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
  },
});

export const { setCredentials, logout, setLoading, setError } = authSlice.actions;

export default authSlice.reducer;
