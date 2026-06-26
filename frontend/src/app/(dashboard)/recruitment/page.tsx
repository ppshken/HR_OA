'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import ModalPortal, { FormModal } from '../../../components/shared/modal-portal';
import { Briefcase, UserCheck, CalendarRange, Link2, Sparkles, Video, UserPlus, X, Award, CheckCircle } from 'lucide-react';
import api from '../../../lib/api';
import { Job, Candidate, Department, Position } from '../../../types';

export default function RecruitmentPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddJob, setShowAddJob] = useState(false);
  const [showAddCandidate, setShowAddCandidate] = useState(false);
  const [showScheduleForm, setShowScheduleForm] = useState<Candidate | null>(null);
  const [showHireForm, setShowHireForm] = useState<Candidate | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Forms State
  const [jobFields, setJobFields] = useState({ title: '', description: '', requirements: '', departmentId: '' });
  const [candFields, setCandFields] = useState({ jobId: '', firstName: '', lastName: '', email: '', phone: '', resumeUrl: '' });
  const [scheduleFields, setScheduleFields] = useState({ scheduledAt: '', location: '', type: 'ONLINE' });
  const [hireFields, setHireFields] = useState({
    employeeCode: '',
    gender: 'MALE',
    birthday: '',
    nationalId: '',
    address: '',
    departmentId: '',
    positionId: '',
    hireDate: '',
    baseSalary: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobsRes, candRes, deptRes, posRes] = await Promise.all([
        api.get('/recruitment/jobs'),
        api.get('/recruitment/candidates'),
        api.get('/employees/departments'),
        api.get('/employees/positions'),
      ]);
      setJobs(jobsRes.data.data || []);
      setCandidates(candRes.data.data || []);
      setDepartments(deptRes.data.data || []);
      setPositions(posRes.data.data || []);
    } catch (err) {
      console.error('Failed to load recruitment data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/recruitment/jobs', jobFields);
      setJobFields({ title: '', description: '', requirements: '', departmentId: '' });
      setShowAddJob(false);
      loadData();
    } catch (err) {
      console.error('Failed to publish job opening:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCandidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const finalResumeUrl = candFields.resumeUrl || `https://storage.googleapis.com/mock-resumes/${Math.random().toString(36).substring(7)}.pdf`;
      await api.post('/recruitment/candidates', {
        ...candFields,
        resumeUrl: finalResumeUrl,
      });
      setCandFields({ jobId: '', firstName: '', lastName: '', email: '', phone: '', resumeUrl: '' });
      setShowAddCandidate(false);
      loadData();
    } catch (err) {
      console.error('Failed to submit candidate application:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showScheduleForm) return;
    setSubmitting(true);
    try {
      await api.post('/recruitment/interviews', {
        candidateId: showScheduleForm.id,
        scheduledAt: new Date(scheduleFields.scheduledAt),
        location: scheduleFields.location,
        type: scheduleFields.type,
      });
      setScheduleFields({ scheduledAt: '', location: '', type: 'ONLINE' });
      setShowScheduleForm(null);
      loadData();
    } catch (err) {
      console.error('Failed to schedule interview:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleHireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showHireForm) return;
    setSubmitting(true);
    try {
      // 1. Create employee linked to this user details
      await api.post('/employees', {
        employeeCode: hireFields.employeeCode,
        firstName: showHireForm.firstName,
        lastName: showHireForm.lastName,
        email: showHireForm.email,
        phone: showHireForm.phone,
        gender: hireFields.gender,
        birthday: new Date(hireFields.birthday),
        nationalId: hireFields.nationalId,
        address: hireFields.address,
        departmentId: hireFields.departmentId,
        positionId: hireFields.positionId,
        hireDate: new Date(hireFields.hireDate),
        baseSalary: Number(hireFields.baseSalary),
      });

      // 2. Update candidate status to HIRED
      try {
        await api.put(`/recruitment/candidates/${showHireForm.id}`, { status: 'HIRED' });
      } catch (err) {
        // Fallback or demo ignore
      }

      setHireFields({
        employeeCode: '',
        gender: 'MALE',
        birthday: '',
        nationalId: '',
        address: '',
        departmentId: '',
        positionId: '',
        hireDate: '',
        baseSalary: '',
      });
      setShowHireForm(null);
      loadData();
    } catch (err) {
      console.error('Failed to onboard hired candidate:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      header: 'ผู้สมัครงาน',
      accessor: (row: Candidate) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-200">{row.firstName} {row.lastName}</p>
          <span className="text-xs text-slate-400">{row.email} | {row.phone}</span>
        </div>
      ),
    },
    {
      header: 'ตำแหน่งงานที่สมัคร',
      accessor: (row: Candidate) => row.job?.title || 'ตำแหน่งทั่วไป',
    },
    {
      header: 'สถานะสมัครงาน',
      accessor: (row: Candidate) => {
        const statuses = {
          APPLIED: { label: 'ยื่นใบสมัคร', color: 'bg-slate-100 text-slate-600' },
          SCREENING: { label: 'คัดกรองประวัติ', color: 'bg-blue-50 text-blue-600' },
          INTERVIEWING: { label: 'กำลังสัมภาษณ์', color: 'bg-amber-50 text-amber-600' },
          OFFERED: { label: 'ยื่นข้อเสนองาน', color: 'bg-purple-50 text-purple-600' },
          HIRED: { label: 'รับเข้าทำงานแล้ว', color: 'bg-emerald-50 text-emerald-600' },
          REJECTED: { label: 'ปฏิเสธใบสมัคร', color: 'bg-rose-50 text-rose-600' },
        };
        const st = (statuses as any)[row.status] || { label: row.status, color: 'bg-slate-50 text-slate-500' };
        return (
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${st.color}`}>
            {st.label}
          </span>
        );
      },
    },
    {
      header: 'เรซูเม่ (Resume)',
      accessor: (row: Candidate) => (
        <a
          href={row.resumeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs text-blue-500 font-semibold hover:underline"
        >
          <Link2 className="h-4 w-4" />
          เปิดไฟล์
        </a>
      ),
    },
    {
      header: 'ขั้นตอนดำเนินการ',
      accessor: (row: Candidate) => {
        if (row.status === 'HIRED') {
          return (
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <CheckCircle className="h-4 w-4" />
              ดำเนินการเสร็จสิ้น
            </span>
          );
        }
        return (
          <div className="flex items-center gap-2">
            {row.status === 'INTERVIEWING' || row.status === 'APPLIED' || row.status === 'SCREENING' ? (
              <button
                onClick={() => {
                  setShowScheduleForm(row);
                  setScheduleFields({ scheduledAt: '', location: '', type: 'ONLINE' });
                }}
                className="flex items-center gap-1 py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-lg text-xs font-semibold transition-colors text-slate-700 dark:text-slate-300"
              >
                <Video className="h-3.5 w-3.5" />
                นัดสัมภาษณ์
              </button>
            ) : null}

            {row.status !== 'REJECTED' && (
              <button
                onClick={() => {
                  setShowHireForm(row);
                  setHireFields({
                    employeeCode: '',
                    gender: 'MALE',
                    birthday: '',
                    nationalId: '',
                    address: '',
                    departmentId: row.job?.departmentId || '',
                    positionId: '',
                    hireDate: '',
                    baseSalary: '',
                  });
                }}
                className="flex items-center gap-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-semibold text-white shadow-sm transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5" />
                รับเข้าทำงาน
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">สรรหาและสัมภาษณ์พนักงาน</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            ลงตำแหน่งงานเปิดรับสมัคร บันทึกรายชื่อผู้สมัครงาน นัดสัมภาษณ์ และบรรจุเป็นพนักงานเข้าสู่ระบบ
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddCandidate(true)}
            className="flex justify-center items-center gap-2 py-2.5 px-4 border border-slate-200 dark:border-slate-850 rounded-xl text-sm font-semibold text-slate-650 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors bg-white dark:bg-slate-900"
          >
            <UserPlus className="h-4.5 w-4.5" />
            ลงทะเบียนผู้สมัครงาน
          </button>
          <button
            onClick={() => setShowAddJob(true)}
            className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
          >
            <Briefcase className="h-4.5 w-4.5" />
            ประกาศรับสมัครงาน
          </button>
        </div>
      </div>

      {/* Modal: ลงประกาศรับสมัครงาน */}
      <FormModal
        isOpen={showAddJob}
        onClose={() => { setShowAddJob(false); setJobFields({ title: '', description: '', requirements: '', departmentId: '' }); }}
        title="ลงประกาศรับสมัครงานใหม่"
        subtitle="สร้างตำแหน่งงานเปิดรับสมัคร"
        icon={<Sparkles className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleJobSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">ชื่อตำแหน่งงานที่เปิดรับ</label>
            <input
              type="text"
              required
              value={jobFields.title}
              onChange={(e) => setJobFields({ ...jobFields, title: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น Senior Java Developer, Accountant"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">สังกัดแผนก</label>
            <select
              required
              value={jobFields.departmentId}
              onChange={(e) => setJobFields({ ...jobFields, departmentId: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">เลือกแผนก</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">รายละเอียดงาน</label>
            <textarea
              required
              rows={3}
              value={jobFields.description}
              onChange={(e) => setJobFields({ ...jobFields, description: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="ระบุหนัาที่ความรับผิดชอบในตำแหน่ง..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">คุณสมบัติผู้สมัคร</label>
            <textarea
              required
              rows={3}
              value={jobFields.requirements}
              onChange={(e) => setJobFields({ ...jobFields, requirements: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="ทักษะการทำงาน ภาษา ประสบการณ์..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setShowAddJob(false); setJobFields({ title: '', description: '', requirements: '', departmentId: '' }); }}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-colors"
            >
              {submitting ? 'กำลังบันทึก...' : 'ลงประกาศสำเร็จ'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal: ลงทะเบียนผู้สมัครงาน */}
      <FormModal
        isOpen={showAddCandidate}
        onClose={() => { setShowAddCandidate(false); setCandFields({ jobId: '', firstName: '', lastName: '', email: '', phone: '', resumeUrl: '' }); }}
        title="ลงทะเบียนข้อมูลผู้สมัครงานใหม่"
        subtitle="บันทึกข้อมูลผู้สมัครเข้าสู่ระบบสรรหา"
        icon={<UserPlus className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCandidateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">ชื่อจริง (ภาษาอังกฤษ)</label>
              <input
                type="text"
                required
                value={candFields.firstName}
                onChange={(e) => setCandFields({ ...candFields, firstName: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="John"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">นามสกุล (ภาษาอังกฤษ)</label>
              <input
                type="text"
                required
                value={candFields.lastName}
                onChange={(e) => setCandFields({ ...candFields, lastName: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="Doe"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">ตำแหน่งงานที่เปิดรับสมัคร</label>
            <select
              required
              value={candFields.jobId}
              onChange={(e) => setCandFields({ ...candFields, jobId: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">เลือกตำแหน่งงาน</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">อีเมลติดต่อ</label>
              <input
                type="email"
                required
                value={candFields.email}
                onChange={(e) => setCandFields({ ...candFields, email: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="john@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">เบอร์โทรศัพท์</label>
              <input
                type="text"
                required
                value={candFields.phone}
                onChange={(e) => setCandFields({ ...candFields, phone: e.target.value })}
                className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="08XXXXXXXX"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setShowAddCandidate(false); setCandFields({ jobId: '', firstName: '', lastName: '', email: '', phone: '', resumeUrl: '' }); }}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-colors"
            >
              {submitting ? 'กำลังบันทึก...' : 'ลงทะเบียนผู้สมัคร'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal: นัดสัมภาษณ์ (already was a modal, now using FormModal) */}
      <FormModal
        isOpen={!!showScheduleForm}
        onClose={() => { setShowScheduleForm(null); setScheduleFields({ scheduledAt: '', location: '', type: 'ONLINE' }); }}
        title="นัดหมายวันสัมภาษณ์งาน"
        subtitle={showScheduleForm ? `ผู้สมัครงาน: ${showScheduleForm.firstName} ${showScheduleForm.lastName}` : ''}
        icon={<Video className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleScheduleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">วันเวลาสัมภาษณ์</label>
            <input
              type="datetime-local"
              required
              value={scheduleFields.scheduledAt}
              onChange={(e) => setScheduleFields({ ...scheduleFields, scheduledAt: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">ประเภทสัมภาษณ์</label>
            <select
              value={scheduleFields.type}
              onChange={(e) => setScheduleFields({ ...scheduleFields, type: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="ONLINE">สัมภาษณ์ออนไลน์ (Google Meet / Zoom)</option>
              <option value="OFFLINE">สัมภาษณ์ออฟไลน์ (เข้าพบที่บริษัท)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">สถานที่ / ลิงก์สัมภาษณ์ออนไลน์</label>
            <input
              type="text"
              required
              value={scheduleFields.location}
              onChange={(e) => setScheduleFields({ ...scheduleFields, location: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น Google Meet Link หรือ ห้องประชุมสาขาใหญ่..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setShowScheduleForm(null); setScheduleFields({ scheduledAt: '', location: '', type: 'ONLINE' }); }}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2 px-6 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-colors"
            >
              {submitting ? 'กำลังจัดนัด...' : 'ยืนยันการนัดหมาย'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal: รับเข้าทำงาน (already was a modal, now using FormModal) */}
      <FormModal
        isOpen={!!showHireForm}
        onClose={() => setShowHireForm(null)}
        title="อนุมัติรับผู้สมัครเข้าทำงานเป็นพนักงานใหม่"
        subtitle={showHireForm ? `ผู้สมัคร: ${showHireForm.firstName} ${showHireForm.lastName} (${showHireForm.email})` : ''}
        icon={<UserCheck className="h-5 w-5 text-emerald-500" />}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleHireSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">รหัสพนักงานใหม่</label>
            <input
              type="text"
              required
              value={hireFields.employeeCode}
              onChange={(e) => setHireFields({ ...hireFields, employeeCode: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น EMP-010"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">เลขประจำตัวประชาชน</label>
            <input
              type="text"
              required
              value={hireFields.nationalId}
              onChange={(e) => setHireFields({ ...hireFields, nationalId: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="13 หลัก"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">เพศ</label>
            <select
              value={hireFields.gender}
              onChange={(e) => setHireFields({ ...hireFields, gender: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="MALE">ชาย</option>
              <option value="FEMALE">หญิง</option>
              <option value="OTHER">อื่น ๆ</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">วันเกิด</label>
            <input
              type="date"
              required
              value={hireFields.birthday}
              onChange={(e) => setHireFields({ ...hireFields, birthday: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">แผนกสังกัด</label>
            <select
              required
              value={hireFields.departmentId}
              onChange={(e) => setHireFields({ ...hireFields, departmentId: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">เลือกแผนก</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">ตำแหน่งงาน</label>
            <select
              required
              value={hireFields.positionId}
              onChange={(e) => setHireFields({ ...hireFields, positionId: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">เลือกตำแหน่ง</option>
              {positions.map((pos) => (
                <option key={pos.id} value={pos.id}>{pos.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">เงินเดือนเริ่มจ้าง ($)</label>
            <input
              type="number"
              required
              value={hireFields.baseSalary}
              onChange={(e) => setHireFields({ ...hireFields, baseSalary: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="30000"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">วันเริ่มสัญญาจ้างงาน</label>
            <input
              type="date"
              required
              value={hireFields.hireDate}
              onChange={(e) => setHireFields({ ...hireFields, hireDate: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">ที่อยู่ตามทะเบียนบ้าน/ที่อยู่ติดต่อ</label>
            <input
              type="text"
              required
              value={hireFields.address}
              onChange={(e) => setHireFields({ ...hireFields, address: e.target.value })}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="บ้านเลขที่, แขวง, เขต, จังหวัด..."
            />
          </div>
          <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-2">
            <button
              type="button"
              onClick={() => setShowHireForm(null)}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2 px-6 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 shadow-md shadow-emerald-500/20 transition-colors"
            >
              {submitting ? 'กำลังทำสัญญานำเข้า...' : 'อนุมัติบรรจุพนักงาน'}
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <DataGrid columns={columns} data={candidates} searchPlaceholder="ค้นหารายชื่อผู้สมัครงาน..." />
      )}
    </div>
  );
}
