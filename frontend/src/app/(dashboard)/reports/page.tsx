'use client';

import React, { useState } from 'react';
import { FileSpreadsheet, Download, ShieldCheck, FileText, Sparkles, TrendingUp } from 'lucide-react';
import api from '../../../lib/api';

export default function ReportsPage() {
  const [downloading, setDownloading] = useState(false);

  const handleExportEmployees = async () => {
    setDownloading(true);
    try {
      const response = await api.get('/reports/export/employees', { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `employee_records_report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Failed to export employee report:', error);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">รายงานและวิเคราะห์ข้อมูล</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          สร้างไฟล์ข้อมูลสรุปของบริษัท รายงานการตรวจสอบ และสรุปภาพรวมเวลาการปฏิบัติงานของพนักงาน
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Core Export options */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-850 dark:text-slate-100 flex items-center gap-2">
              <FileSpreadsheet className="h-5.5 w-5.5 text-emerald-500" />
              รายงานข้อมูลทะเบียนพนักงาน
            </h3>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              ส่งออกประวัติข้อมูลมาสเตอร์ของพนักงานทั้งหมด เช่น รหัสพนักงาน แผนก ตำแหน่ง เบอร์โทรศัพท์ และวันที่เริ่มงาน
            </p>
          </div>
          <button
            onClick={handleExportEmployees}
            disabled={downloading}
            className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors shadow-md disabled:opacity-50"
          >
            <Download className="h-4.5 w-4.5" />
            {downloading ? 'กำลังสร้างรายงาน...' : 'ดาวน์โหลดรายงานเป็นไฟล์ CSV'}
          </button>
        </div>

        {/* Other modules placeholders / features */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between opacity-80">
          <div>
            <h3 className="text-lg font-bold text-slate-850 dark:text-slate-100 flex items-center gap-2">
              <TrendingUp className="h-5.5 w-5.5 text-blue-500" />
              รายงานวิเคราะห์อัตราการเข้างาน
            </h3>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              วิเคราะห์สรุปสถิติเวลาเข้างาน-ออกงานรายเดือน อัตราการเข้างานสาย การทำโอที และสัดส่วนการทำงานนอกสถานที่
            </p>
          </div>
          <button
            disabled
            className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-slate-400 bg-slate-100 dark:bg-slate-850 cursor-not-allowed"
          >
            <Sparkles className="h-4.5 w-4.5 text-slate-500" />
            เครื่องมือวิเคราะห์พร้อมใช้งาน
          </button>
        </div>
      </div>
    </div>
  );
}
