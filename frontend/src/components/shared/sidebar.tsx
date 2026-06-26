"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "../../store/auth-store";
import api from "../../lib/api";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  FileSpreadsheet,
  Coins,
  Briefcase,
  Settings,
  LogOut,
  Building,
  Package,
  GraduationCap,
  Megaphone,
  BarChart3,
  Shield,
  Bell,
  FileText,
  X,
} from "lucide-react";

export default function Sidebar({
  isOpen,
  onClose,
}: {
  isOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logoutStore } = useAuthStore();

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.error("Failed to log out:", err);
    } finally {
      logoutStore();
      router.push("/login");
    }
  };

  const navigationGroups = [
    {
      title: "แผงควบคุมหลัก",
      items: [
        {
          name: "แดชบอร์ด",
          href: "/",
          icon: LayoutDashboard,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER", "EMPLOYEE"],
        },
      ],
    },
    {
      title: "การจัดการพนักงาน",
      items: [
        {
          name: "การสรรหาและสัมภาษณ์",
          href: "/recruitment",
          icon: Briefcase,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER"],
        },
        {
          name: "ข้อมูลพนักงาน",
          href: "/employees",
          icon: Users,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER"],
        },
      ],
    },
    {
      title: "การบันทึกเวลาและวันลา",
      items: [
        {
          name: "ลงเวลาทำงาน",
          href: "/attendance",
          icon: CalendarCheck,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER", "EMPLOYEE"],
        },
        {
          name: "การอนุมัติวันลา",
          href: "/leaves",
          icon: FileSpreadsheet,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER"],
        },
      ],
    },
    {
      title: "การเงินและเงินเดือน",
      items: [
        {
          name: "คำนวณเงินเดือน",
          href: "/payroll",
          icon: Coins,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "EMPLOYEE"],
        },
      ],
    },
    {
      title: "จัดการข้อมูลมาสเตอร์",
      items: [
        {
          name: "จัดการผู้ใช้งานระบบ",
          href: "/users",
          icon: Users,
          roles: ["SUPER_ADMIN"],
        },
        {
          name: "จัดการบริษัท",
          href: "/companies",
          icon: Building,
          roles: ["SUPER_ADMIN"],
        },
        {
          name: "จัดการสาขา",
          href: "/branches",
          icon: Building,
          roles: ["SUPER_ADMIN", "HR_ADMIN"],
        },
        {
          name: "จัดการแผนก",
          href: "/departments",
          icon: Users,
          roles: ["SUPER_ADMIN", "HR_ADMIN"],
        },
        {
          name: "จัดการตำแหน่ง",
          href: "/positions",
          icon: Briefcase,
          roles: ["SUPER_ADMIN", "HR_ADMIN"],
        },
      ],
    },
    {
      title: "การประเมินผลงาน",
      items: [
        {
          name: "ตั้งเป้าหมาย & KPI",
          href: "/objectives",
          icon: BarChart3,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER", "EMPLOYEE"],
        },
        {
          name: "ประเมินพนักงาน",
          href: "/reviews",
          icon: FileText,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER"],
        },
      ],
    },
    {
      title: "ระบบสนับสนุนและตั้งค่า",
      items: [
        {
          name: "ทรัพย์สินบริษัท",
          href: "/assets",
          icon: Package,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER"],
        },
        {
          name: "การฝึกอบรม",
          href: "/training",
          icon: GraduationCap,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER"],
        },
        {
          name: "ข่าวประกาศ",
          href: "/announcements",
          icon: Megaphone,
          roles: ["SUPER_ADMIN", "HR_ADMIN", "MANAGER"],
        },
        {
          name: "รายงานสรุป",
          href: "/reports",
          icon: BarChart3,
          roles: ["SUPER_ADMIN", "HR_ADMIN"],
        },
        {
          name: "ประวัติการใช้งานระบบ",
          href: "/audit-logs",
          icon: Shield,
          roles: ["SUPER_ADMIN", "HR_ADMIN"],
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 w-64 h-screen bg-slate-900 text-slate-100 border-r border-slate-800 flex flex-col justify-between p-4 overflow-y-auto transition-transform duration-300 md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-2 py-4 mb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <Building className="h-8 w-8 text-blue-400" />
              <div>
                <h1 className="font-bold text-lg leading-tight">
                  HR Enterprise
                </h1>
                <span className="text-xs text-slate-450">
                  ระบบจัดการงานบุคคล
                </span>
              </div>
            </div>
            {/* Close button on mobile */}
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 md:hidden transition-colors"
              aria-label="Close Sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-4">
            {navigationGroups.map((group) => {
              // Filter items in the group based on user roles
              const filteredItems = group.items.filter(
                (item) => user && item.roles.includes(user.role),
              );

              if (filteredItems.length === 0) return null;

              return (
                <div key={group.title} className="space-y-1">
                  <h3 className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {group.title}
                  </h3>
                  <div className="space-y-0.5">
                    {filteredItems.map((item) => {
                      const isActive = pathname === item.href;
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={onClose}
                          className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                            isActive
                              ? "bg-blue-600 text-white shadow-md"
                              : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                          }`}
                        >
                          <Icon className="h-4.5 w-4.5" />
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-800 pt-4 mt-6">
          {user && (
            <div className="px-2 py-2 mb-4 bg-slate-850/50 rounded-xl border border-slate-800/40">
              <p className="text-xs text-slate-500">เข้าใช้งานโดย</p>
              <p className="text-sm font-semibold truncate text-slate-200">
                {user.email}
              </p>
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">
                {user.role === "SUPER_ADMIN"
                  ? "ผู้ดูแลระบบสูงสุด"
                  : user.role === "HR_ADMIN"
                    ? "เจ้าหน้าที่บุคคล"
                    : user.role === "MANAGER"
                      ? "หัวหน้างาน"
                      : "พนักงานทั่วไป"}
              </span>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-red-400 hover:bg-red-950/20 hover:text-red-300 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            ออกจากระบบ
          </button>
        </div>
      </aside>
    </>
  );
}
