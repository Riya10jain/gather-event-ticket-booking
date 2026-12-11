import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLink = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'text-[#c45d2c]' : 'text-[#3d3a36] hover:text-[#c45d2c]'}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#faf8f4] text-[#1a1a1a]">
      <header className="sticky top-0 z-30 bg-[#faf8f4]/95 backdrop-blur border-b border-[#e6e1da]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-baseline gap-2 group">
            <span className="serif text-2xl tracking-tight text-[#1a1a1a]">Gather</span>
            <span className="hidden sm:inline text-[11px] tracking-[0.2em] uppercase text-[#8a847d]">tickets</span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/" className={navLink} end>Events</NavLink>
            {user && <NavLink to="/my-bookings" className={navLink}>My bookings</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin" className={navLink}>Admin</NavLink>}
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden md:inline text-sm text-[#6b6560]">
                  Hi, <span className="text-[#1a1a1a] font-medium">{user.name.split(' ')[0]}</span>
                  {user.role === 'admin' && <span className="ml-2 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1a1a1a] text-[#faf8f4]">admin</span>}
                </span>
                <button onClick={handleLogout} className="text-sm px-3 py-2 rounded-md border border-[#d9d3ca] hover:border-[#1a1a1a] transition-colors">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm px-3 py-2 text-[#3d3a36] hover:text-[#c45d2c]">Log in</Link>
                <Link to="/register" className="text-sm px-4 py-2 rounded-md bg-[#c45d2c] text-white hover:bg-[#a44a20] transition-colors font-medium">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#e6e1da] mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#8a847d]">
          <p><span className="serif text-[#1a1a1a]">Gather</span> &mdash; find your next experience.</p>
          <p>Built with care.</p>
        </div>
      </footer>
    </div>
  );
}
