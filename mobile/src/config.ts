// The backend address comes from .env (EXPO_PUBLIC_API_URL). See .env.example.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5050').replace(/\/$/, '');
