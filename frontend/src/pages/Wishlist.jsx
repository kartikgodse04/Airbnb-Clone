
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
    Heart,
    ArrowLeft,
    Compass,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import PropertyCard from '../components/PropertyCard';
import api from '../services/api';

import '../styles/Wishlist.css';

function Wishlist() {
    const { user, loading: authLoading } = useAuth();

    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    const userId = user?.id || user?._id;

    // Fetch saved properties
    useEffect(() => {
        let active = true;

        setProperties([]);
        setSuccess('');
        setError('');
        setLoading(true);

        if (authLoading || !userId) {
            return () => {
                active = false;
            };
        }

        const fetchWishlist = async () => {
            try {
                const response = await api.get('/wishlist');

                const savedProperties =
                    response.data.wishlist
                        .map(item => item.property)
                        .filter(Boolean);

                if (active) {
                    setProperties(savedProperties);
                }

            } catch (error) {
                if (active) {
                    setError(
                        error.response?.data?.message ||
                        'Unable to load your wishlist'
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchWishlist();

        return () => {
            active = false;
        };

    }, [userId, authLoading, retryCount]);

    // Remove property from displayed wishlist
    const handleWishlistChange = (propertyId, isSaved) => {
        if (!isSaved) {
            setProperties(previous =>
                previous.filter(
                    property => property._id !== propertyId
                )
            );

            setSuccess('Property removed from your wishlist');
        }
    };

    if (authLoading) {
        return (
            <div className="wishlist-status">
                Loading...
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return (
        <main className="wishlist-page">

            <Link to="/" className="wishlist-back">
                <ArrowLeft size={19} />
                Back to properties
            </Link>

            {/* Wishlist Header */}
            <header className="wishlist-header">

                <div className="wishlist-header-content">

                    <div className="wishlist-header-icon">
                        <Heart size={32} fill="currentColor" />
                    </div>

                    <div>
                        <span className="wishlist-label">
                            YOUR PERSONAL COLLECTION
                        </span>

                        <h1>My Wishlist</h1>

                        <p>
                            Save the places you love and plan
                            your next perfect getaway.
                        </p>
                    </div>

                </div>

                {!loading && !error && (
                    <div className="wishlist-count">

                        <Heart size={22} />

                        <div>
                            <strong>{properties.length}</strong>

                            <span>
                                Saved {properties.length === 1
                                    ? 'property'
                                    : 'properties'}
                            </span>
                        </div>

                    </div>
                )}

            </header>

            {success && (
                <div className="wishlist-success" role="status">
                    {success}
                </div>
            )}

            {loading ? (

                <div className="wishlist-status">
                    <div className="wishlist-spinner"></div>
                    Loading your wishlist...
                </div>

            ) : error ? (

                <div className="wishlist-page-error" role="alert">

                    <AlertCircle size={30} />

                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={() =>
                            setRetryCount(previous => previous + 1)
                        }
                    >
                        Try again
                    </button>

                </div>

            ) : properties.length === 0 ? (

                <div className="wishlist-empty">

                    <div className="wishlist-empty-icon">
                        <Heart size={48} strokeWidth={1.5} />
                    </div>

                    <h2>Your wishlist is empty</h2>

                    <p>
                        Tap the heart icon on any property
                        to save it here for your next adventure.
                    </p>

                    <Link
                        to="/"
                        className="wishlist-explore-button"
                    >
                        <Compass size={20} />
                        Explore properties
                    </Link>

                </div>

            ) : (

                <div className="wishlist-property-grid">

                    {properties.map(property => (
                        <PropertyCard
                            key={property._id}
                            property={property}
                            onWishlistChange={handleWishlistChange}
                        />
                    ))}

                </div>

            )}

        </main>
    );
}

export default Wishlist;
