import React from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/auth';
import { AdminDashboard } from '../components/dashboard/AdminDashboard';
import { UserDashboard } from '../components/dashboard/UserDashboard';

export const Home: React.FC = () => {
  const { user } = useAuth();

  // Show different dashboards based on user role
  if (user?.role === UserRole.Admin) {
    return <AdminDashboard />;
  } else {
    return <UserDashboard />;
  }
};
