import React, { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp';
import { Coffee, ShieldCheck, User as UserIcon, LogIn, ChevronRight, UserPlus, ArrowLeft, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { APP_LOGO_URL } from '../constants';

const LoginView: React.FC = () => {
  const { 
    login, 
    loginVerifyOtp, 
    register, 
    authError, 
    sendOtp, 
    verifyOtp, 
    passwordReset, 
    clearAuthError, 
    isLoading 
  } = useApp();

  const [isRegister, setIsRegister] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  
  // Forgot password states
  const [otpSent, setOtpSent] = useState(false); 
  const [otp, setOtp] = useState(''); 
  const [newPassword, setNewPassword] = useState(''); 

  // Regular Login multi-step states
  const [isLoginOtpStep, setIsLoginOtpStep] = useState(false);
  const [loginOtp, setLoginOtp] = useState('');

  // Sesi inputs
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  
  // Custom alerts
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // 60-Second Resend Cooldown Management
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown(c => c - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setMessage('');
    try {
      if (isForgotPassword) {
        if (!username || !email) {
          setError('Username dan Email wajib diisi.');
          return;
        }
        await sendOtp(username, email);
        setMessage('Kode verifikasi baru telah dikirim ke email Anda.');
      } else {
        if (!username || !email || !password) {
          setError('Kredensial login tidak lengkap.');
          return;
        }
        const success = await login(username, email, password);
        if (success) {
          setMessage('Kode OTP verifikasi masuk baru telah dikirim ke email Anda.');
        }
      }
      setResendCooldown(60);
    } catch (err: any) {
      setError(err.message || 'Gagal mengirimkan ulang kode OTP.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      if (!otpSent) {
        // Step 1: Send OTP
        if (!username || !email) throw new Error('Username dan email wajib diisi');
        await sendOtp(username, email);
        setOtpSent(true);
        setResendCooldown(60);
        setMessage('Kode verifikasi telah dikirim ke email Anda.');
      } else {
        // Step 2: Verify OTP and Reset
        if (!otp || !newPassword) throw new Error('OTP dan Password baru wajib diisi');
        const isValid = await verifyOtp(email, otp);
        if (!isValid) throw new Error('OTP salah atau kadaluwarsa');
        
        await passwordReset(email, newPassword);
        setMessage('Password berhasil direset. Silakan login kembali.');
        setOtpSent(false);
        setIsForgotPassword(false);
        setOtp('');
        setNewPassword('');
      }
    } catch (err: any) {
      console.error(err);
      let friendlyError = err.message || 'Gagal mereset password';
      if (err.message === 'auth/user-not-found') {
        friendlyError = 'Akun tidak ditemukan. Harap periksa kembali username dan email Anda.';
      } else if (err.message === 'auth/email-not-match') {
        friendlyError = 'Username / email tidak cocok dengan data pendaftaran Anda.';
      } else if (err.message === 'auth/otp-invalid' || err.message?.includes('OTP salah')) {
        friendlyError = 'Kode OTP salah, gagal diverifikasi, atau telah kedaluwarsa.';
      }
      setError(friendlyError);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isForgotPassword) {
      return handleResetPassword(e);
    }
    setError('');
    setMessage('');
    clearAuthError();
    
    if (isRegister) {
      if (!username || !email) {
        setError('Username dan Email wajib diisi');
        return;
      }
      if (!password) {
        setError('Password wajib diisi');
        return;
      }
      
      const success = await register(username, password, email);
      if (!success && !authError) {
        setError('Gagal mendaftar akun baru.');
      }
    } else {
      if (!username || !email || !password) {
        setError('Username, Email, dan Password wajib diisi');
        return;
      }

      if (!isLoginOtpStep) {
        // Step 1: Credentials checking
        const otpRequired = await login(username, email, password);
        if (otpRequired) {
          setIsLoginOtpStep(true);
          setResendCooldown(60);
          setMessage('Sandi Benar! Kode verifikasi OTP 6 digit telah dikirim ke email Anda.');
        } else if (!authError) {
          setError('Kredensial atau Password salah.');
        }
      } else {
        // Step 2: Try verifying the OTP to complete login
        if (!loginOtp) {
          setError('Silakan masukkan 6 digit OTP verifikasi.');
          return;
        }
        const verified = await loginVerifyOtp(username, email, loginOtp, password);
        if (!verified) {
          if (!authError) setError('Kode OTP salah atau kedaluwarsa.');
        }
      }
    }
  };

  const handleBackToLogin = () => {
    setIsForgotPassword(false);
    setIsLoginOtpStep(false);
    setOtpSent(false);
    setLoginOtp('');
    setOtp('');
    setError('');
    setMessage('');
    clearAuthError();
  };

  return (
    <div className="min-h-screen bg-cream-50 flex items-center justify-center p-4">
      <motion.div 
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white border border-coffee-100 p-8 md:p-10 rounded-[2.5rem] shadow-xl shadow-coffee-900/5"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-cream-50 text-white rounded-2xl flex items-center justify-center mb-4 overflow-hidden border border-coffee-100 shadow-inner">
            <img src={APP_LOGO_URL} alt="Logo" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl font-black text-coffee-900 tracking-tighter uppercase italic text-center">
            BossKasir
          </h1>
          <p className="text-coffee-400 text-xs font-bold mt-1 tracking-widest uppercase text-center">
            {isForgotPassword 
              ? (otpSent ? 'Langkah 2: Reset Password' : 'Langkah 1: Lupa Password') 
              : isRegister 
                ? 'Buat Akun Baru' 
                : isLoginOtpStep 
                  ? 'Verifikasi OTP Masuk' 
                  : 'Selamat Datang Kembali'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {/* Lupa Password Form */}
            {isForgotPassword && (
              <motion.div 
                key="forgot-step"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4"
              >
                {!otpSent ? (
                  <>
                    <p className="text-xs text-coffee-500 font-bold mb-2 leading-relaxed">
                      Masukkan Username dan Email Anda. Kami akan mengirimkan kode verifikasi OTP 6 digit.
                    </p>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 ml-1">Username</label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username_kamu"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 focus:outline-none focus:border-coffee-500 transition-all text-sm font-bold text-coffee-900 placeholder:text-coffee-300"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 ml-1">Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="budi@gmail.com"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 focus:outline-none focus:border-coffee-500 transition-all text-sm font-bold text-coffee-900 placeholder:text-coffee-300"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-coffee-500 font-bold mb-2 leading-relaxed">
                      Masukkan 6 digit kode OTP yang dikirim serta sandi baru Anda.
                    </p>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 ml-1">Kode OTP Reset</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="••••••"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 text-center tracking-[0.5em] text-lg font-black text-coffee-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 ml-1">Password Baru</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Sandi baru Anda"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 focus:outline-none focus:border-coffee-500 transition-all text-sm font-bold text-coffee-900 placeholder:text-coffee-300"
                      />
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* Normal Login/Register or Login Step 2 OTP Fields */}
            {!isForgotPassword && (
              <motion.div 
                key={isLoginOtpStep ? "login-otp" : "login-normal"}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {isLoginOtpStep ? (
                  <>
                    <p className="text-xs text-coffee-500 font-bold mb-2 leading-relaxed text-center">
                      Keamanan Tinggi Aktif! Masukkan 6 digit Kode OTP verifikasi masuk yang baru saja dikirim ke email <b>{email}</b>.
                    </p>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 flex justify-center">Masukkan Kode OTP 6 Digit</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={loginOtp}
                        onChange={(e) => setLoginOtp(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="••••••"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 text-center tracking-[0.5em] text-2xl font-black text-coffee-900 placeholder:text-coffee-200 shadow-inner focus:outline-none focus:border-coffee-500"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 ml-1">Username</label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username_kamu"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 focus:outline-none focus:border-coffee-500 transition-all text-sm font-bold text-coffee-900 placeholder:text-coffee-300"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 ml-1">Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="budi@gmail.com"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 focus:outline-none focus:border-coffee-500 transition-all text-sm font-bold text-coffee-900 placeholder:text-coffee-300"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-coffee-400 ml-1">Password</label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-3 rounded-2xl bg-cream-50 border border-coffee-100 focus:outline-none focus:border-coffee-500 transition-all text-sm font-bold text-coffee-900 placeholder:text-coffee-300"
                      />
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Feedback messages */}
          {(error || authError || message) && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`${message ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-500 border-red-100'} p-3 rounded-2xl text-xs font-bold text-center border`}
            >
              {message || error || authError}
            </motion.div>
          )}

          {/* Cooldown Resend Area */}
          {((isLoginOtpStep) || (isForgotPassword && otpSent)) && (
            <div className="flex justify-between items-center text-xs mt-2 px-1">
              <span className="text-coffee-400 font-bold">Tidak menerima email?</span>
              <button
                type="button"
                disabled={resendCooldown > 0}
                onClick={handleResendOtp}
                className="text-coffee-800 font-black hover:underline disabled:text-coffee-300 flex items-center gap-1"
              >
                <RefreshCw size={10} className={resendCooldown > 0 ? "animate-spin" : ""} />
                {resendCooldown > 0 ? `Kirim Ulang (${resendCooldown}s)` : 'Kirim Ulang OTP'}
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-coffee-800 hover:bg-coffee-900 disabled:opacity-50 disabled:cursor-not-allowed text-cream-50 py-4 mt-2 rounded-2xl font-black text-sm tracking-widest transition-all flex items-center justify-center gap-3 shadow-lg shadow-coffee-800/20 active:scale-95"
          >
            {isLoading 
              ? 'MEMPROSES...' 
              : isForgotPassword 
                ? (otpSent ? 'RESET PASSWORD' : 'KIRIM RESET LINK') 
                : isRegister 
                  ? <><UserPlus size={18} /> DAFTAR SEKARANG</> 
                  : isLoginOtpStep 
                    ? <><ShieldCheck size={18} /> VERIFIKASI SEKARANG</> 
                    : <><LogIn size={18} /> MASUK APLIKASI</>}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-coffee-50 text-center">
          {(!isForgotPassword && !isLoginOtpStep) && (
            <>
              <p className="text-coffee-400 text-xs font-bold tracking-tight">
                {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}
              </p>
              <button 
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError('');
                  setMessage('');
                  clearAuthError();
                }}
                className="text-coffee-800 text-sm font-black mt-2 hover:text-coffee-900 transition-colors underline decoration-2 underline-offset-4"
              >
                {isRegister ? 'Login di sini' : 'Daftar akun baru'}
              </button>
            </>
          )}

          {/* Back Action buttons for OTP modes */}
          {(isForgotPassword || isLoginOtpStep) && (
            <button
              onClick={handleBackToLogin}
              className="text-coffee-600 text-xs font-black hover:text-coffee-800 transition-colors flex items-center justify-center gap-1 mx-auto"
            >
              <ArrowLeft size={12} /> Kembali ke halaman Login
            </button>
          )}

          {(!isForgotPassword && !isRegister && !isLoginOtpStep) && (
            <div className="mt-4">
              <button
                onClick={() => {
                  setIsForgotPassword(true);
                  setError('');
                  setMessage('');
                }}
                className="text-coffee-500 text-xs font-bold hover:text-coffee-700 transition-colors"
                id="forgot_password_btn"
              >
                Lupa password?
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default LoginView;
