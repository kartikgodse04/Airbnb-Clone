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

                localStorage.removeItem('token');

                setUser(null);

            } finally {

                setLoading(false);

            }
        };

        loadUser();

    }, []);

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

    const logout = () => {

        localStorage.removeItem('token');

        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}