'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { FormModal } from '../../../components/shared/modal-portal';
import { Award, Plus, Calendar, GraduationCap, Trash2, Edit3, CheckCircle2 } from 'lucide-react';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth-store';

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
}

interface Enrollment {
  id: string;
  employeeId: string;
  status: 'ENROLLED' | 'IN_PROGRESS' | 'COMPLETED';
  progressPercentage: number;
  certificateUrl: string | null;
  employee: Employee;
}

interface Course {
  id: string;
  title: string;
  description: string;
  trainer: string;
  startDate: string;
  endDate: string;
  enrollments: Enrollment[];
}

export default function TrainingPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEnrollForm, setShowEnrollForm] = useState<Course | null>(null);
  const [showProgressForm, setShowProgressForm] = useState<Enrollment | null>(null);

  const user = useAuthStore((state) => state.user);
  const isAdminOrManager = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_ADMIN' || user?.role === 'MANAGER';
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_ADMIN';

  // Forms
  const [newCourse, setNewCourse] = useState({ title: '', description: '', trainer: '', startDate: '', endDate: '' });
  const [enrollForm, setEnrollForm] = useState({ employeeId: '' });
  const [progressForm, setProgressForm] = useState({ progressPercentage: 0, status: 'IN_PROGRESS' as any, certificateUrl: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [courseRes, empRes] = await Promise.all([
        api.get('/training'),
        api.get('/employees'),
      ]);
      setCourses(courseRes.data.data || []);
      setEmployees(empRes.data.data || []);
    } catch (err) {
      console.error('Failed to load training data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/training', newCourse);
      setNewCourse({ title: '', description: '', trainer: '', startDate: '', endDate: '' });
      setShowAddForm(false);
      loadData();
    } catch (err) {
      console.error('Failed to create course:', err);
    }
  };

  const handleEnrollEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEnrollForm) return;
    try {
      await api.post(`/training/${showEnrollForm.id}/enroll`, enrollForm);
      setEnrollForm({ employeeId: '' });
      setShowEnrollForm(null);
      loadData();
    } catch (err) {
      console.error('Failed to enroll employee:', err);
    }
  };

  const handleUpdateProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showProgressForm) return;
    try {
      await api.put(`/training/enrollments/${showProgressForm.id}`, progressForm);
      setShowProgressForm(null);
      loadData();
    } catch (err) {
      console.error('Failed to update progress:', err);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return;
    try {
      await api.delete(`/training/${id}`);
      loadData();
    } catch (err) {
      console.error('Failed to delete course:', err);
    }
  };

  const getEnrollmentStatusLabel = (status: string) => {
    switch (status) {
      case 'ENROLLED': return 'ลงทะเบียนแล้ว';
      case 'IN_PROGRESS': return 'กำลังเรียน';
      case 'COMPLETED': return 'เสร็จสิ้น';
      default: return status;
    }
  };

  const columns = [
    {
      header: 'ชื่อหลักสูตร',
      accessor: (row: Course) => (
        <div className="flex items-center gap-3">
          <GraduationCap className="h-5 w-5 text-blue-500" />
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{row.title}</p>
            <p className="text-xs text-slate-400 line-clamp-1">{row.description}</p>
          </div>
        </div>
      ),
    },
    { header: 'วิทยากร / ผู้สอน', accessor: 'trainer' as const },
    {
      header: 'ช่วงเวลาเรียน',
      accessor: (row: Course) => (
        <div className="flex items-center gap-2 text-xs">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>{new Date(row.startDate).toLocaleDateString('th-TH')} - {new Date(row.endDate).toLocaleDateString('th-TH')}</span>
        </div>
      ),
    },
    {
      header: 'พนักงานที่เข้าร่วม',
      accessor: (row: Course) => (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
          ลงทะเบียน {row.enrollments.length} คน
        </span>
      ),
    },
    {
      header: 'การจัดการ',
      accessor: (row: Course) => {
        if (!isAdminOrManager) return null;
        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEnrollForm(row)}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-355 transition-colors"
            >
              เพิ่มผู้เข้าเรียน
            </button>
            {isAdmin && (
              <button
                onClick={() => handleDeleteCourse(row.id)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
                title="ลบหลักสูตร"
              >
                <Trash2 className="h-4.5 w-4.5" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">หลักสูตรฝึกอบรม</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            สร้างและเผยแพร่หลักสูตรพัฒนาบุคลากร พร้อมติดตามความคืบหน้าผลการเรียนของพนักงาน
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors"
          >
            <Plus className="h-4.5 w-4.5" />
            เพิ่มหลักสูตรใหม่
          </button>
        )}
      </div>

      {/* Modal: สร้างหลักสูตรใหม่ */}
      <FormModal
        isOpen={showAddForm}
        onClose={() => { setShowAddForm(false); setNewCourse({ title: '', description: '', trainer: '', startDate: '', endDate: '' }); }}
        title="สร้างหลักสูตรการฝึกอบรมพนักงาน"
        subtitle="กรอกข้อมูลรายละเอียดหลักสูตรให้ครบถ้วน"
        icon={<GraduationCap className="h-5 w-5 text-blue-500" />}
      >
        <form onSubmit={handleCreateCourse} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">ชื่อหลักสูตร</label>
            <input
              type="text"
              required
              value={newCourse.title}
              onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น การพัฒนาเว็บแอปพลิเคชัน Next.js ขั้นสูง"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">วิทยากรผู้สอน</label>
            <input
              type="text"
              required
              value={newCourse.trainer}
              onChange={(e) => setNewCourse({ ...newCourse, trainer: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น อาจารย์สมเกียรติ พัฒนา"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">รายละเอียดวิชาเรียน</label>
            <textarea
              required
              value={newCourse.description}
              onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl h-24 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="อธิบายสรุปเนื้อหาหลักสูตร แผนการสอน และสิ่งที่ผู้เรียนจะได้รับ..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">วันที่เริ่มต้น</label>
            <input
              type="date"
              required
              value={newCourse.startDate}
              onChange={(e) => setNewCourse({ ...newCourse, startDate: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">วันที่สิ้นสุด</label>
            <input
              type="date"
              required
              value={newCourse.endDate}
              onChange={(e) => setNewCourse({ ...newCourse, endDate: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <div className="md:col-span-2 flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 mt-1">
            <button
              type="button"
              onClick={() => { setShowAddForm(false); setNewCourse({ title: '', description: '', trainer: '', startDate: '', endDate: '' }); }}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-colors"
            >
              บันทึกสร้างหลักสูตร
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal: ลงทะเบียนผู้เข้าเรียน */}
      <FormModal
        isOpen={!!showEnrollForm}
        onClose={() => { setShowEnrollForm(null); setEnrollForm({ employeeId: '' }); }}
        title={`ลงทะเบียนพนักงานเข้าเรียนหลักสูตร`}
        subtitle={showEnrollForm ? showEnrollForm.title : ''}
        icon={<Plus className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleEnrollEmployee} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">เลือกรายชื่อพนักงาน</label>
            <select
              required
              value={enrollForm.employeeId}
              onChange={(e) => setEnrollForm({ ...enrollForm, employeeId: e.target.value })}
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
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setShowEnrollForm(null); setEnrollForm({ employeeId: '' }); }}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-colors"
            >
              ลงทะเบียนเข้าอบรม
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal: อัปเดตความคืบหน้า */}
      <FormModal
        isOpen={!!showProgressForm}
        onClose={() => setShowProgressForm(null)}
        title="อัปเดตความคืบหน้าการฝึกอบรม"
        subtitle={showProgressForm ? `${showProgressForm.employee.firstName} ${showProgressForm.employee.lastName}` : ''}
        icon={<Edit3 className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdateProgress} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">เปอร์เซ็นต์การอบรม (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={progressForm.progressPercentage}
              onChange={(e) => setProgressForm({ ...progressForm, progressPercentage: Number(e.target.value) })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">สถานะการเรียน</label>
            <select
              value={progressForm.status}
              onChange={(e) => setProgressForm({ ...progressForm, status: e.target.value as any })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="ENROLLED">ลงทะเบียนแล้ว</option>
              <option value="IN_PROGRESS">กำลังเรียน</option>
              <option value="COMPLETED">เสร็จสิ้นหลักสูตร</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">ลิงก์เกียรติบัตร (Certificate URL)</label>
            <input
              type="url"
              value={progressForm.certificateUrl}
              onChange={(e) => setProgressForm({ ...progressForm, certificateUrl: e.target.value })}
              className="w-full text-sm py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              placeholder="เช่น https://example.com/certificate.pdf"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowProgressForm(null)}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="py-2 px-6 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-colors"
            >
              อัปเดตข้อมูลความคืบหน้า
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <div className="space-y-6">
          <DataGrid columns={columns} data={courses} searchPlaceholder="ค้นหาหลักสูตรตามชื่อ, รายละเอียด หรือผู้สอน..." />
          
          {/* Detailed Course enrollment rosters */}
          {courses.map((course) => (
            <div key={course.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold text-slate-800 dark:text-slate-50 mb-4 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-500" />
                รายชื่อพนักงานที่ลงทะเบียน: {course.title}
              </h3>
              {course.enrollments.length === 0 ? (
                <p className="text-sm text-slate-400">ยังไม่มีพนักงานลงทะเบียนเรียนสำหรับหลักสูตรนี้</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">พนักงาน</th>
                        <th className="py-3 px-4">รหัสพนักงาน</th>
                        <th className="py-3 px-4">ความคืบหน้า</th>
                        <th className="py-3 px-4">สถานะ</th>
                        <th className="py-3 px-4">เกียรติบัตร</th>
                        {isAdminOrManager && <th className="py-3 px-4">การจัดการ</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {course.enrollments.map((enr) => (
                        <tr key={enr.id}>
                          <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-350">{enr.employee.firstName} {enr.employee.lastName}</td>
                          <td className="py-3.5 px-4 text-slate-500">{enr.employee.employeeCode}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-24 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                                <div className="bg-blue-600 h-full rounded-full" style={{ width: `${enr.progressPercentage}%` }}></div>
                              </div>
                              <span className="text-xs font-bold text-slate-650">{enr.progressPercentage}%</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              enr.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600' :
                              enr.status === 'IN_PROGRESS' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {getEnrollmentStatusLabel(enr.status)}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {enr.certificateUrl ? (
                              <a href={enr.certificateUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline flex items-center gap-1">
                                <Award className="h-4 w-4" />
                                เปิดดูเกียรติบัตร
                              </a>
                            ) : (
                              <span className="text-slate-400 text-xs">-</span>
                            )}
                          </td>
                          {isAdminOrManager && (
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => {
                                  setShowProgressForm(enr);
                                  setProgressForm({
                                    progressPercentage: enr.progressPercentage,
                                    status: enr.status,
                                    certificateUrl: enr.certificateUrl || '',
                                  });
                                }}
                                className="p-1 text-slate-500 hover:text-blue-500"
                                title="อัปเดตความคืบหน้า"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
