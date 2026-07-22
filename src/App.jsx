import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Landing from './pages/public/Landing';
import DashboardHub from './pages/dashboard/DashboardHub';
import About from './pages/public/About';
import Contact from './pages/public/Contact';
import NotFound from './pages/NotFound';
import Login from './pages/auth/Login'; 
import Register from './pages/auth/Register';
import ProtectedRoute from './components/routes/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import AvailableDonations from './pages/donations/AvailableDonations';
import RestaurantDashboard from './pages/restaurant/RestaurantDashboard';
import NgoDashboard from './pages/ngo/NgoDashboard';
import { USER_ROLES } from './constants/auth';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-brand-light">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<DashboardHub />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.RESTAURANT]} />}>
                <Route path="/dashboard/restaurant" element={<RestaurantDashboard />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.NGO]} />}>
                <Route path="/dashboard/ngo" element={<NgoDashboard />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.RESTAURANT, USER_ROLES.NGO]} />}>
                <Route path="/donations" element={<AvailableDonations />} />
              </Route>
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}
