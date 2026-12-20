import { useEffect, useState } from 'react';
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight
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

function AvailabilityCalendar({ propertyId }) {

    const [currentMonth, setCurrentMonth] = useState(
        new Date()
    );

    const [blockedRanges, setBlockedRanges] = useState([]);

    const [isAvailable, setIsAvailable] = useState(false);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    useEffect(() => {

        let active = true;

        const fetchAvailability = async () => {

            setLoading(true);
            setError('');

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

            } catch (error) {

                if (active) {
                    setError(
                        error.response?.data?.message ||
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

    const previousMonth = () => {

        if (isCurrentMonth) return;

        setCurrentMonth(
            new Date(year, month - 1, 1)
        );
    };

    const nextMonth = () => {

        setCurrentMonth(
            new Date(year, month + 1, 1)
        );
    };

    const isBooked = (date) => {

        return blockedRanges.some(range =>

            date >= range.checkIn &&
            date < range.checkOut

        );
    };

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
                        Check available dates before booking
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

                            let status = 'available';

                            if (past) {
                                status = 'past';
                            } else if (booked) {
                                status = 'booked';
                            } else if (!isAvailable) {
                                status = 'unavailable';
                            }

                            return (

                                <div
                                    key={date}
                                    className={
                                        `availability-day ${status}`
                                    }
                                    title={`${date}: ${status}`}
                                    aria-label={`${date}: ${status}`}
                                >
                                    {day}
                                </div>

                            );
                        })}

                    </div>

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

                        {!isAvailable && (
                            <span>
                                <i className="legend-unavailable" />
                                Unavailable
                            </span>
                        )}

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