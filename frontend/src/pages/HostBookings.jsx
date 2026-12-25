
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
    CalendarDays,
    Users,
    MapPin,
    CheckCircle,
    XCircle,
    Clock,
    Mail,
    CreditCard,
    Wallet,
    RefreshCw,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getImageUrl } from '../utils/imageUrl';

import '../styles/HostBookings.css';

function HostBookings() {

    const { user, loading: authLoading } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [filter, setFilter] = useState('all');
    const [updating, setUpdating] = useState(null);

    // Fetch host bookings

    useEffect(() => {

        if (authLoading || user?.role !== 'host') {
            return;
        }

        let active = true;

        const loadBookings = async () => {

            try {

                setLoading(true);
                setError('');

                const response = await api.get(
                    '/host/bookings'
                );

                if (active) {
                    setBookings(response.data);
                }

            } catch (error) {

                if (active) {

                    setError(
                        error.response?.data?.message ||
                        'Failed to load bookings'
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadBookings();

        return () => {
            active = false;
        };

    }, [user, authLoading]);

    // Update booking status

    const updateStatus = async (id, status) => {

        if (updating !== null) return;

        const selectedBooking = bookings.find(
            booking => booking._id === id
        );

        if (!selectedBooking) {
            setError('Booking not found');
            return;
        }

        // Prevent confirmation without payment

        if (
            status === 'confirmed' &&
            selectedBooking.paymentStatus !== 'paid'
        ) {

            setSuccess('');

            setError(
                'Guest payment is required before confirmation.'
            );

            return;
        }

        // Confirmation message

        const confirmed = window.confirm(

            status === 'cancelled' &&
            selectedBooking.paymentStatus === 'paid'

                ? 'Cancel this booking and issue a mock refund?'

                : `Are you sure you want to mark this booking as ${status}?`

        );

        if (!confirmed) {
            return;
        }

        try {

            setUpdating(id);
            setError('');
            setSuccess('');

            const response = await api.put(
                `/host/bookings/${id}/status`,
                { status }
            );

            const updatedBooking = response.data.booking;

            setBookings(previous =>
                previous.map(booking =>
                    booking._id === id
                        ? {
                            ...booking,
                            ...updatedBooking,
                            property:
                                updatedBooking.property &&
                                typeof updatedBooking.property === 'object'
                                    ? updatedBooking.property
                                    : booking.property,
                            guest:
                                updatedBooking.guest &&
                                typeof updatedBooking.guest === 'object'
                                    ? updatedBooking.guest
                                    : booking.guest
                        }
                        : booking
                )
            );

            setSuccess(
                response.data.message ||
                'Booking updated successfully'
            );

        } catch (error) {

            setError(
                error.response?.data?.message ||
                'Failed to update booking'
            );

        } finally {

            setUpdating(null);

        }

    };

    // Format booking date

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

    // Format amount

    const formatPrice = amount => {

        return Number(amount).toLocaleString('en-IN');

    };

    // Payment status labels

    const paymentLabels = {
        paid: 'Paid',
        unpaid: 'Unpaid',
        refunded: 'Refunded',
        failed: 'Failed',
        unknown: 'Not recorded'
    };

    // Authentication loading

    if (authLoading) {

        return (
            <p className="host-message">
                Loading...
            </p>
        );

    }

    // Redirect unauthenticated users

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Host access only

    if (user.role !== 'host') {
        return <Navigate to="/" replace />;
    }

    // Filter bookings

    const filteredBookings = bookings.filter(
        booking =>
            filter === 'all' ||
            booking.status === filter
    );

    const filters = [
        'all',
        'pending',
        'confirmed',
        'completed',
        'cancelled'
    ];

    return (

        <main className="host-bookings-page">

            {/* Back to dashboard */}

            <Link
                to="/host"
                className="host-bookings-back"
            >
                ← Back to dashboard
            </Link>

            {/* Page header */}

            <div className="host-bookings-header">

                <span className="host-bookings-label">
                    HOST WORKSPACE
                </span>

                <h1>Manage Bookings</h1>

                <p>
                    View and manage reservations
                    for your properties.
                </p>

            </div>

            {/* Booking statistics */}

            <div className="host-booking-summary">

                {filters.map(status => (

                    <button
                        type="button"
                        key={status}
                        className={
                            filter === status
                                ? 'booking-filter active'
                                : 'booking-filter'
                        }
                        aria-pressed={filter === status}
                        onClick={() => setFilter(status)}
                    >

                        <span>{status}</span>

                        <strong>

                            {
                                status === 'all'
                                    ? bookings.length
                                    : bookings.filter(
                                        booking =>
                                            booking.status === status
                                    ).length
                            }

                        </strong>

                    </button>

                ))}

            </div>

            {/* Success message */}

            {success && (

                <div
                    className="booking-success"
                    role="status"
                >

                    <CheckCircle size={20} />

                    {success}

                </div>

            )}

            {/* Error message */}

            {error && (

                <div
                    className="booking-error"
                    role="alert"
                >

                    <XCircle size={20} />

                    {error}

                </div>

            )}

            {/* Loading and empty states */}

            {loading ? (

                <p className="host-bookings-empty">
                    Loading bookings...
                </p>

            ) : filteredBookings.length === 0 ? (

                <div className="host-bookings-empty">

                    <CalendarDays size={45} />

                    <h3>No bookings found</h3>

                    <p>
                        Reservations will appear here.
                    </p>

                </div>

            ) : (

                <div className="host-bookings-list">

                    {filteredBookings.map(booking => {

                        const checkoutPassed =
                            new Date(booking.checkOut) <=
                            new Date();

                        const paymentStatus =
                            booking.paymentStatus || 'unknown';

                        const isPaid =
                            paymentStatus === 'paid';

                        return (

                            <article
                                className="host-booking-card"
                                key={booking._id}
                            >

                                {/* Property image */}

                                <img
                                    src={getImageUrl(
                                        booking.property?.images?.[0]
                                    )}
                                    alt={
                                        booking.property?.title ||
                                        'Property'
                                    }
                                    className="host-booking-image"
                                />

                                <div className="host-booking-content">

                                    {/* Property title and status */}

                                    <div className="host-booking-top">

                                        <h2>

                                            {booking.property?.title ||
                                                'Property unavailable'}

                                        </h2>

                                        <span
                                            className={`booking-status ${booking.status}`}
                                        >

                                            {booking.status}

                                        </span>

                                    </div>

                                    {/* Property location */}

                                    <p className="booking-location">

                                        <MapPin size={16} />

                                        {booking.property?.location ||
                                            'Location unavailable'}

                                    </p>

                                    {/* Guest information */}

                                    <div className="booking-guest">

                                        <h3>Guest Information</h3>

                                        <p>

                                            <Users size={16} />

                                            {booking.guest?.name ||
                                                'Guest unavailable'}

                                        </p>

                                        <p>

                                            <Mail size={16} />

                                            {booking.guest?.email ||
                                                'Email unavailable'}

                                        </p>

                                    </div>

                                    {/* Booking information */}

                                    <div className="booking-information">

                                        <div>

                                            <span>Check-in</span>

                                            <strong>

                                                {formatDate(
                                                    booking.checkIn
                                                )}

                                            </strong>

                                        </div>

                                        <div>

                                            <span>Check-out</span>

                                            <strong>

                                                {formatDate(
                                                    booking.checkOut
                                                )}

                                            </strong>

                                        </div>

                                        <div>

                                            <span>Guests</span>

                                            <strong>

                                                {booking.guests}

                                            </strong>

                                        </div>

                                        <div>

                                            <span>Total Amount</span>

                                            <strong>

                                                ₹{formatPrice(
                                                    booking.totalPrice
                                                )}

                                            </strong>

                                        </div>

                                    </div>

                                    {/* Payment details */}

                                    <div className="host-payment-section">

                                        <div className="host-payment-heading">

                                            <CreditCard size={20} />

                                            <h3>Payment Details</h3>

                                        </div>

                                        {/* Payment status */}

                                        <div className="host-payment-row">

                                            <span>
                                                Payment status
                                            </span>

                                            <strong
                                                className={`host-payment-badge ${paymentStatus}`}
                                            >

                                                {paymentLabels[paymentStatus] ||
                                                    'Not recorded'}

                                            </strong>

                                        </div>

                                        {/* Successful payment */}

                                        {paymentStatus === 'paid' && (

                                            <div className="host-payment-message paid">

                                                <CheckCircle size={18} />

                                                <span>
                                                    Mock payment completed successfully
                                                </span>

                                            </div>

                                        )}

                                        {/* Pending payment */}

                                        {paymentStatus === 'unpaid' &&
                                            booking.status === 'pending' && (

                                                <div className="host-payment-message unpaid">

                                                    <Wallet size={18} />

                                                    <span>
                                                        Guest payment is pending
                                                    </span>

                                                </div>

                                            )}

                                        {/* Refunded payment */}

                                        {paymentStatus === 'refunded' && (

                                            <div className="host-payment-message refunded">

                                                <RefreshCw size={18} />

                                                <span>
                                                    Mock payment refunded successfully
                                                </span>

                                            </div>

                                        )}

                                        {/* Failed payment */}

                                        {paymentStatus === 'failed' && (

                                            <div className="host-payment-message failed">

                                                <AlertCircle size={18} />

                                                <span>
                                                    Guest payment failed
                                                </span>

                                            </div>

                                        )}

                                        {/* Unknown payment */}

                                        {paymentStatus === 'unknown' && (

                                            <div className="host-payment-message unknown">

                                                <AlertCircle size={18} />

                                                <span>
                                                    No payment information recorded
                                                </span>

                                            </div>

                                        )}

                                        {/* Paid amount */}

                                        {paymentStatus === 'paid' && (

                                            <div className="host-payment-amount">

                                                <span>
                                                    Mock payment amount
                                                </span>

                                                <strong>

                                                    ₹{formatPrice(
                                                        booking.totalPrice
                                                    )}

                                                </strong>

                                            </div>

                                        )}

                                        {/* Refunded amount */}

                                        {paymentStatus === 'refunded' && (

                                            <div className="host-payment-amount">

                                                <span>
                                                    Mock refund amount
                                                </span>

                                                <strong>

                                                    ₹{formatPrice(
                                                        booking.totalPrice
                                                    )}

                                                </strong>

                                            </div>

                                        )}

                                        {/* Payment required message */}

                                        {booking.status === 'pending' &&
                                            !isPaid && (

                                                <p className="host-payment-note">

                                                    <AlertCircle size={16} />

                                                    Booking can be accepted only
                                                    after successful payment.

                                                </p>

                                            )}

                                        {/* Mock payment disclaimer */}

                                        {['paid', 'refunded'].includes(
                                            paymentStatus
                                        ) && (

                                            <p className="host-payment-disclaimer">

                                                Simulated payment — no real money
                                                was transferred.

                                            </p>

                                        )}

                                    </div>

                                    {/* Booking actions */}

                                    <div className="booking-actions">

                                        {/* Pending booking */}

                                        {booking.status === 'pending' && (

                                            <>

                                                <button
                                                    type="button"
                                                    className="booking-accept"
                                                    disabled={
                                                        updating !== null ||
                                                        checkoutPassed ||
                                                        !isPaid
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            booking._id,
                                                            'confirmed'
                                                        )
                                                    }
                                                >

                                                    <CheckCircle size={18} />

                                                    {updating === booking._id
                                                        ? 'Updating...'
                                                        : 'Accept Booking'}

                                                </button>

                                                <button
                                                    type="button"
                                                    className="booking-reject"
                                                    disabled={
                                                        updating !== null
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            booking._id,
                                                            'cancelled'
                                                        )
                                                    }
                                                >

                                                    <XCircle size={18} />

                                                    Reject Booking

                                                </button>

                                            </>

                                        )}

                                        {/* Confirmed booking */}

                                        {booking.status === 'confirmed' && (

                                            <>

                                                <button
                                                    type="button"
                                                    className="booking-complete"
                                                    disabled={
                                                        updating !== null ||
                                                        !checkoutPassed
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            booking._id,
                                                            'completed'
                                                        )
                                                    }
                                                >

                                                    <CheckCircle size={18} />

                                                    Mark as Completed

                                                </button>

                                                {!checkoutPassed && (

                                                    <button
                                                        type="button"
                                                        className="booking-reject"
                                                        disabled={
                                                            updating !== null
                                                        }
                                                        onClick={() =>
                                                            updateStatus(
                                                                booking._id,
                                                                'cancelled'
                                                            )
                                                        }
                                                    >

                                                        <XCircle size={18} />

                                                        Cancel Booking

                                                    </button>

                                                )}

                                            </>

                                        )}

                                        {/* Checkout information */}

                                        {booking.status === 'confirmed' &&
                                            !checkoutPassed && (

                                                <p className="booking-note">

                                                    <Clock size={15} />

                                                    Completion available after checkout.

                                                </p>

                                            )}

                                        {/* Expired pending booking */}

                                        {booking.status === 'pending' &&
                                            checkoutPassed && (

                                                <p className="booking-note">

                                                    <Clock size={15} />

                                                    Booking dates have expired.

                                                </p>

                                            )}

                                        {/* Completed booking */}

                                        {booking.status === 'completed' && (

                                            <p className="booking-finished">

                                                <CheckCircle size={18} />

                                                Stay completed successfully

                                            </p>

                                        )}

                                        {/* Cancelled booking */}

                                        {booking.status === 'cancelled' && (

                                            <p className="booking-cancelled">

                                                <XCircle size={18} />

                                                This booking is cancelled

                                            </p>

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

export default HostBookings;
