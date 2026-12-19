import { useEffect, useState } from 'react';

import {
    Link,
    Navigate,
    useNavigate,
    useParams
} from 'react-router-dom';

import { Pencil, Save } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import '../styles/EditProperty.css';

function EditProperty() {
    const { id } = useParams();

    const { user, loading: authLoading } = useAuth();

    const navigate = useNavigate();

    const [form, setForm] = useState({
        title: '',
        description: '',
        location: '',
        price: '',
        category: 'Villa',
        images: '',
        amenities: '',
        maxGuests: 1,
        bedrooms: 1,
        bathrooms: 1,
        isAvailable: true
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        if (authLoading || user?.role !== 'host') {
            return;
        }

        const fetchProperty = async () => {
            try {
                setLoading(true);
                setLoadError('');

                const response = await api.get(
                    `/properties/${id}`
                );

                const property = response.data;

                const ownerId =
                    property.host?._id || property.host;

                const currentUserId =
                    user.id || user._id;

                if (
                    String(ownerId) !== String(currentUserId)
                ) {
                    setLoadError(
                        'You cannot edit this property.'
                    );

                    return;
                }

                setForm({
                    title: property.title,
                    description: property.description,
                    location: property.location,
                    price: property.price,
                    category: property.category,
                    images: property.images?.join(', ') || '',
                    amenities:
                        property.amenities?.join(', ') || '',
                    maxGuests: property.maxGuests,
                    bedrooms: property.bedrooms,
                    bathrooms: property.bathrooms,
                    isAvailable: property.isAvailable
                });

            } catch (error) {
                setLoadError(
                    error.response?.data?.message ||
                    'Failed to load property'
                );

            } finally {
                setLoading(false);
            }
        };

        fetchProperty();

    }, [id, user, authLoading]);

    const handleChange = (e) => {
        const {
            name,
            value,
            type,
            checked
        } = e.target;

        setForm(previous => ({
            ...previous,
            [name]: type === 'checkbox'
                ? checked
                : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setSaving(true);

        try {
            const propertyData = {
                ...form,

                price: Number(form.price),

                maxGuests: Number(form.maxGuests),

                bedrooms: Number(form.bedrooms),

                bathrooms: Number(form.bathrooms),

                images: form.images
                    .split(',')
                    .map(image => image.trim())
                    .filter(Boolean),

                amenities: form.amenities
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean)
            };

            await api.put(
                `/properties/${id}`,
                propertyData
            );

            navigate('/host');

        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Failed to update property'
            );

        } finally {
            setSaving(false);
        }
    };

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
                Loading property...
            </p>
        );
    }

    if (loadError) {
        return (
            <main className="edit-property-page">

                <Link
                    to="/host"
                    className="edit-property-back"
                >
                    ← Back to dashboard
                </Link>

                <div className="edit-property-error">
                    {loadError}
                </div>

            </main>
        );
    }

    return (
        <main className="edit-property-page">

            <Link
                to="/host"
                className="edit-property-back"
            >
                ← Back to dashboard
            </Link>

            <div className="edit-property-header">

                <div className="edit-property-icon">
                    <Pencil size={30} />
                </div>

                <h1>Edit Property</h1>

                <p>
                    Update your property details and availability.
                </p>

            </div>

            <form
                className="edit-property-form"
                onSubmit={handleSubmit}
            >

                {error && (
                    <div className="edit-property-error">
                        {error}
                    </div>
                )}

                <h2>Basic information</h2>

                <div className="edit-form-group">

                    <label>Property title</label>

                    <input
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        required
                    />

                </div>

                <div className="edit-form-group">

                    <label>Description</label>

                    <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        rows="5"
                        required
                    />

                </div>

                <div className="edit-form-grid">

                    <div className="edit-form-group">

                        <label>Location</label>

                        <input
                            name="location"
                            value={form.location}
                            onChange={handleChange}
                            required
                        />

                    </div>

                    <div className="edit-form-group">

                        <label>Category</label>

                        <select
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                        >
                            {[
                                ...new Set([
                                    form.category,
                                    'Villa',
                                    'Apartment',
                                    'Mountain',
                                    'Beach',
                                    'Cabin',
                                    'Camping',
                                    'Luxury'
                                ])
                            ].map(category => (
                                <option
                                    key={category}
                                    value={category}
                                >
                                    {category}
                                </option>
                            ))}
                        </select>

                    </div>

                </div>

                <hr />

                <h2>Pricing and capacity</h2>

                <div className="edit-form-grid">

                    <div className="edit-form-group">

                        <label>Price per night (₹)</label>

                        <input
                            type="number"
                            name="price"
                            value={form.price}
                            onChange={handleChange}
                            min="0"
                            required
                        />

                    </div>

                    <div className="edit-form-group">

                        <label>Maximum guests</label>

                        <input
                            type="number"
                            name="maxGuests"
                            value={form.maxGuests}
                            onChange={handleChange}
                            min="1"
                            required
                        />

                    </div>

                    <div className="edit-form-group">

                        <label>Bedrooms</label>

                        <input
                            type="number"
                            name="bedrooms"
                            value={form.bedrooms}
                            onChange={handleChange}
                            min="0"
                            required
                        />

                    </div>

                    <div className="edit-form-group">

                        <label>Bathrooms</label>

                        <input
                            type="number"
                            name="bathrooms"
                            value={form.bathrooms}
                            onChange={handleChange}
                            min="0"
                            required
                        />

                    </div>

                </div>

                <hr />

                <h2>Photos and amenities</h2>

                {form.images.trim() && (
                    <img
                        src={form.images.split(',')[0].trim()}
                        alt="Property preview"
                        className="edit-image-preview"
                    />
                )}

                <div className="edit-form-group">

                    <label>Image URLs or paths</label>

                    <textarea
                        name="images"
                        value={form.images}
                        onChange={handleChange}
                        rows="3"
                        required
                    />

                    <small>
                        Separate multiple images using commas.
                    </small>

                </div>

                <div className="edit-form-group">

                    <label>Amenities</label>

                    <textarea
                        name="amenities"
                        value={form.amenities}
                        onChange={handleChange}
                        rows="3"
                    />

                    <small>
                        Separate amenities using commas.
                    </small>

                </div>

                <hr />

                <h2>Property availability</h2>

                <label className="edit-availability">

                    <div>

                        <strong>
                            Available for booking
                        </strong>

                        <p>
                            Allow guests to find and book
                            this property.
                        </p>

                    </div>

                    <input
                        type="checkbox"
                        name="isAvailable"
                        checked={form.isAvailable}
                        onChange={handleChange}
                    />

                </label>

                <div className="edit-form-actions">

                    <Link
                        to="/host"
                        className="edit-cancel-button"
                    >
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        className="edit-save-button"
                        disabled={saving}
                    >

                        <Save size={20} />

                        {saving
                            ? 'Saving changes...'
                            : 'Save Changes'}

                    </button>

                </div>

            </form>

        </main>
    );
}

export default EditProperty;