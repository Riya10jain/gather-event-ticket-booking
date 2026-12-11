import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await authApi.login({ email, password });
      login(data.user, data.token);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <p className="text-[11px] tracking-[0.25em] uppercase text-[#8a847d] mb-3">Welcome back</p>
      <h1 className="serif text-4xl text-[#1a1a1a] mb-2">Log in</h1>
      <p className="text-[#6b6560] mb-8">Sign in to book tickets and manage your bookings.</p>

      {error && <div className="mb-4 p-3 rounded-md bg-[#fbeae6] border border-[#f2cfc6] text-[#a33a1f] text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium text-[#3d3a36] mb-1.5">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]" placeholder="you@example.com" />
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-[#3d3a36] mb-1.5">Password</span>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]" placeholder="Your password" />
        </label>
        <button type="submit" disabled={loading} className="w-full py-3 rounded-md bg-[#c45d2c] text-white font-medium hover:bg-[#a44a20] transition-colors disabled:opacity-60">
          {loading ? 'Signing in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-6 text-sm text-[#6b6560]">
        Don't have an account? <Link to="/register" className="text-[#c45d2c] underline underline-offset-4">Sign up</Link>
      </p>
    </div>
  );
}
