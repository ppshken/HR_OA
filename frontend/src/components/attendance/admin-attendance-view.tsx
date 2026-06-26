'use client';

import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { 
  Users, UserCheck, UserX, Clock, Download, 
  FileEdit, Printer, BarChart3, List, Building2, Layers3, Filter
} from 'lucide-react';
import DataGrid from '../shared/data-grid';
import { FormModal } from '../shared/modal-portal';
import api from '../../lib/api';
import { globalToast } from '../shared/toast';

interface Branch { id: string; name: string; }
interface Department { id: string; name: string; }

interface EmployeeLog {
  id: string;
  employeeId: string;
  checkIn: string;
  checkOut?: string | null;
  workMode: string;
  lateMinutes: number;
  overtimeMinutes?: number;
  status: string;
  employee?: {
    id?: string;
    employeeCode?: string;
    firstName?: string;
    lastName?: string;
    department?: { id?: string; name?: string };
    branch?: { id?: string; name?: string };
  };
}

interface Props {
  logs: EmployeeLog[];
  refreshData: () => void;
  branches?: Branch[];
  departments?: Department[];
}

export default function AdminAttendanceView({ logs, refreshData, branches = [], departments = [] }: Props) {
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'TABLE'>('DASHBOARD');
  
  // Edit Log State
  const [editingLog, setEditingLog] = useState<EmployeeLog | null>(null);
  const [editFields, setEditFields] = useState({
    checkInTime: '',
    checkOutTime: '',
    status: '',
    lateMinutes: 0,
  });

  const [filterPeriod, setFilterPeriod] = useState<'TODAY' | 'MONTH' | 'YEAR' | 'ALL'>('TODAY');
  const [filterBranch, setFilterBranch] = useState<string>('');
  const [filterDept, setFilterDept] = useState<string>('');

  // Filter logs
  const filteredLogs = useMemo(() => {
    const today = new Date();
    return logs.filter(log => {
      // Period filter
      const logDate = new Date(log.checkIn);
      if (filterPeriod === 'TODAY' && logDate.toDateString() !== today.toDateString()) return false;
      if (filterPeriod === 'MONTH' && (logDate.getMonth() !== today.getMonth() || logDate.getFullYear() !== today.getFullYear())) return false;
      if (filterPeriod === 'YEAR' && logDate.getFullYear() !== today.getFullYear()) return false;

      // Branch filter
      if (filterBranch && log.employee?.branch?.id !== filterBranch) return false;

      // Department filter
      if (filterDept && log.employee?.department?.id !== filterDept) return false;

      return true;
    });
  }, [logs, filterPeriod, filterBranch, filterDept]);

  // Statistics
  const stats = useMemo(() => ({
    total: filteredLogs.length,
    present: filteredLogs.filter(l => l.status === 'ON_TIME' || l.status === 'PRESENT').length,
    late: filteredLogs.filter(l => l.status === 'LATE').length,
    absent: filteredLogs.filter(l => l.status === 'ABSENT').length,
    checkedOut: filteredLogs.filter(l => l.checkOut).length,
    notCheckedOut: filteredLogs.filter(l => !l.checkOut && l.status !== 'ABSENT').length,
    avgLate: filteredLogs.filter(l => l.lateMinutes > 0).length > 0
      ? Math.round(filteredLogs.filter(l => l.lateMinutes > 0).reduce((acc, l) => acc + l.lateMinutes, 0) / filteredLogs.filter(l => l.lateMinutes > 0).length)
      : 0,
    totalOvertime: filteredLogs.reduce((acc, l) => acc + (l.overtimeMinutes || 0), 0),
  }), [filteredLogs]);

  // Branch breakdown for dashboard
  const branchBreakdown = useMemo(() => {
    if (!branches.length) return [];
    const map: Record<string, { name: string; present: number; late: number; absent: number; total: number }> = {};
    filteredLogs.forEach(log => {
      const bid = log.employee?.branch?.id || 'unknown';
      const bname = log.employee?.branch?.name || 'ไม่ระบุสาขา';
      if (!map[bid]) map[bid] = { name: bname, present: 0, late: 0, absent: 0, total: 0 };
      map[bid].total++;
      if (log.status === 'PRESENT' || log.status === 'ON_TIME') map[bid].present++;
      else if (log.status === 'LATE') map[bid].late++;
      else map[bid].absent++;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [filteredLogs, branches]);

  // Department breakdown for dashboard
  const deptBreakdown = useMemo(() => {
    const map: Record<string, { name: string; present: number; late: number; absent: number; total: number }> = {};
    filteredLogs.forEach(log => {
      const did = log.employee?.department?.id || 'unknown';
      const dname = log.employee?.department?.name || 'ไม่ระบุแผนก';
      if (!map[did]) map[did] = { name: dname, present: 0, late: 0, absent: 0, total: 0 };
      map[did].total++;
      if (log.status === 'PRESENT' || log.status === 'ON_TIME') map[did].present++;
      else if (log.status === 'LATE') map[did].late++;
      else map[did].absent++;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [filteredLogs]);

  // Handle Export Excel
  const handleExportExcel = () => {
    const exportData = filteredLogs.map(log => ({
      'รหัสพนักงาน': log.employee?.employeeCode || '',
      'ชื่อ-นามสกุล': `${log.employee?.firstName || ''} ${log.employee?.lastName || ''}`.trim(),
      'สาขา': log.employee?.branch?.name || '-',
      'แผนก': log.employee?.department?.name || '-',
      'วันที่': new Date(log.checkIn).toLocaleDateString('th-TH'),
      'เวลาเข้างาน': new Date(log.checkIn).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      'เวลาออกงาน': log.checkOut ? new Date(log.checkOut).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '-',
      'มาสาย (นาที)': log.lateMinutes,
      'OT (นาที)': log.overtimeMinutes || 0,
      'สถานะ': log.status === 'ON_TIME' || log.status === 'PRESENT' ? 'ตรงเวลา' : log.status === 'LATE' ? 'มาสาย' : log.status === 'ABSENT' ? 'ขาดงาน' : log.status,
      'รูปแบบ': log.workMode,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');
    XLSX.writeFile(workbook, `Attendance_Report_${filterPeriod}.xlsx`);
    globalToast.success('ดาวน์โหลดแล้ว', `ส่งออก ${exportData.length} รายการเรียบร้อยแล้ว`);
  };

  const handlePrintPDF = () => window.print();

  const openEditModal = (log: EmployeeLog) => {
    setEditingLog(log);
    const inTime = new Date(log.checkIn).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    const outTime = log.checkOut ? new Date(log.checkOut).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : '';
    setEditFields({ checkInTime: inTime, checkOutTime: outTime, status: log.status, lateMinutes: log.lateMinutes });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLog) return;
    try {
      const baseDate = new Date(editingLog.checkIn);
      const year = baseDate.getFullYear(), month = baseDate.getMonth(), date = baseDate.getDate();
      let checkInDate: Date | undefined, checkOutDate: Date | undefined;
      if (editFields.checkInTime) {
        const [h, m] = editFields.checkInTime.split(':').map(Number);
        checkInDate = new Date(year, month, date, h, m, 0);
      }
      if (editFields.checkOutTime) {
        const [h, m] = editFields.checkOutTime.split(':').map(Number);
        checkOutDate = new Date(year, month, date, h, m, 0);
      }
      await api.put(`/attendance/logs/${editingLog.id}`, {
        checkIn: checkInDate?.toISOString(),
        checkOut: checkOutDate?.toISOString(),
        status: editFields.status,
        lateMinutes: Number(editFields.lateMinutes),
      });
      globalToast.success('บันทึกแล้ว', 'แก้ไขเวลาทำงานเรียบร้อยแล้ว');
      setEditingLog(null);
      refreshData();
    } catch (err: any) {
      globalToast.error('เกิดข้อผิดพลาด', err.response?.data?.message || 'เกิดข้อผิดพลาดในการแก้ไขเวลา');
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      'ON_TIME': { label: 'ปกติ', cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' },
      'PRESENT': { label: 'ปกติ', cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' },
      'LATE':    { label: 'สาย',  cls: 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400' },
      'ABSENT':  { label: 'ขาด',  cls: 'bg-rose-50 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400' },
    };
    const s = map[status] || { label: status, cls: 'bg-slate-100 text-slate-500' };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.cls}`}>{s.label}</span>;
  };

  const columns = [
    { header: 'รหัส', accessor: (row: EmployeeLog) => <span className="font-mono text-xs">{row.employee?.employeeCode || '-'}</span> },
    {
      header: 'ชื่อพนักงาน',
      accessor: (row: EmployeeLog) => (
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-[10px] flex-shrink-0">
            {row.employee?.firstName?.charAt(0) || ''}{row.employee?.lastName?.charAt(0) || ''}
          </div>
          <span className="font-semibold text-sm">{row.employee?.firstName} {row.employee?.lastName}</span>
        </div>
      ),
    },
    {
      header: 'สาขา',
      accessor: (row: EmployeeLog) => (
        <span className="text-xs px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg font-medium">
          {row.employee?.branch?.name || '-'}
        </span>
      ),
    },
    {
      header: 'แผนก',
      accessor: (row: EmployeeLog) => (
        <span className="text-xs px-2 py-0.5 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg font-medium">
          {row.employee?.department?.name || '-'}
        </span>
      ),
    },
    { header: 'วันที่', accessor: (row: EmployeeLog) => new Date(row.checkIn).toLocaleDateString('th-TH') },
    {
      header: 'เข้างาน',
      accessor: (row: EmployeeLog) => (
        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold text-sm">
          {new Date(row.checkIn).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    },
    {
      header: 'ออกงาน',
      accessor: (row: EmployeeLog) => row.checkOut ? (
        <span className="font-mono text-slate-600 dark:text-slate-400 font-semibold text-sm">
          {new Date(row.checkOut).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
        </span>
      ) : <span className="text-xs text-amber-500 font-semibold">ยังไม่ออก</span>,
    },
    {
      header: 'สาย (นาที)',
      accessor: (row: EmployeeLog) => row.lateMinutes > 0
        ? <span className="text-amber-600 font-semibold text-sm">{row.lateMinutes} นาที</span>
        : <span className="text-slate-400 text-xs">-</span>,
    },
    { header: 'สถานะ', accessor: (row: EmployeeLog) => statusBadge(row.status) },
    {
      header: 'แก้ไข',
      accessor: (row: EmployeeLog) => (
        <button
          onClick={() => openEditModal(row)}
          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
          title="แก้ไขเวลา"
        >
          <FileEdit className="h-4 w-4" />
        </button>
      ),
    },
  ];

  const selectCls = "px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30";

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 print:hidden">
        {/* Top row: Tabs + Export */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveTab('DASHBOARD')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'DASHBOARD' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              <BarChart3 className="h-4 w-4" />
              แสดงข้อมูลภาพรวม
            </button>
            <button
              onClick={() => setActiveTab('TABLE')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'TABLE' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              <List className="h-4 w-4" />
              ตาราง ({filteredLogs.length})
            </button>
          </div>

          {activeTab === 'TABLE' && (
            <div className="flex gap-2">
              <button onClick={handleExportExcel} className="flex items-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors">
                <Download className="h-4 w-4" /> Excel
              </button>
              <button onClick={handlePrintPDF} className="flex items-center gap-2 px-3 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors">
                <Printer className="h-4 w-4" /> PDF
              </button>
            </div>
          )}
        </div>

        {/* Filter row */}
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 flex-shrink-0" />
          <select value={filterPeriod} onChange={e => setFilterPeriod(e.target.value as any)} className={selectCls}>
            <option value="TODAY">วันนี้</option>
            <option value="MONTH">เดือนนี้</option>
            <option value="YEAR">ปีนี้</option>
            <option value="ALL">ทั้งหมด</option>
          </select>

          {branches.length > 0 && (
            <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)} className={selectCls}>
              <option value="">ทุกสาขา</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}

          {departments.length > 0 && (
            <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className={selectCls}>
              <option value="">ทุกแผนก</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          )}

          {(filterBranch || filterDept) && (
            <button
              onClick={() => { setFilterBranch(''); setFilterDept(''); }}
              className="text-xs text-blue-500 hover:text-blue-400 font-semibold px-2 py-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
            >
              ล้างตัวกรอง
            </button>
          )}
        </div>
      </div>

      {/* DASHBOARD TAB */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'รายการทั้งหมด', value: stats.total, icon: <Users className="h-5 w-5" />, color: 'blue' },
              { label: 'เข้างานปกติ', value: stats.present, icon: <UserCheck className="h-5 w-5" />, color: 'emerald' },
              { label: 'เข้างานสาย', value: stats.late, icon: <Clock className="h-5 w-5" />, color: 'amber' },
              { label: 'ขาดงาน', value: stats.absent, icon: <UserX className="h-5 w-5" />, color: 'rose' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <p className={`text-xs font-bold text-${color}-500 uppercase tracking-wider`}>{label}</p>
                    <h3 className="text-2xl font-black text-slate-800 dark:text-slate-50 mt-1">{value}</h3>
                    {stats.total > 0 && (
                      <p className="text-[10px] text-slate-400 mt-1">{Math.round((value / stats.total) * 100)}% ของทั้งหมด</p>
                    )}
                  </div>
                  <div className={`p-2 bg-${color}-50 dark:bg-${color}-900/20 text-${color}-500 rounded-xl`}>{icon}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Additional Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">เช็คเอาท์แล้ว</p>
              <h3 className="text-xl font-black text-slate-800 dark:text-slate-50 mt-1">{stats.checkedOut} <span className="text-sm font-normal text-slate-400">คน</span></h3>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-bold text-amber-500 uppercase tracking-wider">ยังไม่ออก</p>
              <h3 className="text-xl font-black text-slate-800 dark:text-slate-50 mt-1">{stats.notCheckedOut} <span className="text-sm font-normal text-slate-400">คน</span></h3>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-bold text-purple-500 uppercase tracking-wider">OT เฉลี่ย</p>
              <h3 className="text-xl font-black text-slate-800 dark:text-slate-50 mt-1">{stats.totalOvertime} <span className="text-sm font-normal text-slate-400">นาที</span></h3>
            </div>
          </div>

          {/* Overall bar chart */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-6">สัดส่วนการมาทำงาน</h3>
            <div className="space-y-4">
              {[
                { label: `เข้างานปกติ (${stats.present})`, value: stats.present, color: 'bg-emerald-500', textColor: 'text-emerald-500' },
                { label: `เข้างานสาย (${stats.late})`, value: stats.late, color: 'bg-amber-500', textColor: 'text-amber-500' },
                { label: `ขาดงาน (${stats.absent})`, value: stats.absent, color: 'bg-rose-500', textColor: 'text-rose-500' },
              ].map(({ label, value, color, textColor }) => (
                <div key={label}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className={textColor}>{label}</span>
                    <span>{stats.total > 0 ? Math.round((value / stats.total) * 100) : 0}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3">
                    <div className={`${color} h-3 rounded-full transition-all duration-500`} style={{ width: (stats.total > 0 ? (value / stats.total) * 100 : 0) + '%' }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Branch Breakdown */}
          {branchBreakdown.length > 0 && (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <Building2 className="h-5 w-5 text-blue-500" />
                <h3 className="font-bold text-slate-800 dark:text-slate-100">รายงานตามสาขา</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <th className="text-left py-2 px-3 text-xs font-bold text-slate-400 uppercase">สาขา</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-slate-400 uppercase">ทั้งหมด</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-emerald-500 uppercase">ปกติ</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-amber-500 uppercase">สาย</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-rose-500 uppercase">ขาด</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-slate-400 uppercase">สัดส่วน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {branchBreakdown.map(b => (
                      <tr key={b.name} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">{b.name}</td>
                        <td className="py-3 px-3 text-center font-bold">{b.total}</td>
                        <td className="py-3 px-3 text-center text-emerald-600 font-semibold">{b.present}</td>
                        <td className="py-3 px-3 text-center text-amber-600 font-semibold">{b.late}</td>
                        <td className="py-3 px-3 text-center text-rose-600 font-semibold">{b.absent}</td>
                        <td className="py-3 px-3">
                          <div className="flex gap-1 h-3">
                            {b.total > 0 && (
                              <>
                                <div className="bg-emerald-500 rounded-l-full" style={{ width: (b.present / b.total * 100) + '%' }}></div>
                                <div className="bg-amber-500" style={{ width: (b.late / b.total * 100) + '%' }}></div>
                                <div className="bg-rose-500 rounded-r-full" style={{ width: (b.absent / b.total * 100) + '%' }}></div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Department Breakdown */}
          {deptBreakdown.length > 0 && (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <Layers3 className="h-5 w-5 text-purple-500" />
                <h3 className="font-bold text-slate-800 dark:text-slate-100">รายงานตามแผนก</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <th className="text-left py-2 px-3 text-xs font-bold text-slate-400 uppercase">แผนก</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-slate-400 uppercase">ทั้งหมด</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-emerald-500 uppercase">ปกติ</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-amber-500 uppercase">สาย</th>
                      <th className="text-center py-2 px-3 text-xs font-bold text-rose-500 uppercase">ขาด</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-slate-400 uppercase">สัดส่วน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deptBreakdown.map(d => (
                      <tr key={d.name} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">{d.name}</td>
                        <td className="py-3 px-3 text-center font-bold">{d.total}</td>
                        <td className="py-3 px-3 text-center text-emerald-600 font-semibold">{d.present}</td>
                        <td className="py-3 px-3 text-center text-amber-600 font-semibold">{d.late}</td>
                        <td className="py-3 px-3 text-center text-rose-600 font-semibold">{d.absent}</td>
                        <td className="py-3 px-3">
                          <div className="flex gap-1 h-3">
                            {d.total > 0 && (
                              <>
                                <div className="bg-emerald-500 rounded-l-full" style={{ width: (d.present / d.total * 100) + '%' }}></div>
                                <div className="bg-amber-500" style={{ width: (d.late / d.total * 100) + '%' }}></div>
                                <div className="bg-rose-500 rounded-r-full" style={{ width: (d.absent / d.total * 100) + '%' }}></div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TABLE TAB */}
      {activeTab === 'TABLE' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:shadow-none print:border-none print:m-0">
          <div className="p-1">
            <DataGrid columns={columns} data={filteredLogs} searchPlaceholder="ค้นหาชื่อ รหัส สาขา หรือแผนก..." />
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <FormModal
        isOpen={!!editingLog}
        onClose={() => setEditingLog(null)}
        title="แก้ไขเวลาเข้า-ออกงาน (Admin)"
        subtitle={`แก้ไขข้อมูลของ ${editingLog?.employee?.firstName} ${editingLog?.employee?.lastName}`}
        icon={<FileEdit className="h-5 w-5 text-amber-500" />}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เวลาเข้างาน</label>
              <input type="time" value={editFields.checkInTime} onChange={e => setEditFields({ ...editFields, checkInTime: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เวลาออกงาน</label>
              <input type="time" value={editFields.checkOutTime} onChange={e => setEditFields({ ...editFields, checkOutTime: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สถานะ</label>
              <select value={editFields.status} onChange={e => setEditFields({ ...editFields, status: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500">
                <option value="PRESENT">เข้างานปกติ (PRESENT)</option>
                <option value="LATE">มาสาย (LATE)</option>
                <option value="ABSENT">ขาดงาน (ABSENT)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">สาย (นาที)</label>
              <input type="number" min="0" value={editFields.lateMinutes} onChange={e => setEditFields({ ...editFields, lateMinutes: Number(e.target.value) })}
                className="w-full text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500" />
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
            <button type="button" onClick={() => setEditingLog(null)}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50">
              ยกเลิก
            </button>
            <button type="submit"
              className="py-2 px-6 rounded-xl text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 shadow-md">
              บันทึกการแก้ไข
            </button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}
