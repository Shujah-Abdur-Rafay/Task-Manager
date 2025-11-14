import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { api } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

export const useProgressNotifications = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Clear any old mock notification data on first load
  useEffect(() => {
    if (user?.role === UserRole.Admin) {
      // Reset the count to prevent false notifications on app start
      localStorage.setItem('lastUnreadCount', '0');
    }
  }, [user?.role]);

  // Only fetch for admin users
  const { data: unreadProgress = [], isLoading } = useQuery({
    queryKey: ['unread-progress'],
    queryFn: api.getUnreadProgress,
    enabled: user?.role === UserRole.Admin,
    refetchInterval: 10000, // Check every 10 seconds
    refetchIntervalInBackground: true,
  });

  // Track previous count to detect new notifications
  useEffect(() => {
    if (user?.role === UserRole.Admin && unreadProgress.length > 0) {
      const previousCount = parseInt(localStorage.getItem('lastUnreadCount') || '0');
      const currentCount = unreadProgress.length;

      // Only show toast for genuinely new updates (not on initial load)
      if (currentCount > previousCount && previousCount > 0) {
        const newUpdates = currentCount - previousCount;
        toast.info(
          `${newUpdates} new progress update${newUpdates > 1 ? 's' : ''} received!`,
          {
            position: 'top-right',
            autoClose: 5000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }

      localStorage.setItem('lastUnreadCount', currentCount.toString());
    }
  }, [unreadProgress.length, user?.role]);

  // Invalidate related queries when progress updates change
  useEffect(() => {
    if (unreadProgress.length > 0) {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task-progress'] });
    }
  }, [unreadProgress.length, queryClient]);

  return {
    unreadCount: unreadProgress.length,
    unreadProgress,
    isLoading,
  };
};
