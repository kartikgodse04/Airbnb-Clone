import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { House, Plus } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import '../styles/AddProperty.css';

function AddProperty() {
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
        bathrooms: 1
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setLoading(true);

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
                    .map(amenity => amenity.trim())
                    .filter(Boolean)
            };

            await api.post('/properties', propertyData);

            navigate('/host');

        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Failed to add property'
            );

        } finally {
            setLoading(false);
        }
    };

    if (authLoading) {
        return <p className="host-message">Loading...</p>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== 'host') {
        return <Navigate to="/" replace />;
    }

    return (
        <main className="add-property-page">

            <Link to="/host" className="add-property-back">
                ← Back to dashboard
            </Link>

            <div className="add-property-header">

                <div className="add-property-icon">
                    <House size={30} />
                </div>

                <h1>Add a new property</h1>

                <p>
                    Create your listing and welcome new guests.
                </p>

            </div>

            <form
                className="add-property-form"
                onSubmit={handleSubmit}
            >

                {error && (
                    <div className="add-property-error">
                        {error}
                    </div>
                )}

                <h2>Basic information</h2>

                <div className="property-form-group">

                    <label>Property title</label>

                    <input
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        placeholder="Luxury Villa in Goa"
                        required
                    />

                </div>

                <div className="property-form-group">

                    <label>Description</label>

                    <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        placeholder="Describe your property..."
                        rows="5"
                        required
                    />

                </div>

                <div className="property-form-grid">

                    <div className="property-form-group">

                        <label>Location</label>

                        <input
                            name="location"
                            value={form.location}
                            onChange={handleChange}
                            placeholder="Goa, India"
                            required
                        />

                    </div>

                    <div className="property-form-group">

                        <label>Category</label>

                        <select
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                        >
                            <option>Villa</option>
                            <option>Apartment</option>
                            <option>Mountain</option>
                            <option>Beach</option>
                            <option>Cabin</option>
                            <option>Camping</option>
                            <option>Luxury</option>
                        </select>

                    </div>

                </div>

                <hr />

                <h2>Pricing and capacity</h2>

                <div className="property-form-grid">

                    <div className="property-form-group">

                        <label>Price per night (₹)</label>

                        <input
                            type="number"
                            name="price"
                            value={form.price}
                            onChange={handleChange}
                            min="0"
                            placeholder="5000"
                            required
                        />

                    </div>

                    <div className="property-form-group">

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

                    <div className="property-form-group">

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

                    <div className="property-form-group">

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

                <div className="property-form-group">

                    <label>Image URLs or paths</label>

                    <textarea
                        name="images"
                        value={form.images}
                        onChange={handleChange}
                        placeholder="/images/villa.jpg"
                        rows="3"
                        required
                    />

                    <small>
                        Separate multiple images using commas.
                    </small>

                </div>

                <div className="property-form-group">

                    <label>Amenities</label>

                    <textarea
                        name="amenities"
                        value={form.amenities}
                        onChange={handleChange}
                        placeholder="WiFi, Swimming Pool, Parking"
                        rows="3"
                    />

                    <small>
                        Separate amenities using commas.
                    </small>

                </div>

                <div className="property-form-actions">

                    <Link
                        to="/host"
                        className="property-cancel-button"
                    >
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        className="property-submit-button"
                        disabled={loading}
                    >
                        <Plus size={20} />

                        {loading
                            ? 'Adding property...'
                            : 'Add Property'}
                    </button>

                </div>

            </form>

        </main>
    );
}

export default AddProperty;