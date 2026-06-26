'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { FormModal } from '../../../components/shared/modal-portal';
import ModalPortal from '../../../components/shared/modal-portal';
import { useToast } from '../../../components/shared/toast';
import { Plus, Edit2, Trash2, Briefcase, Tag, Coins, AlertTriangle } from 'lucide-react';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth-store';

interface Position {
  id: string;
  name: string;
  departmentId: string;
  grade: string | null;
  salaryRangeMin: number | null;
  salaryRangeMax: number | null;
  department: { name: string };
}

interface Department {
  id: string;
  name: string;
  companyId?: string;
}

export default function PositionsPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPos, setEditingPos] = useState<Position | null>(null);
  const [deletePos, setDeletePos] = useState<Position | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();
  const user = useAuthStore((state) => state.user);
  const [companies, setCompanies] = useState<any[]>([]);

  // Form Fields
  const [fields, setFields] = useState({ name: '', departmentId: '', grade: '', salaryRangeMin: '', salaryRangeMax: '', companyId: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [posRes, deptRes] = await Promise.all([
        api.get('/positions'),
        api.get('/departments'),
      ]);
      setPositions(posRes.data.data || []);
      setDepartments(deptRes.data.data || []);

      if (user?.role === 'SUPER_ADMIN') {
        const compRes = await api.get('/companies').catch(() => ({ data: { data: [] } }));
        setCompanies(compRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load position dependencies:', err);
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
    const payload = {
      ...fields,
      salaryRangeMin: fields.salaryRangeMin ? Number(fields.salaryRangeMin) : null,
      salaryRangeMax: fields.salaryRangeMax ? Number(fields.salaryRangeMax) : null,
      companyId: fields.companyId || undefined,
    };
    try {
      if (editingPos) {
        await api.put(`/positions/${editingPos.id}`, payload);
        toast.success('แก้ไขข้อมูลสำเร็จ', `อัปเดตข้อมูลตำแหน่ง ${payload.name} เรียบร้อยแล้ว`);
      } else {
        await api.post('/positions', payload);
        toast.success('เพิ่มตำแหน่งสำเร็จ', `ลงทะเบียนตำแหน่ง ${payload.name} เรียบร้อยแล้ว`);
      }
      setFields({ name: '', departmentId: '', grade: '', salaryRangeMin: '', salaryRangeMax: '', companyId: '' });
      setShowForm(false);
      setEditingPos(null);
      loadData();
    } catch (err) {
      console.error('Failed to submit position form:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (pos: Position) => {
    setEditingPos(pos);
    setFields({
      name: pos.name,
      departmentId: pos.departmentId,
      grade: pos.grade || '',
      salaryRangeMin: pos.salaryRangeMin ? String(pos.salaryRangeMin) : '',
      salaryRangeMax: pos.salaryRangeMax ? String(pos.salaryRangeMax) : '',
      companyId: (pos as any).companyId || '',
    });
    setShowForm(true);
  };

  const handleDeleteClick = (pos: Position) => {
    setDeletePos(pos);
  };

  const confirmDelete = async () => {
    if (!deletePos) return;
    setDeleting(true);
    try {
      await api.delete(`/positions/${deletePos.id}`);
      toast.success('ลบตำแหน่งสำเร็จ', `ลบข้อมูลตำแหน่ง ${deletePos.name} ออกจากระบบเรียบร้อยแล้ว`);
      setDeletePos(null);
      loadData();
    } catch (err) {
      console.error('Failed to delete position:', err);
    } finally {
      setDeleting(false);
    }
  };

  const closeModal = () => {
    setShowForm(false);
    setEditingPos(null);
    setFields({ name: '', departmentId: '', grade: '', salaryRangeMin: '', salaryRangeMax: '', companyId: '' });
  };

  const columns = [
    {
      header: 'ชื่อตำแหน่งงาน',
      accessor: (row: Position) => (
        <div className="flex items-center gap-3">
          <Briefcase className="h-5 w-5 text-blue-500" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">{row.name}</span>
        </div>
      ),
    },
    {
      header: 'แผนกสังกัด',
      accessor: (row: Position) => <span>{row.department?.name || '-'}</span>,
    },
    {
      header: 'ระดับพนักงาน (Grade)',
      accessor: (row: Position) => (
        <div className="flex items-center gap-1 text-slate-500">
          <Tag className="h-4 w-4 text-slate-400" />
          <span>{row.grade || '-'}</span>
        </div>
      ),
    },
    {
      header: 'ฐานเงินเดือน (กระบอกเงินเดือน)',
      accessor: (row: Position) => {
        if (!row.salaryRangeMin && !row.salaryRangeMax) return <span>ไม่ระบุ</span>;
        return (
          <div className="flex items-center gap-1 text-slate-650 font-medium">
            <Coins className="h-4 w-4 text-slate-400" />
            <span>
              ${row.salaryRangeMin?.toLocaleString() || '0'} - ${row.salaryRangeMax?.toLocaleString() || 'ไม่จำกัด'}
            </span>
          </div>
        );
      },
    },
    {
      header: 'การจัดการ',
      accessor: (row: Position) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleEdit(row)}
            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20"
            title="แก้ไขข้อมูล"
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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">จัดการข้อมูลตำแหน่งงาน</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            ลงทะเบียนข้อมูลกระบอกเงินเดือนและเกรดตำแหน่งงานในแผนกต่าง ๆ
          </p>
        </div>

        <button
          onClick={() => {
            setEditingPos(null);
            setFields({ name: '', departmentId: '', grade: '', salaryRangeMin: '', salaryRangeMax: '', companyId: '' });
            setShowForm(true);
          }}
          className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
        >
          <Plus className="h-4.5 w-4.5" />
          เพิ่มตำแหน่งงานใหม่
        </button>
      </div>

      <FormModal
        isOpen={showForm}
        onClose={closeModal}
        title={editingPos ? 'แก้ไขข้อมูลตำแหน่งงาน' : 'ลงทะเบียนตำแหน่งงานใหม่'}
        subtitle={editingPos ? `กำลังแก้ไข: ${editingPos.name}` : 'กรอกข้อมูลตำแหน่งงานและกระบอกเงินเดือน'}
        icon={<Briefcase className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {user?.role === 'SUPER_ADMIN' && (
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สังกัดบริษัท (Company)</label>
              <select
                required
                value={fields.companyId}
                onChange={(e) => setFields({ ...fields, companyId: e.target.value, departmentId: '' })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              >
                <option value="">เลือกบริษัท</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">ชื่อตำแหน่งงาน</label>
            <input
              type="text"
              required
              value={fields.name}
              onChange={(e) => setFields({ ...fields, name: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="Senior Engineer, HR Recruiter..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">แผนกที่สังกัด</label>
            <select
              required
              value={fields.departmentId}
              onChange={(e) => setFields({ ...fields, departmentId: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">เลือกแผนก</option>
              {departments
                .filter((d) => !user || user.role !== 'SUPER_ADMIN' || !fields.companyId || d.companyId === fields.companyId)
                .map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เกรดพนักงาน (Grade)</label>
            <input
              type="text"
              value={fields.grade}
              onChange={(e) => setFields({ ...fields, grade: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="G-10, M-1..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">กระบอกเงินเดือนขั้นต่ำ ($)</label>
            <input
              type="number"
              value={fields.salaryRangeMin}
              onChange={(e) => setFields({ ...fields, salaryRangeMin: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="30000"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">กระบอกเงินเดือนสูงสุด ($)</label>
            <input
              type="number"
              value={fields.salaryRangeMax}
              onChange={(e) => setFields({ ...fields, salaryRangeMax: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="80000"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 mt-1">
            <button
              type="button"
              onClick={closeModal}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-colors flex items-center gap-2"
            >
              {submitting ? 'กำลังบันทึก...' : editingPos ? 'บันทึกการแก้ไข' : 'ลงทะเบียนตำแหน่ง'}
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={positions} searchPlaceholder="ค้นหาตำแหน่งด้วยชื่อ หรือแผนก..." />
      )}

      {deletePos && (
        <ModalPortal>
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-50">ยืนยันการลบตำแหน่ง</h3>
                <p className="text-xs text-slate-400 mt-0.5">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl p-3 mb-5">
              คุณแน่ใจหรือไม่ว่าต้องการลบตำแหน่ง{' '}
              <span className="font-bold text-red-600">{deletePos.name}</span>
              {' '}ออกจากระบบ? พนักงานที่ดำรงตำแหน่งนี้อาจได้รับผลกระทบ
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeletePos(null)}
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
