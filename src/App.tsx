import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CustomerList from './pages/customers/CustomerList';
import CustomerDetail from './pages/customers/CustomerDetail';
import CategoryList from './pages/categories/CategoryList';
import ServiceList from './pages/services/ServiceList';
import PartnerList from './pages/partners/PartnerList';
import BookingList from './pages/bookings/BookingList';

const OperationalAreaList = lazy(
  () => import('./pages/service-areas/OperationalAreaList'),
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<AdminLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/customers/:id" element={<CustomerDetail />} />
            <Route path="/categories" element={<CategoryList />} />
            <Route path="/services" element={<ServiceList />} />
            <Route path="/partners" element={<PartnerList />} />
            <Route path="/bookings" element={<BookingList />} />
            <Route
              path="/service-areas"
              element={
                <Suspense
                  fallback={
                    <div className="py-12 text-center text-gray-400">
                      Loading map...
                    </div>
                  }
                >
                  <OperationalAreaList />
                </Suspense>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
