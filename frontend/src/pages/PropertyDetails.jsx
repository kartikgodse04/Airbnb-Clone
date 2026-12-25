
import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';

import {
    ArrowLeft,
    MapPin,
    Check,
    CheckCircle,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import PropertyGallery from '../components/PropertyGallery';
import PropertyReviews from '../components/PropertyReviews';
import AvailabilityCalendar from '../components/AvailabilityCalendar';

import '../styles/PropertyDetails.css';

function PropertyDetails() {

    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [property, setProperty] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    const [checkIn, setCheckIn] = useState('');
    const [checkOut, setCheckOut] = useState('');
    const [guests, setGuests] = useState(1);

    const [bookingLoading, setBookingLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [calendarRefresh, setCalendarRefresh] = useState(0);

    // Fetch property details

    useEffect(() => {

        let active = true;

        const fetchProperty = async () => {

            try {

                setLoading(true);
                setLoadError('');
                setError('');
                setSuccess('');
                setProperty(null);

                setCheckIn('');
                setCheckOut('');
                setGuests(1);
                setCalendarRefresh(0);

                const response = await api.get(
                    `/properties/${id}`
                );

                if (active) {
                    setProperty(response.data);
                }

            } catch (err) {

                if (active) {

                    setLoadError(
                        err.response?.data?.message ||
                        'Failed to load property details'
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchProperty();

        return () => {
            active = false;
        };

    }, [id]);

    // Get today's date

    const getLocalDate = () => {

        const date = new Date();

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, '0');

        const day = String(
            date.getDate()
        ).padStart(2, '0');

        return `${year}-${month}-${day}`;

    };

    const today = getLocalDate();

    // Calculate minimum checkout date

    const getMinimumCheckout = () => {

        if (!checkIn) {
            return today;
        }

        const date = new Date(`${checkIn}T00:00:00Z`);

        date.setUTCDate(date.getUTCDate() + 1);

        return date.toISOString().split('T')[0];

    };

    // Calculate total nights

    const calculateNights = () => {

        if (!checkIn || !checkOut) {
            return 0;
        }

        const startDate = new Date(checkIn);
        const endDate = new Date(checkOut);

        const difference =
            endDate.getTime() - startDate.getTime();

        const nights = Math.ceil(
            difference / (1000 * 60 * 60 * 24)
        );

        return Math.max(nights, 0);

    };

    const nights = calculateNights();

    const price = Number(property?.price || 0);

    const serviceFee = 0;

    const totalPrice = (price * nights) + serviceFee;

    // Format Indian currency

    const formatPrice = (amount) => {

        return Number(amount).toLocaleString('en-IN');

    };

    // Handle check-in date

    const handleCheckIn = (event) => {

        const selectedDate = event.target.value;

        setCheckIn(selectedDate);
        setError('');
        setSuccess('');

        if (!selectedDate || (checkOut && checkOut <= selectedDate)) {

            setCheckOut('');

        }

    };

    // Handle checkout date

    const handleCheckOut = (event) => {

        setCheckOut(event.target.value);
        setError('');
        setSuccess('');

    };

    // Handle interactive calendar date selection

    const handleCalendarDateSelect = (startDate, endDate) => {

        if (bookingLoading) {
            return;
        }

        setCheckIn(startDate);
        setCheckOut(endDate);

        setError('');
        setSuccess('');

    };

    // Create booking and redirect to payment

    const handleBooking = async (event) => {

        event.preventDefault();

        if (bookingLoading || success) {
            return;
        }

        setError('');
        setSuccess('');

        if (!user) {

            navigate('/login');

            return;

        }

        if (user.role !== 'guest') {

            setError(
                'Only guests can book properties'
            );

            return;

        }

        if (!property?.isAvailable) {

            setError(
                'This property is currently unavailable'
            );

            return;

        }

        if (!checkIn || !checkOut) {

            setError(
                'Please select check-in and checkout dates'
            );

            return;

        }

        if (checkIn < today) {

            setError(
                'Check-in date cannot be in the past'
            );

            return;

        }

        if (checkOut <= checkIn) {

            setError(
                'Checkout must be after check-in'
            );

            return;

        }

        const guestCount = Number(guests);

        if (
            !Number.isInteger(guestCount) ||
            guestCount < 1
        ) {

            setError(
                'Please enter a valid number of guests'
            );

            return;

        }

        if (guestCount > property.maxGuests) {

            setError(
                `Maximum ${property.maxGuests} guests allowed`
            );

            return;

        }

        setBookingLoading(true);

        try {

            // Check latest property availability

            const availabilityResponse = await api.get(
                `/bookings/availability/${property._id}`
            );

            const availability = availabilityResponse.data;

            if (!availability.isAvailable) {

                setError(
                    'This property is currently unavailable'
                );

                setCalendarRefresh(previous => previous + 1);

                return;

            }

            const blockedRanges =
                availability.blockedRanges || [];

            // Check overlapping booking dates

            const hasOverlap = blockedRanges.some(range => {

                return (
                    checkIn < range.checkOut &&
                    checkOut > range.checkIn
                );

            });

            if (hasOverlap) {

                setError(
                    'Selected dates are already booked. Please choose available dates.'
                );

                setCalendarRefresh(previous => previous + 1);

                return;

            }

            // Submit booking

            const response = await api.post(
                '/bookings',
                {
                    property: property._id,
                    checkIn,
                    checkOut,
                    guests: guestCount
                }
            );

            // Get newly created booking ID

            const bookingId = response.data.booking?._id;

            setSuccess(
                response.data.message ||
                'Booking created successfully'
            );

            // Refresh availability calendar

            setCalendarRefresh(previous => previous + 1);

            // Clear dates after successful booking

            setCheckIn('');
            setCheckOut('');

            // Handle missing booking ID

            if (!bookingId) {

                setSuccess(
                    'Booking created. Please check My Bookings.'
                );

                return;

            }

            // Redirect to payment gateway

            navigate(`/payment/${bookingId}`);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Failed to create booking'
            );

            if (err.response?.status === 409) {

                setCalendarRefresh(previous => previous + 1);

            }

        } finally {

            setBookingLoading(false);

        }

    };

    // Loading state

    if (loading) {

        return (

            <main className="property-details-page">

                <p className="property-loading">
                    Loading property details...
                </p>

            </main>

        );

    }

    // Error state

    if (loadError || !property) {

        return (

            <main className="property-details-page">

                <Link
                    to="/"
                    className="property-back"
                >

                    <ArrowLeft size={18} />

                    Back to properties

                </Link>

                <div className="property-error">

                    <AlertCircle size={25} />

                    <h2>
                        {loadError || 'Property not found'}
                    </h2>

                </div>

            </main>

        );

    }

    return (

        <main className="property-details-page">

            {/* Back Button */}

            <Link
                to="/"
                className="property-back"
            >

                <ArrowLeft size={18} />

                Back to properties

            </Link>

            {/* Property Header */}

            <div className="property-details-header">

                <h1>
                    {property.title}
                </h1>

                <p className="property-details-location">

                    <MapPin size={18} />

                    {property.location}

                </p>

            </div>

            {/* Advanced Property Image Gallery */}

            <PropertyGallery
                key={property._id}
                images={property.images}
                title={property.title}
            />

            {/* Main Property Layout */}

            <div className="property-details-layout">

                {/* Property Information */}

                <div className="property-details-info">

                    {/* Property Capacity */}

                    <section className="property-info-section">

                        <h2>
                            Entire {property.category}
                        </h2>

                        <p>

                            {property.maxGuests} guests

                            {' · '}

                            {property.bedrooms} bedrooms

                            {' · '}

                            {property.bathrooms} bathrooms

                        </p>

                    </section>

                    {/* Host Information */}

                    <section className="property-info-section">

                        <h2>

                            Hosted by{' '}

                            {property.host?.name || 'Host'}

                        </h2>

                    </section>

                    {/* Property Description */}

                    <section className="property-info-section">

                        <h2>
                            About this place
                        </h2>

                        <p>
                            {property.description}
                        </p>

                    </section>

                    {/* Property Amenities */}

                    <section className="property-info-section">

                        <h2>
                            What this place offers
                        </h2>

                        <div className="amenities-grid">

                            {property.amenities?.length > 0 ? (

                                property.amenities.map(
                                    (amenity, index) => (

                                        <div
                                            className="amenity-item"
                                            key={index}
                                        >

                                            <Check size={18} />

                                            <span>
                                                {amenity}
                                            </span>

                                        </div>

                                    )
                                )

                            ) : (

                                <p>
                                    No amenities listed.
                                </p>

                            )}

                        </div>

                    </section>

                    {/* Interactive Availability Calendar */}

                    <section className="property-info-section">

                        <AvailabilityCalendar
                            key={`${property._id}-${calendarRefresh}`}
                            propertyId={property._id}
                            checkIn={checkIn}
                            checkOut={checkOut}
                            price={property.price}
                            disabled={bookingLoading}
                            onDateSelect={handleCalendarDateSelect}
                        />

                    </section>

                </div>

                {/* Booking Card */}

                <aside className="booking-card">

                    {/* Property Price */}

                    <div className="booking-price">

                        <strong>
                            ₹{formatPrice(price)}
                        </strong>

                        <span>
                            / night
                        </span>

                    </div>

                    {/* Booking Form */}

                    <form onSubmit={handleBooking}>

                        <div className="booking-dates">

                            {/* Check-in Date */}

                            <div className="booking-field">

                                <label htmlFor="check-in">
                                    Check-in
                                </label>

                                <input
                                    id="check-in"
                                    type="date"
                                    min={today}
                                    value={checkIn}
                                    onChange={handleCheckIn}
                                    disabled={bookingLoading}
                                    required
                                />

                            </div>

                            {/* Checkout Date */}

                            <div className="booking-field">

                                <label htmlFor="check-out">
                                    Checkout
                                </label>

                                <input
                                    id="check-out"
                                    type="date"
                                    min={getMinimumCheckout()}
                                    value={checkOut}
                                    onChange={handleCheckOut}
                                    disabled={bookingLoading}
                                    required
                                />

                            </div>

                        </div>

                        {/* Number of Guests */}

                        <div className="booking-field">

                            <label htmlFor="booking-guests">
                                Guests
                            </label>

                            <input
                                id="booking-guests"
                                type="number"
                                min="1"
                                max={property.maxGuests}
                                step="1"
                                value={guests}
                                onChange={event => {

                                    setGuests(
                                        event.target.value
                                    );

                                    setError('');
                                    setSuccess('');

                                }}
                                disabled={bookingLoading}
                                required
                            />

                        </div>

                        {/* Booking Error */}

                        {error && (

                            <div
                                className="booking-error"
                                role="alert"
                            >

                                {error}

                            </div>

                        )}

                        {/* Booking Success */}

                        {success && (

                            <div
                                className="booking-success"
                                role="status"
                            >

                                <CheckCircle size={18} />

                                <span>
                                    {success}
                                </span>

                            </div>

                        )}

                        {/* Reserve Button */}

                        <button
                            type="submit"
                            className="reserve-button"
                            disabled={
                                bookingLoading ||
                                Boolean(success) ||
                                !property.isAvailable
                            }
                        >

                            {bookingLoading

                                ? 'Processing...'

                                : success

                                    ? 'Booking Requested'

                                    : !property.isAvailable

                                        ? 'Unavailable'

                                        : 'Reserve'

                            }

                        </button>

                    </form>

                    <p className="booking-note">
                        You won't be charged yet
                    </p>

                    {/* View My Bookings */}

                    {success && (

                        <Link
                            to="/my-bookings"
                            className="view-bookings-link"
                        >

                            View My Bookings

                        </Link>

                    )}

                    {/* Booking Price Breakdown */}

                    {nights > 0 && (

                        <div className="booking-price-breakdown">

                            <div className="price-row">

                                <span>

                                    ₹{formatPrice(price)}

                                    {' × '}

                                    {nights}

                                    {' '}

                                    {nights === 1
                                        ? 'night'
                                        : 'nights'}

                                </span>

                                <span>

                                    ₹{formatPrice(
                                        price * nights
                                    )}

                                </span>

                            </div>

                            {/* Service Fee */}

                            <div className="price-row">

                                <span>
                                    Service fee
                                </span>

                                <span>
                                    ₹{formatPrice(serviceFee)}
                                </span>

                            </div>

                            {/* Total Booking Amount */}

                            <div className="price-total">

                                <strong>
                                    Total
                                </strong>

                                <strong>
                                    ₹{formatPrice(totalPrice)}
                                </strong>

                            </div>

                        </div>

                    )}

                </aside>

            </div>

            {/* Property Reviews Section */}

            <PropertyReviews
                key={property._id}
                propertyId={property._id}
            />

        </main>

    );

}

export default PropertyDetails;
