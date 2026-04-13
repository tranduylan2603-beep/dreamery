/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  Package, 
  ShoppingCart, 
  Menu,
  X,
  Plus,
  Search,
  Settings,
  Scissors
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Views
import { DashboardView } from './components/DashboardView';
import { BookingsView } from './components/BookingsView';
import { POSView } from './components/POSView';
import { InventoryView } from './components/InventoryView';
import { StaffView } from './components/StaffView';
import { SettingsView } from './components/SettingsView';

// Types
type View = 'dashboard' | 'bookings' | 'staff' | 'inventory' | 'pos' | 'settings';

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'staff';
  photoURL: string;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Internal Profile (No Login Required)
  const profile: UserProfile = {
    uid: 'internal-admin',
    email: 'admin@internal.local',
    displayName: 'Quản trị viên',
    role: 'admin',
    photoURL: 'https://ui-avatars.com/api/?name=Admin&background=f59e0b&color=0f1115'
  };

  // Branding state
  const [branding, setBranding] = useState({
    logoURL: 'https://picsum.photos/seed/dreamery-logo/200/200',
    primaryColor: '#f59e0b', // amber-500
    shopName: 'Dreamery',
    billHeader: 'HÓA ĐƠN THANH TOÁN',
    billFooter: 'Cảm ơn Quý khách! Hẹn gặp lại!',
    billNote: 'Vui lòng kiểm tra kỹ hóa đơn trước khi thanh toán.'
  });

  useEffect(() => {
    // Fetch branding settings
    const unsubBranding = onSnapshot(doc(db, 'settings', 'branding'), (docSnap) => {
      if (docSnap.exists()) {
        setBranding(docSnap.data() as any);
      }
      setLoading(false);
    });

    return () => {
      unsubBranding();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f1115] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Scissors className="w-12 h-12 text-primary" />
        </motion.div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'bookings', label: 'Đặt lịch', icon: Calendar },
    { id: 'pos', label: 'Bán hàng', icon: ShoppingCart },
    { id: 'inventory', label: 'Kho hàng', icon: Package },
    { id: 'staff', label: 'Nhân viên', icon: Users },
  ];

  if (profile?.role === 'admin') {
    navItems.push({ id: 'settings', label: 'Cài đặt', icon: Settings });
  }

  return (
    <div className="min-h-screen bg-[#0f1115] text-gray-100 flex" style={{ '--primary': branding.primaryColor } as any}>
      <style>{`
        .text-primary { color: var(--primary); }
        .bg-primary { background-color: var(--primary); }
        .border-primary { border-color: var(--primary); }
        .hover\\:bg-primary:hover { background-color: var(--primary); }
        .focus\\:border-primary:focus { border-color: var(--primary); }
      `}</style>
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="fixed left-0 top-0 h-full bg-[#16191f] border-r border-white/5 z-50 overflow-hidden"
      >
        <div className="p-6 flex items-center justify-between">
          <AnimatePresence mode="wait">
            {isSidebarOpen && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center space-x-3"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center overflow-hidden border border-white/5">
                  <img 
                    src={branding.logoURL} 
                    alt="Logo" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <span className="font-bold text-xl tracking-tight">{branding.shopName}</span>
              </motion.div>
            )}
          </AnimatePresence>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="mt-8 px-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id as View)}
              className={cn(
                "w-full flex items-center space-x-4 px-4 py-3 rounded-xl transition-all group",
                currentView === item.id 
                  ? "bg-primary text-[#0f1115] font-bold" 
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon className={cn("w-5 h-5", currentView === item.id ? "text-[#0f1115]" : "text-gray-400 group-hover:text-primary")} />
              {isSidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 w-full p-4 space-y-4">
          <div className={cn("flex items-center space-x-3 p-2 rounded-xl bg-white/5", !isSidebarOpen && "justify-center")}>
            <img src={profile?.photoURL} className="w-10 h-10 rounded-full border border-white/10" alt="Avatar" referrerPolicy="no-referrer" />
            {isSidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{profile?.displayName}</p>
                <p className="text-xs text-gray-500 capitalize">{profile?.role}</p>
              </div>
            )}
          </div>
        </div>
      </motion.aside>

      <main className={cn(
        "flex-1 transition-all duration-300",
        isSidebarOpen ? "ml-[280px]" : "ml-[80px]"
      )}>
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-8 bg-[#0f1115]/80 backdrop-blur-xl sticky top-0 z-40">
          <h2 className="text-2xl font-bold capitalize">
            {navItems.find(i => i.id === currentView)?.label}
          </h2>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input 
                type="text" 
                placeholder="Tìm kiếm..." 
                className="bg-white/5 border border-white/10 rounded-full pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-amber-500/50 w-64"
              />
            </div>
            <button className="p-2 bg-primary text-[#0f1115] rounded-full hover:opacity-90 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {currentView === 'dashboard' && <DashboardView />}
              {currentView === 'bookings' && <BookingsView isAdmin={profile?.role === 'admin'} />}
              {currentView === 'pos' && <POSView isAdmin={profile?.role === 'admin'} />}
              {currentView === 'inventory' && <InventoryView isAdmin={profile?.role === 'admin'} />}
              {currentView === 'staff' && <StaffView isAdmin={profile?.role === 'admin'} />}
              {currentView === 'settings' && <SettingsView isAdmin={profile?.role === 'admin'} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

