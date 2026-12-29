
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

import api from '../services/api';
import '../styles/Auth.css';

function Register() {

    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState('guest');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e) => {

        e.preventDefault();

        if (loading) return;

        setError('');
        setLoading(true);

        try {

            await api.post('/auth/register', {
                name: name.trim(),
                email: email.trim(),
                password,
                role
            });

            navigate('/login');

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.message ||
                'Registration failed'
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <div className="auth-page">

            <div className="auth-card">

                <h1>Create an account</h1>

                <p className="auth-subtitle">
                    Join Airbnb and discover amazing stays
                </p>

                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}

                <form onSubmit={handleRegister}>

                    {/* Full Name */}

                    <div className="auth-group">

                        <label htmlFor="register-name">
                            Full Name
                        </label>

                        <input
                            id="register-name"
                            type="text"
                            placeholder="Enter your full name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="name"
                            disabled={loading}
                            required
                        />

                    </div>

                    {/* Email Address */}

                    <div className="auth-group">

                        <label htmlFor="register-email">
                            Email Address
                        </label>

                        <input
                            id="register-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            disabled={loading}
                            required
                        />

                    </div>

                    {/* Password */}

                    <div className="auth-group">

                        <label htmlFor="register-password">
                            Password
                        </label>

                        <div className="auth-password-wrapper">

                            <input
                                id="register-password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Create a password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password"
                                minLength={8}
                                disabled={loading}
                                required
                            />

                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={
                                    showPassword
                                        ? 'Hide password'
                                        : 'Show password'
                                }
                                title={
                                    showPassword
                                        ? 'Hide password'
                                        : 'Show password'
                                }
                                disabled={loading}
                            >
                                {showPassword ? (
                                    <EyeOff size={20} aria-hidden="true" />
                                ) : (
                                    <Eye size={20} aria-hidden="true" />
                                )}
                            </button>

                        </div>

                        <small
                            style={{
                                fontSize: '12px',
                                color: '#717171'
                            }}
                        >
                            Password must be at least 8 characters.
                        </small>

                    </div>

                    {/* Account Type */}

                    <div className="auth-group">

                        <label htmlFor="register-role">
                            Account Type
                        </label>

                        <select
                            id="register-role"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            disabled={loading}
                        >
                            <option value="guest">Guest</option>
                            <option value="host">Host</option>
                        </select>

                    </div>

                    {/* Submit Button */}

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading ? 'Creating account...' : 'Sign up'}
                    </button>

                </form>

                <p className="auth-footer">

                    Already have an account?{' '}

                    <Link to="/login">
                        Login
                    </Link>

                </p>

            </div>

        </div>
    );
}

export default Register;
