'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../../store/auth-store';
import { Building, ShieldCheck, Lock, Mail, ArrowRight } from 'lucide-react';
import api from '../../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mfaState, setMfaState] = useState<{ required: boolean; tempToken: string | null }>({
    required: false,
    tempToken: null,
  });

  const { register: registerLogin, handleSubmit: handleSubmitLogin } = useForm();
  const { register: registerMfa, handleSubmit: handleSubmitMfa } = useForm();

  const onLoginSubmit = async (data: any) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: data.email,
        password: data.password,
      });

      if (res.data.mfaRequired) {
        setMfaState({
          required: true,
          tempToken: res.data.tempToken,
        });
      } else {
        setAuth(res.data.user, res.data.accessToken);
        router.push('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'การเข้าสู่ระบบล้มเหลว กรุณาตรวจสอบข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  const onMfaSubmit = async (data: any) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/2fa/verify', {
        code: data.code,
        tempToken: mfaState.tempToken,
      });

      setAuth(res.data.user, res.data.accessToken);
      router.push('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'รหัสยืนยันตัวตน 2FA ไม่ถูกต้อง');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Visual background accents */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-indigo-600/10 blur-3xl"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center items-center gap-3 mb-6">
          <Building className="h-10 w-10 text-blue-500" />
          <h2 className="text-3xl font-extrabold text-white tracking-tight">HR Enterprise</h2>
        </div>
      </div>

      <div className="mt-2 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="glassmorphism rounded-2xl py-8 px-6 shadow-2xl border border-slate-800/40">
          {error && (
            <div className="bg-red-950/30 border border-red-900/50 text-red-300 text-sm rounded-xl p-3 mb-6">
              {error}
            </div>
          )}

          {!mfaState.required ? (
            /* Login Form */
            <form onSubmit={handleSubmitLogin(onLoginSubmit)} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">ที่อยู่อีเมล</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="email"
                    required
                    {...registerLogin('email')}
                    placeholder="name@company.com"
                    className="pl-10 pr-4 py-2.5 w-full text-sm bg-slate-900/60 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-white placeholder-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">รหัสผ่าน</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="password"
                    required
                    {...registerLogin('password')}
                    placeholder="••••••••"
                    className="pl-10 pr-4 py-2.5 w-full text-sm bg-slate-900/60 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-white placeholder-slate-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20 disabled:opacity-50"
              >
                {loading ? 'กำลังลงชื่อเข้าใช้งาน...' : 'ลงชื่อเข้าใช้งาน'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            /* 2FA Form */
            <form onSubmit={handleSubmitMfa(onMfaSubmit)} className="space-y-6">
              <div className="text-center">
                <ShieldCheck className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-white mb-1">ยืนยันตัวตนเพิ่มเติม</h3>
                <p className="text-xs text-slate-400">
                  กรุณากรอกรหัสความปลอดภัย 6 หลักจากแอปยืนยันตัวตนของคุณ
                </p>
              </div>

              <div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  {...registerMfa('code')}
                  placeholder="000000"
                  className="py-3 px-4 text-center tracking-widest text-xl font-bold w-full bg-slate-900/60 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-white placeholder-slate-700"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center py-3 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 transition-colors"
              >
                {loading ? 'กำลังยืนยันรหัส...' : 'ยืนยันรหัสความปลอดภัย'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
