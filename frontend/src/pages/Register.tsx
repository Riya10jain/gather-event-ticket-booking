import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api';
import { useAuth } from '../AuthContext';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [admin, setAdmin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await authApi.register({ name, email, password, role: admin ? 'admin' : 'user' });
      login(data.user, data.token);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <p className="text-[11px] tracking-[0.25em] uppercase text-[#8a847d] mb-3">Get started</p>
      <h1 className="serif text-4xl text-[#1a1a1a] mb-2">Create an account</h1>
      <p className="text-[#6b6560] mb-8">Join to discover events and book tickets.</p>

      {error && <div className="mb-4 p-3 rounded-md bg-[#fbeae6] border border-[#f2cfc6] text-[#a33a1f] text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium text-[#3d3a36] mb-1.5">Full name</span>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]" placeholder="Your name" />
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-[#3d3a36] mb-1.5">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]" placeholder="you@example.com" />
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-[#3d3a36] mb-1.5">Password</span>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]" placeholder="At least 6 characters" />
        </label>
        <label className="flex items-center gap-2 text-sm text-[#6b6560] pt-1">
          <input type="checkbox" checked={admin} onChange={(e) => setAdmin(e.target.checked)} className="accent-[#c45d2c] w-4 h-4" />
          Register as admin <span className="text-[#a39d95]">(for demo/testing)</span>
        </label>
        <button type="submit" disabled={loading} className="w-full py-3 rounded-md bg-[#c45d2c] text-white font-medium hover:bg-[#a44a20] transition-colors disabled:opacity-60">
          {loading ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-sm text-[#6b6560]">
        Already have an account? <Link to="/login" className="text-[#c45d2c] underline underline-offset-4">Log in</Link>
      </p>
    </div>
  );
}
