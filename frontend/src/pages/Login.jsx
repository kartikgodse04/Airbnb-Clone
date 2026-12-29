
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

import '../styles/Auth.css';

function Login() {

    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {

        e.preventDefault();

        if (loading) return;

        setError('');
        setLoading(true);

        try {

            await login(email, password);
            navigate('/');

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.message ||
                'Login failed'
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <div className="auth-page">

            <div className="auth-card">

                <h1>Welcome back</h1>

                <p className="auth-subtitle">
                    Login to your Airbnb account
                </p>

                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}

                <form onSubmit={handleLogin}>

                    <div className="auth-group">

                        <label htmlFor="login-email">
                            Email Address
                        </label>

                        <input
                            id="login-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            disabled={loading}
                            required
                        />

                    </div>

                    <div className="auth-group">

                        <label htmlFor="login-password">
                            Password
                        </label>

                        <div className="auth-password-wrapper">

                            <input
                                id="login-password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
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

                    </div>

                    {/* Forgot Password Link */}

                    <div className="auth-forgot-password">

                        <Link to="/forgot-password">
                            Forgot Password?
                        </Link>

                    </div>

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading ? 'Logging in...' : 'Login'}
                    </button>

                </form>

                <p className="auth-footer">

                    Don't have an account?{' '}

                    <Link to="/register">
                        Sign up
                    </Link>

                </p>

            </div>

        </div>
    );
}

export default Login;
