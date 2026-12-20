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

import ImageUploader from '../components/ImageUploader';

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
        amenities: '',
        maxGuests: 1,
        bedrooms: 1,
        bathrooms: 1,
        isAvailable: true
    });

    const [images, setImages] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [loadError, setLoadError] = useState('');

    // Fetch existing property

    useEffect(() => {

        if (authLoading || user?.role !== 'host') {
            return;
        }

        let active = true;

        const fetchProperty = async () => {

            try {

                setLoading(true);
                setLoadError('');

                const response = await api.get(
                    `/properties/${id}`
                );

                if (!active) return;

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
                    amenities:
                        property.amenities?.join(', ') || '',
                    maxGuests: property.maxGuests,
                    bedrooms: property.bedrooms,
                    bathrooms: property.bathrooms,
                    isAvailable: property.isAvailable
                });

                setImages(
                    Array.isArray(property.images)
                        ? property.images
                            .filter(image =>
                                typeof image === 'string'
                            )
                            .map(image => image.trim())
                            .filter(Boolean)
                        : []
                );

            } catch (error) {

                if (active) {

                    setLoadError(
                        error.response?.data?.message ||
                        'Failed to load property'
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchProperty();

        return () => {
            active = false;
        };

    }, [id, user, authLoading]);

    // Handle form changes

    const handleChange = (event) => {

        const {
            name,
            value,
            type,
            checked
        } = event.target;

        setForm(previous => ({
            ...previous,

            [name]: type === 'checkbox'
                ? checked
                : value
        }));

    };

    // Save updated property

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (saving) return;

        setError('');

        if (images.length === 0) {

            setError(
                'Please keep at least one property image.'
            );

            return;
        }

        if (images.length > 5) {

            setError(
                'Maximum 5 property images are allowed.'
            );

            return;
        }

        setSaving(true);

        try {

            // Separate new files from existing image paths

            const newFiles = images.filter(
                image => typeof image !== 'string'
            );

            let uploadedPaths = [];

            // Upload only newly selected images

            if (newFiles.length > 0) {

                const formData = new FormData();

                newFiles.forEach(file => {

                    formData.append('images', file);

                });

                const uploadResponse = await api.post(
                    '/uploads',
                    formData,
                    {
                        headers: {
                            'Content-Type': 'multipart/form-data'
                        }
                    }
                );

                uploadedPaths =
                    uploadResponse.data.images;

                if (
                    !Array.isArray(uploadedPaths) ||
                    uploadedPaths.length !== newFiles.length
                ) {
                    throw new Error(
                        'Image upload response is invalid.'
                    );
                }

            }

            // Preserve image order and selected cover photo

            let uploadedIndex = 0;

            const finalImages = images.map(image => {

                if (typeof image === 'string') {
                    return image;
                }

                return uploadedPaths[uploadedIndex++];

            });

            // Keep uploaded paths if saving property fails

            setImages(finalImages);

            // Prepare updated property data

            const propertyData = {

                ...form,

                price: Number(form.price),

                maxGuests: Number(form.maxGuests),

                bedrooms: Number(form.bedrooms),

                bathrooms: Number(form.bathrooms),

                images: finalImages,

                amenities: form.amenities
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean)

            };

            // Update property in MongoDB

            await api.put(
                `/properties/${id}`,
                propertyData
            );

            navigate('/host');

        } catch (error) {

            setError(
                error.response?.data?.message ||
                error.message ||
                'Failed to update property'
            );

        } finally {

            setSaving(false);

        }

    };

    // Authentication validation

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

    // Loading state

    if (loading) {

        return (
            <p className="host-message">
                Loading property...
            </p>
        );

    }

    // Error state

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
                    Update your property details,
                    photos and availability.
                </p>

            </div>

            <form
                className="edit-property-form"
                onSubmit={handleSubmit}
            >

                {error && (

                    <div
                        className="edit-property-error"
                        role="alert"
                    >
                        {error}
                    </div>

                )}

                <fieldset
                    className="edit-property-fieldset"
                    disabled={saving}
                >

                    {/* Basic Information */}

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

                    {/* Pricing and Capacity */}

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

                    {/* Advanced Image Management */}

                    <h2>Property photos</h2>

                    <div className="edit-photo-information">

                        <p>
                            Manage your existing property photos,
                            upload new images and choose a cover photo.
                        </p>

                        <small>
                            Minimum 1 and maximum 5 photos.
                            The first image is your cover photo.
                        </small>

                    </div>

                    <ImageUploader
                        files={images}
                        onChange={setImages}
                        disabled={saving}
                    />

                    <hr />

                    {/* Amenities */}

                    <h2>Property amenities</h2>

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

                    {/* Property Availability */}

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

                </fieldset>

                {/* Form Actions */}

                <div className="edit-form-actions">

                    {saving ? (

                        <button
                            type="button"
                            className="edit-cancel-button"
                            disabled
                        >
                            Cancel
                        </button>

                    ) : (

                        <Link
                            to="/host"
                            className="edit-cancel-button"
                        >
                            Cancel
                        </Link>

                    )}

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