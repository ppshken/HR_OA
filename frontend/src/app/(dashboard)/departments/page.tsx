'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { FormModal } from '../../../components/shared/modal-portal';
import ModalPortal from '../../../components/shared/modal-portal';
import { useToast } from '../../../components/shared/toast';
import { Plus, Edit2, Trash2, Users, Building, AlertTriangle } from 'lucide-react';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth-store';

interface Department {
  id: string;
  name: string;
  branchId: string;
  parentId: string | null;
  managerId: string | null;
  branch: { name: string };
  parent?: { name: string } | null;
  manager?: { firstName: string; lastName: string } | null;
}

interface Branch {
  id: string;
  name: string;
  companyId?: string;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deleteDept, setDeleteDept] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();
  const user = useAuthStore((state) => state.user);
  const [companies, setCompanies] = useState<any[]>([]);

  // Form Fields
  const [fields, setFields] = useState({ name: '', branchId: '', parentId: '', managerId: '', companyId: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [deptRes, branchRes, empRes] = await Promise.all([
        api.get('/departments'),
        api.get('/branches'),
        api.get('/employees'),
      ]);
      setDepartments(deptRes.data.data || []);
      setBranches(branchRes.data.data || []);
      setEmployees(empRes.data.data || []);

      if (user?.role === 'SUPER_ADMIN') {
        const compRes = await api.get('/companies').catch(() => ({ data: { data: [] } }));
        setCompanies(compRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load department dependencies:', err);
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
      if (editingDept) {
        await api.put(`/departments/${editingDept.id}`, fields);
        toast.success('แก้ไขข้อมูลสำเร็จ', `อัปเดตข้อมูลแผนก ${fields.name} เรียบร้อยแล้ว`);
      } else {
        await api.post('/departments', fields);
        toast.success('เพิ่มแผนกสำเร็จ', `ลงทะเบียนแผนก ${fields.name} เรียบร้อยแล้ว`);
      }
      setFields({ name: '', branchId: '', parentId: '', managerId: '', companyId: '' });
      setShowForm(false);
      setEditingDept(null);
      loadData();
    } catch (err) {
      console.error('Failed to submit department form:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (dept: Department) => {
    setEditingDept(dept);
    setFields({
      name: dept.name,
      branchId: dept.branchId,
      parentId: dept.parentId || '',
      managerId: dept.managerId || '',
      companyId: (dept as any).companyId || '',
    });
    setShowForm(true);
  };

  const handleDeleteClick = (dept: Department) => {
    setDeleteDept(dept);
  };

  const confirmDelete = async () => {
    if (!deleteDept) return;
    setDeleting(true);
    try {
      await api.delete(`/departments/${deleteDept.id}`);
      toast.success('ลบแผนกสำเร็จ', `ลบข้อมูลแผนก ${deleteDept.name} ออกจากระบบเรียบร้อยแล้ว`);
      setDeleteDept(null);
      loadData();
    } catch (err) {
      console.error('Failed to delete department:', err);
    } finally {
      setDeleting(false);
    }
  };

  const closeModal = () => {
    setShowForm(false);
    setEditingDept(null);
    setFields({ name: '', branchId: '', parentId: '', managerId: '', companyId: '' });
  };

  const columns = [
    {
      header: 'ชื่อแผนก',
      accessor: (row: Department) => (
        <div className="flex items-center gap-3">
          <Users className="h-5 w-5 text-blue-500" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">{row.name}</span>
        </div>
      ),
    },
    {
      header: 'สาขาประจำตำแหน่ง',
      accessor: (row: Department) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <Building className="h-4 w-4 text-slate-400" />
          <span>{row.branch?.name || '-'}</span>
        </div>
      ),
    },
    {
      header: 'แผนกสังกัดสูงสุด (Parent)',
      accessor: (row: Department) => <span>{row.parent?.name || '-'}</span>,
    },
    {
      header: 'หัวหน้าแผนก (Manager)',
      accessor: (row: Department) => (
        <span>{row.manager ? `${row.manager.firstName} ${row.manager.lastName}` : '-'}</span>
      ),
    },
    {
      header: 'การจัดการ',
      accessor: (row: Department) => (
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
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">จัดการข้อมูลแผนก</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            ลงทะเบียนข้อมูลผังแผนกและผู้รับผิดชอบดูแลแผนกในองค์กร
          </p>
        </div>

        <button
          onClick={() => {
            setEditingDept(null);
            setFields({ name: '', branchId: '', parentId: '', managerId: '', companyId: '' });
            setShowForm(true);
          }}
          className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
        >
          <Plus className="h-4.5 w-4.5" />
          เพิ่มแผนกใหม่
        </button>
      </div>

      <FormModal
        isOpen={showForm}
        onClose={closeModal}
        title={editingDept ? 'แก้ไขข้อมูลแผนก' : 'ลงทะเบียนแผนกงานใหม่'}
        subtitle={editingDept ? `กำลังแก้ไข: ${editingDept.name}` : 'กรอกข้อมูลแผนกงานให้ครบถ้วนก่อนบันทึก'}
        icon={<Users className="h-5 w-5 text-blue-500" />}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {user?.role === 'SUPER_ADMIN' && (
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สังกัดบริษัท (Company)</label>
              <select
                required
                value={fields.companyId}
                onChange={(e) => setFields({ ...fields, companyId: e.target.value, branchId: '', parentId: '' })}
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
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">ชื่อแผนก</label>
            <input
              type="text"
              required
              value={fields.name}
              onChange={(e) => setFields({ ...fields, name: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="แผนกวิศวกรรม, แผนกจัดซื้อ..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สาขาที่สังกัด</label>
            <select
              required
              value={fields.branchId}
              onChange={(e) => setFields({ ...fields, branchId: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">เลือกสาขา</option>
              {branches
                .filter((b) => !user || user.role !== 'SUPER_ADMIN' || !fields.companyId || b.companyId === fields.companyId)
                .map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">แผนกสายงานระดับบน (Parent - ถ้ามี)</label>
            <select
              value={fields.parentId}
              onChange={(e) => setFields({ ...fields, parentId: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">ไม่มี (แผนกสูงสุด)</option>
              {departments
                .filter((d) => !editingDept || d.id !== editingDept.id)
                .map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">หัวหน้าผู้ดูแลแผนก (Manager - ถ้ามี)</label>
            <select
              value={fields.managerId}
              onChange={(e) => setFields({ ...fields, managerId: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">ระบุหัวหน้าแผนก</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 mt-1">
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
              {submitting ? 'กำลังบันทึก...' : editingDept ? 'บันทึกการแก้ไข' : 'ลงทะเบียนแผนก'}
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={departments} searchPlaceholder="ค้นหาแผนกด้วยชื่อ หรือสาขา..." />
      )}

      {deleteDept && (
        <ModalPortal>
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-50">ยืนยันการลบแผนก</h3>
                <p className="text-xs text-slate-400 mt-0.5">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl p-3 mb-5">
              คุณแน่ใจหรือไม่ว่าต้องการลบแผนก{' '}
              <span className="font-bold text-red-600">{deleteDept.name}</span>
              {' '}ออกจากระบบ? พนักงานและตำแหน่งงานที่สังกัดแผนกนี้อาจได้รับผลกระทบ
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteDept(null)}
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
