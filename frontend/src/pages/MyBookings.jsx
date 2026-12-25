
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
    CalendarDays,
    MapPin,
    Users,
    BedDouble,
    CalendarX,
    Clock,
    CalendarCheck,
    CheckCircle,
    CreditCard,
    Wallet,
    RefreshCw,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getImageUrl } from '../utils/imageUrl';

import '../styles/MyBookings.css';

function MyBookings() {

    const { user, loading: authLoading } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [cancellingId, setCancellingId] = useState(null);

    const [filter, setFilter] = useState('all');

    // Fetch guest bookings

    useEffect(() => {

        if (!user || user.role !== 'guest') {
            setBookings([]);
            return;
        }

        let active = true;

        const fetchBookings = async () => {

            setLoading(true);
            setError('');

            try {

                const response = await api.get(
                    '/bookings/my-bookings'
                );

                if (active) {
                    setBookings(response.data);
                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        'Unable to load bookings'
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchBookings();

        return () => {
            active = false;
        };

    }, [user]);

    // Cancel booking and update refund status

    const cancelBooking = async (id) => {

        if (cancellingId !== null) return;

        const booking = bookings.find(
            item => item._id === id
        );

        const confirmed = window.confirm(
            booking?.paymentStatus === 'paid'
                ? 'Cancel this booking and request a mock refund?'
                : 'Are you sure you want to cancel this booking?'
        );

        if (!confirmed) return;

        setCancellingId(id);
        setError('');
        setSuccess('');

        try {

            const response = await api.put(
                `/bookings/${id}/cancel`
            );

            const updatedBooking = response.data.booking;

            setBookings(previous =>
                previous.map(booking =>
                    booking._id === id
                        ? {
                            ...booking,
                            status: updatedBooking.status,
                            paymentStatus: updatedBooking.paymentStatus,
                            payment: updatedBooking.payment
                        }
                        : booking
                )
            );

            setSuccess(
                response.data.message ||
                'Booking cancelled successfully'
            );

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Failed to cancel booking'
            );

        } finally {

            setCancellingId(null);

        }

    };

    // Get payment status label

    const getPaymentStatus = (booking) => {

        const statuses = {
            paid: 'Paid',
            unpaid: 'Unpaid',
            refunded: 'Refunded',
            failed: 'Failed'
        };

        return statuses[booking.paymentStatus] ||
            'Not recorded';

    };

    // Check whether payment is allowed

    const canMakePayment = (booking) => {

        return (
            booking.status === 'pending' &&
            ['unpaid', 'failed'].includes(
                booking.paymentStatus
            ) &&
            new Date(booking.checkOut) > new Date()
        );

    };

    // Check whether cancellation is allowed

    const canCancelBooking = (booking) => {

        return (
            ['pending', 'confirmed'].includes(
                booking.status
            ) &&
            new Date(booking.checkOut) > new Date()
        );

    };

    // Format booking dates

    const formatDate = date => {

        return new Date(date).toLocaleDateString(
            'en-IN',
            {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                timeZone: 'UTC'
            }
        );

    };

    // Format currency

    const formatPrice = amount => {

        return Number(amount).toLocaleString('en-IN');

    };

    // Calculate total nights

    const calculateNights = (checkIn, checkOut) => {

        return Math.ceil(
            (new Date(checkOut) - new Date(checkIn)) /
            (1000 * 60 * 60 * 24)
        );

    };

    // Authentication loading

    if (authLoading) {

        return (
            <p className="bookings-message">
                Loading...
            </p>
        );

    }

    // Redirect unauthenticated users

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Only guests can access this page

    if (user.role !== 'guest') {
        return <Navigate to="/" replace />;
    }

    // Booking statistics

    const bookingStats = [
        {
            title: 'Total Bookings',
            status: 'all',
            count: bookings.length,
            icon: CalendarDays,
            color: 'pink'
        },
        {
            title: 'Pending',
            status: 'pending',
            count: bookings.filter(
                booking => booking.status === 'pending'
            ).length,
            icon: Clock,
            color: 'orange'
        },
        {
            title: 'Confirmed',
            status: 'confirmed',
            count: bookings.filter(
                booking => booking.status === 'confirmed'
            ).length,
            icon: CalendarCheck,
            color: 'green'
        },
        {
            title: 'Completed',
            status: 'completed',
            count: bookings.filter(
                booking => booking.status === 'completed'
            ).length,
            icon: CheckCircle,
            color: 'blue'
        },
        {
            title: 'Cancelled',
            status: 'cancelled',
            count: bookings.filter(
                booking => booking.status === 'cancelled'
            ).length,
            icon: CalendarX,
            color: 'red'
        }
    ];

    // Filter and sort bookings

    const filteredBookings = bookings
        .filter(booking =>
            filter === 'all' ||
            booking.status === filter
        )
        .sort((a, b) =>
            new Date(b.createdAt) -
            new Date(a.createdAt)
        );

    return (

        <main className="my-bookings-page">

            {/* Back to properties */}

            <Link
                to="/"
                className="bookings-back"
            >
                ← Back to properties
            </Link>

            {/* Page heading */}

            <div className="bookings-heading">

                <span className="guest-workspace-label">
                    GUEST WORKSPACE
                </span>

                <h1>My Bookings</h1>

                <p>
                    View and manage your reservations.
                </p>

            </div>

            {/* Booking statistics cards */}

            {!loading && (

                <div className="guest-booking-stats">

                    {bookingStats.map(stat => {

                        const Icon = stat.icon;

                        return (

                            <button
                                type="button"
                                key={stat.status}
                                className={
                                    `guest-stat-card ${stat.color}
                                    ${filter === stat.status
                                        ? 'selected'
                                        : ''}`
                                }
                                aria-pressed={
                                    filter === stat.status
                                }
                                onClick={() =>
                                    setFilter(stat.status)
                                }
                            >

                                <div
                                    className={`guest-stat-icon ${stat.color}`}
                                >

                                    <Icon size={24} />

                                </div>

                                <span>
                                    {stat.title}
                                </span>

                                <h2>
                                    {stat.count}
                                </h2>

                            </button>

                        );

                    })}

                </div>

            )}

            {/* Booking filters */}

            {!loading && (

                <div className="guest-booking-filters">

                    {bookingStats.map(stat => (

                        <button
                            type="button"
                            key={stat.status}
                            className={
                                filter === stat.status
                                    ? 'guest-filter-button active'
                                    : 'guest-filter-button'
                            }
                            aria-pressed={
                                filter === stat.status
                            }
                            onClick={() =>
                                setFilter(stat.status)
                            }
                        >

                            {stat.status === 'all'
                                ? 'All'
                                : stat.title}

                            <span>
                                {stat.count}
                            </span>

                        </button>

                    ))}

                </div>

            )}

            {/* Error message */}

            {error && (

                <div
                    className="bookings-error"
                    role="alert"
                >

                    {error}

                </div>

            )}

            {/* Success message */}

            {success && (

                <div
                    className="bookings-success"
                    role="status"
                >

                    ✓ {success}

                </div>

            )}

            {/* Loading state */}

            {loading ? (

                <p className="bookings-message">
                    Loading bookings...
                </p>

            ) : filteredBookings.length === 0 ? (

                /* Empty booking state */

                <div className="empty-bookings">

                    <CalendarX size={55} />

                    <h2>

                        {filter === 'all'
                            ? 'No bookings yet'
                            : `No ${filter} bookings`}

                    </h2>

                    <p>

                        {filter === 'all'
                            ? 'Explore beautiful properties and book your first stay.'
                            : 'Bookings with this status will appear here.'}

                    </p>

                    {filter === 'all' ? (

                        <Link
                            to="/"
                            className="explore-button"
                        >

                            Explore properties

                        </Link>

                    ) : (

                        <button
                            type="button"
                            className="explore-button"
                            onClick={() => setFilter('all')}
                        >

                            View all bookings

                        </button>

                    )}

                </div>

            ) : (

                /* Booking cards */

                <div className="bookings-grid">

                    {filteredBookings.map(booking => {

                        const property = booking.property;

                        const nights = calculateNights(
                            booking.checkIn,
                            booking.checkOut
                        );

                        return (

                            <article
                                className="my-booking-card"
                                key={booking._id}
                            >

                                {/* Property information */}

                                <div className="booking-property">

                                    {property?.images?.[0] ? (

                                        <img
                                            src={getImageUrl(
                                                property.images[0]
                                            )}
                                            alt={property.title}
                                        />

                                    ) : (

                                        <div className="booking-image-placeholder">

                                            No image

                                        </div>

                                    )}

                                    <div className="booking-property-info">

                                        <span
                                            className={`booking-status ${booking.status}`}
                                        >

                                            {booking.status}

                                        </span>

                                        <h2>

                                            {property?.title ||
                                                'Property unavailable'}

                                        </h2>

                                        <p>

                                            <MapPin size={16} />

                                            {property?.location ||
                                                'Location unavailable'}

                                        </p>

                                        <p>

                                            <BedDouble size={16} />

                                            {property?.category || 'Stay'}

                                        </p>

                                    </div>

                                </div>

                                {/* Booking information */}

                                <div className="booking-information">

                                    {/* Check-in */}

                                    <div>

                                        <span>

                                            <CalendarDays size={16} />

                                            Check-in

                                        </span>

                                        <strong>

                                            {formatDate(booking.checkIn)}

                                        </strong>

                                    </div>

                                    {/* Checkout */}

                                    <div>

                                        <span>

                                            <CalendarDays size={16} />

                                            Checkout

                                        </span>

                                        <strong>

                                            {formatDate(booking.checkOut)}

                                        </strong>

                                    </div>

                                    {/* Guests */}

                                    <div>

                                        <span>

                                            <Users size={16} />

                                            Guests

                                        </span>

                                        <strong>

                                            {booking.guests}

                                        </strong>

                                    </div>

                                    {/* Duration */}

                                    <div>

                                        <span>

                                            <Clock size={16} />

                                            Duration

                                        </span>

                                        <strong>

                                            {nights} {nights === 1
                                                ? 'night'
                                                : 'nights'}

                                        </strong>

                                    </div>

                                </div>

                                {/* Payment details section */}

                                <div className="booking-payment-section">

                                    <div className="booking-payment-heading">

                                        <CreditCard size={20} />

                                        <h3>
                                            Payment Details
                                        </h3>

                                    </div>

                                    {/* Payment status */}

                                    <div className="booking-payment-row">

                                        <span>
                                            Payment status
                                        </span>

                                        <strong
                                            className={
                                                `payment-status-badge ${
                                                    booking.paymentStatus ||
                                                    'unknown'
                                                }`
                                            }
                                        >

                                            {getPaymentStatus(booking)}

                                        </strong>

                                    </div>

                                    {/* Paid message */}

                                    {booking.paymentStatus === 'paid' && (

                                        <div className="payment-info-message paid">

                                            <CheckCircle size={17} />

                                            <span>

                                                Mock payment completed successfully

                                            </span>

                                        </div>

                                    )}

                                    {/* Host confirmation message */}

                                    {booking.paymentStatus === 'paid' &&
                                        booking.status === 'pending' && (

                                            <div className="payment-host-message">

                                                <Clock size={16} />

                                                <span>

                                                    Awaiting host confirmation

                                                </span>

                                            </div>

                                        )}

                                    {/* Unpaid message */}

                                    {booking.paymentStatus === 'unpaid' &&
                                        booking.status === 'pending' && (

                                            <div className="payment-info-message unpaid">

                                                <Wallet size={17} />

                                                <span>

                                                    Payment is pending

                                                </span>

                                            </div>

                                        )}

                                    {/* Refunded message */}

                                    {booking.paymentStatus === 'refunded' && (

                                        <div className="payment-info-message refunded">

                                            <RefreshCw size={17} />

                                            <span>

                                                Mock payment refunded successfully

                                            </span>

                                        </div>

                                    )}

                                    {/* Failed payment message */}

                                    {booking.paymentStatus === 'failed' && (

                                        <div className="payment-info-message failed">

                                            <AlertCircle size={17} />

                                            <span>

                                                Payment failed

                                            </span>

                                        </div>

                                    )}

                                    {/* Pay Now and Retry Payment */}

                                    {canMakePayment(booking) &&
                                        cancellingId !== booking._id && (

                                            <Link
                                                to={`/payment/${booking._id}`}
                                                className="booking-pay-button"
                                            >

                                                <Wallet size={18} />

                                                {booking.paymentStatus === 'failed'
                                                    ? 'Retry Payment'
                                                    : 'Pay Now'}

                                                {' · ₹'}

                                                {formatPrice(
                                                    booking.totalPrice
                                                )}

                                            </Link>

                                        )}

                                    {/* View payment details */}

                                    {['paid', 'refunded'].includes(
                                        booking.paymentStatus
                                    ) && (

                                        <Link
                                            to={`/payment/${booking._id}`}
                                            className="booking-payment-details-button"
                                        >

                                            <CreditCard size={16} />

                                            View Payment Details

                                        </Link>

                                    )}

                                </div>

                                {/* Booking card footer */}

                                <div className="booking-card-footer">

                                    {/* Total amount */}

                                    <div className="booking-amount">

                                        <span>
                                            Total amount
                                        </span>

                                        <h2>

                                            ₹{formatPrice(
                                                booking.totalPrice
                                            )}

                                        </h2>

                                    </div>

                                    {/* Booking actions */}

                                    <div className="booking-actions">

                                        {/* View property */}

                                        {property?._id && (

                                            <Link
                                                to={`/property/${property._id}`}
                                                className="view-property-button"
                                            >

                                                View Property

                                            </Link>

                                        )}

                                        {/* Cancel booking */}

                                        {canCancelBooking(booking) && (

                                            <button
                                                type="button"
                                                className="cancel-booking-button"
                                                disabled={cancellingId !== null}
                                                onClick={() =>
                                                    cancelBooking(booking._id)
                                                }
                                            >

                                                {cancellingId === booking._id
                                                    ? 'Cancelling...'
                                                    : 'Cancel Booking'}

                                            </button>

                                        )}

                                    </div>

                                </div>

                            </article>

                        );

                    })}

                </div>

            )}

        </main>

    );

}

export default MyBookings;
