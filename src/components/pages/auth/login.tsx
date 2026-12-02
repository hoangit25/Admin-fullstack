import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../../utils/api';
import { useAuthStore, checkIsAdmin } from '../../store/auth';

interface LoginFormData {
  username?: string;
  password?: string;
  rememberMe?: boolean;
}

export const ModernLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const setUser = useAuthStore((s) => s.setUser);

  const initialError = location.state?.errorMessage || '';

  const [formData, setFormData] = useState<LoginFormData>({
    username: '',
    password: '',
    rememberMe: true,
  });

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>(initialError);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    if (errorMessage) setErrorMessage('');
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      const emailOrUsername = (formData.username || '').trim();
      const password = formData.password || '';

      if (!emailOrUsername || !password) {
        setErrorMessage('Vui lòng nhập đầy đủ Email và Mật khẩu.');
        setIsLoading(false);
        return;
      }

      // Gọi API đăng nhập backend
      const res = await api.post('/auth/login', {
        email: emailOrUsername,
        password: password,
      });

      const responseData = res?.data || res;
      const user = responseData?.user;
      const accessToken = responseData?.accessToken || responseData?.token;

      if (!user || !accessToken) {
        throw new Error('Phản hồi đăng nhập không hợp lệ từ máy chủ.');
      }

      // Kiểm tra vai trò quyền hạn: Chỉ cho phép admin hoặc super-admin
      const isAdminOrSuperAdmin = checkIsAdmin(user);

      if (!isAdminOrSuperAdmin) {
        setErrorMessage(
          'Từ chối truy cập! Tài khoản của bạn không có quyền Quản trị viên (Admin / Super Admin) để đăng nhập vào trang quản trị.'
        );
        setIsLoading(false);
        return;
      }

      // Đăng nhập hợp lệ: Lưu store và chuyển hướng
      setAccessToken(accessToken);
      setUser(user);

      const from =
        location.state?.from?.pathname
          ? `${location.state.from.pathname}${location.state.from.search || ''}`
          : '/admin';

      navigate(from, { replace: true });
    } catch (err: any) {
      console.error('Login error:', err);
      setErrorMessage(
        err.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại email và mật khẩu.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#0f172a] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans overflow-hidden select-none">
      {/* Dynamic Background Elements (Hạt sáng chuyển động nền) */}
      <div className="absolute top-1/4 -left-20 w-72 h-72 sm:w-96 sm:h-96 bg-blue-600/30 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-72 h-72 sm:w-96 sm:h-96 bg-cyan-500/25 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-600/20 rounded-full blur-[140px] pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-5xl flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-16 z-10">
        {/* Left Side: Illustration / Banner Section */}
        <div className="w-full lg:w-1/2 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
          <div className="relative w-full max-w-md lg:max-w-xl group">
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-3xl blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>
            <div className="relative bg-slate-900/40 backdrop-blur-xl border border-white/10 p-6 sm:p-8 rounded-3xl">
              <div className="w-full aspect-[4/3] rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 flex flex-col items-center justify-center p-6 text-center border border-white/5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30 mb-4">
                  <svg className="w-9 h-9 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-white mb-1">Cổng Quản Trị Hệ Thống</h3>
                <p className="text-xs text-slate-400 max-w-xs">
                  Chỉ tài khoản Quản trị viên (Admin hoặc Super Admin) mới được phép đăng nhập và thao tác dữ liệu.
                </p>
              </div>
            </div>
          </div>

          <div className="hidden sm:block space-y-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Hệ thống Quản trị Bán hàng & Phân quyền
            </h2>
            <p className="text-sm text-slate-400 max-w-md">
              Truy cập nhanh chóng, bảo mật cao và phân quyền quản lý chặt chẽ theo vai trò (RBAC).
            </p>
          </div>
        </div>

        {/* Right Side: Modern Glass Card */}
        <div className="w-full max-w-md bg-white/[0.07] backdrop-blur-2xl border border-white/15 rounded-3xl p-6 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.4)] relative overflow-hidden">
          {/* Header */}
          <div className="mb-6 text-center space-y-2">
            <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 mb-2">
              <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11 shadow-smM11 11v-5a2 2 0 012-2h2a2 2 0 012 2v5m-6 0h6" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wide uppercase bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
              Xác thực tài khoản Admin
            </h1>
            <p className="text-xs text-slate-400">Vui lòng đăng nhập tài khoản Quản trị để tiếp tục</p>
          </div>

          {/* Error Alert Box */}
          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-start space-x-2 animate-fadeIn">
              <svg className="w-4 h-4 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username/Email Input Group */}
            <div className="space-y-1.5">
              <label htmlFor="username" className="text-xs font-semibold text-slate-300 ml-1">
                Email hoặc Tên tài khoản
              </label>
              <div className="relative flex items-center group">
                <div className="absolute left-3.5 text-slate-400 group-focus-within:text-cyan-400 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="admin@example.com"
                  className="w-full pl-11 pr-4 py-3 bg-slate-900/50 border border-white/10 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-200"
                />
              </div>
            </div>

            {/* Password Input Group */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-semibold text-slate-300 ml-1">
                Mật khẩu
              </label>
              <div className="relative flex items-center group">
                <div className="absolute left-3.5 text-slate-400 group-focus-within:text-cyan-400 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-11 py-3 bg-slate-900/50 border border-white/10 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-200"
                />
                {/* Show/Hide Password Toggle */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Remember & Links */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center text-slate-300 cursor-pointer hover:text-white transition-colors">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-white/20 bg-slate-900/50 text-cyan-500 focus:ring-cyan-400 focus:ring-offset-slate-900 cursor-pointer"
                />
                <span className="ml-2">Ghi nhớ đăng nhập</span>
              </label>

              <span className="text-slate-500 text-[11px]">Hệ thống RBAC nội bộ</span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 mt-2 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:opacity-90 active:scale-[0.98] text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/25 text-sm tracking-wider uppercase transition-all duration-200 flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>ĐANG XÁC THỰC...</span>
                </>
              ) : (
                <span>ĐĂNG NHẬP VÀO ADMIN</span>
              )}
            </button>

            {/* Footer Support Info */}
            <div className="text-center pt-2">
              <span className="text-xs text-slate-400">Tài khoản được cấp quyền bởi Super Admin</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ModernLoginPage;
