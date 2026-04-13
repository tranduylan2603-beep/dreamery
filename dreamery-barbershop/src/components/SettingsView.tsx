import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { Palette, Upload, Save, FileText, Store, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface SettingsViewProps {
  isAdmin: boolean;
}

export function SettingsView({ isAdmin }: SettingsViewProps) {
  const [branding, setBranding] = useState({
    logoURL: 'https://picsum.photos/seed/dreamery-logo/200/200',
    primaryColor: '#f59e0b',
    shopName: 'Dreamery',
    billHeader: 'HÓA ĐƠN THANH TOÁN',
    billFooter: 'Cảm ơn Quý khách! Hẹn gặp lại!',
    billNote: 'Vui lòng kiểm tra kỹ hóa đơn trước khi thanh toán.'
  });
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success'>('idle');

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'branding'), (docSnap) => {
      if (docSnap.exists()) {
        setBranding(prev => ({ ...prev, ...docSnap.data() }));
      }
    });
    return () => unsub();
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 512000) {
      alert('Ảnh quá lớn! Vui lòng chọn ảnh dưới 500KB.');
      return;
    }

    setIsUploadingLogo(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setBranding(prev => ({ ...prev, logoURL: reader.result as string }));
      setIsUploadingLogo(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    
    setSaveStatus('saving');
    try {
      await updateDoc(doc(db, 'settings', 'branding'), branding);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      console.error('Error saving branding:', error);
      setSaveStatus('idle');
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-gray-500">
        <Store className="w-16 h-16 mb-4 opacity-20" />
        <p className="text-lg">Bạn không có quyền truy cập vào phần cài đặt.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold">Cài đặt hệ thống</h3>
          <p className="text-gray-500">Quản lý giao diện, thương hiệu và mẫu in hóa đơn</p>
        </div>
        {saveStatus === 'success' && (
          <div className="flex items-center space-x-2 text-emerald-500 bg-emerald-500/10 px-4 py-2 rounded-xl animate-in fade-in slide-in-from-right-4">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-bold">Đã lưu thay đổi</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Branding Section */}
        <section className="bg-[#16191f] p-8 rounded-3xl border border-white/5 space-y-6">
          <div className="flex items-center space-x-3 border-b border-white/5 pb-4">
            <Store className="w-6 h-6 text-primary" />
            <h4 className="text-lg font-bold uppercase tracking-wider">Thương hiệu & Giao diện</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tên cửa hàng</label>
                <input 
                  required
                  type="text" 
                  value={branding.shopName}
                  onChange={e => setBranding({...branding, shopName: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary/50 text-lg font-bold"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-400">Màu sắc chủ đạo</label>
                <div className="flex items-center space-x-4">
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-white/10">
                    <input 
                      type="color" 
                      value={branding.primaryColor}
                      onChange={e => setBranding({...branding, primaryColor: e.target.value})}
                      className="absolute inset-[-10px] w-[200%] h-[200%] cursor-pointer"
                    />
                  </div>
                  <input 
                    type="text" 
                    value={branding.primaryColor}
                    onChange={e => setBranding({...branding, primaryColor: e.target.value})}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary/50 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-sm text-gray-400">Logo cửa hàng</label>
              <div className="flex items-start space-x-6">
                <div className="w-32 h-32 rounded-2xl bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center group relative">
                  <img src={branding.logoURL} className="w-full h-full object-cover transition-opacity group-hover:opacity-50" alt="Logo Preview" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Upload className="w-8 h-8 text-white" />
                  </div>
                  <input 
                    type="file" 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={isUploadingLogo}
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-sm text-gray-500">Tải lên logo của bạn. Định dạng hỗ trợ: PNG, JPG, SVG.</p>
                  <p className="text-xs text-gray-600 italic">Dung lượng tối đa: 500KB</p>
                  {isUploadingLogo && <p className="text-primary text-sm font-bold animate-pulse">Đang tải lên...</p>}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bill Template Section */}
        <section className="bg-[#16191f] p-8 rounded-3xl border border-white/5 space-y-6">
          <div className="flex items-center space-x-3 border-b border-white/5 pb-4">
            <FileText className="w-6 h-6 text-primary" />
            <h4 className="text-lg font-bold uppercase tracking-wider">Mẫu in hóa đơn</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tiêu đề hóa đơn</label>
                <input 
                  type="text" 
                  value={branding.billHeader}
                  onChange={e => setBranding({...branding, billHeader: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary/50"
                  placeholder="Ví dụ: HÓA ĐƠN THANH TOÁN"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-400">Lời cảm ơn (Chân trang)</label>
                <textarea 
                  rows={3}
                  value={branding.billFooter}
                  onChange={e => setBranding({...branding, billFooter: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary/50 resize-none"
                  placeholder="Ví dụ: Cảm ơn Quý khách! Hẹn gặp lại!"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-400">Ghi chú chân trang</label>
                <input 
                  type="text" 
                  value={branding.billNote}
                  onChange={e => setBranding({...branding, billNote: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary/50"
                  placeholder="Ví dụ: Vui lòng kiểm tra kỹ hóa đơn trước khi rời quầy"
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-sm text-gray-400">Xem trước mẫu in (Minh họa)</label>
              <div className="bg-white text-black p-6 rounded-xl font-mono text-[10px] space-y-3 shadow-inner">
                <div className="text-center border-b border-black border-dashed pb-2">
                  <p className="font-bold text-sm">{branding.shopName.toUpperCase()}</p>
                  <p className="uppercase">{branding.billHeader}</p>
                  <p>Ngày: 13/04/2026 14:30</p>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>Cắt tóc nam x1</span>
                    <span>100,000đ</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Combo gội sấy x1</span>
                    <span>50,000đ</span>
                  </div>
                </div>
                <div className="border-t border-black pt-2 flex justify-between font-bold text-sm">
                  <span>TỔNG CỘNG:</span>
                  <span>150,000đ</span>
                </div>
                <div className="text-center border-t border-black border-dashed pt-2 space-y-1">
                  <p>{branding.billFooter}</p>
                  <p className="text-[8px] text-gray-600">{branding.billNote}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button 
            type="submit"
            disabled={saveStatus === 'saving'}
            className="flex items-center space-x-3 px-8 py-4 bg-primary text-[#0f1115] font-black rounded-2xl hover:opacity-90 transition-all shadow-xl shadow-primary/20 disabled:opacity-50"
          >
            {saveStatus === 'saving' ? (
              <div className="w-5 h-5 border-2 border-[#0f1115]/30 border-t-[#0f1115] rounded-full animate-spin" />
            ) : (
              <Save className="w-6 h-6" />
            )}
            <span>LƯU TẤT CẢ THAY ĐỔI</span>
          </button>
        </div>
      </form>
    </div>
  );
}
