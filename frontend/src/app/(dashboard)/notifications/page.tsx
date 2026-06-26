'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Check, MailOpen, Calendar, Circle } from 'lucide-react';
import api from '../../../lib/api';

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  type: string;
  link: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      loadNotifications();
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/mark-all-read');
      loadNotifications();
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <Bell className="h-8 w-8 text-blue-500" />
            การแจ้งเตือน
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            รับข้อความแจ้งเตือน คำขออนุมัติ ข่าวสาร และการแจ้งจ่ายเงินเดือนรอบปัจจุบัน
          </p>
        </div>

        {notifications.some(n => !n.isRead) && (
          <button
            onClick={handleMarkAllAsRead}
            className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
          >
            <Check className="h-4.5 w-4.5" />
            ทำเครื่องหมายว่าอ่านแล้วทั้งหมด
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <MailOpen className="h-12 w-12 text-slate-355 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">กล่องข้อความว่างเปล่า</h3>
          <p className="text-sm text-slate-400 mt-1">ไม่มีข้อมูลการแจ้งเตือนค้างอยู่ คุณติดตามอัปเดตหมดแล้ว!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between transition-all ${
                notif.isRead ? 'bg-white dark:bg-slate-900 opacity-60' : 'bg-blue-50/50 dark:bg-blue-950/10'
              }`}
            >
              <div className="flex items-start gap-4">
                {!notif.isRead ? (
                  <Circle className="h-3 w-3 text-blue-500 fill-blue-500 mt-1.5 shrink-0" />
                ) : (
                  <div className="w-3 shrink-0" />
                )}
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">{notif.title}</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{notif.message}</p>
                  <div className="flex items-center gap-1 mt-2 text-xs text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{new Date(notif.createdAt).toLocaleDateString('th-TH')}</span>
                  </div>
                </div>
              </div>

              {!notif.isRead && (
                <button
                  onClick={() => handleMarkAsRead(notif.id)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-850 hover:text-slate-750"
                  title="ทำเครื่องหมายว่าอ่านแล้ว"
                >
                  <Check className="h-4.5 w-4.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
