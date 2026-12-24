import { useEffect, useState } from 'react';

import { Navigate } from 'react-router-dom';

import {
    LayoutDashboard,
    Users,
    House,
    CalendarCheck,
    Star,
    ShieldCheck,
    UserRound,
    Building2,
    Clock,
    CheckCircle,
    XCircle,
    RefreshCw,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import AdminUsers from './AdminUsers';
import AdminProperties from './AdminProperties';
import AdminBookings from './AdminBookings';

import '../styles/AdminDashboard.css';

function AdminDashboard() {

    const { user, loading } = useAuth();

    const [stats, setStats] = useState(null);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState('');

    // Active admin sidebar section

    const [activeSection, setActiveSection] =
        useState('dashboard');

    // Fetch dashboard statistics

    const fetchStats = async () => {

        try {

            setFetching(true);
            setError('');

            const response = await api.get(
                '/admin/dashboard'
            );

            setStats(response.data.stats);

        } catch (error) {

            setStats(null);

            setError(
                error.response?.data?.message ||
                'Failed to load dashboard statistics'
            );

        } finally {

            setFetching(false);

        }

    };

    useEffect(() => {

        if (
            !loading &&
            user?.role === 'admin' &&
            activeSection === 'dashboard'
        ) {

            fetchStats();

        }

    }, [loading, user?.id, user?.role, activeSection]);

    // Authentication and authorization

    if (loading) {

        return (
            <div className="admin-loading">
                Loading Admin Dashboard...
            </div>
        );

    }

    if (!user) {

        return <Navigate to="/login" replace />;

    }

    if (user.role !== 'admin') {

        return <Navigate to="/" replace />;

    }

    // Dashboard statistics cards

    const cards = [

        {
            title: 'Total Users',
            value: stats?.totalUsers,
            icon: Users,
            color: 'blue'
        },

        {
            title: 'Total Guests',
            value: stats?.totalGuests,
            icon: UserRound,
            color: 'cyan'
        },

        {
            title: 'Total Hosts',
            value: stats?.totalHosts,
            icon: Building2,
            color: 'purple'
        },

        {
            title: 'Total Admins',
            value: stats?.totalAdmins,
            icon: ShieldCheck,
            color: 'green'
        },

        {
            title: 'Total Properties',
            value: stats?.totalProperties,
            icon: House,
            color: 'pink'
        },

        {
            title: 'Total Bookings',
            value: stats?.totalBookings,
            icon: CalendarCheck,
            color: 'orange'
        },

        {
            title: 'Total Reviews',
            value: stats?.totalReviews,
            icon: Star,
            color: 'yellow'
        }

    ];

    // Booking status statistics

    const bookingStatuses = [

        {
            label: 'Pending',
            value: stats?.pendingBookings || 0,
            color: 'orange',
            icon: Clock
        },

        {
            label: 'Confirmed',
            value: stats?.confirmedBookings || 0,
            color: 'blue',
            icon: CalendarCheck
        },

        {
            label: 'Completed',
            value: stats?.completedBookings || 0,
            color: 'green',
            icon: CheckCircle
        },

        {
            label: 'Cancelled',
            value: stats?.cancelledBookings || 0,
            color: 'red',
            icon: XCircle
        }

    ];

    return (

        <div className="admin-layout">

            {/* Admin Sidebar */}

            <aside className="admin-sidebar">

                <div className="admin-brand">

                    <ShieldCheck size={30} />

                    <div>

                        <h2>Admin Panel</h2>

                        <span>Airbnb Management</span>

                    </div>

                </div>

                <div className="admin-menu-label">
                    MANAGEMENT
                </div>

                <nav
                    className="admin-menu"
                    aria-label="Admin navigation"
                >

                    {/* Dashboard Button */}

                    <button
                        type="button"
                        className={
                            `admin-menu-item ${
                                activeSection === 'dashboard'
                                    ? 'active'
                                    : ''
                            }`
                        }
                        aria-current={
                            activeSection === 'dashboard'
                                ? 'page'
                                : undefined
                        }
                        onClick={() => {
                            setActiveSection('dashboard');
                        }}
                    >

                        <LayoutDashboard size={20} />

                        Dashboard

                    </button>

                    {/* Users Button */}

                    <button
                        type="button"
                        className={
                            `admin-menu-item ${
                                activeSection === 'users'
                                    ? 'active'
                                    : ''
                            }`
                        }
                        aria-current={
                            activeSection === 'users'
                                ? 'page'
                                : undefined
                        }
                        onClick={() => {
                            setActiveSection('users');
                        }}
                    >

                        <Users size={20} />

                        Users

                    </button>

                    {/* Properties Button */}

                    <button
                        type="button"
                        className={
                            `admin-menu-item ${
                                activeSection === 'properties'
                                    ? 'active'
                                    : ''
                            }`
                        }
                        aria-current={
                            activeSection === 'properties'
                                ? 'page'
                                : undefined
                        }
                        onClick={() => {
                            setActiveSection('properties');
                        }}
                    >

                        <House size={20} />

                        Properties

                    </button>

                    {/* Bookings Button */}

                    <button
                        type="button"
                        className={
                            `admin-menu-item ${
                                activeSection === 'bookings'
                                    ? 'active'
                                    : ''
                            }`
                        }
                        aria-current={
                            activeSection === 'bookings'
                                ? 'page'
                                : undefined
                        }
                        onClick={() => {
                            setActiveSection('bookings');
                        }}
                    >

                        <CalendarCheck size={20} />

                        Bookings

                    </button>

                </nav>

                <div className="admin-sidebar-footer">

                    <ShieldCheck size={18} />

                    <span>Administrator Access</span>

                </div>

            </aside>

            {/* Admin Main Content */}

            <main className="admin-main">

                {/* User Management Section */}

                {activeSection === 'users' && (

                    <AdminUsers />

                )}

                {/* Property Management Section */}

                {activeSection === 'properties' && (

                    <AdminProperties />

                )}

                {/* Booking Management Section */}

                {activeSection === 'bookings' && (

                    <AdminBookings />

                )}

                {/* Dashboard Section */}

                {activeSection === 'dashboard' && (

                    <>

                        <header className="admin-header">

                            <div>

                                <span className="admin-eyebrow">
                                    MANAGEMENT OVERVIEW
                                </span>

                                <h1>Admin Dashboard</h1>

                                <p>
                                    Welcome back, {user.name}.
                                    Monitor your platform activity.
                                </p>

                            </div>

                            <button
                                className="admin-refresh-btn"
                                onClick={fetchStats}
                                disabled={fetching}
                            >

                                <RefreshCw
                                    size={18}
                                    className={
                                        fetching
                                            ? 'admin-spin'
                                            : ''
                                    }
                                />

                                Refresh Data

                            </button>

                        </header>

                        {/* Dashboard Error */}

                        {error && (

                            <div
                                className="admin-error"
                                role="alert"
                            >

                                <AlertCircle size={20} />

                                {error}

                            </div>

                        )}

                        {/* Dashboard Loading */}

                        {fetching ? (

                            <div className="admin-loading">

                                <RefreshCw
                                    size={25}
                                    className="admin-spin"
                                />

                                Loading dashboard statistics...

                            </div>

                        ) : stats && (

                            <>

                                {/* Statistics Cards */}

                                <section className="admin-stats-grid">

                                    {cards.map((card) => {

                                        const Icon = card.icon;

                                        return (

                                            <div
                                                className="admin-stat-card"
                                                key={card.title}
                                            >

                                                <div
                                                    className={
                                                        `admin-stat-icon ${card.color}`
                                                    }
                                                >

                                                    <Icon size={24} />

                                                </div>

                                                <p>{card.title}</p>

                                                <h2>
                                                    {card.value ?? 0}
                                                </h2>

                                                <span>
                                                    Live database count
                                                </span>

                                            </div>

                                        );

                                    })}

                                </section>

                                {/* Dashboard Analytics */}

                                <section className="admin-analytics-grid">

                                    {/* Booking Overview */}

                                    <div className="admin-panel">

                                        <h2>Booking Overview</h2>

                                        <p>
                                            Booking status distribution
                                        </p>

                                        <div className="admin-booking-chart">

                                            {bookingStatuses.map((item) => {

                                                const Icon = item.icon;

                                                const percentage =
                                                    stats.totalBookings > 0
                                                        ? (
                                                            item.value /
                                                            stats.totalBookings
                                                        ) * 100
                                                        : 0;

                                                return (

                                                    <div
                                                        className="admin-chart-row"
                                                        key={item.label}
                                                    >

                                                        <div className="admin-chart-label">

                                                            <span>

                                                                <Icon size={17} />

                                                                {item.label}

                                                            </span>

                                                            <strong>
                                                                {item.value}
                                                            </strong>

                                                        </div>

                                                        <div className="admin-chart-track">

                                                            <div
                                                                className={
                                                                    `admin-chart-fill ${item.color}`
                                                                }
                                                                style={{
                                                                    width: `${percentage}%`
                                                                }}
                                                            />

                                                        </div>

                                                    </div>

                                                );

                                            })}

                                        </div>

                                    </div>

                                    {/* Property Overview */}

                                    <div className="admin-panel">

                                        <h2>Property Overview</h2>

                                        <p>
                                            Property listing availability
                                        </p>

                                        <div className="admin-property-summary">

                                            <div className="admin-property-item">

                                                <div className="admin-stat-icon green">

                                                    <CheckCircle size={24} />

                                                </div>

                                                <div>

                                                    <span>
                                                        Available Properties
                                                    </span>

                                                    <h2>
                                                        {stats.availableProperties}
                                                    </h2>

                                                </div>

                                            </div>

                                            <div className="admin-property-item">

                                                <div className="admin-stat-icon red">

                                                    <XCircle size={24} />

                                                </div>

                                                <div>

                                                    <span>
                                                        Unavailable Properties
                                                    </span>

                                                    <h2>
                                                        {stats.unavailableProperties}
                                                    </h2>

                                                </div>

                                            </div>

                                        </div>

                                    </div>

                                </section>

                            </>

                        )}

                    </>

                )}

            </main>

        </div>

    );

}

export default AdminDashboard;