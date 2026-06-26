'use client';

import React, { useEffect, useState } from 'react';
import { FormModal } from '../../../components/shared/modal-portal';
import { Megaphone, Plus, Calendar, User, Trash2 } from 'lucide-react';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth-store';

interface Announcement {
  id: string;
  title: string;
  content: string;
  targetAudience: string;
  targetId: string | null;
  status: string;
  createdAt: string;
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_ADMIN';

  // Form
  const [newAnn, setNewAnn] = useState({ title: '', content: '', targetAudience: 'ALL' });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/announcements');
      setAnnouncements(res.data.data || []);
    } catch (err) {
      console.error('Failed to load announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getAudienceLabel = (audience: string) => {
    switch (audience) {
      case 'ALL': return 'พนักงานทุกคน';
      case 'DEPARTMENT': return 'เฉพาะบางแผนก';
      case 'ROLE': return 'เฉพาะบางระดับตำแหน่ง';
      default: return audience;
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/announcements', newAnn);
      setNewAnn({ title: '', content: '', targetAudience: 'ALL' });
      setShowAddForm(false);
      loadData();
    } catch (err) {
      console.error('Failed to publish announcement:', err);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบประกาศนี้?')) return;
    try {
      await api.delete(`/announcements/${id}`);
      loadData();
    } catch (err) {
      console.error('Failed to delete announcement:', err);
    }
  };

  const closeModal = () => {
    setShowAddForm(false);
    setNewAnn({ title: '', content: '', targetAudience: 'ALL' });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">ประกาศและข่าวสาร</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            เผยแพร่ข้อความแจ้งข่าวสาร ข้อตกลงบริษัท และการอัปเดตระบบงานต่าง ๆ
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
          >
            <Plus className="h-4.5 w-4.5" />
            เขียนประกาศใหม่
          </button>
        )}
      </div>

      <FormModal
        isOpen={showAddForm}
        onClose={closeModal}
        title="สร้างและเผยแพร่ข่าวสารบริษัท"
        subtitle="เขียนประกาศข่าวสารเพื่อแจ้งเตือนพนักงาน"
        icon={<Megaphone className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">หัวข้อประกาศ</label>
            <input
              type="text"
              required
              value={newAnn.title}
              onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น ประกาศสำคัญ: แจ้งกำหนดการเลื่อนประชุมบริษัทประจำปี"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">กลุ่มเป้าหมายผู้รับข่าวสาร</label>
            <select
              value={newAnn.targetAudience}
              onChange={(e) => setNewAnn({ ...newAnn, targetAudience: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="ALL">พนักงานทุกคน (All Employees)</option>
              <option value="DEPARTMENT">เฉพาะแผนกวิศวกรรมไอที</option>
              <option value="ROLE">เฉพาะระดับผู้จัดการ (Managerขึ้นไป)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">เนื้อหาประกาศ</label>
            <textarea
              required
              value={newAnn.content}
              onChange={(e) => setNewAnn({ ...newAnn, content: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl h-32 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="พิมพ์รายละเอียดของข่าวสารและคำชี้แจงที่นี่..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-colors"
            >
              เผยแพร่ประกาศข่าวสาร
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <Megaphone className="h-12 w-12 text-slate-355 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">ไม่มีประกาศในขณะนี้</h3>
          <p className="text-sm text-slate-400 mt-1">ยังไม่มีการแจ้งข่าวสารหรือประกาศอัปเดตใด ๆ จากระบบส่วนกลาง</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400">
                    กลุ่มเป้าหมาย: {getAudienceLabel(ann.targetAudience)}
                  </span>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{new Date(ann.createdAt).toLocaleDateString('th-TH')}</span>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteAnnouncement(ann.id)}
                        className="text-red-500 hover:text-red-650 transition-colors p-1"
                        title="ลบประกาศข่าวสาร"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-50 mt-4">{ann.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-350 mt-3 whitespace-pre-wrap leading-relaxed">
                  {ann.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
