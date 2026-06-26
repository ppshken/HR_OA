'use client';

import React, { useState } from 'react';
import { Settings, Shield, ShieldAlert, Key, CheckCircle, RefreshCw } from 'lucide-react';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth-store';

export default function SettingsPage() {
  const { user, accessToken, setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaQr, setMfaQr] = useState<string | null>(null);

  const handleToggle2FA = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (user.isTwoFactorEnabled) {
        await api.post('/auth/2fa/disable');
        setAuth({ ...user, isTwoFactorEnabled: false }, accessToken || '');
        setMfaSecret(null);
        setMfaQr(null);
      } else {
        const res = await api.post('/auth/2fa/enable');
        setAuth({ ...user, isTwoFactorEnabled: true }, accessToken || '');
        setMfaSecret(res.data.secret);
        setMfaQr(res.data.qrCodeUrl);
      }
    } catch (err) {
      console.error('Failed to toggle 2FA:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'ผู้ดูแลระบบสูงสุด';
      case 'HR_ADMIN': return 'ผู้ดูแลระบบ HR';
      case 'MANAGER': return 'ผู้จัดการ';
      case 'EMPLOYEE': return 'พนักงาน';
      default: return role;
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-2">
          <Settings className="h-8 w-8 text-slate-500" />
          การตั้งค่าระบบ
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          จัดการความปลอดภัย ตั้งค่าการยืนยันตัวตนแบบสองขั้นตอน (2FA) และเข้าดูข้อมูลโปรไฟล์ของคุณ
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User profile info */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-50 mb-4">ข้อมูลบัญชีผู้ใช้งาน</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-450 uppercase tracking-wider">อีเมลเข้าใช้งาน</label>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-1">{user.email}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-450 uppercase tracking-wider">สิทธิ์การเข้าถึงระบบ</label>
              <span className="inline-block px-2.5 py-0.5 mt-1 rounded-full text-xs font-bold bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-450 uppercase">
                {getRoleLabel(user.role)}
              </span>
            </div>
            {user.employee && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-450 uppercase tracking-wider">ชื่อ - นามสกุล</label>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-1">
                    {user.employee.firstName} {user.employee.lastName}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-450 uppercase tracking-wider">รหัสประจำตัวพนักงาน</label>
                  <p className="text-sm font-semibold text-slate-750 mt-1">{user.employee.employeeCode}</p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Security / 2FA settings */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-50 flex items-center gap-2">
            <Shield className="h-5.5 w-5.5 text-blue-500" />
            ระบบความปลอดภัย & การยืนยันตัวตน
          </h3>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-slate-100 dark:border-slate-800 rounded-xl">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                {user.isTwoFactorEnabled ? (
                  <Shield className="h-4.5 w-4.5 text-emerald-500 fill-emerald-500" />
                ) : (
                  <ShieldAlert className="h-4.5 w-4.5 text-slate-400" />
                )}
                ยืนยันตัวตนแบบสองขั้นตอน (Two-Factor Authentication - 2FA)
              </h4>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                เพิ่มความปลอดภัยอีกหนึ่งระดับให้กับบัญชีของคุณ โดยระบบจะขอรหัส OTP 6 หลักจากแอปพลิเคชันยืนยันตัวตน (เช่น Google Authenticator) ทุกครั้งขณะล็อกอินเข้าสู่ระบบ
              </p>
            </div>
            <button
              onClick={handleToggle2FA}
              disabled={loading}
              className={`py-2 px-4.5 rounded-xl text-xs font-semibold shadow-md transition-colors ${
                user.isTwoFactorEnabled
                  ? 'bg-red-50 hover:bg-red-100 text-red-650 dark:bg-red-950/20 dark:text-red-400'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : user.isTwoFactorEnabled ? (
                'ปิดใช้งาน 2FA'
              ) : (
                'เปิดใช้งาน 2FA'
              )}
            </button>
          </div>

          {/* Secret / QR parameters display if enabled */}
          {user.isTwoFactorEnabled && mfaSecret && (
            <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/50 rounded-xl space-y-4 animate-slide-down">
              <h4 className="font-bold text-emerald-800 dark:text-emerald-400 text-sm flex items-center gap-2">
                <CheckCircle className="h-4.5 w-4.5" />
                เปิดใช้งานยืนยันตัวตนแบบ 2FA เรียบร้อยแล้ว!
              </h4>
              <p className="text-xs text-slate-650 dark:text-slate-400">
                กรุณาสแกนรหัส QR หรือป้อนรหัสคีย์ลับด้านล่างในแอปพลิเคชัน Google Authenticator หรือตัวบันทึกรหัสผ่าน เพื่อเชื่อมโยงรับรหัส OTP 6 หลัก
              </p>
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">คีย์ลับ (Secret Key)</label>
                  <code className="block p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm font-semibold select-all text-slate-750">
                    {mfaSecret}
                  </code>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">ลิงก์ของคีย์ (QR Code URL)</label>
                  <input
                    type="text"
                    readOnly
                    value={mfaQr || ''}
                    className="w-full text-xs p-2 bg-slate-100 dark:bg-slate-800 rounded-lg select-all text-slate-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
