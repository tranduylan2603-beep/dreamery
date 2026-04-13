import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy, limit, where, Timestamp, getDocs } from 'firebase/firestore';
import { DollarSign, Clock, Users, Package, TrendingUp, Calendar as CalendarIcon, BarChart3 } from 'lucide-react';
import { cn } from '../lib/utils';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

type Period = 'day' | 'month' | 'quarter';

export function DashboardView() {
  const [period, setPeriod] = useState<Period>('day');
  const [salesData, setSalesData] = useState<any[]>([]);
  const [stats, setStats] = useState([
    { label: 'Doanh thu hôm nay', value: '0đ', icon: DollarSign, color: 'text-emerald-500' },
    { label: 'Lịch hẹn hôm nay', value: '0', icon: Clock, color: 'text-primary' },
    { label: 'Khách hàng mới', value: '0', icon: Users, color: 'text-blue-500' },
    { label: 'Sản phẩm sắp hết', value: '0', icon: Package, color: 'text-red-500' },
  ]);

  const [upcomingBookings, setUpcomingBookings] = useState<any[]>([]);
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [allSales, setAllSales] = useState<any[]>([]);

  useEffect(() => {
    // Today's boundaries
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStart = Timestamp.fromDate(today);

    // 1. Fetch Today's Sales for Revenue
    const salesQuery = query(
      collection(db, 'sales'), 
      where('timestamp', '>=', todayStart),
      orderBy('timestamp', 'desc')
    );
    
    const unsubSales = onSnapshot(salesQuery, (snap) => {
      const totalRevenue = snap.docs.reduce((sum, doc) => sum + (doc.data().totalAmount || 0), 0);
      setRecentSales(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      setStats(prev => prev.map(s => 
        s.label === 'Doanh thu hôm nay' ? { ...s, value: `${totalRevenue.toLocaleString()}đ` } : s
      ));
    });

    // Fetch all sales for statistics
    const allSalesQuery = query(collection(db, 'sales'), orderBy('timestamp', 'asc'));
    const unsubAllSales = onSnapshot(allSalesQuery, (snap) => {
      setAllSales(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // 2. Fetch Today's Bookings
    const bookingsQuery = query(
      collection(db, 'bookings'),
      where('startTime', '>=', todayStart),
      orderBy('startTime', 'asc'),
      limit(5)
    );

    const unsubBookings = onSnapshot(bookingsQuery, (snap) => {
      const docs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUpcomingBookings(docs);
      
      setStats(prev => prev.map(s => 
        s.label === 'Lịch hẹn hôm nay' ? { ...s, value: snap.size.toString() } : s
      ));
    });

    // 3. Fetch Low Stock Products
    const productsQuery = query(collection(db, 'products'), where('stock', '<=', 5));
    const unsubProducts = onSnapshot(productsQuery, (snap) => {
      setStats(prev => prev.map(s => 
        s.label === 'Sản phẩm sắp hết' ? { ...s, value: snap.size.toString() } : s
      ));
    });

    return () => {
      unsubSales();
      unsubAllSales();
      unsubBookings();
      unsubProducts();
    };
  }, []);

  const chartData = useMemo(() => {
    const data: { [key: string]: number } = {};
    const now = new Date();

    allSales.forEach(sale => {
      const date = sale.timestamp.toDate();
      let key = '';

      if (period === 'day') {
        // Last 7 days
        const diff = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
        if (diff <= 7) {
          key = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
        }
      } else if (period === 'month') {
        // This year's months
        if (date.getFullYear() === now.getFullYear()) {
          key = `Tháng ${date.getMonth() + 1}`;
        }
      } else if (period === 'quarter') {
        // This year's quarters
        if (date.getFullYear() === now.getFullYear()) {
          const quarter = Math.floor(date.getMonth() / 3) + 1;
          key = `Quý ${quarter}`;
        }
      }

      if (key) {
        data[key] = (data[key] || 0) + (sale.totalAmount || 0);
      }
    });

    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [allSales, period]);

  const periodStats = useMemo(() => {
    const now = new Date();
    let total = 0;
    let count = 0;

    allSales.forEach(sale => {
      const date = sale.timestamp.toDate();
      let match = false;

      if (period === 'day') {
        match = date.toDateString() === now.toDateString();
      } else if (period === 'month') {
        match = date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      } else if (period === 'quarter') {
        const currentQuarter = Math.floor(now.getMonth() / 3);
        const saleQuarter = Math.floor(date.getMonth() / 3);
        match = currentQuarter === saleQuarter && date.getFullYear() === now.getFullYear();
      }

      if (match) {
        total += sale.totalAmount || 0;
        count++;
      }
    });

    return { total, count };
  }, [allSales, period]);

  return (
    <div className="space-y-8 pb-12">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-[#16191f] p-6 rounded-2xl border border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <div className={cn("p-3 rounded-xl bg-white/5", stat.color)}>
                <stat.icon className="w-6 h-6" />
              </div>
              <span className="text-xs text-emerald-500 font-medium">Real-time</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">{stat.label}</p>
              <p className="text-2xl font-bold mt-1">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Revenue Statistics & Chart */}
      <div className="bg-[#16191f] p-8 rounded-3xl border border-white/5 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-xl font-bold flex items-center space-x-2">
              <BarChart3 className="w-6 h-6 text-primary" />
              <span>Thống kê doanh thu</span>
            </h3>
            <p className="text-sm text-gray-500">Theo dõi hiệu quả kinh doanh của bạn</p>
          </div>
          
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
            {(['day', 'month', 'quarter'] as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  "px-6 py-2 rounded-lg text-sm font-bold transition-all",
                  period === p 
                    ? "bg-primary text-[#0f1115] shadow-lg" 
                    : "text-gray-400 hover:text-white"
                )}
              >
                {p === 'day' ? 'Ngày' : p === 'month' ? 'Tháng' : 'Quý'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="#6b7280" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                  dy={10}
                />
                <YAxis 
                  stroke="#6b7280" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
                />
                <Tooltip 
                  cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }}
                  contentStyle={{ 
                    backgroundColor: '#16191f', 
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                  formatter={(value: number) => [`${value.toLocaleString()}đ`, 'Doanh thu']}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="var(--primary)" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-6">
            <div className="bg-white/5 p-6 rounded-2xl border border-white/5 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-emerald-500/10 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                </div>
                <span className="text-sm text-gray-400">Tổng doanh thu {period === 'day' ? 'hôm nay' : period === 'month' ? 'tháng này' : 'quý này'}</span>
              </div>
              <p className="text-3xl font-black text-white">{periodStats.total.toLocaleString()}đ</p>
              <div className="flex items-center space-x-2 text-xs text-emerald-500">
                <TrendingUp className="w-3 h-3" />
                <span>Tăng trưởng ổn định</span>
              </div>
            </div>

            <div className="bg-white/5 p-6 rounded-2xl border border-white/5 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <CalendarIcon className="w-5 h-5 text-blue-500" />
                </div>
                <span className="text-sm text-gray-400">Số lượng hóa đơn</span>
              </div>
              <p className="text-3xl font-black text-white">{periodStats.count}</p>
              <p className="text-xs text-gray-500">Giao dịch đã hoàn thành</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#16191f] p-6 rounded-2xl border border-white/5">
          <h3 className="text-lg font-bold mb-6">Lịch hẹn sắp tới</h3>
          <div className="space-y-4">
            {upcomingBookings.map((booking) => (
              <div key={booking.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold uppercase">
                    {booking.customerName?.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold">{booking.customerName}</p>
                    <p className="text-xs text-gray-500">{booking.serviceName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">
                    {booking.startTime?.toDate().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className={cn(
                    "text-xs font-medium",
                    booking.status === 'confirmed' ? "text-emerald-500" : "text-primary"
                  )}>
                    {booking.status === 'confirmed' ? 'Đã xác nhận' : 'Đang chờ'}
                  </p>
                </div>
              </div>
            ))}
            {upcomingBookings.length === 0 && (
              <p className="text-center py-8 text-gray-500 italic">Không có lịch hẹn nào sắp tới.</p>
            )}
          </div>
        </div>
        
        <div className="bg-[#16191f] p-6 rounded-2xl border border-white/5">
          <h3 className="text-lg font-bold mb-6">Hoạt động gần đây</h3>
          <div className="space-y-6">
            {recentSales.slice(0, 5).map((sale) => (
              <div key={sale.id} className="flex space-x-4">
                <div className="relative">
                  <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                  <div className="absolute top-4 left-1 w-[1px] h-full bg-white/10" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-300">
                    <span className="font-bold text-white">{sale.staffName}</span> đã hoàn thành hóa đơn 
                    <span className="text-primary font-bold ml-1">#{sale.id.slice(-6).toUpperCase()}</span>
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs text-gray-500">
                      {sale.timestamp?.toDate().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-xs font-bold text-emerald-500">+{sale.totalAmount?.toLocaleString()}đ</p>
                  </div>
                </div>
              </div>
            ))}
            {recentSales.length === 0 && (
              <p className="text-center py-8 text-gray-500 italic">Chưa có hoạt động nào hôm nay.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

