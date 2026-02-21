import { AdminDashboard } from '../pages/admin/dashboard';
import { VendorDashboard } from '../pages/vendor/dashboard';
import { UserDashboard } from '../pages/user/dashboard';
import { Route, Routes } from 'react-router-dom';

export const setRoutes = () => {
    return (
        <Routes>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/vendor" element={<VendorDashboard />} />
            <Route path="/user" element={<UserDashboard />} />
        </Routes>
    );
};