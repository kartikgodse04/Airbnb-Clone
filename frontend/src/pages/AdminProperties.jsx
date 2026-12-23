
import { useEffect, useState } from 'react';

import {
    House,
    Search,
    CheckCircle,
    XCircle,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Eye,
    X,
    AlertCircle,
    MapPin,
    Users,
    BedDouble,
    Bath,
    UserRound,
    CalendarDays,
    IndianRupee,
    Mail
} from 'lucide-react';

import api from '../services/api';

import '../styles/AdminProperties.css';

const AdminProperties = () => {

    const [properties, setProperties] = useState([]);
    const [categories, setCategories] = useState([]);
    const [stats, setStats] = useState(null);

    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');
    const [availability, setAvailability] = useState('all');

    const [page, setPage] = useState(1);
    const [refresh, setRefresh] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedProperty, setSelectedProperty] = useState(null);

    const limit = 10;

    const [pagination, setPagination] = useState({
        totalProperties: 0,
        currentPage: 1,
        limit: 10,
        totalPages: 0
    });

    // ==========================================
    // FETCH PROPERTY STATISTICS
    // ==========================================

    useEffect(() => {

        const controller = new AbortController();

        const fetchStats = async () => {

            try {

                const response = await api.get(
                    '/admin/dashboard',
                    { signal: controller.signal }
                );

                if (!controller.signal.aborted) {
                    setStats(response.data.stats);
                }

            } catch (error) {

                if (!controller.signal.aborted) {
                    setStats(null);
                }

            }

        };

        fetchStats();

        return () => controller.abort();

    }, [refresh]);

    // ==========================================
    // FETCH PROPERTIES
    // ==========================================

    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);
        setError('');

        const timer = setTimeout(async () => {

            try {

                const response = await api.get(
                    '/admin/properties',
                    {
                        params: {
                            search: search.trim(),
                            category,
                            availability,
                            page,
                            limit
                        },

                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) {
                    return;
                }

                setProperties(response.data.properties);
                setCategories(response.data.categories);
                setPagination(response.data.pagination);

            } catch (error) {

                if (!controller.signal.aborted) {

                    setProperties([]);

                    setError(
                        error.response?.data?.message ||
                        'Failed to fetch properties'
                    );

                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        }, 350);

        return () => {

            clearTimeout(timer);
            controller.abort();

        };

    }, [
        search,
        category,
        availability,
        page,
        refresh
    ]);

    // ==========================================
    // CLOSE MODAL USING ESCAPE
    // ==========================================

    useEffect(() => {

        const handleEscape = (event) => {

            if (event.key === 'Escape') {
                setSelectedProperty(null);
            }

        };

        window.addEventListener(
            'keydown',
            handleEscape
        );

        return () => {

            window.removeEventListener(
                'keydown',
                handleEscape
            );

        };

    }, []);

    // ==========================================
    // IMAGE URL
    // ==========================================

    const getImageUrl = (image) => {

        if (!image) {
            return '/images/villa.jpg';
        }

        if (image.startsWith('/uploads/')) {

            const backendUrl = (
                api.defaults.baseURL || ''
            ).replace(/\/api\/?$/, '');

            return `${backendUrl}${image}`;

        }

        return image;

    };

    const handleImageError = (event) => {

        const image = event.currentTarget;

        if (!image.dataset.fallback) {

            image.dataset.fallback = 'true';
            image.src = '/images/villa.jpg';

        } else {

            image.style.visibility = 'hidden';

        }

    };

    // ==========================================
    // FORMAT PRICE AND DATE
    // ==========================================

    const formatPrice = (price) => {

        return Number(price || 0).toLocaleString(
            'en-IN',
            {
                style: 'currency',
                currency: 'INR',
                maximumFractionDigits: 2
            }
        );

    };

    const formatDate = (date) => {

        if (!date) {
            return 'Not available';
        }

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) {
            return 'Not available';
        }

        return value.toLocaleDateString(
            'en-IN',
            {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            }
        );

    };

    // ==========================================
    // FILTER HANDLERS
    // ==========================================

    const handleSearch = (value) => {

        setSearch(value);
        setPage(1);

    };

    const handleCategory = (value) => {

        setCategory(value);
        setPage(1);

    };

    const handleAvailability = (value) => {

        setAvailability(value);
        setPage(1);

    };

    const handleRefresh = () => {

        setPage(1);
        setRefresh(previous => previous + 1);

    };

    const clearFilters = () => {

        setSearch('');
        setCategory('all');
        setAvailability('all');
        setPage(1);

    };

    // ==========================================
    // STATISTICS CARDS
    // ==========================================

    const statCards = [

        {
            title: 'Total Properties',
            value: stats?.totalProperties ?? '—',
            icon: House,
            color: 'blue'
        },

        {
            title: 'Available Properties',
            value: stats?.availableProperties ?? '—',
            icon: CheckCircle,
            color: 'green'
        },

        {
            title: 'Unavailable Properties',
            value: stats?.unavailableProperties ?? '—',
            icon: XCircle,
            color: 'red'
        }

    ];

    const firstRecord =
        properties.length === 0
            ? 0
            : (pagination.currentPage - 1) *
                pagination.limit + 1;

    const lastRecord =
        properties.length === 0
            ? 0
            : firstRecord + properties.length - 1;

    // ==========================================
    // PROPERTY MANAGEMENT UI
    // ==========================================

    return (

        <section className="ap-container">

            {/* HEADER */}

            <div className="ap-header">

                <div>

                    <span className="ap-eyebrow">
                        ADMIN MANAGEMENT
                    </span>

                    <h1>Property Management</h1>

                    <p>
                        View and monitor all registered
                        Airbnb properties.
                    </p>

                </div>

                <button
                    type="button"
                    className="ap-refresh-btn"
                    onClick={handleRefresh}
                    disabled={loading}
                >

                    <RefreshCw
                        size={18}
                        className={
                            loading ? 'ap-spin' : ''
                        }
                    />

                    Refresh Properties

                </button>

            </div>

            {/* STATISTICS */}

            <div className="ap-stats-grid">

                {statCards.map(card => {

                    const Icon = card.icon;

                    return (

                        <div
                            className="ap-stat-card"
                            key={card.title}
                        >

                            <div
                                className={
                                    `ap-stat-icon ${card.color}`
                                }
                            >

                                <Icon size={26} />

                            </div>

                            <div>

                                <p>{card.title}</p>

                                <h2>{card.value}</h2>

                                <span>
                                    Live database count
                                </span>

                            </div>

                        </div>

                    );

                })}

            </div>

            {/* PROPERTY TABLE */}

            <div className="ap-table-card">

                <div className="ap-toolbar">

                    {/* SEARCH */}

                    <div className="ap-search-box">

                        <Search size={20} />

                        <input
                            type="text"
                            placeholder="Search by title or location..."
                            aria-label="Search properties"
                            maxLength={100}
                            value={search}
                            onChange={event =>
                                handleSearch(
                                    event.target.value
                                )
                            }
                        />

                        {search && (

                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() =>
                                    handleSearch('')
                                }
                            >

                                <X size={17} />

                            </button>

                        )}

                    </div>

                    {/* CATEGORY FILTER */}

                    <select
                        className="ap-select"
                        aria-label="Property category"
                        value={category}
                        onChange={event =>
                            handleCategory(
                                event.target.value
                            )
                        }
                    >

                        <option value="all">
                            All Categories
                        </option>

                        {categories
                            .filter(item =>
                                item.toLowerCase() !== 'all'
                            )
                            .map(item => (

                                <option
                                    key={item}
                                    value={item}
                                >
                                    {item}
                                </option>

                            ))}

                    </select>

                    {/* AVAILABILITY FILTER */}

                    <select
                        className="ap-select"
                        aria-label="Property availability"
                        value={availability}
                        onChange={event =>
                            handleAvailability(
                                event.target.value
                            )
                        }
                    >

                        <option value="all">
                            All Availability
                        </option>

                        <option value="available">
                            Available
                        </option>

                        <option value="unavailable">
                            Unavailable
                        </option>

                    </select>

                    <button
                        type="button"
                        className="ap-clear-btn"
                        onClick={clearFilters}
                    >
                        Clear Filters
                    </button>

                </div>

                {/* LOADING */}

                {loading ? (

                    <div className="ap-loading">

                        <RefreshCw
                            size={30}
                            className="ap-spin"
                        />

                        <p>Loading properties...</p>

                    </div>

                ) : error ? (

                    <div
                        className="ap-error"
                        role="alert"
                    >

                        <AlertCircle size={30} />

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={handleRefresh}
                        >
                            Try Again
                        </button>

                    </div>

                ) : properties.length === 0 ? (

                    <div className="ap-empty">

                        <House size={48} />

                        <h3>No properties found</h3>

                        <p>
                            Try changing your search
                            or filters.
                        </p>

                        <button
                            type="button"
                            onClick={clearFilters}
                        >
                            Clear Filters
                        </button>

                    </div>

                ) : (

                    <div className="ap-table-wrapper">

                        <table className="ap-table">

                            <thead>

                                <tr>

                                    <th>Property</th>
                                    <th>Category</th>
                                    <th>Price / Night</th>
                                    <th>Host</th>
                                    <th>Status</th>
                                    <th>Created Date</th>
                                    <th>Actions</th>

                                </tr>

                            </thead>

                            <tbody>

                                {properties.map(property => (

                                    <tr key={property._id}>

                                        <td>

                                            <div className="ap-property-cell">

                                                <img
                                                    src={getImageUrl(
                                                        property.images?.[0]
                                                    )}
                                                    alt={property.title}
                                                    className="ap-property-image"
                                                    onError={handleImageError}
                                                    loading="lazy"
                                                />

                                                <div>

                                                    <strong>
                                                        {property.title}
                                                    </strong>

                                                    <span className="ap-location">

                                                        <MapPin size={13} />

                                                        {property.location}

                                                    </span>

                                                </div>

                                            </div>

                                        </td>

                                        <td>

                                            <span className="ap-category-badge">

                                                {property.category}

                                            </span>

                                        </td>

                                        <td>

                                            <strong className="ap-price">

                                                {formatPrice(
                                                    property.price
                                                )}

                                            </strong>

                                        </td>

                                        <td>

                                            <div className="ap-host-cell">

                                                <strong>

                                                    {property.host?.name ||
                                                        'Unknown host'}

                                                </strong>

                                                <span>

                                                    {property.host?.email ||
                                                        'Not available'}

                                                </span>

                                            </div>

                                        </td>

                                        <td>

                                            <span
                                                className={
                                                    `ap-status-badge ${
                                                        property.isAvailable
                                                            ? 'available'
                                                            : 'unavailable'
                                                    }`
                                                }
                                            >

                                                {property.isAvailable
                                                    ? <CheckCircle size={13} />
                                                    : <XCircle size={13} />
                                                }

                                                {property.isAvailable
                                                    ? 'Available'
                                                    : 'Unavailable'
                                                }

                                            </span>

                                        </td>

                                        <td>

                                            {formatDate(
                                                property.createdAt
                                            )}

                                        </td>

                                        <td>

                                            <button
                                                type="button"
                                                className="ap-view-btn"
                                                onClick={() =>
                                                    setSelectedProperty(
                                                        property
                                                    )
                                                }
                                            >

                                                <Eye size={17} />

                                                View

                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

                {/* PAGINATION */}

                {!loading && !error && (

                    <div className="ap-pagination">

                        <p>

                            Showing {firstRecord} – {lastRecord}
                            {' '}of {pagination.totalProperties}
                            {' '}properties

                        </p>

                        <div className="ap-pagination-controls">

                            <button
                                type="button"
                                aria-label="Previous page"
                                disabled={page <= 1}
                                onClick={() =>
                                    setPage(previous =>
                                        Math.max(1, previous - 1)
                                    )
                                }
                            >

                                <ChevronLeft size={20} />

                            </button>

                            <span>

                                {page} / {
                                    Math.max(
                                        1,
                                        pagination.totalPages
                                    )
                                }

                            </span>

                            <button
                                type="button"
                                aria-label="Next page"
                                disabled={
                                    page >= pagination.totalPages
                                }
                                onClick={() =>
                                    setPage(previous =>
                                        previous + 1
                                    )
                                }
                            >

                                <ChevronRight size={20} />

                            </button>

                        </div>

                    </div>

                )}

            </div>

            {/* PROPERTY DETAILS MODAL */}

            {selectedProperty && (

                <div
                    className="ap-modal-overlay"
                    onClick={() =>
                        setSelectedProperty(null)
                    }
                >

                    <div
                        className="ap-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ap-modal-title"
                        onClick={event =>
                            event.stopPropagation()
                        }
                    >

                        <button
                            type="button"
                            className="ap-modal-close"
                            aria-label="Close property details"
                            onClick={() =>
                                setSelectedProperty(null)
                            }
                        >

                            <X size={23} />

                        </button>

                        {/* COVER IMAGE */}

                        <img
                            className="ap-modal-cover"
                            src={getImageUrl(
                                selectedProperty.images?.[0]
                            )}
                            alt={selectedProperty.title}
                            onError={handleImageError}
                        />

                        {/* PROPERTY DETAILS */}

                        <div className="ap-modal-content">

                            <div className="ap-modal-badges">

                                <span className="ap-category-badge">

                                    {selectedProperty.category}

                                </span>

                                <span
                                    className={
                                        `ap-status-badge ${
                                            selectedProperty.isAvailable
                                                ? 'available'
                                                : 'unavailable'
                                        }`
                                    }
                                >

                                    {selectedProperty.isAvailable
                                        ? 'Available'
                                        : 'Unavailable'
                                    }

                                </span>

                            </div>

                            <h2 id="ap-modal-title">

                                {selectedProperty.title}

                            </h2>

                            <p className="ap-modal-location">

                                <MapPin size={18} />

                                {selectedProperty.location}

                            </p>

                            <div className="ap-modal-price">

                                {formatPrice(
                                    selectedProperty.price
                                )}

                                <span> / night</span>

                            </div>

                            {/* DESCRIPTION */}

                            <div className="ap-modal-section">

                                <h3>Property Description</h3>

                                <p>
                                    {selectedProperty.description}
                                </p>

                            </div>

                            {/* CAPACITY */}

                            <div className="ap-detail-grid">

                                <div className="ap-detail-item">

                                    <Users size={22} />

                                    <strong>

                                        {selectedProperty.maxGuests}

                                    </strong>

                                    <span>Guests</span>

                                </div>

                                <div className="ap-detail-item">

                                    <BedDouble size={22} />

                                    <strong>

                                        {selectedProperty.bedrooms}

                                    </strong>

                                    <span>Bedrooms</span>

                                </div>

                                <div className="ap-detail-item">

                                    <Bath size={22} />

                                    <strong>

                                        {selectedProperty.bathrooms}

                                    </strong>

                                    <span>Bathrooms</span>

                                </div>

                            </div>

                            {/* AMENITIES */}

                            <div className="ap-modal-section">

                                <h3>Amenities</h3>

                                <div className="ap-amenities">

                                    {selectedProperty.amenities?.length > 0
                                        ? selectedProperty.amenities.map(
                                            (amenity, index) => (

                                                <span
                                                    key={`${amenity}-${index}`}
                                                >

                                                    <CheckCircle size={15} />

                                                    {amenity}

                                                </span>

                                            )
                                        )
                                        : <p>No amenities listed.</p>
                                    }

                                </div>

                            </div>

                            {/* PROPERTY PHOTOS */}

                            <div className="ap-modal-section">

                                <h3>

                                    Property Photos
                                    {' '}(
                                    {selectedProperty.images?.length || 0}
                                    )

                                </h3>

                                <div className="ap-gallery">

                                    {selectedProperty.images?.map(
                                        (image, index) => (

                                            <img
                                                key={`${image}-${index}`}
                                                src={getImageUrl(image)}
                                                alt={`Property photo ${index + 1}`}
                                                onError={handleImageError}
                                                loading="lazy"
                                            />

                                        )
                                    )}

                                </div>

                            </div>

                            {/* HOST INFORMATION */}

                            <div className="ap-modal-section">

                                <h3>Host Information</h3>

                                <div className="ap-host-info">

                                    <div>

                                        <UserRound size={19} />

                                        <span>Host Name</span>

                                        <strong>

                                            {selectedProperty.host?.name ||
                                                'Unknown host'}

                                        </strong>

                                    </div>

                                    <div>

                                        <Mail size={19} />

                                        <span>Email</span>

                                        <strong>

                                            {selectedProperty.host?.email ||
                                                'Not available'}

                                        </strong>

                                    </div>

                                    <div>

                                        <CalendarDays size={19} />

                                        <span>Property Created</span>

                                        <strong>

                                            {formatDate(
                                                selectedProperty.createdAt
                                            )}

                                        </strong>

                                    </div>

                                </div>

                            </div>

                            <button
                                type="button"
                                className="ap-modal-done"
                                onClick={() =>
                                    setSelectedProperty(null)
                                }
                            >

                                Close Details

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </section>

    );

};

export default AdminProperties;
