
import { useEffect, useState } from 'react';

import {
    Users,
    Search,
    UserRound,
    Building2,
    ShieldCheck,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Eye,
    X,
    AlertCircle,
    CalendarDays,
    Mail,
    Phone,
    MapPin
} from 'lucide-react';

import api from '../services/api';
import '../styles/AdminUsers.css';

const AdminUsers = () => {

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState('');
    const [role, setRole] = useState('all');
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedUser, setSelectedUser] = useState(null);
    const [refresh, setRefresh] = useState(0);
    const [stats, setStats] = useState(null);

    const [pagination, setPagination] = useState({
        totalUsers: 0,
        currentPage: 1,
        limit: 10,
        totalPages: 0
    });

    const limit = 10;

    // Fetch overall user statistics

    useEffect(() => {

        let active = true;

        api.get('/admin/dashboard')
            .then((response) => {
                if (active) {
                    setStats(response.data.stats);
                }
            })
            .catch(() => {
                if (active) {
                    setStats(null);
                }
            });

        return () => {
            active = false;
        };

    }, [refresh]);

    // Fetch users with search, filter and pagination

    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);
        setError('');

        const timer = setTimeout(async () => {

            try {

                const response = await api.get(
                    '/admin/users',
                    {
                        params: {
                            search: search.trim(),
                            role,
                            page,
                            limit
                        },
                        signal: controller.signal
                    }
                );

                if (!controller.signal.aborted) {
                    setUsers(response.data.users);
                    setPagination(response.data.pagination);
                }

            } catch (err) {

                if (!controller.signal.aborted) {

                    setUsers([]);

                    setError(
                        err.response?.data?.message ||
                        'Failed to fetch users'
                    );

                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };

    }, [search, role, page, refresh]);

    // Close user details using Escape

    useEffect(() => {

        const handleEscape = (event) => {

            if (event.key === 'Escape') {
                setSelectedUser(null);
            }

        };

        window.addEventListener('keydown', handleEscape);

        return () => {
            window.removeEventListener(
                'keydown',
                handleEscape
            );
        };

    }, []);

    // Search users

    const handleSearch = (event) => {
        setSearch(event.target.value);
        setPage(1);
    };

    // Filter users by role

    const handleRoleChange = (event) => {
        setRole(event.target.value);
        setPage(1);
    };

    // Refresh users

    const handleRefresh = () => {
        setPage(1);
        setRefresh((previous) => previous + 1);
    };

    // Format registration date

    const formatDate = (date) => {

        if (!date) return 'Not available';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Not available';
        }

        return parsedDate.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });

    };

    // Get profile image URL

    const getProfileImage = (image) => {

        if (!image) return null;

        const backendURL = (
            api.defaults.baseURL || ''
        ).replace(/\/api\/?$/, '');

        if (image.startsWith('/uploads/')) {
            return `${backendURL}${image}`;
        }

        return image;

    };

    // User avatar

    const renderAvatar = (user) => (

        <div className="au-avatar">

            {user.profileImage ? (

                <img
                    src={getProfileImage(user.profileImage)}
                    alt={user.name}
                    onError={(event) => {
                        event.currentTarget.style.display = 'none';
                    }}
                />

            ) : null}

            <UserRound size={22} />

        </div>

    );

    const statCards = [

        {
            title: 'Total Users',
            value: stats?.totalUsers,
            icon: Users,
            color: 'blue'
        },
        {
            title: 'Guests',
            value: stats?.totalGuests,
            icon: UserRound,
            color: 'cyan'
        },
        {
            title: 'Hosts',
            value: stats?.totalHosts,
            icon: Building2,
            color: 'purple'
        },
        {
            title: 'Admins',
            value: stats?.totalAdmins,
            icon: ShieldCheck,
            color: 'green'
        }

    ];

    return (

        <section className="au-container">

            {/* Page Header */}

            <div className="au-header">

                <div>

                    <span className="au-eyebrow">
                        ADMIN MANAGEMENT
                    </span>

                    <h1>User Management</h1>

                    <p>
                        View and manage registered Airbnb users.
                    </p>

                </div>

                <button
                    className="au-refresh-btn"
                    onClick={handleRefresh}
                    disabled={loading}
                >

                    <RefreshCw
                        size={18}
                        className={loading ? 'au-spin' : ''}
                    />

                    Refresh Users

                </button>

            </div>

            {/* Statistics Cards */}

            <div className="au-stats-grid">

                {statCards.map((card) => (

                    <div
                        className="au-stat-card"
                        key={card.title}
                    >

                        <div
                            className={`au-stat-icon ${card.color}`}
                        >
                            <card.icon size={25} />
                        </div>

                        <p>{card.title}</p>

                        <h2>{card.value ?? '—'}</h2>

                    </div>

                ))}

            </div>

            {/* Search and Filters */}

            <div className="au-table-card">

                <div className="au-toolbar">

                    <div className="au-search">

                        <Search size={20} />

                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            aria-label="Search users"
                            value={search}
                            maxLength={100}
                            onChange={handleSearch}
                        />

                        {search && (

                            <button
                                aria-label="Clear search"
                                onClick={() => {
                                    setSearch('');
                                    setPage(1);
                                }}
                            >
                                <X size={17} />
                            </button>

                        )}

                    </div>

                    <select
                        className="au-role-filter"
                        aria-label="Filter by user role"
                        value={role}
                        onChange={handleRoleChange}
                    >

                        <option value="all">All Roles</option>
                        <option value="guest">Guests</option>
                        <option value="host">Hosts</option>
                        <option value="admin">Admins</option>

                    </select>

                </div>

                {/* Loading State */}

                {loading && (

                    <div className="au-loading">

                        <RefreshCw
                            size={28}
                            className="au-spin"
                        />

                        <p>Loading users...</p>

                    </div>

                )}

                {/* Error State */}

                {!loading && error && (

                    <div className="au-error" role="alert">

                        <AlertCircle size={22} />

                        <p>{error}</p>

                        <button onClick={handleRefresh}>
                            Try Again
                        </button>

                    </div>

                )}

                {/* Empty State */}

                {!loading && !error && users.length === 0 && (

                    <div className="au-empty">

                        <Users size={48} />

                        <h3>No users found</h3>

                        <p>
                            Try changing your search or role filter.
                        </p>

                    </div>

                )}

                {/* Users Table */}

                {!loading && !error && users.length > 0 && (

                    <div className="au-table-wrapper">

                        <table className="au-table">

                            <thead>

                                <tr>
                                    <th>User</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Location</th>
                                    <th>Joined Date</th>
                                    <th>Actions</th>
                                </tr>

                            </thead>

                            <tbody>

                                {users.map((user) => (

                                    <tr key={user._id}>

                                        <td>

                                            <div className="au-user">

                                                {renderAvatar(user)}

                                                <span>{user.name}</span>

                                            </div>

                                        </td>

                                        <td>{user.email}</td>

                                        <td>

                                            <span
                                                className={`au-role-badge ${user.role}`}
                                            >
                                                {user.role}
                                            </span>

                                        </td>

                                        <td>
                                            {user.location || '—'}
                                        </td>

                                        <td>
                                            {formatDate(user.createdAt)}
                                        </td>

                                        <td>

                                            <button
                                                className="au-view-btn"
                                                onClick={() => {
                                                    setSelectedUser(user);
                                                }}
                                                title="View user details"
                                                aria-label={`View ${user.name}`}
                                            >

                                                <Eye size={17} />

                                                View

                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

                {/* Pagination */}

                {!loading && !error && (

                    <div className="au-pagination">

                        <p>

                            Showing{' '}

                            {users.length > 0
                                ? (page - 1) * limit + 1
                                : 0}

                            {' – '}

                            {users.length > 0
                                ? (page - 1) * limit + users.length
                                : 0}

                            {' of '}

                            {pagination.totalUsers} users

                        </p>

                        <div className="au-page-buttons">

                            <button
                                aria-label="Previous page"
                                disabled={page <= 1}
                                onClick={() => {
                                    setPage((previous) => previous - 1);
                                }}
                            >
                                <ChevronLeft size={19} />
                            </button>

                            <span>
                                {page} / {Math.max(1, pagination.totalPages)}
                            </span>

                            <button
                                aria-label="Next page"
                                disabled={page >= pagination.totalPages}
                                onClick={() => {
                                    setPage((previous) => previous + 1);
                                }}
                            >
                                <ChevronRight size={19} />
                            </button>

                        </div>

                    </div>

                )}

            </div>

            {/* User Details Modal */}

            {selectedUser && (

                <div
                    className="au-modal-overlay"
                    onClick={() => setSelectedUser(null)}
                >

                    <div
                        className="au-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="au-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >

                        <button
                            className="au-close-btn"
                            aria-label="Close user details"
                            onClick={() => setSelectedUser(null)}
                        >
                            <X size={23} />
                        </button>

                        <div className="au-modal-profile">

                            {renderAvatar(selectedUser)}

                            <h2 id="au-modal-title">
                                {selectedUser.name}
                            </h2>

                            <span
                                className={`au-role-badge ${selectedUser.role}`}
                            >
                                {selectedUser.role}
                            </span>

                        </div>

                        <div className="au-modal-details">

                            <div className="au-detail-row">

                                <Mail size={20} />

                                <div>
                                    <small>Email Address</small>
                                    <p>{selectedUser.email}</p>
                                </div>

                            </div>

                            <div className="au-detail-row">

                                <Phone size={20} />

                                <div>
                                    <small>Phone Number</small>
                                    <p>
                                        {selectedUser.phone || 'Not provided'}
                                    </p>
                                </div>

                            </div>

                            <div className="au-detail-row">

                                <MapPin size={20} />

                                <div>
                                    <small>Location</small>
                                    <p>
                                        {selectedUser.location || 'Not provided'}
                                    </p>
                                </div>

                            </div>

                            <div className="au-detail-row">

                                <CalendarDays size={20} />

                                <div>
                                    <small>Registration Date</small>
                                    <p>
                                        {formatDate(selectedUser.createdAt)}
                                    </p>
                                </div>

                            </div>

                        </div>

                        <button
                            className="au-modal-done"
                            onClick={() => setSelectedUser(null)}
                        >
                            Close Details
                        </button>

                    </div>

                </div>

            )}

        </section>

    );

};

export default AdminUsers;
