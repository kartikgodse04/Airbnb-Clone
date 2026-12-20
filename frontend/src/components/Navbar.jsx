
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
    House,
    Globe,
    Menu,
    CircleUserRound,
    LogOut,
    LogIn,
    UserPlus,
    LayoutDashboard,
    CalendarDays,
    Heart
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import SearchBar from './SearchBar';

import '../styles/Navbar.css';

function Navbar() {
    const { user, loading, logout } = useAuth();
    const navigate = useNavigate();

    const [menuOpen, setMenuOpen] = useState(false);

    // Logout user
    const handleLogout = () => {
        logout();
        setMenuOpen(false);
        navigate('/login');
    };

    return (
        <header className="navbar">

            {/* Airbnb Logo */}
            <Link to="/" className="navbar-logo">
                <House size={32} strokeWidth={2.5} />
                <span>airbnb</span>
            </Link>

            {/* Advanced Search Bar */}
            <SearchBar />

            {/* Navbar Right Section */}
            <div className="navbar-right">

                {/* Host Dashboard Link */}
                {user?.role === 'host' && (
                    <Link to="/host" className="host-link">
                        Host Dashboard
                    </Link>
                )}

                {/* Become a Host */}
                {!user && !loading && (
                    <Link to="/register" className="host-link">
                        Become a host
                    </Link>
                )}

                {/* Globe Icon */}
                <Globe size={21} />

                {/* Profile Menu */}
                <div className="profile-wrapper">

                    <button
                        type="button"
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

                    {/* Profile Dropdown */}
                    {menuOpen && !loading && (
                        <div className="profile-dropdown">

                            {user ? (
                                <>
                                    {/* User Information */}
                                    <div className="profile-user-info">

                                        <strong>{user.name}</strong>

                                        <span>{user.email}</span>

                                        <span className="user-role">
                                            {user.role}
                                        </span>

                                    </div>

                                    {/* My Wishlist */}
                                    <Link
                                        to="/wishlist"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <Heart size={18} />
                                        My Wishlist
                                    </Link>

                                    {/* Guest Bookings */}
                                    {user.role === 'guest' && (
                                        <Link
                                            to="/my-bookings"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            <CalendarDays size={18} />
                                            My Bookings
                                        </Link>
                                    )}

                                    {/* Host Dashboard */}
                                    {user.role === 'host' && (
                                        <Link
                                            to="/host"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            <LayoutDashboard size={18} />
                                            Host Dashboard
                                        </Link>
                                    )}

                                    {/* Logout */}
                                    <button
                                        type="button"
                                        className="logout-option"
                                        onClick={handleLogout}
                                    >
                                        <LogOut size={18} />
                                        Logout
                                    </button>

                                </>
                            ) : (
                                <>
                                    {/* Login */}
                                    <Link
                                        to="/login"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <LogIn size={18} />
                                        Login
                                    </Link>

                                    {/* Registration */}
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
