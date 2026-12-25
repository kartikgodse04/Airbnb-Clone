import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import {
    LockKeyhole,
    ArrowLeft,
    Eye,
    EyeOff,
    CheckCircle,
    AlertCircle,
    LoaderCircle,
    ShieldCheck
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './ResetPassword.css';

function ResetPassword() {

    const [searchParams, setSearchParams] = useSearchParams();
    const { logout } = useAuth();

    const token = searchParams.get('token') || '';

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const validToken = /^[a-f0-9]{64}$/.test(token);

    // Password strength indicator

    const getPasswordStrength = () => {

        let score = 0;

        if (newPassword.length >= 8) score++;
        if (/[A-Z]/.test(newPassword)) score++;
        if (/[a-z]/.test(newPassword)) score++;
        if (/[0-9]/.test(newPassword)) score++;
        if (/[^A-Za-z0-9]/.test(newPassword)) score++;

        if (!newPassword) {
            return {
                label: '',
                score: 0,
                color: '#dddddd'
            };
        }

        if (newPassword.length < 8 || score <= 2) {
            return {
                label: 'Weak',
                score: 1,
                color: '#dc2626'
            };
        }

        if (score <= 4) {
            return {
                label: 'Medium',
                score: 3,
                color: '#f59e0b'
            };
        }

        return {
            label: 'Strong',
            score: 5,
            color: '#16a34a'
        };
    };

    const strength = getPasswordStrength();

    // Reset password

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (loading || success) return;

        setError('');

        if (!validToken) {
            setError('Invalid password reset link');
            return;
        }

        if (!newPassword || !confirmPassword) {
            setError('Please fill all password fields');
            return;
        }

        if (newPassword.length < 8) {
            setError('Password must contain at least 8 characters');
            return;
        }

        if (new TextEncoder().encode(newPassword).length > 72) {
            setError('Password must not exceed 72 bytes');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        try {

            setLoading(true);

            const response = await api.post(
                '/auth/reset-password',
                {
                    token,
                    newPassword,
                    confirmPassword
                }
            );

            setSuccess(
                response.data.message ||
                'Password reset successful'
            );

            setNewPassword('');
            setConfirmPassword('');

            setShowPassword(false);
            setShowConfirmPassword(false);

            // Clear existing browser login session

            logout();

            // Remove consumed reset token from URL

            setSearchParams({}, {
                replace: true
            });

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Unable to reset password. Please try again.'
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <div className="reset-password-page">

            <div className="reset-password-card">

                <Link
                    to="/login"
                    className="reset-back-link"
                >
                    <ArrowLeft size={18} />
                    Back to Login
                </Link>

                <div className="reset-password-icon">

                    {success ? (
                        <CheckCircle size={34} />
                    ) : (
                        <LockKeyhole size={34} />
                    )}

                </div>

                <div className="reset-password-heading">

                    <h1>
                        {success
                            ? 'Password Updated!'
                            : 'Reset Password'}
                    </h1>

                    <p>
                        {success
                            ? 'Your password has been changed successfully.'
                            : 'Create a new password for your account.'}
                    </p>

                </div>

                {success ? (

                    <>

                        <div
                            className="reset-success-message"
                            role="status"
                        >

                            <CheckCircle size={24} />

                            <div>

                                <strong>
                                    Password reset successful!
                                </strong>

                                <p>{success}</p>

                            </div>

                        </div>

                        <Link
                            to="/login"
                            className="reset-submit-button"
                        >
                            Continue to Login
                        </Link>

                    </>

                ) : !validToken ? (

                    <>

                        <div
                            className="reset-error-message"
                            role="alert"
                        >

                            <AlertCircle size={22} />

                            <span>
                                Invalid password reset link.
                                Please request a new reset link.
                            </span>

                        </div>

                        <Link
                            to="/forgot-password"
                            className="reset-submit-button"
                        >
                            Request New Reset Link
                        </Link>

                    </>

                ) : (

                    <>

                        {error && (

                            <div
                                className="reset-error-message"
                                role="alert"
                            >

                                <AlertCircle size={20} />

                                <span>{error}</span>

                            </div>

                        )}

                        <form onSubmit={handleSubmit}>

                            <div className="reset-form-group">

                                <label htmlFor="new-password">
                                    New Password
                                </label>

                                <div className="reset-input-wrapper">

                                    <LockKeyhole size={20} />

                                    <input
                                        id="new-password"
                                        type={
                                            showPassword
                                                ? 'text'
                                                : 'password'
                                        }
                                        placeholder="Enter new password"
                                        value={newPassword}
                                        onChange={(event) => {
                                            setNewPassword(
                                                event.target.value
                                            );
                                            setError('');
                                        }}
                                        autoComplete="new-password"
                                        disabled={loading}
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="reset-toggle-password"
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                        onClick={() =>
                                            setShowPassword(
                                                !showPassword
                                            )
                                        }
                                    >

                                        {showPassword
                                            ? <EyeOff size={19} />
                                            : <Eye size={19} />}

                                    </button>

                                </div>

                                {newPassword && (

                                    <div className="reset-strength">

                                        <div className="reset-strength-bars">

                                            {[1, 2, 3, 4, 5].map(
                                                (item) => (

                                                    <span
                                                        key={item}
                                                        style={{
                                                            background:
                                                                item <= strength.score
                                                                    ? strength.color
                                                                    : '#e5e7eb'
                                                        }}
                                                    />

                                                )
                                            )}

                                        </div>

                                        <small
                                            style={{
                                                color: strength.color
                                            }}
                                        >
                                            Password strength: {strength.label}
                                        </small>

                                    </div>

                                )}

                            </div>

                            <div className="reset-form-group">

                                <label htmlFor="confirm-password">
                                    Confirm Password
                                </label>

                                <div className="reset-input-wrapper">

                                    <LockKeyhole size={20} />

                                    <input
                                        id="confirm-password"
                                        type={
                                            showConfirmPassword
                                                ? 'text'
                                                : 'password'
                                        }
                                        placeholder="Confirm new password"
                                        value={confirmPassword}
                                        onChange={(event) => {
                                            setConfirmPassword(
                                                event.target.value
                                            );
                                            setError('');
                                        }}
                                        autoComplete="new-password"
                                        disabled={loading}
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="reset-toggle-password"
                                        aria-label={
                                            showConfirmPassword
                                                ? 'Hide confirm password'
                                                : 'Show confirm password'
                                        }
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                !showConfirmPassword
                                            )
                                        }
                                    >

                                        {showConfirmPassword
                                            ? <EyeOff size={19} />
                                            : <Eye size={19} />}

                                    </button>

                                </div>

                                {confirmPassword && (

                                    <small
                                        className={
                                            newPassword === confirmPassword
                                                ? 'reset-match-success'
                                                : 'reset-match-error'
                                        }
                                    >

                                        {newPassword === confirmPassword
                                            ? 'Passwords match'
                                            : 'Passwords do not match'}

                                    </small>

                                )}

                            </div>

                            <div className="reset-password-requirements">

                                <ShieldCheck size={20} />

                                <div>

                                    <strong>
                                        Password requirements
                                    </strong>

                                    <p>
                                        Minimum 8 characters.
                                        Use uppercase letters,
                                        lowercase letters, numbers
                                        and symbols for better security.
                                    </p>

                                </div>

                            </div>

                            <button
                                type="submit"
                                className="reset-submit-button"
                                disabled={loading}
                            >

                                {loading ? (

                                    <>
                                        <LoaderCircle
                                            size={20}
                                            className="reset-spinner"
                                        />

                                        Resetting Password...
                                    </>

                                ) : (

                                    <>
                                        <LockKeyhole size={20} />

                                        Reset Password
                                    </>

                                )}

                            </button>

                        </form>

                        <div className="reset-password-footer">

                            Reset link expired?

                            <Link to="/forgot-password">
                                Request New Link
                            </Link>

                        </div>

                    </>

                )}

            </div>

        </div>

    );
}

export default ResetPassword;