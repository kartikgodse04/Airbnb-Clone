import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Load user and handle expired sessions

    useEffect(() => {

        let active = true;

        // Handle unauthorized API responses

        const interceptor = api.interceptors.response.use(

            (response) => response,

            (error) => {

                const requestUrl = error.config?.url || '';

                const publicAuthRoutes = [
                    '/auth/login',
                    '/auth/register',
                    '/auth/forgot-password',
                    '/auth/reset-password',
                    '/auth/change-password'
                ];

                const isPublicAuthRequest = publicAuthRoutes.some(
                    (route) => requestUrl.split('?')[0].endsWith(route)
                );

                if (
                    active &&
                    error.response?.status === 401 &&
                    !isPublicAuthRequest
                ) {

                    const currentToken = localStorage.getItem('token');

                    const requestToken =
                        error.config?.headers?.Authorization ||
                        error.config?.headers?.authorization;

                    if (
                        currentToken &&
                        requestToken === `Bearer ${currentToken}`
                    ) {

                        localStorage.removeItem('token');

                        setUser(null);
                    }
                }

                return Promise.reject(error);
            }
        );

        // Load logged-in user

        const loadUser = async () => {

            const token = localStorage.getItem('token');

            if (!token) {

                if (active) {
                    setLoading(false);
                }

                return;
            }

            try {

                const response = await api.get('/auth/profile');

                if (
                    active &&
                    localStorage.getItem('token') === token
                ) {

                    setUser(response.data.user);
                }

            } catch (error) {

                if (
                    active &&
                    localStorage.getItem('token') === token
                ) {

                    if (error.response?.status === 401) {
                        localStorage.removeItem('token');
                    }

                    setUser(null);
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        loadUser();

        // Synchronize logout across browser tabs

        const handleStorageChange = (event) => {

            if (
                event.key === 'token' ||
                event.key === null
            ) {

                if (!localStorage.getItem('token')) {

                    setUser(null);

                } else {

                    loadUser();
                }
            }
        };

        window.addEventListener(
            'storage',
            handleStorageChange
        );

        // Cleanup

        return () => {

            active = false;

            api.interceptors.response.eject(interceptor);

            window.removeEventListener(
                'storage',
                handleStorageChange
            );
        };

    }, []);

    // Login user

    const login = async (email, password) => {

        const response = await api.post('/auth/login', {
            email,
            password
        });

        const { token, user } = response.data;

        if (!token || !user) {
            throw new Error('Invalid login response');
        }

        localStorage.setItem('token', token);

        setUser(user);

        return user;
    };

    // Logout user

    const logout = () => {

        localStorage.removeItem('token');

        setUser(null);
    };

    // Refresh user profile

    const refreshUser = async () => {

        const response = await api.get('/auth/profile');

        setUser(response.data.user);

        return response.data.user;
    };

    // Update user profile

    const updateProfile = async (profileData) => {

        const response = await api.put(
            '/auth/profile',
            profileData
        );

        setUser(response.data.user);

        return response.data;
    };

    // Change password

    const changePassword = async (passwordData) => {

        const response = await api.put(
            '/auth/change-password',
            passwordData
        );

        // Logout after successful password change

        if (response.data.requiresLogin) {

            logout();
        }

        return response.data;
    };

    // Upload profile image

    const uploadProfileImage = async (file) => {

        const formData = new FormData();

        formData.append('profileImage', file);

        const response = await api.post(
            '/uploads/profile',
            formData
        );

        setUser((previousUser) => {

            if (!previousUser) {
                return previousUser;
            }

            return {
                ...previousUser,
                profileImage: response.data.profileImage
            };
        });

        return response.data;
    };

    // Remove profile image

    const removeProfileImage = async () => {

        const response = await api.delete(
            '/uploads/profile'
        );

        setUser((previousUser) => {

            if (!previousUser) {
                return previousUser;
            }

            return {
                ...previousUser,
                profileImage: ''
            };
        });

        return response.data;
    };

    return (

        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                logout,
                refreshUser,
                updateProfile,
                changePassword,
                uploadProfileImage,
                removeProfileImage
            }}
        >

            {children}

        </AuthContext.Provider>

    );
}

export function useAuth() {

    return useContext(AuthContext);
}