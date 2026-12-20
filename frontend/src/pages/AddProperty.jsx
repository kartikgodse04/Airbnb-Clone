import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { House, Plus } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import ImageUploader from '../components/ImageUploader';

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
        amenities: '',
        maxGuests: 1,
        bedrooms: 1,
        bathrooms: 1
    });

    const [selectedImages, setSelectedImages] = useState([]);
    const [uploadedImages, setUploadedImages] = useState([]);

    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploading, setUploading] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleImageChange = (files) => {
        setSelectedImages(files);
        setUploadedImages([]);
        setUploadProgress(0);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        setError('');

        if (selectedImages.length === 0) {
            setError(
                'Please select at least one property image.'
            );
            return;
        }

        if (selectedImages.length > 5) {
            setError(
                'You can upload a maximum of 5 images.'
            );
            return;
        }

        if (
            !form.title.trim() ||
            !form.description.trim() ||
            !form.location.trim()
        ) {
            setError(
                'Please fill in all required property details.'
            );
            return;
        }

        setLoading(true);

        try {
            let images = uploadedImages;

            // Upload property images
            if (images.length === 0) {
                setUploading(true);
                setUploadProgress(0);

                const formData = new FormData();

                selectedImages.forEach((file) => {
                    formData.append('images', file);
                });

                const uploadResponse = await api.post(
                    '/uploads',
                    formData,
                    {
                        onUploadProgress: (event) => {
                            if (event.total) {
                                const progress = Math.round(
                                    (event.loaded * 100) /
                                    event.total
                                );

                                setUploadProgress(progress);
                            }
                        }
                    }
                );

                images = uploadResponse.data.images;

                if (
                    !Array.isArray(images) ||
                    images.length !== selectedImages.length
                ) {
                    throw new Error(
                        'Image upload failed. Please try again.'
                    );
                }

                setUploadedImages(images);
                setUploadProgress(100);
                setUploading(false);
            }

            // Prepare property information
            const propertyData = {
                ...form,

                title: form.title.trim(),
                description: form.description.trim(),
                location: form.location.trim(),

                price: Number(form.price),
                maxGuests: Number(form.maxGuests),
                bedrooms: Number(form.bedrooms),
                bathrooms: Number(form.bathrooms),

                images,

                amenities: form.amenities
                    .split(',')
                    .map(amenity => amenity.trim())
                    .filter(Boolean)
            };

            // Save property in MongoDB
            await api.post('/properties', propertyData);

            // Redirect to host dashboard
            navigate('/host');

        } catch (error) {
            setError(
                error.response?.data?.message ||
                error.message ||
                'Failed to add property. Please try again.'
            );

        } finally {
            setLoading(false);
            setUploading(false);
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

            <Link
                to="/host"
                className="add-property-back"
            >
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
                    <div
                        className="add-property-error"
                        role="alert"
                    >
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
                        disabled={loading}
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
                        disabled={loading}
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
                            disabled={loading}
                            required
                        />

                    </div>

                    <div className="property-form-group">

                        <label>Category</label>

                        <select
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                            disabled={loading}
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
                            disabled={loading}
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
                            step="1"
                            disabled={loading}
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
                            step="1"
                            disabled={loading}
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
                            step="1"
                            disabled={loading}
                            required
                        />

                    </div>

                </div>

                <hr />

                <h2>Photos and amenities</h2>

                <div className="property-form-group">

                    <label>Property photos</label>

                    <small>
                        Upload up to 5 high-quality photos of
                        your property. The first image will
                        be your cover photo.
                    </small>

                    <ImageUploader
                        files={selectedImages}
                        onChange={handleImageChange}
                        disabled={loading}
                    />

                    {uploading && (
                        <div className="property-upload-progress">

                            <div className="property-upload-info">

                                <span>
                                    {uploadProgress === 100
                                        ? 'Processing images...'
                                        : 'Uploading images...'}
                                </span>

                                <strong>
                                    {uploadProgress}%
                                </strong>

                            </div>

                            <div
                                className="property-progress-track"
                                role="progressbar"
                                aria-label="Image upload progress"
                                aria-valuenow={uploadProgress}
                                aria-valuemin={0}
                                aria-valuemax={100}
                            >

                                <div
                                    className="property-progress-fill"
                                    style={{
                                        width: `${uploadProgress}%`
                                    }}
                                />

                            </div>

                        </div>
                    )}

                </div>

                <div className="property-form-group">

                    <label>Amenities</label>

                    <textarea
                        name="amenities"
                        value={form.amenities}
                        onChange={handleChange}
                        placeholder="WiFi, Swimming Pool, Parking"
                        rows="3"
                        disabled={loading}
                    />

                    <small>
                        Separate amenities using commas.
                    </small>

                </div>

                <div className="property-form-actions">

                    {loading ? (
                        <button
                            type="button"
                            className="property-cancel-button"
                            disabled
                        >
                            Cancel
                        </button>
                    ) : (
                        <Link
                            to="/host"
                            className="property-cancel-button"
                        >
                            Cancel
                        </Link>
                    )}

                    <button
                        type="submit"
                        className="property-submit-button"
                        disabled={loading}
                    >

                        <Plus size={20} />

                        {uploading
                            ? 'Uploading images...'
                            : loading
                                ? 'Adding property...'
                                : 'Add Property'}

                    </button>

                </div>

            </form>

        </main>
    );
}

export default AddProperty;