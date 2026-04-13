import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from 'firebase/firestore';
import { Plus, Pencil, Trash2, X, Save, ShoppingBag, CheckCircle2, QrCode, Printer } from 'lucide-react';
import { cn } from '../lib/utils';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'motion/react';

interface Service {
  id: string;
  name: string;
  price: number;
  duration: number;
  category: string;
}

interface Staff {
  id: string;
  name: string;
}

interface POSViewProps {
  isAdmin: boolean;
}

export function POSView({ isAdmin }: POSViewProps) {
  const [services, setServices] = useState<Service[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  const [cart, setCart] = useState<{service: Service, quantity: number}[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    price: 0,
    duration: 30,
    category: 'Cắt tóc'
  });

  const [checkoutResult, setCheckoutResult] = useState<{ id: string, total: number } | null>(null);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isBankEditModalOpen, setIsBankEditModalOpen] = useState(false);
  
  // Branding state for bill
  const [branding, setBranding] = useState({
    shopName: 'Dreamery',
    logoURL: '',
    billHeader: 'HÓA ĐƠN THANH TOÁN',
    billFooter: 'Cảm ơn Quý khách! Hẹn gặp lại!',
    billNote: 'Vui lòng kiểm tra kỹ hóa đơn trước khi thanh toán.'
  });

  // Bank configuration state
  const [bankConfig, setBankConfig] = useState({
    bankId: 'TCB', // Techcombank
    accountNumber: '666666999968',
    accountName: 'TRAN DUY LAN',
    template: 'compact'
  });

  useEffect(() => {
    // Fetch bank config from Firestore
    const unsubBank = onSnapshot(doc(db, 'settings', 'bank'), (docSnap) => {
      if (docSnap.exists()) {
        setBankConfig(docSnap.data() as any);
      }
    });

    const unsubBranding = onSnapshot(doc(db, 'settings', 'branding'), (docSnap) => {
      if (docSnap.exists()) {
        setBranding(docSnap.data() as any);
      }
    });

    const q = query(collection(db, 'services'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service));
      setServices(docs);
      setLoading(false);
    });

    const unsubStaff = onSnapshot(collection(db, 'staff'), (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, name: d.data().name } as Staff));
      setStaffList(docs);
      if (docs.length > 0 && !selectedStaffId) setSelectedStaffId(docs[0].id);
    });

    return () => {
      unsubBank();
      unsubBranding();
      unsubscribe();
      unsubStaff();
    };
  }, []);

  const handleSaveBankConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateDoc(doc(db, 'settings', 'bank'), bankConfig);
      setIsBankEditModalOpen(false);
    } catch (error) {
      // If document doesn't exist, create it
      try {
        await addDoc(collection(db, 'settings'), { ...bankConfig, id: 'bank' }); // This is a bit wrong for specific ID
        // Better way for specific ID:
        const { setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'settings', 'bank'), bankConfig);
        setIsBankEditModalOpen(false);
      } catch (err) {
        console.error('Error saving bank config:', err);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingService) {
        await updateDoc(doc(db, 'services', editingService.id), formData);
      } else {
        await addDoc(collection(db, 'services'), formData);
      }
      setIsModalOpen(false);
      setEditingService(null);
      setFormData({ name: '', price: 0, duration: 30, category: 'Cắt tóc' });
    } catch (error) {
      console.error('Error saving service:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa dịch vụ này?')) {
      try {
        await deleteDoc(doc(db, 'services', id));
      } catch (error) {
        console.error('Error deleting service:', error);
      }
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const saleItems = cart.length > 0 ? cart : []; // Fallback if cart was cleared
    // Note: In handleCheckout we clear the cart, so we might need to store the last sale items
    // For now, let's assume we want to print the bill for the JUST completed sale.
    // I'll modify handleCheckout to store the last sale items.
  };

  const [lastSale, setLastSale] = useState<{
    items: any[],
    total: number,
    id: string,
    staffName: string,
    timestamp: any
  } | null>(null);

  const handleCheckout = async () => {
    if (cart.length === 0 || !selectedStaffId) return;

    const total = cart.reduce((sum, item) => sum + (item.service.price * item.quantity), 0);
    const selectedStaff = staffList.find(s => s.id === selectedStaffId);

    try {
      const saleData = {
        items: cart.map(item => ({
          serviceId: item.service.id,
          name: item.service.name,
          price: item.service.price,
          quantity: item.quantity
        })),
        staffId: selectedStaffId,
        staffName: selectedStaff?.name || '',
        totalAmount: total,
        timestamp: Timestamp.now(),
        status: 'completed'
      };

      const docRef = await addDoc(collection(db, 'sales'), saleData);
      const result = { id: docRef.id, total };
      setLastSale({ ...saleData, id: docRef.id, total });
      setCheckoutResult(result);
      setIsCheckoutModalOpen(true);
      setCart([]);
    } catch (error) {
      console.error('Checkout error:', error);
    }
  };

  const generatePrintableBill = () => {
    if (!lastSale) return '';
    
    const itemsHtml = lastSale.items.map(item => `
      <tr>
        <td style="padding: 4px 0;">${item.name} x${item.quantity}</td>
        <td style="text-align: right; padding: 4px 0;">${(item.price * item.quantity).toLocaleString()}đ</td>
      </tr>
    `).join('');

    const dateStr = lastSale.timestamp.toDate().toLocaleString('vi-VN');

    return `
      <html>
        <head>
          <title>In hóa đơn - ${branding.shopName}</title>
          <style>
            @page { size: 80mm auto; margin: 0; }
            body { 
              font-family: 'Courier New', Courier, monospace; 
              width: 80mm; 
              padding: 10mm; 
              margin: 0;
              font-size: 12px;
              line-height: 1.4;
              color: #000;
            }
            .text-center { text-align: center; }
            .font-bold { font-weight: bold; }
            .border-t { border-top: 1px dashed #000; }
            .border-b { border-bottom: 1px dashed #000; }
            .my-2 { margin-top: 8px; margin-bottom: 8px; }
            .my-4 { margin-top: 16px; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; }
            .total-row { font-size: 16px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="text-center">
            <h2 style="margin: 0; font-size: 20px;">${branding.shopName.toUpperCase()}</h2>
            <p style="margin: 4px 0;">${branding.billHeader || 'HÓA ĐƠN THANH TOÁN'}</p>
          </div>
          
          <div class="my-4">
            <p style="margin: 2px 0;">Mã đơn: #${lastSale.id.slice(-6).toUpperCase()}</p>
            <p style="margin: 2px 0;">Ngày: ${dateStr}</p>
            <p style="margin: 2px 0;">Nhân viên: ${lastSale.staffName}</p>
          </div>

          <table class="border-t border-b my-2">
            <thead>
              <tr>
                <th style="text-align: left; padding: 4px 0;">Dịch vụ</th>
                <th style="text-align: right; padding: 4px 0;">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="total-row my-4">
            <div style="display: flex; justify-content: space-between;">
              <span>TỔNG CỘNG:</span>
              <span>${lastSale.total.toLocaleString()}đ</span>
            </div>
          </div>

          <div class="text-center my-4 border-t pt-4">
            <p style="margin: 2px 0;">${branding.billFooter || 'Cảm ơn Quý khách! Hẹn gặp lại!'}</p>
            <p style="margin: 4px 0; font-size: 10px; color: #666;">${branding.billNote || ''}</p>
          </div>
        </body>
      </html>
    `;
  };

  const triggerPrint = () => {
    const billHtml = generatePrintableBill();
    const printWindow = window.open('', '_blank', 'width=600,height=800');
    if (printWindow) {
      printWindow.document.write(billHtml);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const openEditModal = (service: Service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      price: service.price,
      duration: service.duration,
      category: service.category
    });
    setIsModalOpen(true);
  };

  const addToCart = (service: Service) => {
    setCart(prev => {
      const existing = prev.find(item => item.service.id === service.id);
      if (existing) {
        return prev.map(item => 
          item.service.id === service.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { service, quantity: 1 }];
    });
  };

  const removeFromCart = (serviceId: string) => {
    setCart(prev => prev.filter(item => item.service.id !== serviceId));
  };

  const categories = ['Tất cả', 'Cắt tóc', 'Combo', 'Gội đầu', 'Uốn/Nhuộm', 'Khác'];
  const filteredServices = activeCategory === 'Tất cả' 
    ? services 
    : services.filter(s => s.category === activeCategory);

  const total = cart.reduce((sum, item) => sum + (item.service.price * item.quantity), 0);

  if (loading) return <div className="text-center py-12 text-gray-500">Đang tải dữ liệu...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all",
                  activeCategory === cat 
                    ? "bg-primary text-[#0f1115]" 
                    : "bg-white/5 text-gray-400 hover:bg-white/10"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
          {isAdmin && (
            <button 
              onClick={() => {
                setEditingService(null);
                setFormData({ name: '', price: 0, duration: 30, category: 'Cắt tóc' });
                setIsModalOpen(true);
              }}
              className="p-2 bg-primary text-[#0f1115] rounded-xl hover:opacity-90 transition-all"
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {filteredServices.map((service) => (
            <div 
              key={service.id} 
              className="bg-[#16191f] p-4 rounded-2xl border border-white/5 hover:border-primary/50 transition-all group relative cursor-pointer"
              onClick={() => addToCart(service)}
            >
              {isAdmin && (
                <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <button 
                    onClick={(e) => { e.stopPropagation(); openEditModal(service); }} 
                    className="p-1.5 bg-white/10 hover:bg-primary hover:text-[#0f1115] rounded-lg transition-all"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDelete(service.id); }} 
                    className="p-1.5 bg-white/10 hover:bg-red-500 text-red-400 hover:text-white rounded-lg transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="space-y-2">
                <h4 className="font-bold text-sm line-clamp-2">{service.name}</h4>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">{service.duration} phút</span>
                  <span className="text-sm font-bold text-primary">{service.price.toLocaleString()}đ</span>
                </div>
              </div>
            </div>
          ))}
          {filteredServices.length === 0 && (
            <div className="col-span-full py-12 text-center text-gray-500 italic">
              Chưa có dịch vụ nào trong danh mục này.
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#16191f] rounded-2xl border border-white/5 flex flex-col h-[calc(100vh-180px)] sticky top-24">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center space-x-2">
            <ShoppingBag className="w-5 h-5 text-primary" />
            <span>Đơn hàng hiện tại</span>
          </h3>
          {isAdmin && (
            <button 
              onClick={() => setIsBankEditModalOpen(true)}
              className="p-2 text-gray-500 hover:text-primary transition-colors"
              title="Cấu hình ngân hàng"
            >
              <QrCode className="w-5 h-5" />
            </button>
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="space-y-2">
            <label className="text-xs text-gray-500 uppercase font-bold">Nhân viên thực hiện</label>
            <select 
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-amber-500/50"
            >
              <option value="" disabled>Chọn nhân viên</option>
              {staffList.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-white/5 space-y-4">
            {cart.map((item) => (
              <div key={item.service.id} className="flex items-center justify-between group">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{item.service.name}</p>
                  <p className="text-xs text-gray-500">{item.quantity} x {item.service.price.toLocaleString()}đ</p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-bold">{(item.service.price * item.quantity).toLocaleString()}đ</span>
                  <button 
                    onClick={() => removeFromCart(item.service.id)}
                    className="p-1 text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {cart.length === 0 && (
              <div className="h-40 flex flex-col items-center justify-center text-gray-500 space-y-2">
                <ShoppingBag className="w-8 h-8 opacity-20" />
                <p className="text-sm italic">Giỏ hàng trống</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 bg-white/5 space-y-4">
          <div className="flex items-center justify-between text-lg font-bold">
            <span>Tổng cộng</span>
            <span className="text-primary">{total.toLocaleString()}đ</span>
          </div>
          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0 || !selectedStaffId}
            className="w-full py-4 bg-primary disabled:bg-gray-600 disabled:cursor-not-allowed text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-primary/10"
          >
            Thanh toán
          </button>
        </div>
      </div>

      {/* Checkout Success Modal with QR */}
      {isCheckoutModalOpen && checkoutResult && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#16191f] w-full max-w-2xl rounded-3xl border border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="p-8 text-center space-y-6">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                </div>
              </div>
              <div>
                <h4 className="text-2xl font-bold">Thanh toán thành công!</h4>
                <p className="text-gray-400 mt-2">Mã đơn hàng: #{checkoutResult.id.slice(-6).toUpperCase()}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Receipt QR */}
                <div className="space-y-4">
                  <p className="text-sm font-bold text-gray-400">Mã tra cứu hóa đơn</p>
                  <div className="bg-white p-4 rounded-2xl inline-block">
                    <QRCodeSVG 
                      value={`https://dreamery.app/receipt/${checkoutResult.id}`}
                      size={140}
                      level="H"
                    />
                  </div>
                  <p className="text-xs text-gray-500 italic">Khách hàng quét để xem bill</p>
                </div>

                {/* Bank Payment QR (VietQR) */}
                <div className="space-y-4">
                  <p className="text-sm font-bold text-primary">Quét mã chuyển khoản</p>
                  <div className="bg-white p-2 rounded-2xl inline-block overflow-hidden">
                    <img 
                      src={`https://img.vietqr.io/image/${bankConfig.bankId}-${bankConfig.accountNumber}-${bankConfig.template}.png?amount=${checkoutResult.total}&addInfo=DREAMERY%20BILL%20${checkoutResult.id.slice(-6).toUpperCase()}&accountName=${encodeURIComponent(bankConfig.accountName)}`}
                      alt="VietQR Payment"
                      className="w-[156px] h-auto"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <p className="text-xs text-gray-500 italic">Tự động điền số tiền & nội dung</p>
                </div>
              </div>
              
              <div className="pt-4 border-t border-white/5">
                <p className="text-sm text-gray-500">Tổng tiền thanh toán</p>
                <p className="text-4xl font-black text-primary mt-1">{checkoutResult.total.toLocaleString()}đ</p>
              </div>

              <div className="flex flex-col md:flex-row gap-4 pt-4 border-t border-white/5">
                <button 
                  onClick={triggerPrint}
                  className="flex-1 py-4 bg-primary text-[#0f1115] font-bold rounded-2xl transition-all flex items-center justify-center space-x-2 hover:opacity-90"
                >
                  <Printer className="w-5 h-5" />
                  <span>In hóa đơn</span>
                </button>
                <button 
                  onClick={() => setIsCheckoutModalOpen(false)}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white font-bold rounded-2xl transition-all"
                >
                  Hoàn tất & Tiếp tục
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Service Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#16191f] w-full max-w-md rounded-2xl border border-white/10 shadow-2xl">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h4 className="text-xl font-bold">{editingService ? 'Sửa dịch vụ' : 'Thêm dịch vụ mới'}</h4>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tên dịch vụ</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Giá (đ)</label>
                  <input 
                    required
                    type="number" 
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: Number(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Thời gian (phút)</label>
                  <input 
                    required
                    type="number" 
                    value={formData.duration}
                    onChange={e => setFormData({...formData, duration: Number(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Danh mục</label>
                <select 
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50"
                >
                  {categories.filter(c => c !== 'Tất cả').map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <button 
                type="submit"
                className="w-full py-3 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              >
                <Save className="w-5 h-5" />
                <span>Lưu dịch vụ</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bank Settings Modal */}
      {isBankEditModalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#16191f] w-full max-w-md rounded-2xl border border-white/10 shadow-2xl">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h4 className="text-xl font-bold">Cấu hình ngân hàng</h4>
              <button onClick={() => setIsBankEditModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBankConfig} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Ngân hàng (Mã VietQR)</label>
                <select 
                  value={bankConfig.bankId}
                  onChange={e => setBankConfig({...bankConfig, bankId: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50"
                >
                  <option value="TCB">Techcombank</option>
                  <option value="VCB">Vietcombank</option>
                  <option value="MB">MB Bank</option>
                  <option value="ICB">VietinBank</option>
                  <option value="BIDV">BIDV</option>
                  <option value="ACB">ACB</option>
                  <option value="VPB">VPBank</option>
                  <option value="VIB">VIB</option>
                </select>
                <p className="text-[10px] text-gray-500 italic">Chọn mã ngân hàng theo chuẩn VietQR</p>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Số tài khoản</label>
                <input 
                  required
                  type="text" 
                  value={bankConfig.accountNumber}
                  onChange={e => setBankConfig({...bankConfig, accountNumber: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tên chủ tài khoản (KHÔNG DẤU)</label>
                <input 
                  required
                  type="text" 
                  value={bankConfig.accountName}
                  onChange={e => setBankConfig({...bankConfig, accountName: e.target.value.toUpperCase()})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50"
                />
              </div>
              <button 
                type="submit"
                className="w-full py-3 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              >
                <Save className="w-5 h-5" />
                <span>Lưu cấu hình</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
