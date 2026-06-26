'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import ModalPortal, { FormModal } from '../../../components/shared/modal-portal';
import { useToast } from '../../../components/shared/toast';
import LeafletMap from '../../../components/shared/leaflet-map';
import { Plus, Edit2, Trash2, Building, Phone, MapPin, X, AlertTriangle } from 'lucide-react';
import api from '../../../lib/api';
import { Branch } from '../../../types';
import { useAuthStore } from '../../../store/auth-store';

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [viewMapBranch, setViewMapBranch] = useState<Branch | null>(null);
  const [deleteBranch, setDeleteBranch] = useState<Branch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();
  const user = useAuthStore((state) => state.user);
  const [companies, setCompanies] = useState<any[]>([]);

  // Form Fields
  const [fields, setFields] = useState({
    name: '',
    address: '',
    phone: '',
    latitude: '13.7563', // default lat (Bangkok)
    longitude: '100.5018', // default lng (Bangkok)
    radius: '200',
    companyId: '',
  });

  const loadBranches = async () => {
    setLoading(true);
    try {
      const res = await api.get('/branches');
      setBranches(res.data.data || []);
      
      if (user?.role === 'SUPER_ADMIN') {
        const compRes = await api.get('/companies').catch(() => ({ data: { data: [] } }));
        setCompanies(compRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load branches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBranches();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: fields.name,
        address: fields.address,
        phone: fields.phone || null,
        latitude: fields.latitude ? Number(fields.latitude) : null,
        longitude: fields.longitude ? Number(fields.longitude) : null,
        radius: fields.radius ? Number(fields.radius) : 200,
        companyId: fields.companyId || undefined,
      };

      if (editingBranch) {
        await api.put(`/branches/${editingBranch.id}`, payload);
        toast.success('แก้ไขข้อมูลสำเร็จ', `อัปเดตข้อมูลสาขา ${payload.name} เรียบร้อยแล้ว`);
      } else {
        await api.post('/branches', payload);
        toast.success('เพิ่มสาขาสำเร็จ', `ลงทะเบียนสาขา ${payload.name} เรียบร้อยแล้ว`);
      }
      setFields({
        name: '',
        address: '',
        phone: '',
        latitude: '13.7563',
        longitude: '100.5018',
        radius: '200',
        companyId: '',
      });
      setShowForm(false);
      setEditingBranch(null);
      loadBranches();
    } catch (err) {
      console.error('Failed to submit branch form:', err);
      // error toast is handled globally, but we could add local fallback
    } finally {
      setSubmitting(false);
    }
  };

  const openNewForm = () => {
    setEditingBranch(null);
    setFields({
      name: '',
      address: '',
      phone: '',
      latitude: '13.7563',
      longitude: '100.5018',
      radius: '200',
      companyId: '',
    });
    setShowForm(true);
  };

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setFields({
      name: branch.name,
      address: branch.address,
      phone: branch.phone || '',
      latitude: branch.latitude?.toString() || '13.7563',
      longitude: branch.longitude?.toString() || '100.5018',
      radius: branch.radius?.toString() || '200',
      companyId: branch.companyId || '',
    });
    setShowForm(true);
  };

  const handleDeleteClick = (branch: Branch) => {
    setDeleteBranch(branch);
  };

  const confirmDelete = async () => {
    if (!deleteBranch) return;
    setDeleting(true);
    try {
      await api.delete(`/branches/${deleteBranch.id}`);
      toast.success('ลบสาขาสำเร็จ', `ลบข้อมูลสาขา ${deleteBranch.name} ออกจากระบบเรียบร้อยแล้ว`);
      setDeleteBranch(null);
      loadBranches();
    } catch (err) {
      console.error('Failed to delete branch:', err);
    } finally {
      setDeleting(false);
    }
  };

  const closeModal = () => {
    setShowForm(false);
    setEditingBranch(null);
    setFields({
      name: '',
      address: '',
      phone: '',
      latitude: '13.7563',
      longitude: '100.5018',
      radius: '200',
      companyId: '',
    });
  };

  const columns = [
    {
      header: 'ชื่อสาขา',
      accessor: (row: Branch) => (
        <div className="flex items-center gap-3">
          <Building className="h-5 w-5 text-blue-500" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">{row.name}</span>
        </div>
      ),
    },
    {
      header: 'ที่อยู่สาขา',
      accessor: (row: Branch) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate max-w-xs">{row.address}</span>
        </div>
      ),
    },
    {
      header: 'เบอร์โทรศัพท์ติดต่อ',
      accessor: (row: Branch) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <Phone className="h-4 w-4 text-slate-400" />
          <span>{row.phone || '-'}</span>
        </div>
      ),
    },
    {
      header: 'พิกัด / รัศมีเช็คอิน',
      accessor: (row: Branch) => {
        const hasCoords = row.latitude !== null && row.longitude !== null;
        return (
          <div className="text-xs space-y-0.5">
            <div className="font-medium text-slate-700 dark:text-slate-350">
              {hasCoords ? `${row.latitude?.toFixed(5)}, ${row.longitude?.toFixed(5)}` : 'ยังไม่ระบุพิกัด'}
            </div>
            <div className="text-slate-400 text-[10px]">
              ระยะอนุญาต: <span className="font-semibold text-blue-500">{row.radius || 200} เมตร</span>
            </div>
          </div>
        );
      },
    },
    {
      header: 'การจัดการ',
      accessor: (row: Branch) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMapBranch(row)}
            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
            title="ดูตำแหน่งบนแผนที่"
          >
            <MapPin className="h-4.5 w-4.5 text-emerald-500" />
          </button>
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
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">จัดการข้อมูลสาขา</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            ลงทะเบียน ค้นหา และแก้ไขข้อมูลที่ตั้งสาขาของบริษัทพร้อมระบุพิกัดจีพีเอสและรัศมีเช็คอิน
          </p>
        </div>

        <button
          onClick={openNewForm}
          className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
        >
          <Plus className="h-4.5 w-4.5" />
          เพิ่มสาขาใหม่
        </button>
      </div>

      <FormModal
        isOpen={showForm}
        onClose={closeModal}
        title={editingBranch ? 'แก้ไขข้อมูลสาขา' : 'ลงทะเบียนสาขาใหม่'}
        subtitle={editingBranch ? `กำลังแก้ไข: ${editingBranch.name}` : 'กรอกข้อมูลสาขาพร้อมระบุพิกัดบนแผนที่'}
        icon={<Building className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {user?.role === 'SUPER_ADMIN' && (
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สังกัดบริษัท (Company)</label>
                <select
                  required
                  value={fields.companyId}
                  onChange={(e) => setFields({ ...fields, companyId: e.target.value })}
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
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">ชื่อสาขา</label>
              <input
                type="text"
                required
                value={fields.name}
                onChange={(e) => setFields({ ...fields, name: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="สาขาใหญ่กรุงเทพ, สาขาเชียงใหม่..."
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เบอร์โทรศัพท์ติดต่อ</label>
              <input
                type="text"
                value={fields.phone}
                onChange={(e) => setFields({ ...fields, phone: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="02-123-4567"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                รัศมีอนุญาตเช็คอิน (เมตร)
              </label>
              <input
                type="number"
                required
                min="10"
                max="5000"
                value={fields.radius}
                onChange={(e) => setFields({ ...fields, radius: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="เช่น 200"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">ที่อยู่สาขา</label>
              <input
                type="text"
                required
                value={fields.address}
                onChange={(e) => setFields({ ...fields, address: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="123 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร..."
              />
            </div>
          </div>

          {/* Map Section */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                ระบุตำแหน่งบนแผนที่ (แผนที่คลิกเพื่อย้ายหมุดได้)
              </label>
              <div className="flex gap-4 text-xs font-semibold text-slate-650 dark:text-slate-350">
                <span>ละติจูด (Lat): <span className="text-blue-600">{fields.latitude}</span></span>
                <span>ลองจิจูด (Lng): <span className="text-blue-600">{fields.longitude}</span></span>
              </div>
            </div>

            <LeafletMap
              lat={Number(fields.latitude) || 13.7563}
              lng={Number(fields.longitude) || 100.5018}
              radius={Number(fields.radius) || 200}
              isEditable={true}
              onLocationChange={(newLat, newLng) => {
                setFields((prev) => ({
                  ...prev,
                  latitude: newLat.toFixed(6),
                  longitude: newLng.toFixed(6),
                }));
              }}
            />
            <p className="text-[11px] text-slate-400">
              💡 คำแนะนำ: ลากหมุดสีน้ำเงินบนแผนที่เพื่อระบุตำแหน่งที่ตั้งที่ถูกต้อง วงกลมสีน้ำเงินจะแสดงรัศมีเช็คอินจริงในระยะ {fields.radius} เมตร
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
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
              {submitting ? 'กำลังบันทึก...' : editingBranch ? 'บันทึกการแก้ไข' : 'ลงทะเบียนสาขา'}
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={branches} searchPlaceholder="ค้นหาสาขาด้วยชื่อ หรือที่อยู่..." />
      )}

      {/* Read-only View Map Modal */}
      {viewMapBranch && (
        <ModalPortal>
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-50">
                    แผนที่ตั้งสาขา: {viewMapBranch.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    ระยะรัศมีเช็คอิน {viewMapBranch.radius || 200} เมตร
                  </p>
                </div>
                <button
                  onClick={() => setViewMapBranch(null)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {viewMapBranch.latitude !== null && viewMapBranch.longitude !== null ? (
                <div className="space-y-2">
                  <LeafletMap
                    lat={Number(viewMapBranch.latitude)}
                    lng={Number(viewMapBranch.longitude)}
                    radius={Number(viewMapBranch.radius) || 200}
                    isEditable={false}
                  />
                  <div className="flex justify-between items-center text-xs text-slate-500 px-1">
                    <span>พิกัดละติจูด: <span className="font-semibold text-slate-700 dark:text-slate-350">{viewMapBranch.latitude}</span></span>
                    <span>พิกัดลองจิจูด: <span className="font-semibold text-slate-700 dark:text-slate-350">{viewMapBranch.longitude}</span></span>
                  </div>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-400 text-sm border border-slate-200 dark:border-slate-800 rounded-xl">
                  ยังไม่ได้กำหนดพิกัดสำหรับสาขานี้
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => setViewMapBranch(null)}
                  className="py-2 px-5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold shadow-md transition-colors animate-fade-in"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {deleteBranch && (
        <ModalPortal>
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-50">ยืนยันการลบสาขา</h3>
                <p className="text-xs text-slate-400 mt-0.5">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl p-3 mb-5">
              คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูล{' '}
              <span className="font-bold text-red-600">{deleteBranch.name}</span>
              {' '}ออกจากระบบ? ข้อมูลพนักงานและแผนกที่เกี่ยวข้องกับสาขานี้อาจได้รับผลกระทบ
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteBranch(null)}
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
