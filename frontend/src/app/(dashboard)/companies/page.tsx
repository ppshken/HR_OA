'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { FormModal } from '../../../components/shared/modal-portal';
import ModalPortal from '../../../components/shared/modal-portal';
import { useToast } from '../../../components/shared/toast';
import { Plus, Edit2, Trash2, AlertTriangle, Building2, Globe, Tag } from 'lucide-react';
import api from '../../../lib/api';

interface Company {
  id: string;
  name: string;
  code: string;
  domain: string | null;
  status: string;
  subscriptionType: string;
  createdAt: string;
  updatedAt: string;
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [deleteCompany, setDeleteCompany] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  // Form Fields
  const [fields, setFields] = useState({
    name: '',
    code: '',
    domain: '',
    status: 'ACTIVE',
    subscriptionType: 'FREE',
  });

  const loadCompanies = async () => {
    try {
      setLoading(true);
      const response = await api.get('/companies');
      setCompanies(response.data.data);
    } catch (err) {
      console.error('Failed to load companies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: fields.name,
        code: fields.code,
        domain: fields.domain || null,
        status: fields.status,
        subscriptionType: fields.subscriptionType,
      };

      if (editingCompany) {
        await api.put(`/companies/${editingCompany.id}`, payload);
        toast.success('แก้ไขข้อมูลสำเร็จ', `อัปเดตข้อมูลบริษัท ${payload.name} เรียบร้อยแล้ว`);
      } else {
        await api.post('/companies', payload);
        toast.success('เพิ่มบริษัทสำเร็จ', `ลงทะเบียนบริษัท ${payload.name} เรียบร้อยแล้ว`);
      }
      setFields({
        name: '',
        code: '',
        domain: '',
        status: 'ACTIVE',
        subscriptionType: 'FREE',
      });
      setShowForm(false);
      setEditingCompany(null);
      loadCompanies();
    } catch (err) {
      console.error('Failed to submit company form:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (company: Company) => {
    setEditingCompany(company);
    setFields({
      name: company.name,
      code: company.code,
      domain: company.domain || '',
      status: company.status,
      subscriptionType: company.subscriptionType,
    });
    setShowForm(true);
  };

  const handleDeleteClick = (company: Company) => {
    setDeleteCompany(company);
  };

  const confirmDelete = async () => {
    if (!deleteCompany) return;
    setDeleting(true);
    try {
      await api.delete(`/companies/${deleteCompany.id}`);
      toast.success('ลบข้อมูลสำเร็จ', `ลบข้อมูลบริษัท ${deleteCompany.name} ออกจากระบบเรียบร้อยแล้ว`);
      setDeleteCompany(null);
      loadCompanies();
    } catch (err) {
      console.error('Failed to delete company:', err);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      header: 'ชื่อบริษัท',
      accessor: (row: Company) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{row.name}</p>
          <p className="text-xs text-slate-500">{row.code}</p>
        </div>
      ),
    },
    {
      header: 'โดเมน',
      accessor: (row: Company) => row.domain || '-',
    },
    {
      header: 'แพ็กเกจ',
      accessor: (row: Company) => (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
          row.subscriptionType === 'FREE' ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' :
          row.subscriptionType === 'PRO' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
          'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
        }`}>
          {row.subscriptionType}
        </span>
      ),
    },
    {
      header: 'สถานะ',
      accessor: (row: Company) => (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
          row.status === 'ACTIVE' 
            ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' 
            : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
        }`}>
          {row.status === 'ACTIVE' ? 'ใช้งานปกติ' : 'ระงับการใช้งาน'}
        </span>
      ),
    },
    {
      header: 'จัดการ',
      accessor: (row: Company) => (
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
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-50">ข้อมูลบริษัท</h1>
          <p className="text-sm text-slate-500 mt-1">จัดการรายชื่อบริษัท การสมัครใช้งาน และสถานะ</p>
        </div>
        <button
          onClick={() => {
            setEditingCompany(null);
            setFields({ name: '', code: '', domain: '', status: 'ACTIVE', subscriptionType: 'FREE' });
            setShowForm(true);
          }}
          className="flex items-center justify-center gap-2 py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 transition-all active:scale-95"
        >
          <Plus className="h-4.5 w-4.5" />
          เพิ่มบริษัท
        </button>
      </div>

      <FormModal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editingCompany ? 'แก้ไขข้อมูลบริษัท' : 'ลงทะเบียนบริษัทใหม่'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ชื่อบริษัท <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  required
                  value={fields.name}
                  onChange={(e) => setFields({ ...fields, name: e.target.value })}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="เช่น บริษัท เอบีซี จำกัด"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                รหัสบริษัท (Code) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Tag className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  required
                  value={fields.code}
                  onChange={(e) => setFields({ ...fields, code: e.target.value })}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all uppercase"
                  placeholder="เช่น ABC"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              โดเมน
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Globe className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="text"
                value={fields.domain}
                onChange={(e) => setFields({ ...fields, domain: e.target.value })}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                placeholder="เช่น example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">แพ็กเกจ</label>
              <select
                value={fields.subscriptionType}
                onChange={(e) => setFields({ ...fields, subscriptionType: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              >
                <option value="FREE">FREE</option>
                <option value="PRO">PRO</option>
                <option value="ENTERPRISE">ENTERPRISE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">สถานะ</label>
              <select
                value={fields.status}
                onChange={(e) => setFields({ ...fields, status: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              >
                <option value="ACTIVE">ใช้งานปกติ (Active)</option>
                <option value="INACTIVE">ระงับการใช้งาน (Inactive)</option>
              </select>
            </div>
          </div>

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
              {submitting ? 'กำลังบันทึก...' : editingCompany ? 'บันทึกการแก้ไข' : 'ลงทะเบียนบริษัท'}
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={companies} searchPlaceholder="ค้นหาบริษัทด้วยชื่อ, รหัส หรือโดเมน..." />
      )}

      {deleteCompany && (
        <ModalPortal>
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-50">ยืนยันการลบบริษัท</h3>
                <p className="text-xs text-slate-400 mt-0.5">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl p-3 mb-5">
              คุณแน่ใจหรือไม่ว่าต้องการลบบริษัท{' '}
              <span className="font-bold text-red-600">{deleteCompany.name}</span>
              {' '}ออกจากระบบ? ข้อมูลสาขา แผนก ตำแหน่ง และพนักงานที่อยู่ภายใต้บริษัทนี้จะได้รับผลกระทบทั้งหมด
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteCompany(null)}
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
