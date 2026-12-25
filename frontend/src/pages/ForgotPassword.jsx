import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
    Mail,
    ArrowLeft,
    KeyRound,
    CheckCircle,
    AlertCircle,
    LoaderCircle,
    ShieldCheck
} from 'lucide-react';

import api from '../services/api';
import './ForgotPassword.css';

function ForgotPassword() {

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Send password reset link

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (loading) return;

        setError('');
        setSuccess('');

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {

            setError('Please enter your email address');

            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {

            setError('Please enter a valid email address');

            return;
        }

        try {

            setLoading(true);

            const response = await api.post(
                '/auth/forgot-password',
                {
                    email: normalizedEmail
                }
            );

            setSuccess(
                response.data.message ||
                'If an account exists with this email, a password reset link will be sent.'
            );

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Unable to send reset link. Please try again.'
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <div className="forgot-password-page">

            <div className="forgot-password-card">

                <Link
                    to="/login"
                    className="forgot-back-link"
                >
                    <ArrowLeft size={18} />

                    Back to Login

                </Link>

                <div className="forgot-password-icon">

                    <KeyRound size={34} />

                </div>

                <div className="forgot-password-heading">

                    <h1>Forgot Password?</h1>

                    <p>
                        Enter your registered email address
                        and we will send you a link to reset
                        your password.
                    </p>

                </div>

                {error && (

                    <div
                        className="forgot-error-message"
                        role="alert"
                    >

                        <AlertCircle size={21} />

                        <span>{error}</span>

                    </div>

                )}

                {success && (

                    <div
                        className="forgot-success-message"
                        role="status"
                    >

                        <CheckCircle size={24} />

                        <div>

                            <strong>
                                Request submitted!
                            </strong>

                            <p>{success}</p>

                            <p>
                                Please check your inbox
                                and spam folder.
                            </p>

                        </div>

                    </div>

                )}

                <form onSubmit={handleSubmit}>

                    <div className="forgot-form-group">

                        <label htmlFor="forgot-email">
                            Email Address
                        </label>

                        <div className="forgot-input-wrapper">

                            <Mail size={20} />

                            <input
                                id="forgot-email"
                                type="email"
                                placeholder="Enter your registered email"
                                value={email}
                                onChange={(event) => {

                                    setEmail(event.target.value);

                                    setError('');
                                    setSuccess('');

                                }}
                                autoComplete="email"
                                maxLength={254}
                                disabled={loading}
                                required
                            />

                        </div>

                    </div>

                    <button
                        type="submit"
                        className="forgot-submit-button"
                        disabled={loading || Boolean(success)}
                    >

                        {loading ? (

                            <>

                                <LoaderCircle
                                    size={20}
                                    className="forgot-spinner"
                                />

                                Sending Reset Link...

                            </>

                        ) : success ? (

                            <>

                                <CheckCircle size={20} />

                                Request Submitted

                            </>

                        ) : (

                            <>

                                <Mail size={20} />

                                Send Reset Link

                            </>

                        )}

                    </button>

                </form>

                <div className="forgot-security-note">

                    <ShieldCheck size={20} />

                    <p>
                        For your security, the password reset
                        link expires after 15 minutes and
                        can only be used once.
                    </p>

                </div>

                <div className="forgot-password-footer">

                    Remember your password?

                    <Link to="/login">
                        Sign In
                    </Link>

                </div>

            </div>

        </div>

    );
}

export default ForgotPassword;