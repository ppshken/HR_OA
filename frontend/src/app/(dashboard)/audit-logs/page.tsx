'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { Shield, ShieldAlert, Clock, UserCheck } from 'lucide-react';
import api from '../../../lib/api';

interface AuditLog {
  id: string;
  action: string;
  resource: string;
  resourceId: string | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
  user: {
    email: string;
    role: string;
  } | null;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/audit-logs');
      setLogs(res.data.data || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'ผู้ดูแลระบบสูงสุด';
      case 'HR_ADMIN': return 'ผู้ดูแลระบบ HR';
      case 'MANAGER': return 'ผู้จัดการ';
      case 'EMPLOYEE': return 'พนักงาน';
      default: return role;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'LOGIN': return 'เข้าสู่ระบบ';
      case 'CREATE': return 'สร้างข้อมูล';
      case 'UPDATE': return 'แก้ไขข้อมูล';
      case 'DELETE': return 'ลบข้อมูล';
      default: return action;
    }
  };

  const columns = [
    {
      header: 'วัน-เวลา',
      accessor: (row: AuditLog) => (
        <div className="flex items-center gap-2 text-xs">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span>{new Date(row.createdAt).toLocaleString('th-TH')}</span>
        </div>
      ),
    },
    {
      header: 'ผู้ดำเนินการ',
      accessor: (row: AuditLog) => (
        <div className="text-sm font-semibold">
          {row.user?.email || 'ระบบส่วนกลาง'}
          <p className="text-xs font-normal text-slate-400">{row.user ? getRoleLabel(row.user.role) : 'ระบบประมวลผล'}</p>
        </div>
      ),
    },
    {
      header: 'การดำเนินการ',
      accessor: (row: AuditLog) => {
        const actionColors = {
          LOGIN: 'text-blue-500 bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/50',
          CREATE: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/50',
          UPDATE: 'text-purple-500 bg-purple-50 dark:bg-purple-950/20 border-purple-100 dark:border-purple-900/50',
          DELETE: 'text-red-500 bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/50',
        };
        const color = (actionColors as any)[row.action] || 'text-slate-500 bg-slate-50 border-slate-100';
        return (
          <span className={`px-2.5 py-0.5 border rounded-full text-xs font-bold ${color}`}>
            {getActionLabel(row.action)}
          </span>
        );
      },
    },
    { header: 'ประเภทข้อมูล', accessor: 'resource' as const },
    { header: 'หมายเลข IP Address', accessor: 'ipAddress' as const },
    { header: 'รายละเอียดบันทึก', accessor: 'details' as const },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-2">
          <Shield className="h-8 w-8 text-blue-500" />
          บันทึกประวัติระบบ (Audit Logs)
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          ตรวจสอบการกระทำของผู้ใช้งาน การเข้าถึง และแก้ไขข้อมูล เพื่อความปลอดภัยและความโปร่งใสของระบบ
        </p>
      </div>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={logs} searchPlaceholder="ค้นหาตามอีเมลผู้ใช้งาน, ชนิดการจัดการ หรือตารางข้อมูล..." />
      )}
    </div>
  );
}
