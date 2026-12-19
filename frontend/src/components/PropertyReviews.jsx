import { useEffect, useState } from 'react';

import {
    Star,
    MessageSquare,
    UserRound,
    Pencil,
    Trash2,
    X,
    CheckCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import '../styles/PropertyReviews.css';

function PropertyReviews({ propertyId }) {

    const { user } = useAuth();

    const [reviews, setReviews] = useState([]);
    const [averageRating, setAverageRating] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);

    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const currentUserId = user?.id || user?._id;

    const myReview = reviews.find(review =>
        String(review.guest?._id || review.guest) ===
        String(currentUserId)
    );

    // Fetch reviews

    const fetchReviews = async () => {

        try {

            const response = await api.get(
                `/reviews/property/${propertyId}`
            );

            setReviews(response.data.reviews || []);
            setAverageRating(response.data.averageRating || 0);
            setTotalReviews(response.data.totalReviews || 0);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Unable to load reviews'
            );

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {

        if (propertyId) {

            setLoading(true);
            setError('');
            setSuccess('');
            setShowForm(false);
            setEditingId(null);
            setRating(0);
            setComment('');

            fetchReviews();

        }

    }, [propertyId]);

    // Reset review form

    const resetForm = () => {

        setRating(0);
        setHoverRating(0);
        setComment('');
        setEditingId(null);
        setShowForm(false);

    };

    // Open review form

    const openReviewForm = () => {

        setError('');
        setSuccess('');
        setEditingId(null);
        setRating(0);
        setComment('');
        setShowForm(true);

    };

    // Submit or update review

    const handleSubmit = async (event) => {

        event.preventDefault();

        setError('');
        setSuccess('');

        if (rating < 1 || rating > 5) {

            setError('Please select a star rating');
            return;

        }

        if (!comment.trim()) {

            setError('Please enter your review');
            return;

        }

        setSubmitting(true);

        try {

            let response;

            if (editingId) {

                response = await api.put(
                    `/reviews/${editingId}`,
                    {
                        rating,
                        comment: comment.trim()
                    }
                );

            } else {

                response = await api.post(
                    '/reviews',
                    {
                        property: propertyId,
                        rating,
                        comment: comment.trim()
                    }
                );

            }

            setSuccess(response.data.message);

            resetForm();

            await fetchReviews();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Failed to save review'
            );

        } finally {

            setSubmitting(false);

        }
    };

    // Edit review

    const handleEdit = (review) => {

        setError('');
        setSuccess('');

        setEditingId(review._id);
        setRating(review.rating);
        setComment(review.comment);
        setShowForm(true);

    };

    // Delete review

    const handleDelete = async (reviewId) => {

        const confirmed = window.confirm(
            'Are you sure you want to delete this review?'
        );

        if (!confirmed) return;

        setError('');
        setSuccess('');
        setSubmitting(true);

        try {

            const response = await api.delete(
                `/reviews/${reviewId}`
            );

            setSuccess(response.data.message);

            resetForm();

            await fetchReviews();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Failed to delete review'
            );

        } finally {

            setSubmitting(false);

        }
    };

    // Format review date

    const formatDate = (date) => {

        return new Date(date).toLocaleDateString(
            'en-IN',
            {
                month: 'long',
                year: 'numeric'
            }
        );

    };

    const ratingLabels = [
        '',
        'Poor',
        'Fair',
        'Good',
        'Very Good',
        'Excellent'
    ];

    return (

        <section className="property-reviews-section">

            {/* Review heading */}

            <div className="reviews-header">

                <div>

                    <span className="reviews-label">
                        GUEST EXPERIENCES
                    </span>

                    <h2>Reviews & Ratings</h2>

                    <p>
                        See what guests say about this property.
                    </p>

                </div>

                {user?.role === 'guest' &&
                    !myReview &&
                    !showForm &&
                    !loading && (

                        <button
                            type="button"
                            className="write-review-button"
                            onClick={openReviewForm}
                        >

                            <Pencil size={18} />

                            Write Review

                        </button>

                    )}

            </div>

            {/* Rating summary */}

            <div className="reviews-summary">

                <div className="reviews-average">

                    <Star
                        size={35}
                        fill="#f59e0b"
                        color="#f59e0b"
                    />

                    <h2>{averageRating.toFixed(1)}</h2>

                    <span>/ 5</span>

                </div>

                <div className="reviews-summary-info">

                    <h3>
                        {totalReviews > 0
                            ? 'Guest Rating'
                            : 'No ratings yet'}
                    </h3>

                    <p>
                        Based on {totalReviews}
                        {' '}
                        {totalReviews === 1
                            ? 'review'
                            : 'reviews'}
                    </p>

                </div>

            </div>

            {/* Success message */}

            {success && (

                <div
                    className="review-success"
                    role="status"
                >

                    <CheckCircle size={20} />

                    {success}

                </div>

            )}

            {/* Error message */}

            {error && (

                <div
                    className="review-error"
                    role="alert"
                >

                    {error}

                </div>

            )}

            {/* Review form */}

            {showForm && (

                <form
                    className="review-form"
                    onSubmit={handleSubmit}
                >

                    <div className="review-form-header">

                        <h3>

                            {editingId
                                ? 'Edit Your Review'
                                : 'Write a Review'}

                        </h3>

                        <button
                            type="button"
                            className="review-close-button"
                            onClick={resetForm}
                            disabled={submitting}
                            aria-label="Close review form"
                        >

                            <X size={22} />

                        </button>

                    </div>

                    <label>How was your stay?</label>

                    <div
                        className="review-star-selector"
                        onMouseLeave={() =>
                            setHoverRating(0)
                        }
                    >

                        {[1, 2, 3, 4, 5].map(value => (

                            <button
                                type="button"
                                key={value}
                                onClick={() =>
                                    setRating(value)
                                }
                                onMouseEnter={() =>
                                    setHoverRating(value)
                                }
                                aria-label={`${value} stars`}
                                aria-pressed={rating === value}
                            >

                                <Star
                                    size={36}
                                    fill={
                                        value <=
                                        (hoverRating || rating)
                                            ? '#f59e0b'
                                            : 'none'
                                    }
                                    color={
                                        value <=
                                        (hoverRating || rating)
                                            ? '#f59e0b'
                                            : '#cccccc'
                                    }
                                />

                            </button>

                        ))}

                    </div>

                    <p className="review-rating-label">

                        {rating > 0
                            ? `${rating}/5 — ${ratingLabels[rating]}`
                            : 'Select your rating'}

                    </p>

                    <label htmlFor="review-comment">
                        Your Review
                    </label>

                    <textarea
                        id="review-comment"
                        placeholder="Share your experience about this property..."
                        value={comment}
                        onChange={event =>
                            setComment(event.target.value)
                        }
                        rows={5}
                        maxLength={1000}
                        required
                    />

                    <span className="review-character-count">

                        {comment.length}/1000

                    </span>

                    <div className="review-form-actions">

                        <button
                            type="button"
                            className="review-cancel-button"
                            onClick={resetForm}
                            disabled={submitting}
                        >

                            Cancel

                        </button>

                        <button
                            type="submit"
                            className="review-submit-button"
                            disabled={submitting}
                        >

                            {submitting
                                ? 'Saving...'
                                : editingId
                                    ? 'Update Review'
                                    : 'Submit Review'}

                        </button>

                    </div>

                </form>

            )}

            {/* Review listings */}

            {loading ? (

                <p className="reviews-loading">

                    Loading reviews...

                </p>

            ) : reviews.length === 0 ? (

                <div className="reviews-empty">

                    <MessageSquare size={45} />

                    <h3>No reviews yet</h3>

                    <p>
                        Guest reviews will appear here.
                    </p>

                </div>

            ) : (

                <div className="reviews-grid">

                    {reviews.map(review => {

                        const isOwner =
                            Boolean(currentUserId) &&
                            String(
                                review.guest?._id ||
                                review.guest
                            ) === String(currentUserId);

                        return (

                            <article
                                className="review-card"
                                key={review._id}
                            >

                                <div className="review-user">

                                    <div className="review-avatar">

                                        <UserRound size={24} />

                                    </div>

                                    <div>

                                        <h3>

                                            {review.guest?.name ||
                                                'Guest'}

                                        </h3>

                                        <p>

                                            {formatDate(
                                                review.createdAt
                                            )}

                                        </p>

                                    </div>

                                </div>

                                <div className="review-stars">

                                    {[1, 2, 3, 4, 5].map(value => (

                                        <Star
                                            key={value}
                                            size={18}
                                            fill={
                                                value <= review.rating
                                                    ? '#f59e0b'
                                                    : 'none'
                                            }
                                            color={
                                                value <= review.rating
                                                    ? '#f59e0b'
                                                    : '#cccccc'
                                            }
                                        />

                                    ))}

                                    <span>

                                        {review.rating}/5

                                    </span>

                                </div>

                                <p className="review-comment">

                                    {review.comment}

                                </p>

                                {isOwner && (

                                    <div className="review-actions">

                                        <button
                                            type="button"
                                            className="review-edit-button"
                                            onClick={() =>
                                                handleEdit(review)
                                            }
                                            disabled={submitting}
                                        >

                                            <Pencil size={16} />

                                            Edit

                                        </button>

                                        <button
                                            type="button"
                                            className="review-delete-button"
                                            onClick={() =>
                                                handleDelete(review._id)
                                            }
                                            disabled={submitting}
                                        >

                                            <Trash2 size={16} />

                                            Delete

                                        </button>

                                    </div>

                                )}

                            </article>

                        );

                    })}

                </div>

            )}

        </section>

    );
}

export default PropertyReviews;