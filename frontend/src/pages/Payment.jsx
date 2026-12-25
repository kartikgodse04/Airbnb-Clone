
import { useEffect, useRef, useState } from 'react';

import {
    useParams,
    useNavigate,
    Navigate,
    Link
} from 'react-router-dom';

import {
    ArrowLeft,
    CreditCard,
    ShieldCheck,
    CalendarDays,
    Users,
    CheckCircle2,
    Lock,
    LoaderCircle,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import './Payment.css';

const formatAmount = (amount) => {
    return Number(amount).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    });
};

const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
    });
};

const getImageUrl = (image) => {

    if (!image) {
        return '/images/villa.jpg';
    }

    if (image.startsWith('/uploads/')) {
        const backendUrl = api.defaults.baseURL
            .replace(/\/api\/?$/, '');

        return `${backendUrl}${image}`;
    }

    return image;
};

function Payment() {

    const { bookingId } = useParams();
    const navigate = useNavigate();

    const {
        user,
        loading: authLoading
    } = useAuth();

    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState('');
    const [payment, setPayment] = useState(null);

    const paymentLock = useRef(false);

    const userId = user?.id || user?._id;
    const role = user?.role;

    // Fetch booking belonging to logged-in guest
    useEffect(() => {

        if (authLoading || !userId || role !== 'guest') {
            return;
        }

        let active = true;

        const loadBooking = async () => {

            setLoading(true);
            setError('');
            setBooking(null);
            setPayment(null);

            try {

                const response = await api.get(
                    '/bookings/my-bookings'
                );

                const bookings = response.data;

                if (!Array.isArray(bookings)) {
                    throw new Error('Invalid booking response');
                }

                const selectedBooking = bookings.find(
                    item => item._id === bookingId
                );

                if (!selectedBooking) {
                    throw new Error(
                        'Booking not found or access denied.'
                    );
                }

                if (active) {
                    setBooking(selectedBooking);
                }

            } catch (error) {

                if (active) {
                    setError(
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to load booking.'
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        };

        loadBooking();

        return () => {
            active = false;
        };

    }, [bookingId, userId, role, authLoading]);

    const canPay = Boolean(
        booking &&
        booking.property &&
        booking.status === 'pending' &&
        ['unpaid', 'failed'].includes(
            booking.paymentStatus || 'unpaid'
        ) &&
        new Date(booking.checkOut) > new Date()
    );

    // Process mock payment
    const handlePayment = async () => {

        if (
            !canPay ||
            paying ||
            paymentLock.current
        ) {
            return;
        }

        paymentLock.current = true;

        setPaying(true);
        setError('');

        try {

            const response = await api.post(
                '/payments/mock',
                {
                    bookingId: booking._id
                }
            );

            const paymentData = response.data.payment;

            if (
                !paymentData ||
                paymentData.status !== 'success'
            ) {
                throw new Error(
                    'Payment could not be verified.'
                );
            }

            setPayment(paymentData);

            setBooking(previous => ({
                ...previous,
                paymentStatus: 'paid'
            }));

        } catch (error) {

            setError(
                error.response?.data?.message ||
                error.message ||
                'Payment failed. Please check My Bookings before retrying.'
            );

        } finally {

            setPaying(false);
            paymentLock.current = false;

        }
    };

    if (authLoading) {
        return (
            <div className="payment-loading">
                <LoaderCircle className="payment-spinner" />
                Checking authentication...
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== 'guest') {
        return (
            <div className="payment-state-card">
                <AlertCircle size={44} />

                <h2>Access denied</h2>

                <p>Only guests can make payments.</p>

                <Link to="/" className="payment-primary-btn">
                    Back to Home
                </Link>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="payment-loading">
                <LoaderCircle className="payment-spinner" />
                Loading your booking...
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="payment-state-card">
                <AlertCircle size={44} />

                <h2>Booking unavailable</h2>

                <p>{error || 'Booking not found.'}</p>

                <Link
                    to="/my-bookings"
                    className="payment-primary-btn"
                >
                    View My Bookings
                </Link>
            </div>
        );
    }

    // Successful payment screen
    if (payment) {
        return (
            <div className="payment-page">

                <div className="payment-success-card">

                    <div className="payment-success-icon">
                        <CheckCircle2 size={52} />
                    </div>

                    <span className="payment-demo-badge">
                        SIMULATED PAYMENT
                    </span>

                    <h1>Payment Successful!</h1>

                    <p>
                        Your mock payment has been completed.
                    </p>

                    <h2 className="payment-success-amount">
                        {formatAmount(payment.amount / 100)}
                    </h2>

                    <div className="payment-receipt">

                        <div>
                            <span>Transaction ID</span>
                            <strong>
                                {payment.transactionId}
                            </strong>
                        </div>

                        <div>
                            <span>Payment status</span>
                            <strong className="payment-green">
                                Paid
                            </strong>
                        </div>

                        <div>
                            <span>Booking status</span>
                            <strong>Awaiting host confirmation</strong>
                        </div>

                        <div>
                            <span>Payment method</span>
                            <strong>Mock Payment</strong>
                        </div>

                    </div>

                    <p className="payment-demo-note">
                        No real money has been charged.
                    </p>

                    <Link
                        to="/my-bookings"
                        className="payment-primary-btn"
                    >
                        View My Bookings
                    </Link>

                    <Link
                        to="/"
                        className="payment-secondary-btn"
                    >
                        Explore More Properties
                    </Link>

                </div>

            </div>
        );
    }

    const property = booking.property;

    const nights = Math.max(
        1,
        Math.round(
            (
                new Date(booking.checkOut) -
                new Date(booking.checkIn)
            ) / 86400000
        )
    );

    const nightlyPrice = booking.totalPrice / nights;

    return (

        <main className="payment-page">

            <div className="payment-container">

                <header className="payment-heading">

                    <button
                        type="button"
                        className="payment-back-btn"
                        disabled={paying}
                        onClick={() => navigate('/my-bookings')}
                        aria-label="Back to bookings"
                    >
                        <ArrowLeft size={23} />
                    </button>

                    <div>
                        <h1>Confirm and pay</h1>
                        <p>Complete your reservation securely.</p>
                    </div>

                </header>

                <div className="payment-layout">

                    <section className="payment-main">

                        <div className="payment-section">

                            <h2>Your trip</h2>

                            <div className="payment-trip-row">

                                <CalendarDays size={23} />

                                <div>
                                    <h3>Dates</h3>

                                    <p>
                                        {formatDate(booking.checkIn)}
                                        {' – '}
                                        {formatDate(booking.checkOut)}
                                    </p>
                                </div>

                            </div>

                            <div className="payment-trip-row">

                                <Users size={23} />

                                <div>
                                    <h3>Guests</h3>

                                    <p>
                                        {booking.guests}
                                        {' '}
                                        {booking.guests === 1
                                            ? 'guest'
                                            : 'guests'}
                                    </p>
                                </div>

                            </div>

                        </div>

                        <div className="payment-section">

                            <h2>Payment method</h2>

                            <div className="payment-method">

                                <div className="payment-method-icon">
                                    <CreditCard size={28} />
                                </div>

                                <div className="payment-method-text">

                                    <h3>Mock Payment Gateway</h3>

                                    <p>
                                        Secure demonstration mode
                                    </p>

                                </div>

                                <CheckCircle2
                                    size={23}
                                    className="payment-green"
                                />

                            </div>

                            <div className="payment-info">

                                <ShieldCheck size={23} />

                                <p>
                                    This is a simulated payment.
                                    No card details, UPI ID or
                                    real money are required.
                                </p>

                            </div>

                        </div>

                        <div className="payment-section">

                            <h2>Payment information</h2>

                            <p className="payment-description">
                                After payment, your booking will
                                remain pending until the host
                                confirms your reservation.
                            </p>

                        </div>

                        {error && (
                            <div
                                className="payment-error"
                                role="alert"
                            >
                                <AlertCircle size={20} />
                                <span>{error}</span>
                            </div>
                        )}

                        {!canPay && (
                            <div className="payment-info">

                                <AlertCircle size={22} />

                                <p>
                                    {booking.paymentStatus === 'paid'
                                        ? 'This booking is already paid.'
                                        : booking.paymentStatus === 'refunded'
                                            ? 'This payment has been refunded.'
                                            : 'This booking is not eligible for payment.'}
                                </p>

                            </div>
                        )}

                        <button
                            type="button"
                            className="payment-primary-btn"
                            onClick={handlePayment}
                            disabled={!canPay || paying}
                        >

                            {paying ? (
                                <>
                                    <LoaderCircle
                                        size={21}
                                        className="payment-spinner"
                                    />
                                    Processing payment...
                                </>
                            ) : (
                                <>
                                    <Lock size={19} />

                                    {canPay
                                        ? `Confirm and pay ${formatAmount(
                                            booking.totalPrice
                                        )}`
                                        : 'Payment unavailable'}
                                </>
                            )}

                        </button>

                        <p className="payment-footer-note">
                            <Lock size={14} />
                            Demo checkout — no real money charged
                        </p>

                    </section>

                    <aside className="payment-summary">

                        <div className="payment-property">

                            <img
                                src={getImageUrl(
                                    property?.images?.[0]
                                )}
                                alt={property?.title || 'Property'}
                                onError={event => {
                                    event.currentTarget.onerror = null;
                                    event.currentTarget.src =
                                        '/images/villa.jpg';
                                }}
                            />

                            <div>

                                <span className="payment-property-category">
                                    {property?.category || 'Property'}
                                </span>

                                <h3>
                                    {property?.title || 'Reserved property'}
                                </h3>

                                <p>{property?.location}</p>

                                <p>
                                    {nights} nights · {booking.guests} guests
                                </p>

                            </div>

                        </div>

                        <div className="payment-divider" />

                        <h2>Price details</h2>

                        <div className="payment-price-row">

                            <span>
                                {formatAmount(nightlyPrice)}
                                {' × '}
                                {nights} nights
                            </span>

                            <span>
                                {formatAmount(booking.totalPrice)}
                            </span>

                        </div>

                        <div className="payment-price-row">

                            <span>Additional fees</span>
                            <span>{formatAmount(0)}</span>

                        </div>

                        <div className="payment-divider" />

                        <div className="payment-total">

                            <strong>Total (INR)</strong>

                            <strong>
                                {formatAmount(booking.totalPrice)}
                            </strong>

                        </div>

                        <div className="payment-summary-note">
                            <ShieldCheck size={19} />
                            Mock payment enabled
                        </div>

                    </aside>

                </div>

            </div>

        </main>
    );
}

export default Payment;
