import React from "react";
import { getLoginUrl } from "../const";

const Login: React.FC = () => {
  const handleLogin = () => {
    // Redirect user ke Auth Portal menggunakan URL yang di-generate di const.ts
    window.location.href = getLoginUrl();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <div className="p-8 bg-white rounded-xl shadow-lg text-center max-w-sm w-full border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Yare! Cafe</h1>
        <p className="text-sm text-gray-500 mb-8">
          Sistem Manajemen Cafe & Kasir
        </p>
        <button
          onClick={handleLogin}
          className="w-full py-2.5 px-4 bg-cafe-600 hover:bg-cafe-700 text-white font-semibold rounded-lg transition-colors"
        >
          Login dengan Auth Portal
        </button>
      </div>
    </div>
  );
};

export default Login;