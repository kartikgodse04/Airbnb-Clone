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

    useEffect(() => {

        const loadUser = async () => {

            const token = localStorage.getItem('token');

            if (!token) {
                setLoading(false);
                return;
            }

            try {

                const response = await api.get('/auth/profile');

                setUser(response.data.user);

            } catch (error) {

                if (error.response?.status === 401) {
                    localStorage.removeItem('token');
                }

                setUser(null);

            } finally {

                setLoading(false);

            }
        };

        loadUser();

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