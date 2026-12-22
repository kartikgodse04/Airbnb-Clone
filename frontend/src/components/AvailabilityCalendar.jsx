import { useEffect, useState } from 'react';

import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    X,
    AlertCircle
} from 'lucide-react';

import api from '../services/api';

import '../styles/AvailabilityCalendar.css';

const weekDays = [
    'Sun', 'Mon', 'Tue', 'Wed',
    'Thu', 'Fri', 'Sat'
];

function formatDate(date) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
        date.getDate()
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function displayDate(date) {

    if (!date) {
        return 'Select date';
    }

    return new Date(
        `${date}T00:00:00`
    ).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function AvailabilityCalendar({
    propertyId,
    checkIn = '',
    checkOut = '',
    onDateSelect,
    price = 0,
    disabled = false
}) {

    const [currentMonth, setCurrentMonth] = useState(
        new Date()
    );

    const [blockedRanges, setBlockedRanges] = useState([]);

    const [isAvailable, setIsAvailable] = useState(false);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [selectionError, setSelectionError] = useState('');

    // Fetch property availability

    useEffect(() => {

        let active = true;

        const fetchAvailability = async () => {

            setLoading(true);
            setError('');
            setSelectionError('');

            try {

                const response = await api.get(
                    `/bookings/availability/${propertyId}`
                );

                if (active) {

                    setBlockedRanges(
                        response.data.blockedRanges || []
                    );

                    setIsAvailable(
                        response.data.isAvailable
                    );
                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        'Failed to load availability'
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchAvailability();

        return () => {
            active = false;
        };

    }, [propertyId]);

    useEffect(() => {

        setSelectionError('');

    }, [checkIn, checkOut]);

    // Calendar information

    const today = formatDate(new Date());

    const year = currentMonth.getFullYear();

    const month = currentMonth.getMonth();

    const firstDay = new Date(
        year, month, 1
    ).getDay();

    const totalDays = new Date(
        year, month + 1, 0
    ).getDate();

    const monthName = currentMonth.toLocaleDateString(
        'en-IN',
        {
            month: 'long',
            year: 'numeric'
        }
    );

    const now = new Date();

    const isCurrentMonth =
        year === now.getFullYear() &&
        month === now.getMonth();

    // Previous month

    const previousMonth = () => {

        if (isCurrentMonth) return;

        setCurrentMonth(
            new Date(year, month - 1, 1)
        );
    };

    // Next month

    const nextMonth = () => {

        setCurrentMonth(
            new Date(year, month + 1, 1)
        );
    };

    // Check booked dates

    const isBooked = (date) => {

        return blockedRanges.some(range =>

            date >= range.checkIn &&
            date < range.checkOut

        );
    };

    // Check overlapping date ranges

    const hasOverlap = (start, end) => {

        return blockedRanges.some(range =>

            start < range.checkOut &&
            end > range.checkIn

        );
    };

    // Handle calendar date selection

    const handleDateClick = (date) => {

        setSelectionError('');

        if (
            disabled ||
            !isAvailable ||
            date < today ||
            typeof onDateSelect !== 'function'
        ) {
            return;
        }

        // Select a new check-in date

        if (!checkIn || checkOut || date <= checkIn) {

            if (isBooked(date)) {

                setSelectionError(
                    'This date is already booked.'
                );

                return;
            }

            onDateSelect(date, '');

            return;
        }

        // Validate selected checkout range

        if (hasOverlap(checkIn, date)) {

            setSelectionError(
                'Selected date range contains booked nights. Please choose another checkout date.'
            );

            return;
        }

        // Select checkout date

        onDateSelect(checkIn, date);
    };

    // Clear selected dates

    const clearDates = () => {

        if (disabled) return;

        setSelectionError('');

        if (typeof onDateSelect === 'function') {

            onDateSelect('', '');
        }
    };

    // Calculate total nights

    const nights = checkIn && checkOut

        ? Math.max(
            (
                new Date(checkOut).getTime() -
                new Date(checkIn).getTime()
            ) / (1000 * 60 * 60 * 24),
            0
        )

        : 0;

    const totalPrice = nights * Number(price);

    const selectedRangeValid =
        Boolean(checkIn && checkOut) &&
        checkIn >= today &&
        checkOut > checkIn &&
        isAvailable &&
        !hasOverlap(checkIn, checkOut);

    // Generate calendar days

    const calendarDays = [];

    for (let i = 0; i < firstDay; i++) {

        calendarDays.push(null);
    }

    for (let day = 1; day <= totalDays; day++) {

        calendarDays.push(day);
    }

    return (

        <section className="availability-section">

            <div className="availability-heading">

                <CalendarDays size={26} />

                <div>

                    <h2>Property Availability</h2>

                    <p>
                        Select your check-in and checkout dates
                    </p>

                </div>

            </div>

            {loading ? (

                <div className="availability-message">

                    Loading availability...

                </div>

            ) : error ? (

                <div
                    className="availability-error"
                    role="alert"
                >
                    {error}
                </div>

            ) : (

                <div className="availability-calendar">

                    {!isAvailable && (

                        <div className="availability-error">

                            This property is currently unavailable.

                        </div>

                    )}

                    {/* Selected Dates */}

                    <div className="calendar-selected-dates">

                        <div
                            className={`calendar-date-box ${
                                !checkIn ? 'active-date-box' : ''
                            }`}
                        >

                            <span>CHECK-IN</span>

                            <strong>
                                {displayDate(checkIn)}
                            </strong>

                        </div>

                        <div
                            className={`calendar-date-box ${
                                checkIn && !checkOut
                                    ? 'active-date-box'
                                    : ''
                            }`}
                        >

                            <span>CHECKOUT</span>

                            <strong>
                                {displayDate(checkOut)}
                            </strong>

                        </div>

                    </div>

                    {/* Selection Instructions */}

                    <div className="calendar-selection-info">

                        {!checkIn

                            ? 'Select your check-in date'

                            : !checkOut

                                ? 'Now select your checkout date'

                                : 'Your stay dates are selected'

                        }

                    </div>

                    {/* Month Navigation */}

                    <div className="availability-navigation">

                        <button
                            type="button"
                            onClick={previousMonth}
                            disabled={isCurrentMonth}
                            aria-label="Previous month"
                        >
                            <ChevronLeft size={21} />
                        </button>

                        <h3>{monthName}</h3>

                        <button
                            type="button"
                            onClick={nextMonth}
                            aria-label="Next month"
                        >
                            <ChevronRight size={21} />
                        </button>

                    </div>

                    {/* Calendar Grid */}

                    <div className="availability-grid">

                        {weekDays.map(day => (

                            <div
                                key={day}
                                className="availability-weekday"
                            >
                                {day}
                            </div>

                        ))}

                        {calendarDays.map((day, index) => {

                            if (!day) {

                                return (

                                    <div
                                        key={`empty-${index}`}
                                        className="availability-empty"
                                    />

                                );
                            }

                            const date = formatDate(
                                new Date(year, month, day)
                            );

                            const past = date < today;

                            const booked = isBooked(date);

                            const isCheckIn = date === checkIn;

                            const isCheckOut = date === checkOut;

                            const isInRange =
                                checkIn &&
                                checkOut &&
                                date > checkIn &&
                                date < checkOut;

                            // A booked night may be a valid
                            // checkout boundary.

                            const validCheckoutBoundary =
                                Boolean(checkIn) &&
                                !checkOut &&
                                date > checkIn &&
                                !hasOverlap(checkIn, date);

                            const isDisabled =
                                disabled ||
                                past ||
                                !isAvailable ||
                                (
                                    booked &&
                                    !validCheckoutBoundary
                                );

                            let status = 'available';

                            if (past) {

                                status = 'past';

                            } else if (booked) {

                                status = 'booked';

                            } else if (!isAvailable) {

                                status = 'unavailable';
                            }

                            let selectionClass = '';

                            if (isCheckIn) {

                                selectionClass = 'selected-start';

                            } else if (isCheckOut) {

                                selectionClass = 'selected-end';

                            } else if (isInRange && !booked) {

                                selectionClass = 'selected-range';
                            }

                            return (

                                <button
                                    type="button"
                                    key={date}
                                    className={
                                        `availability-day ${status} ${selectionClass}`
                                    }
                                    disabled={isDisabled}
                                    onClick={() => handleDateClick(date)}
                                    aria-pressed={
                                        isCheckIn ||
                                        isCheckOut ||
                                        Boolean(isInRange && !booked)
                                    }
                                    title={
                                        booked && validCheckoutBoundary
                                            ? `${date}: Available for checkout only`
                                            : `${date}: ${status}`
                                    }
                                    aria-label={
                                        booked && validCheckoutBoundary
                                            ? `${date}: Checkout only`
                                            : `${date}: ${status}`
                                    }
                                >

                                    {day}

                                </button>

                            );
                        })}

                    </div>

                    {/* Selection Error */}

                    {selectionError && (

                        <div
                            className="calendar-selection-error"
                            role="alert"
                        >

                            <AlertCircle size={18} />

                            <span>
                                {selectionError}
                            </span>

                        </div>

                    )}

                    {checkIn && checkOut && !selectedRangeValid && (

                        <div
                            className="calendar-selection-error"
                            role="alert"
                        >

                            <AlertCircle size={18} />

                            <span>
                                Selected dates are not available.
                                Please choose another date range.
                            </span>

                        </div>

                    )}

                    {/* Calendar Legend */}

                    <div className="availability-legend">

                        <span>

                            <i className="legend-available" />

                            Available

                        </span>

                        <span>

                            <i className="legend-booked" />

                            Booked

                        </span>

                        <span>

                            <i className="legend-past" />

                            Past dates

                        </span>

                        <span>

                            <i className="legend-selected" />

                            Selected

                        </span>

                        {!isAvailable && (

                            <span>

                                <i className="legend-unavailable" />

                                Unavailable

                            </span>

                        )}

                    </div>

                    {/* Price and Clear Dates */}

                    <div className="calendar-bottom">

                        <div className="calendar-price-summary">

                            {nights > 0 && selectedRangeValid ? (

                                <>

                                    <span>

                                        {nights}

                                        {nights === 1
                                            ? ' night'
                                            : ' nights'}

                                        {' × ₹'}

                                        {Number(price).toLocaleString(
                                            'en-IN'
                                        )}

                                    </span>

                                    <strong>

                                        ₹{totalPrice.toLocaleString(
                                            'en-IN'
                                        )}

                                    </strong>

                                </>

                            ) : (

                                <span>
                                    Select available dates to view price
                                </span>

                            )}

                        </div>

                        <button
                            type="button"
                            className="calendar-clear-button"
                            onClick={clearDates}
                            disabled={
                                disabled ||
                                (!checkIn && !checkOut)
                            }
                        >

                            <X size={16} />

                            Clear dates

                        </button>

                    </div>

                    <div className="availability-note">

                        Availability may change when new
                        reservations are made.

                    </div>

                </div>

            )}

        </section>
    );
}

export default AvailabilityCalendar;