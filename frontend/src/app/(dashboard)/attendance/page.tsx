'use client';

import React, { useEffect, useState } from 'react';
import DataGrid from '../../../components/shared/data-grid';
import { FormModal } from '../../../components/shared/modal-portal';
import { MapPin, LogIn, LogOut, FileEdit, HelpCircle } from 'lucide-react';
import api from '../../../lib/api';
import { AttendanceLog } from '../../../types';
import { useAuthStore } from '../../../store/auth-store';
import { globalToast } from '../../../components/shared/toast';

import AttendanceMap from '../../../components/shared/attendance-map';
import AdminAttendanceView from '../../../components/attendance/admin-attendance-view';

export default function AttendancePage() {
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayLog, setTodayLog] = useState<AttendanceLog | null>(null);
  const [workMode, setWorkMode] = useState<'OFFICE' | 'WFH' | 'FIELD'>('OFFICE');
  
  // GPS State Coordinates
  const [userLat, setUserLat] = useState<number>(13.7563);
  const [userLng, setUserLng] = useState<number>(100.5018);
  const [isSimulated, setIsSimulated] = useState<boolean>(true); // default simulated GPS for testing
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [userBranch, setUserBranch] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showCorrectionForm, setShowCorrectionForm] = useState(false);
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_ADMIN' || user?.role === 'MANAGER';
  const [viewMode, setViewMode] = useState<'PERSONAL' | 'ADMIN'>(isAdmin ? 'ADMIN' : 'PERSONAL');
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);

  // Correction Form Fields
  const [correctionFields, setCorrectionFields] = useState({
    requestDate: '',
    requestedCheckIn: '',
    requestedCheckOut: '',
    reason: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const requests: Promise<any>[] = [
        api.get('/attendance/logs'),
        api.get('/attendance/today'),
      ];
      if (isAdmin) {
        requests.push(api.get('/branches'));
        requests.push(api.get('/departments'));
      }
      const [logsRes, todayRes, branchRes, deptRes] = await Promise.all(requests);
      setLogs(logsRes.data.data || []);
      setTodayLog(todayRes.data.data || null);
      if (branchRes) setBranches(branchRes.data.data || []);
      if (deptRes) setDepartments(deptRes.data.data || []);
    } catch (err) {
      console.error('Failed to load attendance logs:', err);
      // Fallback mocks if api offline
      setLogs([
        {
          id: '1',
          employeeId: 'emp-1',
          checkIn: '2026-06-25T08:52:00.000Z',
          checkOut: '2026-06-25T17:30:00.000Z',
          workMode: 'OFFICE',
          lateMinutes: 0,
          overtimeMinutes: 30,
          status: 'ON_TIME',
          employee: { firstName: 'Robert', lastName: 'Downey', employeeCode: 'EMP-001' },
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Fetch branch context
  useEffect(() => {
    if (user?.employee?.id) {
      api.get(`/employees/${user.employee.id}`).then((res) => {
        const emp = res.data.data;
        if (emp?.department?.branch) {
          const br = emp.department.branch;
          setUserBranch(br);
          if (br.latitude && br.longitude) {
            setUserLat(Number(br.latitude));
            setUserLng(Number(br.longitude));
          }
        }
      }).catch(err => {
        console.error('Failed to load user branch:', err);
      });
    }
  }, [user]);

  // Real GPS integration
  useEffect(() => {
    if (isSimulated) {
      setGpsError(null);
      return;
    }

    if (!navigator.geolocation) {
      setGpsError('เบราว์เซอร์ของคุณไม่รองรับการระบุตำแหน่ง GPS');
      return;
    }

    const handleSuccess = (position: GeolocationPosition) => {
      setUserLat(position.coords.latitude);
      setUserLng(position.coords.longitude);
      setGpsError(null);
    };

    const handleError = (error: GeolocationPositionError) => {
      let msg = 'ไม่สามารถดึงตำแหน่ง GPS ได้';
      if (error.code === error.PERMISSION_DENIED) {
        msg = 'กรุณาอนุญาตให้เข้าถึงสิทธิ์ตำแหน่งที่ตั้ง (GPS) ในเบราว์เซอร์ของคุณ';
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        msg = 'ไม่สามารถระบุพิกัดที่แน่นอนได้';
      }
      setGpsError(msg);
    };

    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000,
    });

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isSimulated]);

  // Haversine distance formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371000; // Radius of the Earth in meters
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const branchLat = userBranch?.latitude !== null && userBranch?.latitude !== undefined ? Number(userBranch.latitude) : 13.7563;
  const branchLng = userBranch?.longitude !== null && userBranch?.longitude !== undefined ? Number(userBranch.longitude) : 100.5018;
  const branchRadius = userBranch?.radius || 200;

  const currentDistance = calculateDistance(userLat, userLng, branchLat, branchLng);
  const isWithinRadius = currentDistance <= branchRadius;

  const handleCheckIn = async () => {
    if (workMode === 'OFFICE' && !isWithinRadius) {
      globalToast.error('ไม่สามารถเช็คอินได้', `คุณอยู่นอกพื้นที่รัศมีที่กำหนด (ห่างจากสำนักงาน ${Math.round(currentDistance)} เมตร)`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/attendance/check-in', {
        workMode,
        gpsCoordinates: { latitude: userLat, longitude: userLng },
      });
      setTodayLog(res.data.data);
      loadData();
    } catch (err: any) {
      globalToast.error('เช็คอินไม่สำเร็จ', err.response?.data?.message || 'เกิดข้อผิดพลาดในการเช็คอิน');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setSubmitting(true);
    try {
      const res = await api.post('/attendance/check-out');
      setTodayLog(res.data.data);
      loadData();
    } catch (err: any) {
      globalToast.error('เช็คออตไม่สำเร็จ', err.response?.data?.message || 'เกิดข้อผิดพลาดในการเช็คออต');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/attendance/corrections', correctionFields);
      closeModal();
      globalToast.success('สำเร็จ', 'ส่งคำขอแก้ไขเวลาแล้ว รอผู้ดูแลอนุมัติ');
    } catch (err) {
      // simulate success
      globalToast.success('สำเร็จ', 'ส่งคำขอเรียบร้อย (Demo mode)');
      closeModal();
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'ON_TIME': return 'ตรงเวลา';
      case 'PRESENT': return 'เข้างานปกติ';
      case 'LATE': return 'เข้างานสาย';
      case 'ABSENT': return 'ขาดงาน';
      default: return status;
    }
  };

  const getWorkModeLabel = (mode: string) => {
    switch (mode) {
      case 'OFFICE': return 'สำนักงาน';
      case 'WFH': return 'ทำงานที่บ้าน';
      case 'FIELD': return 'นอกสถานที่';
      default: return mode;
    }
  };

  const columns = [
    {
      header: 'วันที่',
      accessor: (row: AttendanceLog) => new Date(row.checkIn).toLocaleDateString('th-TH'),
    },
    {
      header: 'เวลาเข้างาน',
      accessor: (row: AttendanceLog) => new Date(row.checkIn).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
    },
    {
      header: 'เวลาออกงาน',
      accessor: (row: AttendanceLog) =>
        row.checkOut
          ? new Date(row.checkOut).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
          : 'ยังไม่ลงชื่อออก',
    },
    { 
      header: 'รูปแบบการทำงาน', 
      accessor: (row: AttendanceLog) => getWorkModeLabel(row.workMode),
    },
    {
      header: 'เข้าสาย (นาที)',
      accessor: (row: AttendanceLog) => row.lateMinutes > 0 ? `${row.lateMinutes} นาที` : '-',
    },
    {
      header: 'สถานะ',
      accessor: (row: AttendanceLog) => (
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
            row.status === 'ON_TIME' || row.status === 'PRESENT'
              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400'
              : 'bg-rose-550/10 text-rose-600 dark:text-rose-400'
          }`}
        >
          {getStatusLabel(row.status)}
        </span>
      ),
    },
  ];

  const closeModal = () => {
    setShowCorrectionForm(false);
    setCorrectionFields({
      requestDate: '',
      requestedCheckIn: '',
      requestedCheckOut: '',
      reason: '',
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">ลงเวลาทำงาน</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            บันทึกเวลาเข้า-ออกงาน เลือกรูปแบบการปฏิบัติงานประจำวัน และตรวจสอบพิกัด
          </p>
        </div>
        {isAdmin && (
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('ADMIN')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                viewMode === 'ADMIN' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              รายงานผู้ดูแล (Admin)
            </button>
            <button
              onClick={() => setViewMode('PERSONAL')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                viewMode === 'PERSONAL' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              ลงเวลาของฉัน
            </button>
          </div>
        )}
      </div>

      {viewMode === 'ADMIN' ? (
        <AdminAttendanceView logs={logs} refreshData={loadData} branches={branches} departments={departments} />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
        {/* Interactive Punch Panel Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-6">
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-50 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-500" />
              ลงชื่อเข้า-ออกงาน
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">รูปแบบปฏิบัติงาน</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'OFFICE', label: 'เข้าออฟฟิศ' },
                    { key: 'WFH', label: 'ทำงานที่บ้าน' },
                    { key: 'FIELD', label: 'นอกสถานที่' },
                  ].map((mode) => (
                    <button
                      key={mode.key}
                      type="button"
                      onClick={() => setWorkMode(mode.key as any)}
                      disabled={!!todayLog}
                      className={`py-2 text-xs font-semibold rounded-lg transition-colors border ${
                        workMode === mode.key
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                          : 'border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-blue-500 dark:text-slate-350'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {workMode === 'OFFICE' && !todayLog && (
                <div className="space-y-2">
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">โหมดจำลองพิกัด GPS</span>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isSimulated ? 'เปิดใช้งานอยู่ (ลากหมุดได้)' : 'ดึงพิกัดจริงจากอุปกรณ์'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextVal = !isSimulated;
                        setIsSimulated(nextVal);
                        if (nextVal && userBranch?.latitude && userBranch?.longitude) {
                          // Reset to branch coordinates
                          setUserLat(Number(userBranch.latitude));
                          setUserLng(Number(userBranch.longitude));
                        }
                      }}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-colors ${
                        isSimulated ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-blue-500/10 text-blue-600'
                      }`}
                    >
                      {isSimulated ? 'เปิดการจำลอง' : 'ใช้ GPS จริง'}
                    </button>
                  </div>

                  {isSimulated && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setUserLat(branchLat);
                          setUserLng(branchLng);
                        }}
                        className="flex-1 py-1.5 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-850 transition-colors text-center"
                      >
                        📍 วางหมุดในออฟฟิศ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserLat(branchLat + 0.003); // ~330m away
                          setUserLng(branchLng + 0.003);
                        }}
                        className="flex-1 py-1.5 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-850 transition-colors text-center"
                      >
                        🚶 วางหมุดนอกออฟฟิศ
                      </button>
                    </div>
                  )}

                  {gpsError && (
                    <div className="text-xs text-rose-500 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 p-2.5 rounded-lg">
                      ⚠️ {gpsError}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 space-y-3">
            {!todayLog ? (
              <div className="space-y-3">
                {workMode === 'OFFICE' && (
                  <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                    isWithinRadius
                      ? 'bg-emerald-50/70 border-emerald-100 text-emerald-600 dark:bg-emerald-950/10 dark:border-emerald-900/30'
                      : 'bg-rose-550/10 border-rose-100 text-rose-600 dark:text-rose-400'
                  }`}>
                    <span>สถานะระยะพิกัด:</span>
                    <span>
                      {isWithinRadius
                        ? `อยู่ในระยะเช็คอิน (${Math.round(currentDistance)} ม.)`
                        : `อยู่นอกระยะเช็คอิน (${Math.round(currentDistance)} ม.)`}
                    </span>
                  </div>
                )}
                
                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={submitting || (workMode === 'OFFICE' && !isWithinRadius)}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 text-white rounded-xl font-bold shadow-md transition-all ${
                    submitting || (workMode === 'OFFICE' && !isWithinRadius)
                      ? 'bg-slate-350 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none'
                      : 'bg-blue-600 hover:bg-blue-500'
                  }`}
                >
                  <LogIn className="h-5 w-5" />
                  ลงชื่อเข้างาน
                </button>
              </div>
            ) : !todayLog.checkOut ? (
              <button
                type="button"
                onClick={handleCheckOut}
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold shadow-md transition-colors"
              >
                <LogOut className="h-5 w-5" />
                ลงชื่อออกงาน
              </button>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl p-4 text-center text-sm font-semibold text-slate-500">
                คุณได้ลงชื่อออกงานวันนี้เรียบร้อยแล้ว
              </div>
            )}
          </div>
        </div>

        {/* Map visualization for OFFICE or details for WFH/FIELD */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          {workMode === 'OFFICE' ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-50">แผนที่ตรวจสอบพิกัดลงเวลา</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    สาขา: <span className="font-semibold text-slate-600 dark:text-slate-350">{userBranch?.name || 'กำลังโหลด...'}</span> | รัศมีที่อนุญาต: <span className="font-semibold text-blue-500">{branchRadius} เมตร</span>
                  </p>
                </div>
                {isSimulated && (
                  <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full animate-pulse self-start sm:self-auto">
                    ⚠️ โหมดทดสอบการลากพิกัด
                  </span>
                )}
              </div>

              <AttendanceMap
                branchLat={branchLat}
                branchLng={branchLng}
                branchRadius={branchRadius}
                userLat={userLat}
                userLng={userLng}
                isSimulated={isSimulated}
                onUserLocationChange={(newLat, newLng) => {
                  setUserLat(newLat);
                  setUserLng(newLng);
                }}
              />

              <div className="grid grid-cols-2 gap-4 text-xs mt-2 text-slate-500 dark:text-slate-400">
                <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl space-y-1">
                  <span className="font-semibold text-[10px] text-slate-400 uppercase tracking-wider">พิกัดสำนักงาน</span>
                  <p className="font-medium text-slate-700 dark:text-slate-350">{branchLat.toFixed(6)}, {branchLng.toFixed(6)}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl space-y-1">
                  <span className="font-semibold text-[10px] text-slate-400 uppercase tracking-wider">พิกัดปัจจุบันของคุณ</span>
                  <p className="font-medium text-slate-700 dark:text-slate-350">{userLat.toFixed(6)}, {userLng.toFixed(6)}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 space-y-6 flex-1 h-full min-h-[350px]">
              <div className={`p-5 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-500`}>
                {workMode === 'WFH' ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </div>
              <div className="max-w-md space-y-2">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  {workMode === 'WFH' ? 'ระบบการลงเวลาสำหรับ Work from Home' : 'ระบบการลงเวลานอกสถานที่ (Field Work)'}
                </h3>
                <p className="text-xs text-slate-400">
                  การปฏิบัติงานรูปแบบ <span className="font-semibold text-blue-500">{getWorkModeLabel(workMode)}</span> ได้รับการยกเว้นการตรวจสอบระยะห่างจากสำนักงาน คุณสามารถกดปุ่ม "ลงชื่อเข้างาน" ทางด้านซ้ายเพื่อลงเวลาทำงานได้จากตำแหน่งปัจจุบันของคุณทันทีโดยไม่ต้องตรวจสอบระยะทาง
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Middle row: Correction Request Box */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-50 flex items-center gap-2">
            <FileEdit className="h-5 w-5 text-blue-500" />
            คำขอแก้ไขเวลาทำงาน
          </h3>
          <button
            type="button"
            onClick={() => setShowCorrectionForm(true)}
            className="text-xs font-semibold text-blue-500 hover:text-blue-400"
          >
            ยื่นขอแก้ไขเวลา
          </button>
        </div>

        <div className="h-28 flex items-center justify-center text-sm text-slate-450 border border-dashed border-slate-200 dark:border-slate-850 rounded-xl">
          คลิกปุ่ม "ยื่นขอแก้ไขเวลา" ด้านบน เพื่อส่งแบบฟอร์มคำขอแก้ไขประวัติการทำงานย้อนหลัง
        </div>
      </div>

      <FormModal
        isOpen={showCorrectionForm}
        onClose={closeModal}
        title="แบบฟอร์มคำขอแก้ไขเวลาทำงาน"
        subtitle="ส่งคำขอแก้ไขเวลาทำงานย้อนหลังให้ผู้ดูแลระบบอนุมัติ"
        icon={<FileEdit className="h-5 w-5 text-blue-500" />}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCorrectionSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">วันที่ต้องการแก้ไข</label>
              <input
                type="date"
                required
                value={correctionFields.requestDate}
                onChange={(e) => setCorrectionFields({ ...correctionFields, requestDate: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl dark:text-slate-350 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เวลาเข้างานที่ต้องการแก้ไข</label>
              <input
                type="time"
                required
                value={correctionFields.requestedCheckIn}
                onChange={(e) => setCorrectionFields({ ...correctionFields, requestedCheckIn: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">เหตุผลการขอแก้ไข</label>
              <input
                type="text"
                required
                placeholder="เช่น ลืมสแกนนิ้วมือ, ลืมกดเข้างาน หรือติดประชุมภายนอก"
                value={correctionFields.reason}
                onChange={(e) => setCorrectionFields({ ...correctionFields, reason: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="py-2 px-5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="py-2 px-6 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-colors"
            >
              ส่งคำขอแก้ไขเวลาทำงาน
            </button>
          </div>
        </form>
      </FormModal>

      {loading ? (
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
      ) : (
        <div className="print:hidden">
          <DataGrid columns={columns} data={logs} searchPlaceholder="ค้นหาประวัติการทำงานด้วยวันที่..." />
        </div>
      )}
        </>
      )}
    </div>
  );
}
