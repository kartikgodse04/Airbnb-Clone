import { useEffect, useState } from 'react';

import {
    CalendarCheck,
    Clock,
    CheckCircle,
    XCircle,
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Eye,
    X,
    AlertCircle,
    MapPin,
    Users,
    UserRound,
    CalendarDays,
    IndianRupee
} from 'lucide-react';

import api from '../services/api';
import '../styles/AdminBookings.css';

const formatPrice = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount ?? 0);
};

const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
    });
};

const getNights = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return 0;

    return Math.max(
        0,
        Math.ceil(
            (new Date(checkOut) - new Date(checkIn)) /
            86400000
        )
    );
};

const getImageUrl = (image) => {
    if (!image) return '/images/villa.jpg';

    if (image.startsWith('/uploads/')) {
        const backendUrl = api.defaults.baseURL.replace(
            /\/api\/?$/,
            ''
        );

        return `${backendUrl}${image}`;
    }

    return image;
};

const handleImageError = (event) => {
    const image = event.currentTarget;

    if (image.dataset.fallback === 'true') {
        image.style.visibility = 'hidden';
        return;
    }

    image.dataset.fallback = 'true';
    image.src = '/images/villa.jpg';
};

function AdminBookings() {

    const [bookings, setBookings] = useState([]);
    const [stats, setStats] = useState(null);
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);
    const [refresh, setRefresh] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedBooking, setSelectedBooking] =
        useState(null);

    const limit = 10;

    const [pagination, setPagination] = useState({
        totalBookings: 0,
        currentPage: 1,
        totalPages: 0
    });

    // Fetch dashboard statistics

    useEffect(() => {

        const controller = new AbortController();

        const fetchStats = async () => {

            try {

                const response = await api.get(
                    '/admin/dashboard',
                    { signal: controller.signal }
                );

                if (!controller.signal.aborted) {
                    setStats(response.data.stats);
                }

            } catch {

                if (!controller.signal.aborted) {
                    setStats(null);
                }

            }

        };

        fetchStats();

        return () => controller.abort();

    }, [refresh]);

    // Fetch all bookings

    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);
        setError('');

        const timer = setTimeout(async () => {

            try {

                const response = await api.get(
                    '/admin/bookings',
                    {
                        params: {
                            search: search.trim(),
                            status,
                            page,
                            limit
                        },
                        signal: controller.signal
                    }
                );

                if (!controller.signal.aborted) {

                    setBookings(
                        response.data.bookings || []
                    );

                    setPagination(
                        response.data.pagination
                    );

                }

            } catch (error) {

                if (!controller.signal.aborted) {

                    setBookings([]);

                    setPagination({
                        totalBookings: 0,
                        currentPage: page,
                        totalPages: 0
                    });

                    setError(
                        error.response?.data?.message ||
                        'Failed to fetch bookings'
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

    }, [search, status, page, refresh]);

    // Close modal using Escape

    useEffect(() => {

        if (!selectedBooking) return;

        const handleEscape = (event) => {

            if (event.key === 'Escape') {
                setSelectedBooking(null);
            }

        };

        document.addEventListener(
            'keydown',
            handleEscape
        );

        return () => {

            document.removeEventListener(
                'keydown',
                handleEscape
            );

        };

    }, [selectedBooking]);

    const handleSearch = (event) => {
        setSearch(event.target.value);
        setPage(1);
    };

    const handleStatus = (event) => {
        setStatus(event.target.value);
        setPage(1);
    };

    const clearFilters = () => {
        setSearch('');
        setStatus('all');
        setPage(1);
    };

    const handleRefresh = () => {
        setRefresh(previous => previous + 1);
    };

    const statCards = [
        {
            title: 'Total Bookings',
            value: stats?.totalBookings,
            icon: CalendarCheck,
            color: 'blue'
        },
        {
            title: 'Pending',
            value: stats?.pendingBookings,
            icon: Clock,
            color: 'orange'
        },
        {
            title: 'Confirmed',
            value: stats?.confirmedBookings,
            icon: CalendarCheck,
            color: 'purple'
        },
        {
            title: 'Completed',
            value: stats?.completedBookings,
            icon: CheckCircle,
            color: 'green'
        },
        {
            title: 'Cancelled',
            value: stats?.cancelledBookings,
            icon: XCircle,
            color: 'red'
        }
    ];

    const firstRecord = bookings.length
        ? (pagination.currentPage - 1) * limit + 1
        : 0;

    const lastRecord = bookings.length
        ? firstRecord + bookings.length - 1
        : 0;

    return (

        <div className="ab-container">

            {/* Header */}

            <div className="ab-header">

                <div>

                    <h1>Booking Management</h1>

                    <p>
                        Monitor all reservations across
                        the platform.
                    </p>

                </div>

                <button
                    className="ab-refresh-button"
                    onClick={handleRefresh}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh Bookings
                </button>

            </div>

            {/* Statistics */}

            <div className="ab-stats-grid">

                {statCards.map(card => {

                    const Icon = card.icon;

                    return (

                        <div
                            className="ab-stat-card"
                            key={card.title}
                        >

                            <div
                                className={
                                    `ab-stat-icon ${card.color}`
                                }
                            >
                                <Icon size={23} />
                            </div>

                            <div className="ab-stat-info">

                                <span>{card.title}</span>

                                <h2>{card.value ?? '—'}</h2>

                            </div>

                        </div>

                    );

                })}

            </div>

            {/* Search and Filters */}

            <div className="ab-panel">

                <div className="ab-toolbar">

                    <div className="ab-search">

                        <Search size={19} />

                        <input
                            type="text"
                            aria-label="Search bookings"
                            placeholder="Search guest, host, property or booking ID..."
                            value={search}
                            onChange={handleSearch}
                            maxLength={100}
                        />

                    </div>

                    <select
                        className="ab-select"
                        aria-label="Booking status"
                        value={status}
                        onChange={handleStatus}
                    >

                        <option value="all">
                            All Statuses
                        </option>

                        <option value="pending">
                            Pending
                        </option>

                        <option value="confirmed">
                            Confirmed
                        </option>

                        <option value="completed">
                            Completed
                        </option>

                        <option value="cancelled">
                            Cancelled
                        </option>

                    </select>

                    <button
                        className="ab-clear-button"
                        onClick={clearFilters}
                    >
                        Clear Filters
                    </button>

                </div>

                {/* Loading and Error States */}

                {loading ? (

                    <div className="ab-state">

                        <RefreshCw
                            size={30}
                            className="ab-spinner"
                        />

                        <p>Loading bookings...</p>

                    </div>

                ) : error ? (

                    <div
                        className="ab-state ab-error"
                        role="alert"
                    >

                        <AlertCircle size={32} />

                        <p>{error}</p>

                        <button
                            className="ab-refresh-button"
                            onClick={handleRefresh}
                        >
                            Try Again
                        </button>

                    </div>

                ) : bookings.length === 0 ? (

                    <div className="ab-state">

                        <CalendarDays size={42} />

                        <h3>No bookings found</h3>

                        <p>
                            Try changing your search or filters.
                        </p>

                        <button
                            className="ab-clear-button"
                            onClick={clearFilters}
                        >
                            Clear Filters
                        </button>

                    </div>

                ) : (

                    <div className="ab-table-wrapper">

                        <table className="ab-table">

                            <thead>

                                <tr>

                                    <th>Property</th>
                                    <th>Guest</th>
                                    <th>Host</th>
                                    <th>Check-in</th>
                                    <th>Check-out</th>
                                    <th>Guests</th>
                                    <th>Total Amount</th>
                                    <th>Status</th>
                                    <th>Actions</th>

                                </tr>

                            </thead>

                            <tbody>

                                {bookings.map(booking => (

                                    <tr key={booking._id}>

                                        <td>

                                            <div className="ab-property">

                                                <img
                                                    src={getImageUrl(
                                                        booking.property?.images?.[0]
                                                    )}
                                                    alt="Property"
                                                    onError={handleImageError}
                                                />

                                                <div>

                                                    <strong>
                                                        {booking.property?.title ||
                                                            'Property unavailable'}
                                                    </strong>

                                                    <small>
                                                        {booking.property?.location ||
                                                            'N/A'}
                                                    </small>

                                                </div>

                                            </div>

                                        </td>

                                        <td>

                                            <div className="ab-person">

                                                <strong>
                                                    {booking.guest?.name || 'N/A'}
                                                </strong>

                                                <small>
                                                    {booking.guest?.email || 'N/A'}
                                                </small>

                                            </div>

                                        </td>

                                        <td>

                                            <div className="ab-person">

                                                <strong>
                                                    {booking.property?.host?.name ||
                                                        'N/A'}
                                                </strong>

                                                <small>
                                                    {booking.property?.host?.email ||
                                                        'N/A'}
                                                </small>

                                            </div>

                                        </td>

                                        <td>
                                            {formatDate(booking.checkIn)}
                                        </td>

                                        <td>
                                            {formatDate(booking.checkOut)}
                                        </td>

                                        <td>{booking.guests}</td>

                                        <td className="ab-amount">

                                            {formatPrice(
                                                booking.totalPrice
                                            )}

                                        </td>

                                        <td>

                                            <span
                                                className={
                                                    `ab-status ${booking.status}`
                                                }
                                            >
                                                {booking.status}
                                            </span>

                                        </td>

                                        <td>

                                            <button
                                                className="ab-view-button"
                                                onClick={() =>
                                                    setSelectedBooking(booking)
                                                }
                                            >
                                                <Eye size={16} />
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

                <div className="ab-pagination">

                    <p>

                        Showing {firstRecord} – {lastRecord}
                        {' of '}
                        {pagination.totalBookings} bookings

                    </p>

                    <div className="ab-pagination-buttons">

                        <button
                            onClick={() =>
                                setPage(previous =>
                                    Math.max(1, previous - 1)
                                )
                            }
                            disabled={page <= 1 || loading}
                        >

                            <ChevronLeft size={17} />
                            Previous

                        </button>

                        <span>

                            {pagination.totalPages ? page : 0}
                            {' / '}
                            {pagination.totalPages}

                        </span>

                        <button
                            onClick={() =>
                                setPage(previous => previous + 1)
                            }
                            disabled={
                                loading ||
                                page >= pagination.totalPages
                            }
                        >

                            Next
                            <ChevronRight size={17} />

                        </button>

                    </div>

                </div>

            </div>

            {/* Booking Details Modal */}

            {selectedBooking && (

                <div
                    className="ab-modal-overlay"
                    onClick={() => setSelectedBooking(null)}
                >

                    <div
                        className="ab-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ab-modal-title"
                        onClick={event => event.stopPropagation()}
                    >

                        <div className="ab-modal-header">

                            <div>

                                <h2 id="ab-modal-title">
                                    Booking Details
                                </h2>

                                <p>
                                    Complete reservation information
                                </p>

                            </div>

                            <button
                                className="ab-close-button"
                                aria-label="Close booking details"
                                onClick={() => setSelectedBooking(null)}
                            >
                                <X size={23} />
                            </button>

                        </div>

                        <img
                            className="ab-modal-cover"
                            src={getImageUrl(
                                selectedBooking.property?.images?.[0]
                            )}
                            alt="Booked property"
                            onError={handleImageError}
                        />

                        <div className="ab-modal-body">

                            <div className="ab-modal-title-row">

                                <div>

                                    <h2>

                                        {selectedBooking.property?.title ||
                                            'Property unavailable'}

                                    </h2>

                                    <p className="ab-location">

                                        <MapPin size={16} />

                                        {selectedBooking.property?.location ||
                                            'N/A'}

                                    </p>

                                </div>

                                <span
                                    className={
                                        `ab-status ${selectedBooking.status}`
                                    }
                                >

                                    {selectedBooking.status}

                                </span>

                            </div>

                            <div className="ab-booking-id">

                                <span>Booking ID</span>

                                <strong>
                                    {selectedBooking._id}
                                </strong>

                            </div>

                            <div className="ab-details-grid">

                                <div className="ab-detail-card">

                                    <CalendarDays size={20} />

                                    <span>Check-in</span>

                                    <strong>

                                        {formatDate(
                                            selectedBooking.checkIn
                                        )}

                                    </strong>

                                </div>

                                <div className="ab-detail-card">

                                    <CalendarDays size={20} />

                                    <span>Check-out</span>

                                    <strong>

                                        {formatDate(
                                            selectedBooking.checkOut
                                        )}

                                    </strong>

                                </div>

                                <div className="ab-detail-card">

                                    <Clock size={20} />

                                    <span>Total Nights</span>

                                    <strong>

                                        {getNights(
                                            selectedBooking.checkIn,
                                            selectedBooking.checkOut
                                        )}

                                    </strong>

                                </div>

                                <div className="ab-detail-card">

                                    <Users size={20} />

                                    <span>Total Guests</span>

                                    <strong>
                                        {selectedBooking.guests}
                                    </strong>

                                </div>

                            </div>

                            {/* Booking Amount */}

                            <div className="ab-price-box">

                                <IndianRupee size={25} />

                                <div>

                                    <span>Total Booking Amount</span>

                                    <h2>

                                        {formatPrice(
                                            selectedBooking.totalPrice
                                        )}

                                    </h2>

                                    <small>
                                        Reservation value, not payment confirmation
                                    </small>

                                </div>

                            </div>

                            {/* Guest Information */}

                            <div className="ab-info-section">

                                <h3>

                                    <UserRound size={20} />
                                    Guest Information

                                </h3>

                                <div className="ab-info-row">

                                    <span>Guest Name</span>

                                    <strong>

                                        {selectedBooking.guest?.name ||
                                            'N/A'}

                                    </strong>

                                </div>

                                <div className="ab-info-row">

                                    <span>Email</span>

                                    <strong>

                                        {selectedBooking.guest?.email ||
                                            'N/A'}

                                    </strong>

                                </div>

                                <div className="ab-info-row">

                                    <span>Phone</span>

                                    <strong>

                                        {selectedBooking.guest?.phone ||
                                            'Not provided'}

                                    </strong>

                                </div>

                            </div>

                            {/* Host Information */}

                            <div className="ab-info-section">

                                <h3>

                                    <UserRound size={20} />
                                    Host Information

                                </h3>

                                <div className="ab-info-row">

                                    <span>Host Name</span>

                                    <strong>

                                        {selectedBooking.property?.host?.name ||
                                            'N/A'}

                                    </strong>

                                </div>

                                <div className="ab-info-row">

                                    <span>Email</span>

                                    <strong>

                                        {selectedBooking.property?.host?.email ||
                                            'N/A'}

                                    </strong>

                                </div>

                            </div>

                            {/* Booking Timeline */}

                            <div className="ab-info-section">

                                <h3>

                                    <CalendarCheck size={20} />
                                    Booking Timeline

                                </h3>

                                <div className="ab-info-row">

                                    <span>Booked On</span>

                                    <strong>

                                        {formatDate(
                                            selectedBooking.createdAt
                                        )}

                                    </strong>

                                </div>

                                <div className="ab-info-row">

                                    <span>Last Updated</span>

                                    <strong>

                                        {formatDate(
                                            selectedBooking.updatedAt
                                        )}

                                    </strong>

                                </div>

                            </div>

                            <button
                                className="ab-modal-close"
                                onClick={() =>
                                    setSelectedBooking(null)
                                }
                            >
                                Close Details
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default AdminBookings;