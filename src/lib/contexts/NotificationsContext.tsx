"use client";

import React, { createContext, useContext, useMemo, useCallback } from 'react';
import { Notification } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { format } from 'date-fns';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface NotificationsContextType {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  addNotification: (notif: Omit<Notification, 'id' | 'createdAt' | 'read' | 'status'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  updateStatus: (id: string, status: Notification['status']) => void;
  deleteNotification: (id: string) => void;
  addReply: (id: string, replyMessage: string, authorId: string, authorName: string) => void;
  clearAll: () => void;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const notificationsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'notifications');
  }, [firestore, authUser]);

  const { data: notifications, isLoading } = useCollection<Notification>(notificationsQuery);

  const addNotification = useCallback((notif: Omit<Notification, 'id' | 'createdAt' | 'read' | 'status'>) => {
    if (!firestore) return;
    const id = `NTF-${Date.now()}`;
    const docRef = doc(firestore, 'notifications', id);
    const data: Notification = {
      ...notif,
      id,
      status: 'pending',
      createdAt: format(new Date(), 'dd/MM/yyyy HH:mm'),
      read: false
    };
    setDoc(docRef, data).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: data,
      }));
    });
  }, [firestore]);

  const markAsRead = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'notifications', id);
    updateDoc(docRef, { read: true }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: { read: true },
      }));
    });
  };

  const updateStatus = (id: string, status: Notification['status']) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'notifications', id);
    updateDoc(docRef, { status }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: { status },
      }));
    });
  };

  const addReply = (id: string, replyMessage: string, authorId: string, authorName: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'notifications', id);
    const reply = {
      message: replyMessage,
      authorId,
      authorName,
      createdAt: format(new Date(), 'dd/MM/yyyy HH:mm')
    };
    updateDoc(docRef, { 
      'metadata.reply': reply,
      status: 'completed',
      read: false // Mark as unread so the original author sees the reply
    }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: { reply },
      }));
    });
  };

  const deleteNotification = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'notifications', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  const markAllAsRead = async () => {
    if (!firestore || !notifications) return;
    const batch = writeBatch(firestore);
    notifications.filter(n => !n.read && n.status === 'pending').forEach(n => {
      const docRef = doc(firestore, 'notifications', n.id);
      batch.update(docRef, { read: true });
    });
    batch.commit().catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: 'notifications',
        operation: 'update',
      }));
    });
  };

  const clearAll = async () => {
    if (!firestore || !notifications) return;
    const batch = writeBatch(firestore);
    notifications.forEach(n => {
      const docRef = doc(firestore, 'notifications', n.id);
      batch.delete(docRef);
    });
    batch.commit().catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: 'notifications',
        operation: 'delete',
      }));
    });
  };

  const unreadCount = useMemo(() => (notifications || []).filter(n => !n.read && n.status === 'pending').length, [notifications]);

  return (
    <NotificationsContext.Provider value={{ 
      notifications: notifications || [], 
      unreadCount, 
      isLoading, 
      addNotification, 
      markAsRead, 
      markAllAsRead, 
      updateStatus, 
      deleteNotification,
      addReply,
      clearAll 
    }}>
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
