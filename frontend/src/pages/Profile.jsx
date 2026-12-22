import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';

import {
    UserRound,
    Camera,
    Trash2,
    Mail,
    Phone,
    MapPin,
    ShieldCheck,
    CalendarDays,
    Eye,
    EyeOff,
    Save,
    CheckCircle2,
    AlertCircle,
    LoaderCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import '../styles/Profile.css';

export default function Profile() {

    const {
        user,
        loading,
        updateProfile,
        changePassword,
        uploadProfileImage,
        removeProfileImage
    } = useAuth();

    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        location: '',
        bio: ''
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [showPasswords, setShowPasswords] = useState({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false
    });

    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);

    const [message, setMessage] = useState({
        type: '',
        text: ''
    });

    useEffect(() => {

        if (user) {

            setFormData({
                name: user.name || '',
                phone: user.phone || '',
                location: user.location || '',
                bio: user.bio || ''
            });
        }

    }, [
        user?.id,
        user?.name,
        user?.phone,
        user?.location,
        user?.bio
    ]);

    const showMessage = (type, text) => {

        setMessage({
            type,
            text
        });
    };

    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handlePasswordChange = (event) => {

        const { name, value } = event.target;

        setPasswordData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const togglePassword = (field) => {

        setShowPasswords((previous) => ({
            ...previous,
            [field]: !previous[field]
        }));
    };

    // Update personal information
    const handleSaveProfile = async (event) => {

        event.preventDefault();

        if (!formData.name.trim()) {

            showMessage('error', 'Name is required');

            return;
        }

        if (
            formData.phone &&
            !/^\+?[0-9]{7,15}$/.test(formData.phone.trim())
        ) {

            showMessage(
                'error',
                'Please enter a valid phone number'
            );

            return;
        }

        try {

            setSaving(true);

            setMessage({ type: '', text: '' });

            const response = await updateProfile({
                name: formData.name.trim(),
                phone: formData.phone.trim(),
                location: formData.location.trim(),
                bio: formData.bio.trim()
            });

            showMessage(
                'success',
                response.message || 'Profile updated successfully'
            );

        } catch (error) {

            showMessage(
                'error',
                error.response?.data?.message ||
                'Failed to update profile'
            );

        } finally {

            setSaving(false);
        }
    };

    // Upload profile photo
    const handleImageUpload = async (event) => {

        const file = event.target.files?.[0];

        event.target.value = '';

        if (!file) return;

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {

            showMessage(
                'error',
                'Only JPG, PNG and WEBP images are allowed'
            );

            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            showMessage(
                'error',
                'Profile image must not exceed 5 MB'
            );

            return;
        }

        try {

            setUploading(true);

            setMessage({ type: '', text: '' });

            const response = await uploadProfileImage(file);

            showMessage(
                'success',
                response.message || 'Profile photo updated successfully'
            );

        } catch (error) {

            showMessage(
                'error',
                error.response?.data?.message ||
                'Failed to upload profile photo'
            );

        } finally {

            setUploading(false);
        }
    };

    // Remove profile photo
    const handleRemoveImage = async () => {

        const confirmed = window.confirm(
            'Are you sure you want to remove your profile photo?'
        );

        if (!confirmed) return;

        try {

            setUploading(true);

            setMessage({ type: '', text: '' });

            const response = await removeProfileImage();

            showMessage(
                'success',
                response.message || 'Profile photo removed successfully'
            );

        } catch (error) {

            showMessage(
                'error',
                error.response?.data?.message ||
                'Failed to remove profile photo'
            );

        } finally {

            setUploading(false);
        }
    };

    // Change account password
    const handleChangePassword = async (event) => {

        event.preventDefault();

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = passwordData;

        if (
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {

            showMessage(
                'error',
                'Please complete all password fields'
            );

            return;
        }

        if (newPassword.length < 8) {

            showMessage(
                'error',
                'New password must be at least 8 characters'
            );

            return;
        }

        if (newPassword !== confirmPassword) {

            showMessage(
                'error',
                'New passwords do not match'
            );

            return;
        }

        if (currentPassword === newPassword) {

            showMessage(
                'error',
                'New password must be different from current password'
            );

            return;
        }

        try {

            setChangingPassword(true);

            setMessage({ type: '', text: '' });

            const response = await changePassword(passwordData);

            showMessage(
                'success',
                response.message || 'Password changed successfully'
            );

            setPasswordData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            });

            setShowPasswords({
                currentPassword: false,
                newPassword: false,
                confirmPassword: false
            });

        } catch (error) {

            showMessage(
                'error',
                error.response?.data?.message ||
                'Failed to change password'
            );

        } finally {

            setChangingPassword(false);
        }
    };

    // Convert backend image path into complete URL
    const getProfileImageUrl = (imagePath) => {

        if (!imagePath) return '';

        const backendUrl = (
            api.defaults.baseURL || 'http://localhost:5000/api'
        ).replace(/\/api\/?$/, '');

        if (imagePath.startsWith('/uploads/')) {

            return `${backendUrl}${imagePath}`;
        }

        return imagePath;
    };

    const getMemberSince = (date) => {

        if (!date) return 'Not available';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Not available';
        }

        return parsedDate.toLocaleDateString('en-IN', {
            month: 'long',
            year: 'numeric'
        });
    };

    if (loading) {

        return (
            <div className="profile-loading">
                <LoaderCircle className="profile-spinner" />
                <p>Loading your profile...</p>
            </div>
        );
    }

    if (!user) {

        return <Navigate to="/login" replace />;
    }

    const isBusy = saving || uploading || changingPassword;

    return (

        <main className="profile-page">

            <div className="profile-container">

                <header className="profile-heading">

                    <span className="profile-eyebrow">
                        YOUR ACCOUNT
                    </span>

                    <h1>My Profile</h1>

                    <p>
                        Manage your personal information,
                        profile photo and account security.
                    </p>

                </header>

                {message.text && (

                    <div
                        role="status"
                        className={`profile-alert ${message.type}`}
                    >

                        {message.type === 'success' ? (
                            <CheckCircle2 size={21} />
                        ) : (
                            <AlertCircle size={21} />
                        )}

                        <span>{message.text}</span>

                        <button
                            type="button"
                            aria-label="Dismiss message"
                            onClick={() => setMessage({
                                type: '',
                                text: ''
                            })}
                        >
                            ×
                        </button>

                    </div>
                )}

                <div className="profile-layout">

                    {/* Profile sidebar */}
                    <aside className="profile-sidebar">

                        <div className="profile-card">

                            <div className="profile-cover" />

                            <div className="profile-avatar-wrapper">

                                <div className="profile-avatar">

                                    {user.profileImage ? (

                                        <img
                                            src={getProfileImageUrl(
                                                user.profileImage
                                            )}
                                            alt="Profile"
                                        />

                                    ) : (

                                        <UserRound size={52} />

                                    )}

                                </div>

                                <button
                                    type="button"
                                    className="profile-camera-button"
                                    title="Change profile photo"
                                    aria-label="Change profile photo"
                                    disabled={isBusy}
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                >

                                    <Camera size={18} />

                                </button>

                            </div>

                            <input
                                type="file"
                                ref={fileInputRef}
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleImageUpload}
                                hidden
                            />

                            <div className="profile-card-info">

                                <h2>{user.name}</h2>

                                <span className="profile-role">
                                    {user.role === 'host'
                                        ? 'Host Account'
                                        : 'Guest Account'}
                                </span>

                                <p>{user.email}</p>

                                <div className="profile-photo-actions">

                                    <button
                                        type="button"
                                        className="profile-outline-button"
                                        disabled={isBusy}
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                    >

                                        {uploading ? (
                                            <LoaderCircle
                                                size={16}
                                                className="profile-spinner"
                                            />
                                        ) : (
                                            <Camera size={16} />
                                        )}

                                        {user.profileImage
                                            ? 'Change Photo'
                                            : 'Upload Photo'}

                                    </button>

                                    {user.profileImage && (

                                        <button
                                            type="button"
                                            className="profile-remove-button"
                                            onClick={handleRemoveImage}
                                            disabled={isBusy}
                                        >

                                            <Trash2 size={16} />

                                            Remove

                                        </button>
                                    )}

                                </div>

                                <small className="profile-photo-hint">
                                    JPG, PNG or WEBP. Maximum 5 MB.
                                </small>

                            </div>

                        </div>

                        {/* Account information */}
                        <div className="profile-account-card">

                            <h3>Account Information</h3>

                            <div className="profile-account-row">

                                <Mail size={19} />

                                <div>
                                    <span>Email address</span>
                                    <strong>{user.email}</strong>
                                </div>

                            </div>

                            <div className="profile-account-row">

                                <ShieldCheck size={19} />

                                <div>
                                    <span>Account type</span>
                                    <strong className="profile-capitalize">
                                        {user.role}
                                    </strong>
                                </div>

                            </div>

                            <div className="profile-account-row">

                                <CalendarDays size={19} />

                                <div>
                                    <span>Member since</span>
                                    <strong>
                                        {getMemberSince(user.createdAt)}
                                    </strong>
                                </div>

                            </div>

                        </div>

                    </aside>

                    {/* Main content */}
                    <section className="profile-content">

                        {/* Personal information */}
                        <div className="profile-section">

                            <div className="profile-section-heading">

                                <div className="profile-section-icon">
                                    <UserRound size={24} />
                                </div>

                                <div>

                                    <h2>Personal Information</h2>

                                    <p>
                                        Update your personal details.
                                    </p>

                                </div>

                            </div>

                            <form onSubmit={handleSaveProfile}>

                                <div className="profile-form-grid">

                                    <div className="profile-field">

                                        <label htmlFor="profile-name">
                                            Full Name
                                        </label>

                                        <div className="profile-input">

                                            <UserRound size={18} />

                                            <input
                                                id="profile-name"
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                placeholder="Enter your name"
                                                maxLength={100}
                                                required
                                            />

                                        </div>

                                    </div>

                                    <div className="profile-field">

                                        <label htmlFor="profile-email">
                                            Email Address
                                        </label>

                                        <div className="profile-input profile-readonly">

                                            <Mail size={18} />

                                            <input
                                                id="profile-email"
                                                type="email"
                                                value={user.email || ''}
                                                readOnly
                                            />

                                        </div>

                                        <small>
                                            Email cannot be changed here.
                                        </small>

                                    </div>

                                    <div className="profile-field">

                                        <label htmlFor="profile-phone">
                                            Phone Number
                                        </label>

                                        <div className="profile-input">

                                            <Phone size={18} />

                                            <input
                                                id="profile-phone"
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleChange}
                                                placeholder="+91 9876543210"
                                                maxLength={16}
                                            />

                                        </div>

                                    </div>

                                    <div className="profile-field">

                                        <label htmlFor="profile-location">
                                            Location
                                        </label>

                                        <div className="profile-input">

                                            <MapPin size={18} />

                                            <input
                                                id="profile-location"
                                                type="text"
                                                name="location"
                                                value={formData.location}
                                                onChange={handleChange}
                                                placeholder="City, State"
                                                maxLength={150}
                                            />

                                        </div>

                                    </div>

                                </div>

                                <div className="profile-field profile-bio">

                                    <label htmlFor="profile-bio">
                                        About Me
                                    </label>

                                    <textarea
                                        id="profile-bio"
                                        name="bio"
                                        value={formData.bio}
                                        onChange={handleChange}
                                        placeholder="Tell us a little about yourself..."
                                        rows={5}
                                        maxLength={500}
                                    />

                                    <small className="profile-character-count">
                                        {formData.bio.length}/500 characters
                                    </small>

                                </div>

                                <div className="profile-form-footer">

                                    <button
                                        type="submit"
                                        className="profile-primary-button"
                                        disabled={isBusy}
                                    >

                                        {saving ? (

                                            <LoaderCircle
                                                size={18}
                                                className="profile-spinner"
                                            />

                                        ) : (

                                            <Save size={18} />

                                        )}

                                        {saving
                                            ? 'Saving Changes...'
                                            : 'Save Changes'}

                                    </button>

                                </div>

                            </form>

                        </div>

                        {/* Account security */}
                        <div className="profile-section">

                            <div className="profile-section-heading">

                                <div className="profile-section-icon security">

                                    <ShieldCheck size={24} />

                                </div>

                                <div>

                                    <h2>Account Security</h2>

                                    <p>
                                        Keep your account safe by updating
                                        your password.
                                    </p>

                                </div>

                            </div>

                            <form onSubmit={handleChangePassword}>

                                <div className="profile-password-grid">

                                    {[
                                        {
                                            name: 'currentPassword',
                                            label: 'Current Password',
                                            placeholder: 'Enter current password'
                                        },
                                        {
                                            name: 'newPassword',
                                            label: 'New Password',
                                            placeholder: 'Enter new password'
                                        },
                                        {
                                            name: 'confirmPassword',
                                            label: 'Confirm New Password',
                                            placeholder: 'Confirm new password'
                                        }
                                    ].map((field) => (

                                        <div
                                            className="profile-field"
                                            key={field.name}
                                        >

                                            <label htmlFor={field.name}>
                                                {field.label}
                                            </label>

                                            <div className="profile-input">

                                                <ShieldCheck size={18} />

                                                <input
                                                    id={field.name}
                                                    type={
                                                        showPasswords[field.name]
                                                            ? 'text'
                                                            : 'password'
                                                    }
                                                    name={field.name}
                                                    value={passwordData[field.name]}
                                                    onChange={handlePasswordChange}
                                                    placeholder={field.placeholder}
                                                    autoComplete={
                                                        field.name === 'currentPassword'
                                                            ? 'current-password'
                                                            : 'new-password'
                                                    }
                                                    required
                                                />

                                                <button
                                                    type="button"
                                                    className="profile-eye-button"
                                                    aria-label={
                                                        showPasswords[field.name]
                                                            ? 'Hide password'
                                                            : 'Show password'
                                                    }
                                                    onClick={() =>
                                                        togglePassword(field.name)
                                                    }
                                                >

                                                    {showPasswords[field.name] ? (
                                                        <EyeOff size={18} />
                                                    ) : (
                                                        <Eye size={18} />
                                                    )}

                                                </button>

                                            </div>

                                        </div>

                                    ))}

                                </div>

                                <div className="profile-password-hint">

                                    <ShieldCheck size={17} />

                                    Password must contain at least
                                    8 characters.

                                </div>

                                <div className="profile-form-footer">

                                    <button
                                        type="submit"
                                        className="profile-primary-button"
                                        disabled={isBusy}
                                    >

                                        {changingPassword ? (

                                            <LoaderCircle
                                                size={18}
                                                className="profile-spinner"
                                            />

                                        ) : (

                                            <ShieldCheck size={18} />

                                        )}

                                        {changingPassword
                                            ? 'Updating Password...'
                                            : 'Change Password'}

                                    </button>

                                </div>

                            </form>

                        </div>

                    </section>

                </div>

            </div>

        </main>
    );
}