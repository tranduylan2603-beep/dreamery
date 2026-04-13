import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Plus, Pencil, Trash2, X, Save, Star } from 'lucide-react';
import { cn } from '../lib/utils';

interface Staff {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoURL: string;
  active: boolean;
  rating?: number;
  appointmentsCount?: number;
}

interface StaffViewProps {
  isAdmin: boolean;
}

export function StaffView({ isAdmin }: StaffViewProps) {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    role: 'Barber',
    bio: '',
    photoURL: '',
    active: true
  });
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (limit to 500KB for Base64 in Firestore)
    if (file.size > 512000) {
      alert('Ảnh quá lớn! Vui lòng chọn ảnh dưới 500KB.');
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({ ...prev, photoURL: reader.result as string }));
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const q = query(collection(db, 'staff'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Staff));
      setStaffList(docs);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingStaff) {
        await updateDoc(doc(db, 'staff', editingStaff.id), formData);
      } else {
        await addDoc(collection(db, 'staff'), {
          ...formData,
          rating: 5.0,
          appointmentsCount: 0
        });
      }
      setIsModalOpen(false);
      setEditingStaff(null);
      setFormData({ name: '', role: 'Barber', bio: '', photoURL: '', active: true });
    } catch (error) {
      console.error('Error saving staff:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) {
      try {
        await deleteDoc(doc(db, 'staff', id));
      } catch (error) {
        console.error('Error deleting staff:', error);
      }
    }
  };

  const openEditModal = (staff: Staff) => {
    setEditingStaff(staff);
    setFormData({
      name: staff.name,
      role: staff.role,
      bio: staff.bio,
      photoURL: staff.photoURL,
      active: staff.active
    });
    setIsModalOpen(true);
  };

  if (loading) return <div className="text-center py-12 text-gray-500">Đang tải dữ liệu...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold">Đội ngũ nhân viên</h3>
        {isAdmin && (
          <button 
            onClick={() => {
              setEditingStaff(null);
              setFormData({ name: '', role: 'Barber', bio: '', photoURL: '', active: true });
              setIsModalOpen(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Thêm nhân viên</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {staffList.map((staff) => (
          <div key={staff.id} className="bg-[#16191f] p-6 rounded-2xl border border-white/5 space-y-4 group relative">
            {isAdmin && (
              <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => openEditModal(staff)} className="p-2 bg-white/5 hover:bg-primary hover:text-[#0f1115] rounded-lg transition-all">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(staff.id)} className="p-2 bg-white/5 hover:bg-red-500 text-red-400 hover:text-white rounded-lg transition-all">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="flex items-center space-x-4">
              <img 
                src={staff.photoURL || `https://i.pravatar.cc/150?u=${staff.id}`} 
                className="w-16 h-16 rounded-2xl object-cover border border-white/10" 
                alt={staff.name}
                referrerPolicy="no-referrer"
              />
              <div>
                <h4 className="text-lg font-bold">{staff.name}</h4>
                <p className="text-sm text-primary">{staff.role}</p>
              </div>
            </div>
            <p className="text-sm text-gray-400 line-clamp-2 min-h-[40px]">
              {staff.bio || 'Chưa có tiểu sử.'}
            </p>
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase">Lịch hẹn</p>
                <p className="font-bold">{staff.appointmentsCount || 0}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase">Đánh giá</p>
                <p className="font-bold text-primary flex items-center justify-center space-x-1">
                  <span>{staff.rating?.toFixed(1) || '5.0'}</span>
                  <Star className="w-3 h-3 fill-current" />
                </p>
              </div>
            </div>
          </div>
        ))}
        {staffList.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-500 italic">
            Chưa có nhân viên nào.
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#16191f] w-full max-w-md rounded-2xl border border-white/10 shadow-2xl">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h4 className="text-xl font-bold">{editingStaff ? 'Sửa nhân viên' : 'Thêm nhân viên mới'}</h4>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Họ và tên</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Chức vụ</label>
                <input 
                  required
                  type="text" 
                  value={formData.role}
                  onChange={e => setFormData({...formData, role: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Ảnh đại diện</label>
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-xl bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center">
                    {formData.photoURL ? (
                      <img src={formData.photoURL} className="w-full h-full object-cover" alt="Preview" />
                    ) : (
                      <Plus className="w-6 h-6 text-gray-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <label className={cn(
                      "inline-block px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-all",
                      isUploading ? "bg-gray-600 cursor-wait" : "bg-white/10 hover:bg-white/20"
                    )}>
                      {isUploading ? 'Đang tải...' : 'Tải ảnh lên'}
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={isUploading}
                      />
                    </label>
                    <p className="text-[10px] text-gray-500 mt-1">Dung lượng tối đa 500KB</p>
                  </div>
                </div>
                <input 
                  type="text" 
                  value={formData.photoURL}
                  onChange={e => setFormData({...formData, photoURL: e.target.value})}
                  placeholder="Hoặc dán URL ảnh tại đây"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary/50 mt-2"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tiểu sử</label>
                <textarea 
                  rows={3}
                  value={formData.bio}
                  onChange={e => setFormData({...formData, bio: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-primary/50 resize-none"
                />
              </div>
              <div className="flex items-center space-x-3">
                <input 
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={e => setFormData({...formData, active: e.target.checked})}
                  className="w-4 h-4 rounded border-white/10 bg-white/5 text-primary focus:ring-primary/50"
                />
                <label htmlFor="active" className="text-sm text-gray-400">Đang hoạt động</label>
              </div>
              <button 
                type="submit"
                className="w-full py-3 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              >
                <Save className="w-5 h-5" />
                <span>Lưu nhân viên</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

