'use client';

import React, { useEffect, useState } from 'react';
import StatCard from '../../components/shared/stat-card';
import { Users, UserCheck, CalendarDays, Coins, FileText, ArrowUpRight } from 'lucide-react';
import api from '../../lib/api';

interface DashboardStats {
  totalEmployees: number;
  presentToday: number;
  pendingLeaves: number;
  openJobs: number;
  monthlyPayrollSum: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await api.get('/reports/dashboard');
        setStats(res.data.data);
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  // Fallback default values if database has not been seeded
  const currentStats = stats || {
    totalEmployees: 124,
    presentToday: 112,
    pendingLeaves: 3,
    openJobs: 4,
    monthlyPayrollSum: 485000,
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">แดชบอร์ด HR</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          ตรวจสอบสรุปข้อมูลการปฏิบัติงานประจำวัน การลงเวลาทำงาน และคำขออนุมัติลางาน
        </p>
      </div>

      {/* Grid of operational cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="พนักงานทั้งหมด"
          value={currentStats.totalEmployees}
          subtext="ปฏิบัติงานอยู่ในองค์กร"
          icon={Users}
          variant="blue"
        />
        <StatCard
          title="ลงชื่อเข้างานวันนี้"
          value={`${currentStats.presentToday}`}
          subtext={`อัตราการเข้างาน: ${Math.round((currentStats.presentToday / currentStats.totalEmployees) * 100)}%`}
          icon={UserCheck}
          variant="emerald"
        />
        <StatCard
          title="คำขอลาค้างตรวจสอบ"
          value={currentStats.pendingLeaves}
          subtext="รอการพิจารณาอนุมัติ"
          icon={CalendarDays}
          variant="amber"
        />
        <StatCard
          title="ยอดจ่ายเงินเดือนรอบปัจจุบัน"
          value={`฿${currentStats.monthlyPayrollSum.toLocaleString()}`}
          subtext="งบประมาณฐานเงินเดือนรายเดือน"
          icon={Coins}
          variant="rose"
        />
      </div>

      {/* Analytics distribution panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department distribution */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-50">สัดส่วนพนักงานตามแผนก</h3>
          <p className="text-slate-400 text-xs mt-1">จำนวนอัตรากำลังพลแยกตามหน่วยงานหลัก</p>

          <div className="space-y-4 mt-6">
            {[
              { name: 'ฝ่ายวิศวกรรมและไอที', count: 48, percentage: 38, color: 'bg-blue-500' },
              { name: 'ฝ่ายทรัพยากรบุคคล', count: 12, percentage: 10, color: 'bg-emerald-500' },
              { name: 'ฝ่ายขายและการตลาด', count: 35, percentage: 28, color: 'bg-amber-500' },
              { name: 'ฝ่ายการเงินและปฏิบัติการ', count: 29, percentage: 24, color: 'bg-rose-500' },
            ].map((dept) => (
              <div key={dept.name}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{dept.name}</span>
                  <span className="text-slate-500 dark:text-slate-400">{dept.count} ({dept.percentage}%)</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-850 h-2.5 rounded-full overflow-hidden">
                  <div className={`${dept.color} h-full rounded-full`} style={{ width: `${dept.percentage}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Company Announcements panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-50">ข่าวสารและประกาศบริษัท</h3>
            <p className="text-slate-400 text-xs mt-1">ประกาศสำคัญและปฏิทินกิจกรรมของบริษัท</p>

            <div className="space-y-4.5 mt-6">
              {[
                { title: 'ประชุมทบทวนแผนกลยุทธ์การเงิน Q3', date: '28 มิ.ย.', desc: 'การประชุมคณะกรรมการบริหารเพื่อทบทวนทิศทางและกลยุทธ์สำคัญ' },
                { title: 'อัปเดตความคืบหน้าการย้ายสำนักงานใหม่', date: '22 มิ.ย.', desc: 'รายละเอียดเกี่ยวกับการจัดสรรพื้นที่นั่งและกำหนดการขนย้าย' },
                { title: 'เปิดใช้งานพอร์ทัลต้อนรับพนักงานใหม่', date: '15 มิ.ย.', desc: 'ระบบตรวจสอบเอกสารและเริ่มงานออนไลน์ใช้งานได้เต็มรูปแบบแล้ว' },
              ].map((item, idx) => (
                <div key={idx} className="border-l-2 border-blue-500 pl-4 py-1">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">{item.date}</span>
                  <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{item.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-450 mt-1 line-clamp-1">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <button className="w-full mt-6 py-2.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors flex items-center justify-center gap-1.5">
            ดูปฏิทินกิจกรรมทั้งหมด
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
