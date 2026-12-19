import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
    House,
    CalendarDays,
    Clock,
    CheckCircle,
    CalendarX,
    IndianRupee,
    Star,
    MessageSquare,
    Eye,
    MapPin,
    Users,
    BedDouble,
    Plus,
    Pencil,
    Trash2,
    AlertTriangle,
    X
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import '../styles/HostDashboard.css';

function HostDashboard() {

    const { user, loading: authLoading } = useAuth();

    const [stats, setStats] = useState(null);
    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [actionError, setActionError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {

        if (authLoading || user?.role !== 'host') {
            return;
        }

        const loadDashboard = async () => {

            try {

                setLoading(true);
                setError('');

                const [dashboardResponse, propertyResponse] =
                    await Promise.all([
                        api.get('/host/dashboard'),
                        api.get('/host/properties')
                    ]);

                setStats(dashboardResponse.data);
                setProperties(propertyResponse.data);

            } catch (error) {

                setError(
                    error.response?.data?.message ||
                    'Unable to load host dashboard'
                );

            } finally {

                setLoading(false);

            }
        };

        loadDashboard();

    }, [user, authLoading]);

    // Open delete confirmation

    const openDeleteModal = (property) => {

        setActionError('');
        setSuccess('');
        setDeleteTarget(property);

    };

    // Close delete confirmation

    const closeDeleteModal = () => {

        if (!deleting) {
            setDeleteTarget(null);
        }

    };

    // Delete property

    const handleDelete = async () => {

        if (!deleteTarget || deleting) {
            return;
        }

        setDeleting(true);
        setActionError('');
        setSuccess('');

        try {

            await api.delete(
                `/properties/${deleteTarget._id}`
            );

            setProperties(previous =>
                previous.filter(
                    property =>
                        property._id !== deleteTarget._id
                )
            );

            setStats(previous => ({
                ...previous,
                totalProperties: Math.max(
                    0,
                    previous.totalProperties - 1
                )
            }));

            setSuccess('Property deleted successfully');

            setDeleteTarget(null);

        } catch (error) {

            setActionError(
                error.response?.data?.message ||
                'Failed to delete property'
            );

            setDeleteTarget(null);

        } finally {

            setDeleting(false);

        }
    };

    // Authentication checks

    if (authLoading) {
        return (
            <p className="host-message">
                Loading...
            </p>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== 'host') {
        return <Navigate to="/" replace />;
    }

    if (loading) {
        return (
            <p className="host-message">
                Loading dashboard...
            </p>
        );
    }

    if (error || !stats) {
        return (
            <p className="host-message">
                {error || 'Dashboard unavailable'}
            </p>
        );
    }

    // Dashboard statistics

    const cards = [
        {
            title: 'Total Properties',
            value: stats.totalProperties,
            icon: House,
            color: 'pink'
        },
        {
            title: 'Total Bookings',
            value: stats.totalBookings,
            icon: CalendarDays,
            color: 'blue'
        },
        {
            title: 'Pending Bookings',
            value: stats.pendingBookings,
            icon: Clock,
            color: 'orange'
        },
        {
            title: 'Active Bookings',
            value: stats.activeBookings,
            icon: CalendarDays,
            color: 'blue'
        },
        {
            title: 'Completed Bookings',
            value: stats.completedBookings,
            icon: CheckCircle,
            color: 'green'
        },
        {
            title: 'Cancelled Bookings',
            value: stats.cancelledBookings,
            icon: CalendarX,
            color: 'red'
        },
        {
            title: 'Total Earnings',
            value: `₹${Number(
                stats.totalEarnings || 0
            ).toLocaleString('en-IN')}`,
            icon: IndianRupee,
            color: 'green'
        },
        {
            title: 'Total Reviews',
            value: stats.totalReviews,
            icon: MessageSquare,
            color: 'purple'
        },
        {
            title: 'Average Rating',
            value: `${stats.averageRating} / 5`,
            icon: Star,
            color: 'orange'
        }
    ];

    return (

        <main className="host-dashboard">

            <Link to="/" className="host-back">
                ← Back to properties
            </Link>

            {/* Dashboard header */}

            <div className="host-header">

                <div>

                    <span className="host-label">
                        HOST WORKSPACE
                    </span>

                    <h1>Welcome, {user.name}</h1>

                    <p>
                        Manage your properties and track
                        your hosting performance.
                    </p>

                </div>

                {/* Manage Bookings Button */}

                <Link
                    to="/host/bookings"
                    className="host-manage-bookings"
                >

                    <CalendarDays size={20} />

                    Manage Bookings

                </Link>

            </div>

            {/* Statistics cards */}

            <div className="host-stats-grid">

                {cards.map(card => {

                    const Icon = card.icon;

                    return (

                        <div
                            className="host-stat-card"
                            key={card.title}
                        >

                            <div
                                className={`host-stat-icon ${card.color}`}
                            >

                                <Icon size={24} />

                            </div>

                            <p>{card.title}</p>

                            <h2>{card.value}</h2>

                        </div>

                    );

                })}

            </div>

            {/* My Properties */}

            <section className="host-properties">

                <div className="host-section-header">

                    <div>

                        <h2>My Properties</h2>

                        <p>
                            Manage your property listings.
                        </p>

                    </div>

                    <Link
                        to="/host/add-property"
                        className="host-add-button"
                    >

                        <Plus size={20} />

                        Add Property

                    </Link>

                </div>

                {/* Success message */}

                {success && (

                    <div
                        className="host-success-message"
                        role="status"
                    >

                        <CheckCircle size={20} />

                        <span>{success}</span>

                        <button
                            onClick={() => setSuccess('')}
                            aria-label="Close message"
                        >

                            <X size={18} />

                        </button>

                    </div>

                )}

                {/* Error message */}

                {actionError && (

                    <div
                        className="host-error-message"
                        role="alert"
                    >

                        <AlertTriangle size={20} />

                        <span>{actionError}</span>

                        <button
                            onClick={() => setActionError('')}
                            aria-label="Close error"
                        >

                            <X size={18} />

                        </button>

                    </div>

                )}

                {/* Property listings */}

                {properties.length === 0 ? (

                    <div className="host-empty">

                        <House size={42} />

                        <h3>No properties yet</h3>

                        <p>
                            Your property listings will
                            appear here.
                        </p>

                    </div>

                ) : (

                    <div className="host-property-grid">

                        {properties.map(property => (

                            <article
                                className="host-property-card"
                                key={property._id}
                            >

                                <img
                                    src={property.images?.[0]}
                                    alt={property.title}
                                    className="host-property-image"
                                />

                                <div className="host-property-content">

                                    <span className={
                                        property.isAvailable
                                            ? 'host-status available'
                                            : 'host-status unavailable'
                                    }>

                                        {property.isAvailable
                                            ? 'Available'
                                            : 'Unavailable'}

                                    </span>

                                    <h3>{property.title}</h3>

                                    <p className="host-property-location">

                                        <MapPin size={16} />

                                        {property.location}

                                    </p>

                                    <div className="host-property-features">

                                        <span>

                                            <Users size={16} />

                                            {property.maxGuests} guests

                                        </span>

                                        <span>

                                            <BedDouble size={16} />

                                            {property.bedrooms} bedrooms

                                        </span>

                                    </div>

                                    <div className="host-property-price">

                                        ₹{property.price.toLocaleString('en-IN')}

                                        <span> / night</span>

                                    </div>

                                    {/* Property action buttons */}

                                    <div className="host-property-actions">

                                        <Link
                                            to={`/property/${property._id}`}
                                            className="host-action-view"
                                        >

                                            <Eye size={17} />

                                            View

                                        </Link>

                                        <Link
                                            to={`/host/edit-property/${property._id}`}
                                            className="host-action-edit"
                                        >

                                            <Pencil size={17} />

                                            Edit

                                        </Link>

                                        <button
                                            type="button"
                                            className="host-action-delete"
                                            onClick={() =>
                                                openDeleteModal(property)
                                            }
                                        >

                                            <Trash2 size={17} />

                                            Delete

                                        </button>

                                    </div>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </section>

            {/* Delete confirmation popup */}

            {deleteTarget && (

                <div className="host-modal-overlay">

                    <div
                        className="host-delete-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-modal-title"
                    >

                        <button
                            className="host-modal-close"
                            onClick={closeDeleteModal}
                            disabled={deleting}
                            aria-label="Close confirmation"
                        >

                            <X size={22} />

                        </button>

                        <div className="host-delete-icon">

                            <AlertTriangle size={32} />

                        </div>

                        <h2 id="delete-modal-title">

                            Delete Property?

                        </h2>

                        <p>

                            Are you sure you want to delete

                            <strong> {deleteTarget.title}</strong>?

                        </p>

                        <p>

                            This action cannot be undone.

                        </p>

                        <div className="host-modal-actions">

                            <button
                                className="host-modal-cancel"
                                onClick={closeDeleteModal}
                                disabled={deleting}
                            >

                                Cancel

                            </button>

                            <button
                                className="host-modal-confirm"
                                onClick={handleDelete}
                                disabled={deleting}
                            >

                                <Trash2 size={18} />

                                {deleting
                                    ? 'Deleting...'
                                    : 'Delete Property'}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </main>

    );
}

export default HostDashboard;