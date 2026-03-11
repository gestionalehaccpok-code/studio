
"use client";

import React, { createContext, useContext, useMemo, useCallback } from 'react';
import { Notification } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { format } from 'date-fns';

interface NotificationsContextType {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  addNotification: (notif: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const notificationsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    // Potremmo voler filtrare per userId qui, ma per ora prendiamo tutto
    return collection(firestore, 'notifications');
  }, [firestore, authUser]);

  const { data: notifications, isLoading } = useCollection<Notification>(notificationsQuery);

  const addNotification = useCallback((notif: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    if (!firestore) return;
    const id = `NTF-${Date.now()}`;
    const docRef = doc(firestore, 'notifications', id);
    setDoc(docRef, {
      ...notif,
      id,
      createdAt: format(new Date(), 'dd/MM/yyyy HH:mm'),
      read: false
    });
  }, [firestore]);

  const markAsRead = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'notifications', id);
    updateDoc(docRef, { read: true });
  };

  const markAllAsRead = async () => {
    if (!firestore || !notifications) return;
    const batch = writeBatch(firestore);
    notifications.filter(n => !n.read).forEach(n => {
      const docRef = doc(firestore, 'notifications', n.id);
      batch.update(docRef, { read: true });
    });
    await batch.commit();
  };

  const clearAll = async () => {
    if (!firestore || !notifications) return;
    const batch = writeBatch(firestore);
    notifications.forEach(n => {
      const docRef = doc(firestore, 'notifications', n.id);
      batch.delete(docRef);
    });
    await batch.commit();
  };

  const unreadCount = useMemo(() => (notifications || []).filter(n => !n.read).length, [notifications]);

  return (
    <NotificationsContext.Provider value={{ notifications: notifications || [], unreadCount, isLoading, addNotification, markAsRead, markAllAsRead, clearAll }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error('useNotifications deve essere utilizzato all\'interno di un NotificationsProvider');
  }
  return context;
}
