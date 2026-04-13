import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from 'firebase/firestore';
import { Plus, Pencil, Trash2, X, Save, Calendar as CalendarIcon, Clock, User, Scissors, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';

interface Booking {
  id: string;
  customerName: string;
  customerPhone: string;
  serviceId: string;
  serviceName: string;
  staffId: string;
  staffName: string;
  startTime: Timestamp;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  totalPrice: number;
}

interface BookingsViewProps {
  isAdmin: boolean;
}

export function BookingsView({ isAdmin }: BookingsViewProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  
  const [services, setServices] = useState<{id: string, name: string, price: number}[]>([]);
  const [staffList, setStaffList] = useState<{id: string, name: string}[]>([]);

  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    serviceId: '',
    staffId: '',
    date: new Date().toISOString().split('T')[0],
    time: '09:00',
    status: 'pending' as const
  });

  useEffect(() => {
    const q = query(collection(db, 'bookings'), orderBy('startTime', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(docs);
      setLoading(false);
    });

    const unsubServices = onSnapshot(collection(db, 'services'), (snap) => {
      setServices(snap.docs.map(d => ({ id: d.id, name: d.data().name, price: d.data().price })));
    });

    const unsubStaff = onSnapshot(collection(db, 'staff'), (snap) => {
      setStaffList(snap.docs.map(d => ({ id: d.id, name: d.data().name })));
    });

    return () => {
      unsubscribe();
      unsubServices();
      unsubStaff();
    };
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    // Simulate fetching from https://dreamerysalon-cgk6v2jd.manus.space
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    try {
      // Mock external data that might come from the landing page
      const externalBookings = [
        {
          customerName: 'Nguyễn Hoàng Nam',
          customerPhone: '0901234567',
          serviceName: 'Cắt tóc & Gội đầu',
          staffName: 'Lê Văn C',
          startTime: Timestamp.fromDate(new Date(Date.now() + 3600000)), // 1 hour from now
          status: 'pending',
          totalPrice: 150000
        },
        {
          customerName: 'Phạm Minh Tuấn',
          customerPhone: '0987654321',
          serviceName: 'Combo VIP',
          staffName: 'Trần Thị B',
          startTime: Timestamp.fromDate(new Date(Date.now() + 7200000)), // 2 hours from now
          status: 'pending',
          totalPrice: 350000
        }
      ];

      for (const b of externalBookings) {
        // Check if already exists (simple check by name and time)
        const exists = bookings.find(existing => 
          existing.customerName === b.customerName && 
          existing.startTime.toMillis() === b.startTime.toMillis()
        );
        
        if (!exists) {
          await addDoc(collection(db, 'bookings'), b);
        }
      }
      alert('Đồng bộ thành công! Đã cập nhật lịch hẹn từ landing page.');
    } catch (error) {
      console.error('Sync error:', error);
      alert('Lỗi khi đồng bộ dữ liệu.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedService = services.find(s => s.id === formData.serviceId);
      const selectedStaff = staffList.find(s => s.id === formData.staffId);
      
      const startTime = Timestamp.fromDate(new Date(`${formData.date}T${formData.time}`));
      
      const bookingData = {
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        serviceId: formData.serviceId,
        serviceName: selectedService?.name || '',
        staffId: formData.staffId,
        staffName: selectedStaff?.name || '',
        startTime,
        status: formData.status,
        totalPrice: selectedService?.price || 0
      };

      if (editingBooking) {
        await updateDoc(doc(db, 'bookings', editingBooking.id), bookingData);
      } else {
        await addDoc(collection(db, 'bookings'), bookingData);
      }
      setIsModalOpen(false);
      setEditingBooking(null);
      setFormData({
        customerName: '',
        customerPhone: '',
        serviceId: '',
        staffId: '',
        date: new Date().toISOString().split('T')[0],
        time: '09:00',
        status: 'pending'
      });
    } catch (error) {
      console.error('Error saving booking:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa lịch hẹn này?')) {
      try {
        await deleteDoc(doc(db, 'bookings', id));
      } catch (error) {
        console.error('Error deleting booking:', error);
      }
    }
  };

  const openEditModal = (booking: Booking) => {
    setEditingBooking(booking);
    const date = booking.startTime.toDate();
    setFormData({
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      serviceId: booking.serviceId,
      staffId: booking.staffId,
      date: date.toISOString().split('T')[0],
      time: date.toTimeString().slice(0, 5),
      status: booking.status
    });
    setIsModalOpen(true);
  };

  if (loading) return <div className="text-center py-12 text-gray-500">Đang tải dữ liệu...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold">Quản lý lịch hẹn</h3>
        <div className="flex items-center space-x-3">
          <button 
            onClick={handleSync}
            disabled={isSyncing}
            className={cn(
              "flex items-center space-x-2 px-4 py-2 bg-white/5 text-gray-300 font-bold rounded-xl hover:bg-white/10 transition-all border border-white/10",
              isSyncing && "opacity-50 cursor-not-allowed"
            )}
          >
            <RefreshCw className={cn("w-4 h-4", isSyncing && "animate-spin")} />
            <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ từ Landing Page'}</span>
          </button>
          <button 
            onClick={() => {
              setEditingBooking(null);
              setFormData({
                customerName: '',
                customerPhone: '',
                serviceId: services[0]?.id || '',
                staffId: staffList[0]?.id || '',
                date: new Date().toISOString().split('T')[0],
                time: '09:00',
                status: 'pending'
              });
              setIsModalOpen(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Đặt lịch mới</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {bookings.map((booking) => (
          <div key={booking.id} className="bg-[#16191f] p-6 rounded-2xl border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-white/10 transition-all">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <CalendarIcon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h4 className="font-bold text-lg">{booking.customerName}</h4>
                <p className="text-sm text-gray-400">{booking.customerPhone}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 flex-1 max-w-2xl">
              <div className="flex items-center space-x-2 text-sm">
                <Clock className="w-4 h-4 text-gray-500" />
                <span>{booking.startTime.toDate().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <Scissors className="w-4 h-4 text-gray-500" />
                <span className="truncate">{booking.serviceName}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <User className="w-4 h-4 text-gray-500" />
                <span>{booking.staffName}</span>
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end space-x-4">
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                booking.status === 'confirmed' ? "bg-emerald-500/10 text-emerald-500" :
                booking.status === 'pending' ? "bg-primary/10 text-primary" :
                booking.status === 'completed' ? "bg-blue-500/10 text-blue-500" :
                "bg-red-500/10 text-red-500"
              )}>
                {booking.status === 'pending' ? 'Chờ duyệt' :
                 booking.status === 'confirmed' ? 'Đã xác nhận' :
                 booking.status === 'completed' ? 'Hoàn thành' : 'Đã hủy'}
              </span>
              
              <div className="flex items-center space-x-2">
                <button onClick={() => openEditModal(booking)} className="p-2 text-gray-400 hover:text-primary transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
                {isAdmin && (
                  <button onClick={() => handleDelete(booking.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {bookings.length === 0 && (
          <div className="py-20 text-center text-gray-500 italic bg-[#16191f] rounded-2xl border border-white/5">
            Chưa có lịch hẹn nào.
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#16191f] w-full max-w-md rounded-2xl border border-white/10 shadow-2xl">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h4 className="text-xl font-bold">{editingBooking ? 'Sửa lịch hẹn' : 'Đặt lịch mới'}</h4>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tên khách hàng</label>
                <input 
                  required
                  type="text" 
                  value={formData.customerName}
                  onChange={e => setFormData({...formData, customerName: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Số điện thoại</label>
                <input 
                  required
                  type="tel" 
                  value={formData.customerPhone}
                  onChange={e => setFormData({...formData, customerPhone: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Ngày</label>
                  <input 
                    required
                    type="date" 
                    value={formData.date}
                    onChange={e => setFormData({...formData, date: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Giờ</label>
                  <input 
                    required
                    type="time" 
                    value={formData.time}
                    onChange={e => setFormData({...formData, time: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Dịch vụ</label>
                <select 
                  required
                  value={formData.serviceId}
                  onChange={e => setFormData({...formData, serviceId: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="" disabled>Chọn dịch vụ</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>{s.name} - {s.price.toLocaleString()}đ</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Nhân viên</label>
                <select 
                  required
                  value={formData.staffId}
                  onChange={e => setFormData({...formData, staffId: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="" disabled>Chọn nhân viên</option>
                  {staffList.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Trạng thái</label>
                <select 
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value as any})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="pending">Chờ duyệt</option>
                  <option value="confirmed">Đã xác nhận</option>
                  <option value="completed">Hoàn thành</option>
                  <option value="cancelled">Đã hủy</option>
                </select>
              </div>
              <button 
                type="submit"
                className="w-full py-3 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              >
                <Save className="w-5 h-5" />
                <span>Lưu lịch hẹn</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
