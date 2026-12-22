import {
    useState,
    useEffect,
    useRef
} from 'react';

import {
    Link,
    useNavigate,
    useLocation
} from 'react-router-dom';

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
    Heart,
    UserRound,
    ShieldCheck
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SearchBar from './SearchBar';

import '../styles/Navbar.css';

function Navbar() {

    const { user, loading, logout } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const profileRef = useRef(null);

    const [menuOpen, setMenuOpen] = useState(false);
    const [imageError, setImageError] = useState(false);

    // Close dropdown when route changes
    useEffect(() => {

        setMenuOpen(false);

    }, [location.pathname]);

    // Reset image error when profile photo changes
    useEffect(() => {

        setImageError(false);

    }, [user?.id, user?.profileImage]);

    // Close dropdown on outside click
    useEffect(() => {

        const handleOutsideClick = (event) => {

            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {

                setMenuOpen(false);
            }
        };

        const handleEscape = (event) => {

            if (event.key === 'Escape') {

                setMenuOpen(false);
            }
        };

        document.addEventListener(
            'mousedown',
            handleOutsideClick
        );

        document.addEventListener(
            'keydown',
            handleEscape
        );

        return () => {

            document.removeEventListener(
                'mousedown',
                handleOutsideClick
            );

            document.removeEventListener(
                'keydown',
                handleEscape
            );
        };

    }, []);

    // Get complete profile image URL
    const getProfileImageUrl = (imagePath) => {

        if (!imagePath) return '';

        const backendUrl = (
            api.defaults.baseURL ||
            'http://localhost:5000/api'
        ).replace(/\/api\/?$/, '');

        if (imagePath.startsWith('/uploads/')) {

            return `${backendUrl}${imagePath}`;
        }

        return imagePath;
    };

    const profileImageUrl = getProfileImageUrl(
        user?.profileImage
    );

    const hasProfileImage =
        Boolean(profileImageUrl) && !imageError;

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

                    <Link
                        to="/host"
                        className="host-link"
                    >
                        Host Dashboard
                    </Link>

                )}

                {/* Admin Dashboard Link */}
                {user?.role === 'admin' && (

                    <Link
                        to="/admin"
                        className="host-link"
                    >
                        Admin Dashboard
                    </Link>

                )}

                {/* Become a Host */}
                {!user && !loading && (

                    <Link
                        to="/register"
                        className="host-link"
                    >
                        Become a host
                    </Link>

                )}

                {/* Globe Icon */}
                <Globe size={21} />

                {/* Profile Menu */}
                <div
                    className="profile-wrapper"
                    ref={profileRef}
                >

                    <button
                        type="button"
                        className={`profile-menu ${
                            menuOpen ? 'menu-active' : ''
                        }`}
                        onClick={() =>
                            setMenuOpen((previous) => !previous)
                        }
                        aria-label="Account menu"
                        aria-expanded={menuOpen}
                        aria-controls="navbar-account-dropdown"
                    >

                        <Menu size={20} />

                        {user && (

                            <span className="navbar-user-name">
                                {user.name}
                            </span>

                        )}

                        {/* Dynamic profile photo */}
                        {user && hasProfileImage ? (

                            <img
                                src={profileImageUrl}
                                alt={`${user.name}'s profile`}
                                className="navbar-profile-avatar"
                                onError={() => setImageError(true)}
                            />

                        ) : (

                            <CircleUserRound size={29} />

                        )}

                    </button>

                    {/* Profile Dropdown */}
                    {menuOpen && !loading && (

                        <div
                            id="navbar-account-dropdown"
                            className="profile-dropdown"
                        >

                            {user ? (

                                <>

                                    {/* User Information */}
                                    <div className="profile-user-info">

                                        <div className="navbar-dropdown-user">

                                            <div className="navbar-dropdown-avatar">

                                                {hasProfileImage ? (

                                                    <img
                                                        src={profileImageUrl}
                                                        alt={`${user.name}'s profile`}
                                                        onError={() =>
                                                            setImageError(true)
                                                        }
                                                    />

                                                ) : (

                                                    <UserRound size={26} />

                                                )}

                                            </div>

                                            <div className="navbar-dropdown-details">

                                                <strong>
                                                    {user.name}
                                                </strong>

                                                <span>
                                                    {user.email}
                                                </span>

                                                <span className="user-role">
                                                    {user.role} Account
                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                    {/* My Profile */}
                                    <Link
                                        to="/profile"
                                        className={
                                            location.pathname === '/profile'
                                                ? 'dropdown-active'
                                                : ''
                                        }
                                        onClick={() => setMenuOpen(false)}
                                    >

                                        <UserRound size={18} />

                                        My Profile

                                    </Link>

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
                                            onClick={() =>
                                                setMenuOpen(false)
                                            }
                                        >

                                            <CalendarDays size={18} />

                                            My Bookings

                                        </Link>

                                    )}

                                    {/* Host Dashboard */}
                                    {user.role === 'host' && (

                                        <Link
                                            to="/host"
                                            onClick={() =>
                                                setMenuOpen(false)
                                            }
                                        >

                                            <LayoutDashboard size={18} />

                                            Host Dashboard

                                        </Link>

                                    )}

                                    {/* Admin Dashboard */}
                                    {user.role === 'admin' && (

                                        <Link
                                            to="/admin"
                                            className={
                                                location.pathname === '/admin'
                                                    ? 'dropdown-active'
                                                    : ''
                                            }
                                            onClick={() =>
                                                setMenuOpen(false)
                                            }
                                        >

                                            <ShieldCheck size={18} />

                                            Admin Dashboard

                                        </Link>

                                    )}

                                    <div className="navbar-dropdown-divider" />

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