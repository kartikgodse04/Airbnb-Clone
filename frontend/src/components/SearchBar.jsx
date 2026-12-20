
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, X, MapPin, CalendarDays, Users } from 'lucide-react';

import '../styles/SearchBar.css';

function SearchBar() {
    const navigate = useNavigate();
    const location = useLocation();

    const [expanded, setExpanded] = useState(false);
    const [destination, setDestination] = useState('');
    const [checkIn, setCheckIn] = useState('');
    const [checkOut, setCheckOut] = useState('');
    const [guests, setGuests] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const params = new URLSearchParams(location.search);

        setDestination(params.get('location') || '');
        setCheckIn(params.get('checkIn') || '');
        setCheckOut(params.get('checkOut') || '');
        setGuests(params.get('guests') || '');
        setExpanded(false);
        setError('');
    }, [location.pathname, location.search]);

    const getToday = () => {
        const date = new Date();

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    };

    const handleSearch = (event) => {
        event.preventDefault();
        setError('');

        if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
            setError('Please select both check-in and check-out dates.');
            return;
        }

        if (checkIn && checkIn < getToday()) {
            setError('Check-in cannot be in the past.');
            return;
        }

        if (checkIn && checkOut && checkOut <= checkIn) {
            setError('Check-out must be after check-in.');
            return;
        }

        if (
            guests &&
            (!Number.isInteger(Number(guests)) || Number(guests) < 1)
        ) {
            setError('Please enter a valid guest count.');
            return;
        }

        const params = new URLSearchParams(
            location.pathname === '/' ? location.search : ''
        );

        params.delete('location');
        params.delete('checkIn');
        params.delete('checkOut');
        params.delete('guests');

        if (destination.trim()) {
            params.set('location', destination.trim());
        }

        if (checkIn && checkOut) {
            params.set('checkIn', checkIn);
            params.set('checkOut', checkOut);
        }

        if (guests) {
            params.set('guests', guests);
        }

        const query = params.toString();

        navigate(query ? `/?${query}` : '/');

        setExpanded(false);
    };

    const clearSearch = () => {
        setDestination('');
        setCheckIn('');
        setCheckOut('');
        setGuests('');
        setError('');
        setExpanded(false);

        navigate('/');
    };

    return (
        <div className="searchbar-wrapper">

            <button
                type="button"
                className="navbar-search searchbar-trigger"
                onClick={() => setExpanded(!expanded)}
                aria-expanded={expanded}
                aria-label="Open property search"
            >
                <span className="searchbar-destination">
                    {destination || 'Anywhere'}
                </span>

                <span className="search-divider"></span>

                <span>
                    {checkIn && checkOut
                        ? `${checkIn.slice(5)} – ${checkOut.slice(5)}`
                        : 'Any week'}
                </span>

                <span className="search-divider"></span>

                <span className="guest-text">
                    {guests ? `${guests} guests` : 'Add guests'}
                </span>

                <span className="search-icon">
                    <Search size={17} />
                </span>
            </button>

            {expanded && (
                <>
                    <div
                        className="searchbar-overlay"
                        onClick={() => setExpanded(false)}
                    />

                    <div className="searchbar-panel">

                        <div className="searchbar-heading">
                            <div>
                                <h2>Find your next stay</h2>
                                <p>Search your perfect destination</p>
                            </div>

                            <button
                                type="button"
                                className="searchbar-close"
                                onClick={() => setExpanded(false)}
                                aria-label="Close search"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleSearch}>

                            <div className="searchbar-fields">

                                <div className="searchbar-field">
                                    <label htmlFor="search-destination">
                                        <MapPin size={17} />
                                        Where
                                    </label>

                                    <input
                                        id="search-destination"
                                        type="text"
                                        placeholder="Search destinations"
                                        value={destination}
                                        onChange={(event) =>
                                            setDestination(event.target.value)
                                        }
                                    />
                                </div>

                                <div className="searchbar-field">
                                    <label htmlFor="search-checkin">
                                        <CalendarDays size={17} />
                                        Check-in
                                    </label>

                                    <input
                                        id="search-checkin"
                                        type="date"
                                        min={getToday()}
                                        value={checkIn}
                                        onChange={(event) => {
                                            setCheckIn(event.target.value);

                                            if (
                                                checkOut &&
                                                checkOut <= event.target.value
                                            ) {
                                                setCheckOut('');
                                            }
                                        }}
                                    />
                                </div>

                                <div className="searchbar-field">
                                    <label htmlFor="search-checkout">
                                        <CalendarDays size={17} />
                                        Check-out
                                    </label>

                                    <input
                                        id="search-checkout"
                                        type="date"
                                        min={checkIn || getToday()}
                                        value={checkOut}
                                        onChange={(event) =>
                                            setCheckOut(event.target.value)
                                        }
                                    />
                                </div>

                                <div className="searchbar-field">
                                    <label htmlFor="search-guests">
                                        <Users size={17} />
                                        Guests
                                    </label>

                                    <input
                                        id="search-guests"
                                        type="number"
                                        min="1"
                                        step="1"
                                        placeholder="Add guests"
                                        value={guests}
                                        onChange={(event) =>
                                            setGuests(event.target.value)
                                        }
                                    />
                                </div>

                            </div>

                            {error && (
                                <p className="searchbar-error" role="alert">
                                    {error}
                                </p>
                            )}

                            <div className="searchbar-actions">

                                <button
                                    type="button"
                                    className="searchbar-clear"
                                    onClick={clearSearch}
                                >
                                    Clear all
                                </button>

                                <button
                                    type="submit"
                                    className="searchbar-submit"
                                >
                                    <Search size={19} />
                                    Search properties
                                </button>

                            </div>

                        </form>

                    </div>
                </>
            )}

        </div>
    );
}

export default SearchBar;
