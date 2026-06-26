'use client';

import React, { useEffect, useState, useCallback } from 'react';
import ModalPortal from '../../../components/shared/modal-portal';
import { useToast } from '../../../components/shared/toast';
import DataGrid from '../../../components/shared/data-grid';
import {
  UserPlus, Sparkles, FileText, Upload, Eye,
  Paperclip, X, Image as ImageIcon, Pencil, Trash2, AlertTriangle,
} from 'lucide-react';
import api from '../../../lib/api';
import { Employee, Department, Position, Branch } from '../../../types';
import { useAuthStore } from '../../../store/auth-store';

interface Document {
  id: string;
  name: string;
  fileUrl: string;
  fileType: string;
  uploadedAt: string;
}

const emptyForm = {
  employeeCode: '',
  firstName: '',
  lastName: '',
  nickName: '',
  email: '',
  phone: '',
  gender: 'MALE',
  birthday: '',
  nationalId: '',
  address: '',
  branchId: '',
  departmentId: '',
  positionId: '',
  managerId: '',
  hireDate: '',
  probationDate: '',
  status: 'PROBATION',
  baseSalary: '',
  companyId: '',
};

type FormFields = typeof emptyForm;

// ──────────────────────────────────────────────
// Extracted modal form – lives OUTSIDE EmployeesPage
// so React keeps a stable reference and won't
// unmount/remount on every parent state change.
// ──────────────────────────────────────────────
function EmployeeFormModal({
  title,
  subtitle,
  formFields,
  branches,
  departments,
  positions,
  companies,
  employees,
  userRole,
  submitting,
  isEdit,
  onInputChange,
  onSubmit,
  onClose,
}: {
  title: string;
  subtitle: string;
  formFields: FormFields;
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  companies: any[];
  employees: Employee[];
  userRole?: string;
  submitting: boolean;
  isEdit: boolean;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}) {
  return (
    <ModalPortal>
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10 rounded-t-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-50">{title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
              </div>
            </div>
            <button type="button" onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={onSubmit} className="p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {userRole === 'SUPER_ADMIN' && (
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สังกัดบริษัท (Company)</label>
                <select
                  name="companyId"
                  required
                  value={formFields.companyId}
                  onChange={onInputChange}
                  className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                >
                  <option value="">เลือกบริษัท</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
            {[
              { label: 'รหัสพนักงาน', name: 'employeeCode', type: 'text', placeholder: 'เช่น EMP-005' },
              { label: 'ชื่อจริง (EN)', name: 'firstName', type: 'text', placeholder: 'Will' },
              { label: 'นามสกุล (EN)', name: 'lastName', type: 'text', placeholder: 'Smith' },
              { label: 'ชื่อเล่น', name: 'nickName', type: 'text', placeholder: 'วิล' },
              { label: 'อีเมลติดต่อ', name: 'email', type: 'email', placeholder: 'will@company.com' },
              { label: 'เบอร์โทรศัพท์', name: 'phone', type: 'text', placeholder: '0812345678' },
              { label: 'เลขบัตร ปชช / Passport', name: 'nationalId', type: 'text', placeholder: '1100XXXXXXXXX' },
            ].map(({ label, name, type, placeholder }) => (
              <div key={name}>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{label}</label>
                <input
                  type={type} name={name} required
                  value={(formFields as any)[name]}
                  onChange={onInputChange}
                  className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  placeholder={placeholder}
                />
              </div>
            ))}

            {/* Branch */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สาขา</label>
              <select name="branchId" required value={formFields.branchId} onChange={(e) => {
                onInputChange(e);
                // Also trigger a clear of departmentId manually since branch changed
                const fakeEvent = { target: { name: 'departmentId', value: '' } } as any;
                onInputChange(fakeEvent);
              }}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
                <option value="">เลือกสาขา</option>
                {branches
                  .filter((b) => !userRole || userRole !== 'SUPER_ADMIN' || !formFields.companyId || b.companyId === formFields.companyId)
                  .map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>

            {/* Department */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">แผนกงาน</label>
              <select name="departmentId" required value={formFields.departmentId} onChange={onInputChange}
                disabled={!formFields.branchId}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 disabled:opacity-50">
                <option value="">เลือกแผนก</option>
                {departments
                  .filter(d => d.branchId === formFields.branchId)
                  .map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>

            {/* Position */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">ตำแหน่งงาน</label>
              <select name="positionId" required value={formFields.positionId} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
                <option value="">เลือกตำแหน่ง</option>
                {positions
                  .filter(p => p.departmentId === formFields.departmentId)
                  .map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            {/* Manager */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">หัวหน้าสายงาน</label>
              <select name="managerId" value={formFields.managerId} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
                <option value="">-- ไม่ระบุ --</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สถานะพนักงาน</label>
              <select name="status" required value={formFields.status} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
                <option value="ACTIVE">ทำงานอยู่ (Active)</option>
                <option value="PROBATION">ทดลองงาน (Probation)</option>
                <option value="SUSPENDED">พักงาน (Suspended)</option>
                <option value="TERMINATED">พ้นสภาพ (Terminated)</option>
              </select>
            </div>

            {/* Gender */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เพศ</label>
              <select name="gender" required value={formFields.gender} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
                <option value="MALE">ชาย (Male)</option>
                <option value="FEMALE">หญิง (Female)</option>
                <option value="OTHER">อื่น ๆ (Other)</option>
              </select>
            </div>

            {/* Birthday */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">วันเกิด</label>
              <input type="date" name="birthday" required value={formFields.birthday} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400" />
            </div>

            {/* Salary */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เงินเดือนพื้นฐาน (฿)</label>
              <input type="number" name="baseSalary" required value={formFields.baseSalary} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="เช่น 35000" />
            </div>

            {/* Hire Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">วันที่เริ่มทำงาน</label>
              <input type="date" name="hireDate" required value={formFields.hireDate} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400" />
            </div>

            {/* Probation Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">วันที่ผ่านโปร (ถ้ามี)</label>
              <input type="date" name="probationDate" value={formFields.probationDate} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400" />
            </div>

            {/* Address */}
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">ที่อยู่ตามทะเบียนบ้าน/ที่อยู่ติดต่อ</label>
              <input type="text" name="address" required value={formFields.address} onChange={onInputChange}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="เลขที่, ถนน, แขวง, เขต, จังหวัด..." />
            </div>

            {/* Footer */}
            <div className="md:col-span-3 flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 mt-1">
              <button type="button" onClick={onClose}
                className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                ยกเลิก
              </button>
              <button type="submit" disabled={submitting}
                className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-colors flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                {submitting ? 'กำลังบันทึก...' : isEdit ? 'บันทึกการแก้ไข' : 'ลงทะเบียนพนักงาน'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

// ──────────────────────────────────────────────
// Main page component
// ──────────────────────────────────────────────
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  const user = useAuthStore((state) => state.user);
  const [companies, setCompanies] = useState<any[]>([]);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);
  const [deleteEmployee, setDeleteEmployee] = useState<Employee | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [employeeDetails, setEmployeeDetails] = useState<(Employee & { documents: Document[] }) | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Form fields (shared for add & edit)
  const [formFields, setFormFields] = useState<FormFields>(emptyForm);

  // Attachment
  const [docFields, setDocFields] = useState({ name: '', fileUrl: '', fileType: 'PDF' });
  const [attaching, setAttaching] = useState(false);

  const toast = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes, posRes, branchRes] = await Promise.all([
        api.get('/employees'),
        api.get('/employees/departments'),
        api.get('/employees/positions'),
        api.get('/branches'),
      ]);
      setEmployees(empRes.data.data || []);
      setDepartments(deptRes.data.data || []);
      setPositions(posRes.data.data || []);
      setBranches(branchRes.data.data || []);

      if (user?.role === 'SUPER_ADMIN') {
        const compRes = await api.get('/companies').catch(() => ({ data: { data: [] } }));
        setCompanies(compRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load employee list data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const loadEmployeeDetails = async (id: string) => {
    setLoadingDetails(true);
    try {
      const res = await api.get(`/employees/${id}`);
      setEmployeeDetails(res.data.data);
    } catch (err) {
      console.error('Failed to load employee details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (selectedEmployee) loadEmployeeDetails(selectedEmployee.id);
    else setEmployeeDetails(null);
  }, [selectedEmployee]);

  // Open edit modal — pre-fill form
  const openEdit = (emp: Employee) => {
    setFormFields({
      employeeCode: emp.employeeCode || '',
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      nickName: emp.nickName || '',
      email: emp.email || '',
      phone: emp.phone || '',
      gender: emp.gender || 'MALE',
      birthday: emp.birthday ? new Date(emp.birthday).toISOString().split('T')[0] : '',
      nationalId: emp.nationalId || '',
      address: emp.address || '',
      branchId: emp.department?.branchId || '',
      departmentId: emp.departmentId || '',
      positionId: emp.positionId || '',
      managerId: emp.managerId || '',
      hireDate: emp.hireDate ? new Date(emp.hireDate).toISOString().split('T')[0] : '',
      probationDate: emp.probationDate ? new Date(emp.probationDate).toISOString().split('T')[0] : '',
      status: emp.status || 'PROBATION',
      baseSalary: emp.baseSalary?.toString() || '',
      companyId: (emp as any).companyId || '',
    });
    setEditEmployee(emp);
  };

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormFields((prev) => ({ ...prev, [name]: value }));
  }, []);

  const closeFormModal = useCallback(() => {
    setShowAddModal(false);
    setEditEmployee(null);
    setFormFields(emptyForm);
  }, []);

  // Add
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...formFields };
      await api.post('/employees', {
        ...payload,
        baseSalary: Number(formFields.baseSalary),
        birthday: new Date(formFields.birthday),
        hireDate: new Date(formFields.hireDate),
        probationDate: formFields.probationDate ? new Date(formFields.probationDate) : undefined,
        companyId: formFields.companyId || undefined,
        branchId: formFields.branchId || undefined,
        managerId: formFields.managerId || undefined,
        nickName: formFields.nickName || undefined,
      });
      const savedName = `${formFields.firstName} ${formFields.lastName}`;
      setShowAddModal(false);
      setFormFields(emptyForm);
      loadData();
      toast.success('เพิ่มพนักงานสำเร็จ', `ลงทะเบียน ${savedName} เข้าระบบเรียบร้อยแล้ว`);
    } catch (err) {
      console.error('Failed to create employee profile:', err);
      toast.error('เพิ่มพนักงานไม่สำเร็จ', 'เกิดข้อผิดพลาด กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  // Edit
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmployee) return;
    setSubmitting(true);
    try {
      const payload = { ...formFields };
      await api.put(`/employees/${editEmployee.id}`, {
        ...payload,
        baseSalary: Number(formFields.baseSalary),
        birthday: formFields.birthday ? new Date(formFields.birthday) : undefined,
        hireDate: formFields.hireDate ? new Date(formFields.hireDate) : undefined,
        probationDate: formFields.probationDate ? new Date(formFields.probationDate) : undefined,
        companyId: formFields.companyId || undefined,
        branchId: formFields.branchId || undefined,
        managerId: formFields.managerId || undefined,
        nickName: formFields.nickName || undefined,
      });
      const savedName = `${formFields.firstName} ${formFields.lastName}`;
      setEditEmployee(null);
      setFormFields(emptyForm);
      loadData();
      toast.success('แก้ไขข้อมูลสำเร็จ', `อัปเดตข้อมูลของ ${savedName} เรียบร้อยแล้ว`);
    } catch (err) {
      console.error('Failed to update employee:', err);
      toast.error('แก้ไขข้อมูลไม่สำเร็จ', 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete
  const handleDelete = async () => {
    if (!deleteEmployee) return;
    const name = `${deleteEmployee.firstName} ${deleteEmployee.lastName}`;
    setDeleting(true);
    try {
      await api.delete(`/employees/${deleteEmployee.id}`);
      setDeleteEmployee(null);
      loadData();
      toast.success('ลบพนักงานสำเร็จ', `ลบข้อมูลของ ${name} ออกจากระบบเรียบร้อยแล้ว`);
    } catch (err) {
      console.error('Failed to delete employee:', err);
      toast.error('ลบพนักงานไม่สำเร็จ', 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddAttachment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    setAttaching(true);
    try {
      const finalUrl = docFields.fileUrl || `https://storage.googleapis.com/mock-attachments/${Math.random().toString(36).substring(7)}.${docFields.fileType.toLowerCase()}`;
      await api.post(`/employees/${selectedEmployee.id}/documents`, {
        name: docFields.name,
        fileUrl: finalUrl,
        fileType: docFields.fileType,
      });
      const savedName = docFields.name;
      setDocFields({ name: '', fileUrl: '', fileType: 'PDF' });
      loadEmployeeDetails(selectedEmployee.id);
      toast.success('แนบเอกสารสำเร็จ', `อัปโหลด "${savedName}" เรียบร้อยแล้ว`);
    } catch (err) {
      console.error('Failed to upload document:', err);
      toast.error('แนบเอกสารไม่สำเร็จ', 'เกิดข้อผิดพลาดในการอัปโหลด กรุณาลองอีกครั้ง');
    } finally {
      setAttaching(false);
    }
  };

  // Filters
  const [filterBranch, setFilterBranch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterPos, setFilterPos] = useState('');

  // Get Branch Name from ID
  const getBranchName = useCallback((branchId?: string) => {
    if (!branchId) return '';
    const b = branches.find(x => x.id === branchId);
    return b ? b.name : '';
  }, [branches]);

  // Client-side filtering
  const filteredEmployees = React.useMemo(() => {
    let result = employees;
    if (filterBranch) result = result.filter((e) => e.department?.branchId === filterBranch);
    if (filterDept) result = result.filter((e) => e.departmentId === filterDept);
    if (filterPos) result = result.filter((e) => e.positionId === filterPos);
    return result;
  }, [employees, filterBranch, filterDept, filterPos]);

  // Filter departments based on selected branch
  const filteredDepts = React.useMemo(() => {
    if (!filterBranch) return departments;
    return departments.filter((d) => d.branchId === filterBranch);
  }, [departments, filterBranch]);

  // Reset department filter if branch changes and department doesn't belong to it
  useEffect(() => {
    if (filterBranch) {
      const allowedDeptIds = departments
        .filter((d) => d.branchId === filterBranch)
        .map((d) => d.id);
      if (filterDept && !allowedDeptIds.includes(filterDept)) {
        setFilterDept('');
      }
    }
  }, [filterBranch, departments, filterDept]);

  // Export to Excel (CSV)
  const handleExportExcel = () => {
    if (filteredEmployees.length === 0) {
      toast.warning('ไม่มีข้อมูลให้ส่งออก', 'กรุณาตรวจสอบตัวกรองข้อมูล');
      return;
    }

    const headers = ['รหัสพนักงาน', 'ชื่อ', 'นามสกุล', 'อีเมล', 'เบอร์โทร', 'สาขา', 'แผนก', 'ตำแหน่ง', 'สถานะ', 'เงินเดือน', 'วันเริ่มงาน'];
    const rows = filteredEmployees.map((e) => [
      e.employeeCode,
      e.firstName,
      e.lastName,
      e.email,
      e.phone,
      getBranchName(e.department?.branchId),
      e.department?.name || '',
      e.position?.name || '',
      e.status === 'ACTIVE' ? 'ทำงานอยู่' : 'ทดลองงาน',
      e.baseSalary,
      e.hireDate ? new Date(e.hireDate).toLocaleDateString('th-TH') : '',
    ]);

    const BOM = '\uFEFF';
    const csvContent = BOM + [headers, ...rows].map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `employees_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    toast.success('ส่งออกข้อมูลสำเร็จ', `ส่งออกข้อมูลพนักงาน ${filteredEmployees.length} คน เรียบร้อยแล้ว`);
  };

  const columns = [
    { header: 'รหัสพนักงาน', accessor: 'employeeCode' as const },
    { header: 'ชื่อ-นามสกุล', accessor: (row: Employee) => `${row.firstName} ${row.lastName}` },
    { header: 'อีเมล', accessor: 'email' as const },
    { header: 'สาขา', accessor: (row: Employee) => getBranchName(row.department?.branchId) || 'ไม่ได้ระบุ' },
    { header: 'แผนก', accessor: (row: Employee) => row.department?.name || 'ไม่ได้ระบุ' },
    { header: 'ตำแหน่ง', accessor: (row: Employee) => row.position?.name || 'พนักงาน' },
    {
      header: 'สถานะ',
      accessor: (row: Employee) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${
          row.status === 'ACTIVE'
            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400'
            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400'
        }`}>
          {row.status === 'ACTIVE' ? 'ทำงานอยู่' : 'ทดลองงาน'}
        </span>
      ),
    },
    {
      header: 'จัดการ',
      accessor: (row: Employee) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => setSelectedEmployee(row)}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/20 dark:text-blue-400 rounded-lg hover:bg-blue-100/70 transition-colors"
            title="แนบเอกสาร">
            <Paperclip className="h-3.5 w-3.5" /> เอกสาร
          </button>
          <button onClick={() => openEdit(row)}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 rounded-lg hover:bg-amber-100/70 transition-colors"
            title="แก้ไขข้อมูล">
            <Pencil className="h-3.5 w-3.5" /> แก้ไข
          </button>
          <button onClick={() => setDeleteEmployee(row)}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/20 dark:text-red-400 rounded-lg hover:bg-red-100/70 transition-colors"
            title="ลบพนักงาน">
            <Trash2 className="h-3.5 w-3.5" /> ลบ
          </button>
        </div>
      ),
    },
  ];

  // Filter UI elements passed to DataGrid
  const filterUI = (
    <>
      <select
        value={filterBranch}
        onChange={(e) => setFilterBranch(e.target.value)}
        className="text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        <option value="">ทุกสาขา</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id}>{b.name}</option>
        ))}
      </select>
      <select
        value={filterDept}
        onChange={(e) => setFilterDept(e.target.value)}
        className="text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        <option value="">ทุกแผนก</option>
        {filteredDepts.map((d) => (
          <option key={d.id} value={d.id}>{d.name}</option>
        ))}
      </select>
      <select
        value={filterPos}
        onChange={(e) => setFilterPos(e.target.value)}
        className="text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        <option value="">ทุกตำแหน่ง</option>
        {positions.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    </>
  );

  const exportButton = (
    <button
      onClick={handleExportExcel}
      className="flex items-center gap-1.5 py-2 px-3.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-950/40 transition-colors"
    >
      <FileText className="h-3.5 w-3.5" />
      ส่งออก Excel
    </button>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">ข้อมูลพนักงาน</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            ฐานข้อมูลประวัติทะเบียนพนักงาน สังกัดแผนก สัญญาจ้างงาน และจัดการเอกสารพนักงาน
          </p>
        </div>
        <button
          onClick={() => { setFormFields(emptyForm); setShowAddModal(true); }}
          className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
        >
          <UserPlus className="h-4.5 w-4.5" />
          เพิ่มพนักงานเข้าระบบ
        </button>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <EmployeeFormModal
          title="ลงทะเบียนพนักงานใหม่"
          subtitle="กรอกข้อมูลพนักงานให้ครบถ้วน"
          formFields={formFields}
          branches={branches}
          departments={departments}
          positions={positions}
          companies={companies}
          employees={employees}
          userRole={user?.role}
          submitting={submitting}
          isEdit={false}
          onInputChange={handleInputChange}
          onSubmit={handleAdd}
          onClose={closeFormModal}
        />
      )}

      {/* Edit Modal */}
      {editEmployee && (
        <EmployeeFormModal
          title={`แก้ไขข้อมูล: ${editEmployee.firstName} ${editEmployee.lastName}`}
          subtitle={`รหัสพนักงาน: ${editEmployee.employeeCode}`}
          formFields={formFields}
          branches={branches}
          departments={departments}
          positions={positions}
          companies={companies}
          employees={employees}
          userRole={user?.role}
          submitting={submitting}
          isEdit={true}
          onInputChange={handleInputChange}
          onSubmit={handleEdit}
          onClose={closeFormModal}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteEmployee && (
        <ModalPortal>
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-50">ยืนยันการลบพนักงาน</h3>
                <p className="text-xs text-slate-400 mt-0.5">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl p-3 mb-5">
              คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลของ{' '}
              <span className="font-bold text-red-600">{deleteEmployee.firstName} {deleteEmployee.lastName}</span>
              {' '}({deleteEmployee.employeeCode}) ออกจากระบบ? ข้อมูลทั้งหมดรวมถึงเอกสารแนบและประวัติจะถูกลบถาวร
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteEmployee(null)}
                className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                ยกเลิก
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 shadow-md shadow-red-500/20 transition-colors flex items-center gap-2">
                <Trash2 className="h-4 w-4" />
                {deleting ? 'กำลังลบ...' : 'ยืนยันลบ'}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Document Modal */}
      {selectedEmployee && (
        <ModalPortal>
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-50">
                  ประวัติและการแนบเอกสาร: {selectedEmployee.firstName} {selectedEmployee.lastName}
                </h3>
                <p className="text-xs text-slate-400 mt-1">รหัสพนักงาน: {selectedEmployee.employeeCode}</p>
              </div>
              <button onClick={() => setSelectedEmployee(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingDetails ? (
              <div className="h-48 bg-slate-100 dark:bg-slate-850 rounded-xl animate-pulse flex items-center justify-center">
                <span className="text-slate-400 text-sm">กำลังโหลดข้อมูลและแฟ้มเอกสาร...</span>
              </div>
            ) : employeeDetails ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Info Panel */}
                <div className="space-y-4 border-r border-slate-100 dark:border-slate-800 pr-0 md:pr-6">
                  <h4 className="font-bold text-slate-700 dark:text-slate-350 text-sm flex items-center gap-1.5">
                    <UserPlus className="h-4 w-4 text-blue-500" /> ประวัติพนักงานโดยย่อ
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 block uppercase font-bold tracking-wider">วันเริ่มงาน</span>
                      <p className="font-semibold mt-0.5">{new Date(employeeDetails.hireDate).toLocaleDateString('th-TH')}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 block uppercase font-bold tracking-wider">ฐานเงินเดือน</span>
                      <p className="font-semibold mt-0.5">฿{employeeDetails.baseSalary.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 block uppercase font-bold tracking-wider">เบอร์โทรศัพท์</span>
                      <p className="font-semibold mt-0.5">{employeeDetails.phone}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 block uppercase font-bold tracking-wider">เลขประชาชน</span>
                      <p className="font-semibold mt-0.5">{employeeDetails.nationalId}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-400 block uppercase font-bold tracking-wider">ที่อยู่จดทะเบียน</span>
                      <p className="font-semibold mt-0.5 leading-relaxed">{employeeDetails.address}</p>
                    </div>
                  </div>
                </div>

                {/* Documents Panel */}
                <div className="space-y-6">
                  <h4 className="font-bold text-slate-700 dark:text-slate-350 text-sm flex items-center gap-1.5">
                    <Paperclip className="h-4 w-4 text-blue-500" /> เอกสารแนบและรูปถ่ายพนักงาน
                  </h4>
                  <form onSubmit={handleAddAttachment} className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
                    <h5 className="text-xs font-bold text-slate-550 uppercase tracking-wider">แนบไฟล์เพิ่ม</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">ชื่อเอกสาร / รายละเอียด</label>
                        <input type="text" required value={docFields.name}
                          onChange={(e) => setDocFields({ ...docFields, name: e.target.value })}
                          className="w-full py-1.5 px-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                          placeholder="รูปถ่ายหน้าตรง, สำเนาบัตรประชาชน..." />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">ประเภทเอกสาร</label>
                        <select value={docFields.fileType}
                          onChange={(e) => setDocFields({ ...docFields, fileType: e.target.value })}
                          className="w-full py-1.5 px-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                          <option value="IMAGE">รูปถ่าย (Image)</option>
                          <option value="PDF">ไฟล์ PDF</option>
                          <option value="DOC">เวิร์ดไฟล์ (Word)</option>
                        </select>
                      </div>
                      <div className="flex items-end">
                        <button type="submit" disabled={attaching || !docFields.name}
                          className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 flex items-center justify-center gap-1 shadow-sm">
                          <Upload className="h-3.5 w-3.5" />
                          {attaching ? 'กำลังแนบ...' : 'อัปโหลด'}
                        </button>
                      </div>
                    </div>
                  </form>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {employeeDetails.documents.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">ไม่มีเอกสารแนบในระบบ</p>
                    ) : (
                      employeeDetails.documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
                          <div className="flex items-center gap-2">
                            {doc.fileType === 'IMAGE' ? <ImageIcon className="h-4 w-4 text-emerald-500" /> : <FileText className="h-4 w-4 text-blue-500" />}
                            <div>
                              <p className="text-xs font-semibold text-slate-850 truncate max-w-xs">{doc.name}</p>
                              <span className="text-[9px] text-slate-400">{new Date(doc.uploadedAt).toLocaleDateString('th-TH')} ({doc.fileType})</span>
                            </div>
                          </div>
                          <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer"
                            className="p-1 rounded-lg text-blue-500 hover:bg-blue-100/50" title="เปิดดูไฟล์">
                            <Eye className="h-4 w-4" />
                          </a>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-red-500">เกิดข้อผิดพลาดในการโหลดข้อมูล</p>
            )}
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Table */}
      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid
          columns={columns}
          data={filteredEmployees}
          searchPlaceholder="ค้นหาพนักงานด้วยชื่อ รหัส หรืออีเมล..."
          searchFields={['employeeCode', 'firstName', 'lastName', 'email', 'phone'] as (keyof Employee)[]}
          filters={filterUI}
          actions={exportButton}
        />
      )}
    </div>
  );
}
