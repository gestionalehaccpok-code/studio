"use client";

import React, { createContext, useContext, useMemo, useCallback, useEffect, useRef } from 'react';
import { Notification } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { format } from 'date-fns';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useUsers } from '@/lib/contexts/UsersContext';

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

const NOTIFICATION_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3';

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const { users } = useUsers();
  
  const prevCount = useRef<number>(0);
  const isFirstLoad = useRef<boolean>(true);

  const notificationsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'notifications');
  }, [firestore, authUser]);

  const { data: allNotifications, isLoading } = useCollection<Notification>(notificationsQuery);

  // Profilo utente corrente per il filtraggio
  const currentUserProfile = useMemo(() => {
    if (!authUser || !users) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => 
    currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio'
  , [currentUserProfile]);

  // Filtra le notifiche in base alla pertinenza
  const filteredNotifications = useMemo(() => {
    if (!allNotifications || !currentUserProfile) return [];
    
    if (isAdminOrOffice) return allNotifications;

    const myId = currentUserProfile.id;
    const myManagedIds = currentUserProfile.managedConsultantIds || [];
    const myTeamIds = [myId, ...myManagedIds];

    return allNotifications.filter(n => {
      // Notifiche inviate dall'utente stesso
      if (n.metadata?.authorId === myId) return true;
      // Notifiche indirizzate all'utente o al suo team
      if (n.metadata?.consultantId && myTeamIds.includes(n.metadata.consultantId)) return true;
      return false;
    });
  }, [allNotifications, currentUserProfile, isAdminOrOffice]);

  // Gestione avviso sonoro alla ricezione di nuove notifiche filtrate per l'utente
  useEffect(() => {
    if (!filteredNotifications || isLoading) return;

    if (isFirstLoad.current) {
      prevCount.current = filteredNotifications.length;
      isFirstLoad.current = false;
      return;
    }

    // Se il numero di notifiche è aumentato, riproduci il suono
    if (filteredNotifications.length > prevCount.current) {
      const audio = new Audio(NOTIFICATION_SOUND_URL);
      audio.volume = 0.5;
      audio.play().catch(() => {
        // Silenzia errori di autoplay se l'utente non ha interagito con la pagina
      });
    }

    prevCount.current = filteredNotifications.length;
  }, [filteredNotifications, isLoading]);

  const addNotification = useCallback((notif: Omit<Notification, 'id' | 'createdAt' | 'read' | 'status'>) => {
    if (!firestore) return;
    const id = `NTF-${Date.now()}`;
    const docRef = doc(firestore, 'notifications', id);
    const data: Notification = {
      ...notif,
      id,
      status: 'pending',
      createdAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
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
      createdAt: format(new Date(), 'dd-MM-yyyy HH:mm')
    };
    updateDoc(docRef, { 
      'metadata.reply': reply,
      status: 'completed',
      read: false // Segna come non letto per notificare la risposta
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
    if (!firestore || !filteredNotifications) return;
    const batch = writeBatch(firestore);
    const unread = filteredNotifications.filter(n => !n.read);
    
    if (unread.length === 0) return;

    unread.forEach(n => {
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
    if (!firestore || !filteredNotifications) return;
    const batch = writeBatch(firestore);
    filteredNotifications.forEach(n => {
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

  // Il conteggio riflette solo le notifiche che l'utente può vedere
  const unreadCount = useMemo(() => 
    filteredNotifications.filter(n => !n.read).length
  , [filteredNotifications]);

  return (
    <NotificationsContext.Provider value={{ 
      notifications: filteredNotifications, 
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