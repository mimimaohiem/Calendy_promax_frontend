"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";

export default function AdminPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAdminAccess = async () => {
      try {
        // Kiểm tra token từ cookie/localStorage
        const token = localStorage.getItem("token");
        
        // Nếu chưa login → quay về trang login
        if (!token) {
          router.push("/login");
          return;
        }

        // Gọi API để verify admin role từ backend
        const response = await authApi.checkAdminAccess();
        
        if (response.status === 'success' && response.data?.isAdmin) {
          // User là admin → cho phép truy cập
          setIsLoading(false);
        } else {
          // Không phải admin → redirect về dashboard ngay lập tức
          router.push("/dashboard");
          return;
        }
      } catch (error) {
        console.error("Admin access check failed:", error);
        // Nếu API lỗi (401, 403) → redirect về dashboard
        router.push("/dashboard");
        return;
      }
    };

    checkAdminAccess();
  }, [router]);

  // Hiển thị loading trong khi check admin access
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-4">Admin Dashboard 👑</h1>
      <p>Welcome, Admin! This is your management panel.</p>
    </div>
  );
}
