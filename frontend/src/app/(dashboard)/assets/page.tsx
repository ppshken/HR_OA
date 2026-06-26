'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { FormModal } from '../../../components/shared/modal-portal';
import { Laptop, Plus, ShieldAlert, Check, RefreshCw, Trash2, Smartphone, Monitor, Car, Box } from 'lucide-react';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth-store';

interface AssetAssignment {
  id: string;
  employeeId: string;
  assignedAt: string;
  returnedAt: string | null;
  employee: {
    firstName: string;
    lastName: string;
    employeeCode: string;
  };
}

interface Asset {
  id: string;
  name: string;
  type: 'LAPTOP' | 'MOBILE_PHONE' | 'MONITOR' | 'VEHICLE' | 'OTHER';
  serialNumber: string;
  status: 'AVAILABLE' | 'ASSIGNED' | 'MAINTENANCE' | 'RETIRED';
  assignments: AssetAssignment[];
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState<Asset | null>(null);
  
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_ADMIN';

  // Forms
  const [newAsset, setNewAsset] = useState({ name: '', type: 'LAPTOP', serialNumber: '' });
  const [assignForm, setAssignForm] = useState({ employeeId: '', notes: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [assetRes, empRes] = await Promise.all([
        api.get('/assets'),
        api.get('/employees'),
      ]);
      setAssets(assetRes.data.data || []);
      setEmployees(empRes.data.data || []);
    } catch (err) {
      console.error('Failed to load asset data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/assets', newAsset);
      setNewAsset({ name: '', type: 'LAPTOP', serialNumber: '' });
      setShowAddForm(false);
      loadData();
    } catch (err) {
      console.error('Failed to create asset:', err);
    }
  };

  const handleAssignAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAssignForm) return;
    try {
      await api.post(`/assets/${showAssignForm.id}/assign`, assignForm);
      setAssignForm({ employeeId: '', notes: '' });
      setShowAssignForm(null);
      loadData();
    } catch (err) {
      console.error('Failed to assign asset:', err);
    }
  };

  const handleReturnAsset = async (assignmentId: string) => {
    try {
      await api.post('/assets/return', { assignmentId });
      loadData();
    } catch (err) {
      console.error('Failed to return asset:', err);
    }
  };

  const handleDeleteAsset = async (id: string) => {
    if (!confirm('Are you sure you want to delete this asset?')) return;
    try {
      await api.delete(`/assets/${id}`);
      loadData();
    } catch (err) {
      console.error('Failed to delete asset:', err);
    }
  };

  const getAssetTypeLabel = (type: string) => {
    switch (type) {
      case 'LAPTOP': return 'แล็ปท็อป';
      case 'MOBILE_PHONE': return 'โทรศัพท์มือถือ';
      case 'MONITOR': return 'หน้าจอมอนิเตอร์';
      case 'VEHICLE': return 'ยานพาหนะ';
      default: return 'อื่น ๆ';
    }
  };

  const getAssetStatusLabel = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'พร้อมใช้งาน';
      case 'ASSIGNED': return 'ถูกมอบหมาย';
      case 'MAINTENANCE': return 'ซ่อมบำรุง';
      case 'RETIRED': return 'เลิกใช้งาน';
      default: return status;
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'LAPTOP': return <Laptop className="h-5 w-5 text-blue-500" />;
      case 'MOBILE_PHONE': return <Smartphone className="h-5 w-5 text-emerald-500" />;
      case 'MONITOR': return <Monitor className="h-5 w-5 text-purple-500" />;
      case 'VEHICLE': return <Car className="h-5 w-5 text-amber-500" />;
      default: return <Box className="h-5 w-5 text-slate-500" />;
    }
  };

  const columns = [
    {
      header: 'ชื่อทรัพย์สิน',
      accessor: (row: Asset) => (
        <div className="flex items-center gap-3">
          {getIcon(row.type)}
          <span className="font-semibold text-slate-800 dark:text-slate-200">{row.name}</span>
        </div>
      ),
    },
    { header: 'หมายเลขซีเรียล / แท็ก', accessor: 'serialNumber' as const },
    { 
      header: 'ประเภท', 
      accessor: (row: Asset) => getAssetTypeLabel(row.type),
    },
    {
      header: 'สถานะ',
      accessor: (row: Asset) => {
        const colors = {
          AVAILABLE: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400',
          ASSIGNED: 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400',
          MAINTENANCE: 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400',
          RETIRED: 'bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400',
        };
        return (
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${colors[row.status]}`}>
            {getAssetStatusLabel(row.status)}
          </span>
        );
      },
    },
    {
      header: 'ผู้ครอบครอง/ผู้ใช้',
      accessor: (row: Asset) => {
        const activeAssignment = row.assignments.find(a => !a.returnedAt);
        if (!activeAssignment) return <span className="text-slate-400 text-xs">ยังไม่ได้มอบหมาย</span>;
        const emp = activeAssignment.employee;
        return (
          <div className="text-sm">
            <p className="font-medium text-slate-800 dark:text-slate-200">{emp.firstName} {emp.lastName}</p>
            <span className="text-xs text-slate-400">{emp.employeeCode}</span>
          </div>
        );
      },
    },
    {
      header: 'การจัดการ',
      accessor: (row: Asset) => {
        if (!isAdmin) return null;
        const activeAssignment = row.assignments.find(a => !a.returnedAt);
        return (
          <div className="flex items-center gap-2">
            {row.status === 'AVAILABLE' && (
              <button
                onClick={() => { setShowAssignForm(row); setAssignForm({ employeeId: '', notes: '' }); }}
                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                title="มอบหมายทรัพย์สิน"
              >
                <Check className="h-4.5 w-4.5" />
              </button>
            )}
            {row.status === 'ASSIGNED' && activeAssignment && (
              <button
                onClick={() => handleReturnAsset(activeAssignment.id)}
                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                title="คืนทรัพย์สิน"
              >
                <RefreshCw className="h-4.5 w-4.5" />
              </button>
            )}
            <button
              onClick={() => handleDeleteAsset(row.id)}
              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
              title="ลบทรัพย์สิน"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">ระบบจัดการทรัพย์สิน</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            จัดสรรและติดตามอุปกรณ์คอมพิวเตอร์ โทรศัพท์มือถือ ตลอดจนยานพาหนะของบริษัท
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
          >
            <Plus className="h-4.5 w-4.5" />
            ลงทะเบียนทรัพย์สินใหม่
          </button>
        )}
      </div>

      {/* Modal: ลงทะเบียนทรัพย์สินใหม่ */}
      <FormModal
        isOpen={showAddForm}
        onClose={() => { setShowAddForm(false); setNewAsset({ name: '', type: 'LAPTOP', serialNumber: '' }); }}
        title="ลงทะเบียนอุปกรณ์และทรัพย์สินบริษัท"
        subtitle="กรอกข้อมูลอุปกรณ์เพื่อเพิ่มเข้าสู่ระบบจัดการ"
        icon={<Laptop className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleAddAsset} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">ชื่ออุปกรณ์</label>
            <input
              type="text"
              required
              value={newAsset.name}
              onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น MacBook Pro 16"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">ประเภททรัพย์สิน</label>
            <select
              value={newAsset.type}
              onChange={(e) => setNewAsset({ ...newAsset, type: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="LAPTOP">แล็ปท็อป / คอมพิวเตอร์</option>
              <option value="MOBILE_PHONE">โทรศัพท์มือถือ</option>
              <option value="MONITOR">หน้าจอมอนิเตอร์</option>
              <option value="VEHICLE">ยานพาหนะบริษัท</option>
              <option value="OTHER">อื่น ๆ</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">หมายเลขซีเรียล / แท็ก</label>
            <input
              type="text"
              required
              value={newAsset.serialNumber}
              onChange={(e) => setNewAsset({ ...newAsset, serialNumber: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น SN-XXXXXX"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setShowAddForm(false); setNewAsset({ name: '', type: 'LAPTOP', serialNumber: '' }); }}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-colors"
            >
              ลงทะเบียนอุปกรณ์
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal: มอบหมายอุปกรณ์ */}
      <FormModal
        isOpen={!!showAssignForm}
        onClose={() => { setShowAssignForm(null); setAssignForm({ employeeId: '', notes: '' }); }}
        title="มอบหมายอุปกรณ์ให้พนักงาน"
        subtitle={showAssignForm ? `อุปกรณ์: ${showAssignForm.name} (${showAssignForm.serialNumber})` : ''}
        icon={<Check className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAssignAsset} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">เลือกพนักงานผู้รับมอบหมาย</label>
            <select
              required
              value={assignForm.employeeId}
              onChange={(e) => setAssignForm({ ...assignForm, employeeId: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">เลือกพนักงาน</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} ({emp.employeeCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">บันทึกการส่งมอบ / รายละเอียด</label>
            <input
              type="text"
              value={assignForm.notes}
              onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="ระบุสภาพของอุปกรณ์หรือข้อตกลงพิเศษในการรับมอบ"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setShowAssignForm(null); setAssignForm({ employeeId: '', notes: '' }); }}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-colors"
            >
              ยืนยันการมอบหมาย
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={assets} searchPlaceholder="ค้นหาตามชื่อ, หมายเลขซีเรียล หรือชื่อพนักงาน..." />
      )}
    </div>
  );
}
