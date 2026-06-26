'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { FormModal } from '../../../components/shared/modal-portal';
import ModalPortal from '../../../components/shared/modal-portal';
import { useToast } from '../../../components/shared/toast';
import { Plus, Edit2, Trash2, AlertTriangle, Mail, KeyRound, Shield, Building2 } from 'lucide-react';
import api from '../../../lib/api';

interface User {
  id: string;
  email: string;
  role: string;
  status: string;
  companyId: string | null;
  createdAt: string;
}

interface Company {
  id: string;
  name: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const [fields, setFields] = useState({
    email: '',
    password: '',
    role: 'HR_ADMIN',
    status: 'ACTIVE',
    companyId: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersRes, companiesRes] = await Promise.all([
        api.get('/users'),
        api.get('/companies').catch(() => ({ data: { data: [] } }))
      ]);
      setUsers(usersRes.data.data);
      if (companiesRes?.data?.data) {
        setCompanies(companiesRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: any = {
        email: fields.email,
        role: fields.role,
        status: fields.status,
        companyId: fields.companyId || null,
      };

      if (fields.password) {
        payload.password = fields.password;
      }

      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        toast.success('แก้ไขข้อมูลสำเร็จ', `อัปเดตผู้ใช้ ${payload.email} เรียบร้อยแล้ว`);
      } else {
        await api.post('/users', payload);
        toast.success('เพิ่มผู้ใช้สำเร็จ', `เพิ่มบัญชีผู้ใช้ ${payload.email} เรียบร้อยแล้ว`);
      }
      
      setFields({ email: '', password: '', role: 'HR_ADMIN', status: 'ACTIVE', companyId: '' });
      setShowForm(false);
      setEditingUser(null);
      loadData();
    } catch (err: any) {
      console.error('Failed to submit form:', err);
      toast.error('เกิดข้อผิดพลาด', err.response?.data?.message || 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFields({
      email: user.email,
      password: '',
      role: user.role,
      status: user.status,
      companyId: user.companyId || '',
    });
    setShowForm(true);
  };

  const handleDeleteClick = (user: User) => {
    setDeleteUser(user);
  };

  const confirmDelete = async () => {
    if (!deleteUser) return;
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteUser.id}`);
      toast.success('ลบผู้ใช้สำเร็จ', `ลบบัญชี ${deleteUser.email} เรียบร้อยแล้ว`);
      setDeleteUser(null);
      loadData();
    } catch (err: any) {
      toast.error('ลบผู้ใช้ไม่สำเร็จ', err.response?.data?.message || 'เกิดข้อผิดพลาดในการลบข้อมูล');
    } finally {
      setDeleting(false);
    }
  };

  const setupSuperAdmin = async () => {
    try {
      const res = await api.post('/auth/setup-admin');
      toast.success('สร้าง Super Admin สำเร็จ', `Email: ${res.data.email}`);
      loadData();
    } catch (err: any) {
      toast.error('ไม่สามารถสร้างได้', err.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const columns = [
    {
      header: 'อีเมล',
      accessor: (row: User) => (
        <span className="font-semibold text-slate-800 dark:text-slate-100">{row.email}</span>
      ),
    },
    {
      header: 'บทบาท (Role)',
      accessor: (row: User) => (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
          row.role === 'SUPER_ADMIN' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
          row.role === 'HR_ADMIN' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
          row.role === 'MANAGER' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
          'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
        }`}>
          {row.role}
        </span>
      ),
    },
    {
      header: 'สถานะ',
      accessor: (row: User) => (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
          row.status === 'ACTIVE' 
            ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' 
            : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
        }`}>
          {row.status}
        </span>
      ),
    },
    {
      header: 'วันที่สร้าง',
      accessor: (row: User) => new Date(row.createdAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' }),
    },
    {
      header: 'จัดการ',
      accessor: (row: User) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleEdit(row)}
            className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/20"
            title="แก้ไข"
          >
            <Edit2 className="h-4.5 w-4.5" />
          </button>
          <button
            onClick={() => handleDeleteClick(row)}
            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
            title="ลบข้อมูล"
          >
            <Trash2 className="h-4.5 w-4.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-50">ผู้ใช้งานระบบ</h1>
          <p className="text-sm text-slate-500 mt-1">จัดการรายชื่อผู้เข้าใช้งานหลังบ้าน กำหนดสิทธิ์ และรหัสผ่าน</p>
        </div>
        <div className="flex gap-2">
          {/* Debug/Setup Button - only visible if no users or just as a quick tool */}
          {users.length === 0 && !loading && (
             <button
               onClick={setupSuperAdmin}
               className="flex items-center justify-center gap-2 py-2 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-purple-500/20 transition-all active:scale-95"
             >
               <Shield className="h-4.5 w-4.5" />
               Setup Super Admin
             </button>
          )}
          
          <button
            onClick={() => {
              setEditingUser(null);
              setFields({ email: '', password: '', role: 'HR_ADMIN', status: 'ACTIVE', companyId: '' });
              setShowForm(true);
            }}
            className="flex items-center justify-center gap-2 py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 transition-all active:scale-95"
          >
            <Plus className="h-4.5 w-4.5" />
            เพิ่มผู้ใช้
          </button>
        </div>
      </div>

      <FormModal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editingUser ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้ใหม่'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              อีเมล <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="email"
                required
                value={fields.email}
                onChange={(e) => setFields({ ...fields, email: e.target.value })}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                placeholder="admin@company.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              รหัสผ่าน {editingUser && <span className="text-slate-400 font-normal">(เว้นว่างไว้หากไม่ต้องการเปลี่ยน)</span>}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <KeyRound className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="password"
                required={!editingUser}
                value={fields.password}
                onChange={(e) => setFields({ ...fields, password: e.target.value })}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                placeholder="********"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">ระดับสิทธิ์ (Role)</label>
              <select
                value={fields.role}
                onChange={(e) => setFields({ ...fields, role: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              >
                <option value="SUPER_ADMIN">SUPER_ADMIN (สูงสุด)</option>
                <option value="HR_ADMIN">HR_ADMIN (แอดมินสาขา)</option>
                <option value="MANAGER">MANAGER (ผู้จัดการ)</option>
                <option value="EMPLOYEE">EMPLOYEE (พนักงาน)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">สถานะ</label>
              <select
                value={fields.status}
                onChange={(e) => setFields({ ...fields, status: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              >
                <option value="ACTIVE">ACTIVE (ใช้งาน)</option>
                <option value="INACTIVE">INACTIVE (ระงับ)</option>
                <option value="SUSPENDED">SUSPENDED (แบน)</option>
              </select>
            </div>
          </div>

          {fields.role !== 'SUPER_ADMIN' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                สังกัดบริษัท
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
                <select
                  value={fields.companyId}
                  onChange={(e) => setFields({ ...fields, companyId: e.target.value })}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all appearance-none"
                >
                  <option value="">-- ไม่ระบุ --</option>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-6">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-colors flex items-center gap-2"
            >
              {submitting ? 'กำลังบันทึก...' : editingUser ? 'บันทึกการแก้ไข' : 'เพิ่มผู้ใช้'}
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={users} searchPlaceholder="ค้นหาผู้ใช้ด้วยอีเมล..." />
      )}

      {deleteUser && (
        <ModalPortal>
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-50">ยืนยันการลบผู้ใช้</h3>
                <p className="text-xs text-slate-400 mt-0.5">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl p-3 mb-5">
              คุณแน่ใจหรือไม่ว่าต้องการลบบัญชี{' '}
              <span className="font-bold text-red-600">{deleteUser.email}</span>
              {' '}? ผู้ใช้จะไม่สามารถเข้าสู่ระบบได้อีกต่อไป
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteUser(null)}
                className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                ยกเลิก
              </button>
              <button onClick={confirmDelete} disabled={deleting}
                className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 shadow-md shadow-red-500/20 transition-colors flex items-center gap-2">
                <Trash2 className="h-4 w-4" />
                {deleting ? 'กำลังลบ...' : 'ยืนยันลบ'}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}
