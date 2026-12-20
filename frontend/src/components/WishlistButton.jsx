
import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import '../styles/WishlistButton.css';

function WishlistButton({ propertyId, onWishlistChange }) {
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    const [isSaved, setIsSaved] = useState(false);
    const [checking, setChecking] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const userId = user?.id || user?._id;

    // Check whether property is already saved
    useEffect(() => {
        let active = true;

        setIsSaved(false);
        setError('');
        setChecking(true);

        if (authLoading) {
            return () => {
                active = false;
            };
        }

        if (!userId) {
            setChecking(false);

            return () => {
                active = false;
            };
        }

        const checkWishlist = async () => {
            try {
                const response = await api.get(
                    `/wishlist/check/${propertyId}`
                );

                if (active) {
                    setIsSaved(response.data.isSaved);
                }

            } catch (error) {
                if (active) {
                    setError('Unable to check wishlist status');
                }

            } finally {
                if (active) {
                    setChecking(false);
                }
            }
        };

        checkWishlist();

        return () => {
            active = false;
        };

    }, [propertyId, userId, authLoading]);

    // Add or remove property
    const handleWishlist = async (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (loading || checking || authLoading) {
            return;
        }

        if (!user) {
            navigate('/login');
            return;
        }

        try {
            setLoading(true);
            setError('');

            if (isSaved) {

                await api.delete(`/wishlist/${propertyId}`);

                setIsSaved(false);

                onWishlistChange?.(propertyId, false);

            } else {

                await api.post('/wishlist', {
                    propertyId
                });

                setIsSaved(true);

                onWishlistChange?.(propertyId, true);
            }

        } catch (error) {

            const status = error.response?.status;

            if (status === 409 && !isSaved) {
                setIsSaved(true);
                onWishlistChange?.(propertyId, true);

            } else if (status === 404 && isSaved) {
                setIsSaved(false);
                onWishlistChange?.(propertyId, false);

            } else {
                setError(
                    error.response?.data?.message ||
                    'Unable to update wishlist'
                );
            }

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="wishlist-button-wrapper">

            <button
                type="button"
                className={`wishlist-heart-button ${
                    isSaved ? 'saved' : ''
                }`}
                onClick={handleWishlist}
                disabled={loading || checking || authLoading}
                aria-pressed={isSaved}
                aria-label={
                    isSaved
                        ? 'Remove from wishlist'
                        : 'Add to wishlist'
                }
                title={
                    isSaved
                        ? 'Remove from wishlist'
                        : 'Add to wishlist'
                }
            >
                <Heart
                    size={23}
                    strokeWidth={2}
                    fill={isSaved ? 'currentColor' : 'none'}
                />

            </button>

            {error && (
                <span
                    className="wishlist-button-error"
                    role="alert"
                >
                    {error}
                </span>
            )}

        </div>
    );
}

export default WishlistButton;
