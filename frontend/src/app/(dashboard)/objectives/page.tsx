import React from 'react';
import { Target } from 'lucide-react';

export default function ObjectivesPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6 shadow-sm">
      <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 rounded-3xl flex items-center justify-center text-blue-500 shadow-sm border border-blue-100 dark:border-blue-900/50">
        <Target className="w-10 h-10" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">เป้าหมาย (Objectives)</h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium">หน้านี้อยู่ในระหว่างการพัฒนา ระบบจัดการเป้าหมายและ KPI จะเปิดให้ใช้งานเร็วๆ นี้</p>
      </div>
    </div>
  );
}
