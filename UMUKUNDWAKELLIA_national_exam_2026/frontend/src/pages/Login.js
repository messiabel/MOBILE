import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../api';

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ user_name: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (!form.user_name.trim()) return 'Username is required.';
    if (form.user_name.trim().length < 3) return 'Username must be at least 3 characters.';
    if (!form.password) return 'Password is required.';
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setLoading(true);
    setError('');
    try {
      const res = await API.post('/auth/login', form);
      login(res.data.token, res.data.user_name);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#312E81' }}>
      <div className="bg-white rounded-2xl shadow-2xl p-10 w-full max-w-md" style={{ borderTop: '4px solid #1D4ED8' }}>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-black">DAB Enterprise LTD</h1>
          <p className="text-black mt-1 font-medium">Stock Management System</p>
          <p className="text-gray-500 text-sm mt-1">Kigali, Rwanda</p>
        </div>
        {error && <div className="bg-red-100 text-red-700 px-4 py-2 rounded mb-4 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-black mb-1">Username</label>
            <input
              type="text"
              className="w-full rounded-lg px-4 py-2 focus:outline-none text-black text-sm"
              style={{ border: '2px solid #1D4ED8' }}
              value={form.user_name}
              onChange={(e) => setForm({ ...form, user_name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-black mb-1">Password</label>
            <input
              type="password"
              className="w-full rounded-lg px-4 py-2 focus:outline-none text-black text-sm"
              style={{ border: '2px solid #1D4ED8' }}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full text-white font-semibold py-2 rounded-lg transition"
            style={{ background: '#4172f7' }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
