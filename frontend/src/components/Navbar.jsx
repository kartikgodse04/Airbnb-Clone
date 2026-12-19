import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
    House,
    Search,
    Globe,
    Menu,
    CircleUserRound,
    LogOut,
    LogIn,
    UserPlus,
    LayoutDashboard,
    CalendarDays
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

import '../styles/Navbar.css';

function Navbar() {
    const { user, loading, logout } = useAuth();
    const navigate = useNavigate();

    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        setMenuOpen(false);
        navigate('/login');
    };

    return (
        <header className="navbar">

            <Link to="/" className="navbar-logo">
                <House size={32} strokeWidth={2.5} />
                <span>airbnb</span>
            </Link>

            <Link to="/" className="navbar-search">

                <span>Anywhere</span>

                <span className="search-divider"></span>

                <span>Any week</span>

                <span className="search-divider"></span>

                <span className="guest-text">
                    Add guests
                </span>

                <span className="search-icon">
                    <Search size={17} />
                </span>

            </Link>

            <div className="navbar-right">

                {user?.role === 'host' && (
                    <Link to="/host" className="host-link">
                        Host Dashboard
                    </Link>
                )}

                {!user && !loading && (
                    <Link to="/register" className="host-link">
                        Become a host
                    </Link>
                )}

                <Globe size={21} />

                <div className="profile-wrapper">

                    <button
                        className="profile-menu"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Account menu"
                        aria-expanded={menuOpen}
                    >
                        <Menu size={20} />

                        {user && (
                            <span className="navbar-user-name">
                                {user.name}
                            </span>
                        )}

                        <CircleUserRound size={29} />

                    </button>

                    {menuOpen && !loading && (
                        <div className="profile-dropdown">

                            {user ? (
                                <>
                                    <div className="profile-user-info">

                                        <strong>{user.name}</strong>

                                        <span>{user.email}</span>

                                        <span className="user-role">
                                            {user.role}
                                        </span>

                                    </div>

                                    {user.role === 'guest' && (
                                        <Link
                                            to="/my-bookings"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            <CalendarDays size={18} />
                                            My Bookings
                                        </Link>
                                    )}

                                    {user.role === 'host' && (
                                        <Link
                                            to="/host"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            <LayoutDashboard size={18} />
                                            Host Dashboard
                                        </Link>
                                    )}

                                    <button
                                        className="logout-option"
                                        onClick={handleLogout}
                                    >
                                        <LogOut size={18} />
                                        Logout
                                    </button>

                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <LogIn size={18} />
                                        Login
                                    </Link>

                                    <Link
                                        to="/register"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <UserPlus size={18} />
                                        Sign up
                                    </Link>
                                </>
                            )}

                        </div>
                    )}

                </div>

            </div>

        </header>
    );
}

export default Navbar;