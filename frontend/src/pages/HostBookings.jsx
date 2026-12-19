import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
    CalendarDays,
    Users,
    MapPin,
    CheckCircle,
    XCircle,
    Clock,
    Mail
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import '../styles/HostBookings.css';

function HostBookings() {

    const { user, loading: authLoading } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [filter, setFilter] = useState('all');
    const [updating, setUpdating] = useState(null);

    useEffect(() => {

        if (authLoading || user?.role !== 'host') {
            return;
        }

        const loadBookings = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await api.get(
                    '/host/bookings'
                );

                setBookings(response.data);

            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    'Failed to load bookings'
                );

            } finally {
                setLoading(false);
            }
        };

        loadBookings();

    }, [user, authLoading]);

    const updateStatus = async (id, status) => {

        const confirmed = window.confirm(
            `Are you sure you want to mark this booking as ${status}?`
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

            setBookings(previous =>
                previous.map(booking =>
                    booking._id === id
                        ? response.data.booking
                        : booking
                )
            );

            setSuccess(response.data.message);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Failed to update booking'
            );

        } finally {
            setUpdating(null);
        }
    };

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

    if (authLoading) {
        return <p className="host-message">Loading...</p>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== 'host') {
        return <Navigate to="/" replace />;
    }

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

            <Link
                to="/host"
                className="host-bookings-back"
            >
                ← Back to dashboard
            </Link>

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

            <div className="host-booking-summary">

                {filters.map(status => (

                    <button
                        key={status}
                        className={
                            filter === status
                                ? 'booking-filter active'
                                : 'booking-filter'
                        }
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

            {success && (
                <div className="booking-success" role="status">
                    <CheckCircle size={20} />
                    {success}
                </div>
            )}

            {error && (
                <div className="booking-error" role="alert">
                    <XCircle size={20} />
                    {error}
                </div>
            )}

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

                        return (

                            <article
                                className="host-booking-card"
                                key={booking._id}
                            >

                                <img
                                    src={booking.property?.images?.[0]}
                                    alt={booking.property?.title || 'Property'}
                                    className="host-booking-image"
                                />

                                <div className="host-booking-content">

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

                                    <p className="booking-location">

                                        <MapPin size={16} />

                                        {booking.property?.location}

                                    </p>

                                    <div className="booking-guest">

                                        <h3>Guest Information</h3>

                                        <p>
                                            <Users size={16} />
                                            {booking.guest?.name ||
                                                'Guest unavailable'}
                                        </p>

                                        <p>
                                            <Mail size={16} />
                                            {booking.guest?.email}
                                        </p>

                                    </div>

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
                                                ₹{booking.totalPrice
                                                    .toLocaleString('en-IN')}
                                            </strong>

                                        </div>

                                    </div>

                                    <div className="booking-actions">

                                        {booking.status === 'pending' && (

                                            <>

                                                <button
                                                    className="booking-accept"
                                                    disabled={
                                                        updating !== null ||
                                                        checkoutPassed
                                                    }
                                                    onClick={() =>
                                                        updateStatus(
                                                            booking._id,
                                                            'confirmed'
                                                        )
                                                    }
                                                >
                                                    <CheckCircle size={18} />
                                                    Accept Booking
                                                </button>

                                                <button
                                                    className="booking-reject"
                                                    disabled={updating !== null}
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

                                        {booking.status === 'confirmed' && (

                                            <>

                                                <button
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
                                                        className="booking-reject"
                                                        disabled={updating !== null}
                                                        onClick={() =>
                                                            updateStatus(
                                                                booking._id,
                                                                'cancelled'
                                                            )
                                                        }
                                                    >
                                                        Cancel Booking
                                                    </button>

                                                )}

                                            </>

                                        )}

                                        {booking.status === 'confirmed' &&
                                            !checkoutPassed && (

                                            <p className="booking-note">
                                                <Clock size={15} />
                                                Completion available after checkout.
                                            </p>

                                        )}

                                        {booking.status === 'completed' && (

                                            <p className="booking-finished">
                                                <CheckCircle size={18} />
                                                Stay completed successfully
                                            </p>

                                        )}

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