import {
    BrowserRouter,
    Routes,
    Route
} from 'react-router-dom';

// Components
import Navbar from './components/Navbar';

// Pages
import Home from './pages/Home';
import PropertyDetails from './pages/PropertyDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import MyBookings from './pages/MyBookings';
import HostDashboard from './pages/HostDashboard';
import AddProperty from './pages/AddProperty';
import EditProperty from './pages/EditProperty';
import HostBookings from './pages/HostBookings';
import Wishlist from './pages/Wishlist';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Payment from './pages/Payment';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

// Authentication
import { AuthProvider } from './context/AuthContext';

// CSS
import './App.css';

function App() {

    return (

        <BrowserRouter>

            <AuthProvider>

                <Navbar />

                <Routes>

                    {/* Home Page */}
                    <Route
                        path="/"
                        element={<Home />}
                    />

                    {/* Property Details */}
                    <Route
                        path="/property/:id"
                        element={<PropertyDetails />}
                    />

                    {/* Login Page */}
                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    {/* Registration Page */}
                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    {/* Forgot Password */}
                    <Route
                        path="/forgot-password"
                        element={<ForgotPassword />}
                    />

                    {/* Reset Password */}
                    <Route
                        path="/reset-password"
                        element={<ResetPassword />}
                    />

                    {/* User Profile */}
                    <Route
                        path="/profile"
                        element={<Profile />}
                    />

                    {/* Guest Bookings */}
                    <Route
                        path="/my-bookings"
                        element={<MyBookings />}
                    />

                    {/* Payment Gateway */}
                    <Route
                        path="/payment/:bookingId"
                        element={<Payment />}
                    />

                    {/* My Wishlist */}
                    <Route
                        path="/wishlist"
                        element={<Wishlist />}
                    />

                    {/* Host Dashboard */}
                    <Route
                        path="/host"
                        element={<HostDashboard />}
                    />

                    {/* Add Property */}
                    <Route
                        path="/host/add-property"
                        element={<AddProperty />}
                    />

                    {/* Edit Property */}
                    <Route
                        path="/host/edit-property/:id"
                        element={<EditProperty />}
                    />

                    {/* Host Booking Management */}
                    <Route
                        path="/host/bookings"
                        element={<HostBookings />}
                    />

                    {/* Admin Dashboard */}
                    <Route
                        path="/admin"
                        element={<AdminDashboard />}
                    />

                </Routes>

            </AuthProvider>

        </BrowserRouter>

    );
}

export default App;