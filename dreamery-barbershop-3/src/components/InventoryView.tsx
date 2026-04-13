import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Plus, Pencil, Trash2, X, Save, Package } from 'lucide-react';
import { cn } from '../lib/utils';

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  category: string;
  photoURL?: string;
}

interface InventoryViewProps {
  isAdmin: boolean;
}

export function InventoryView({ isAdmin }: InventoryViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    price: 0,
    stock: 0,
    category: 'Tạo kiểu',
    photoURL: ''
  });
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
    const q = query(collection(db, 'products'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(docs);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await updateDoc(doc(db, 'products', editingProduct.id), formData);
      } else {
        await addDoc(collection(db, 'products'), formData);
      }
      setIsModalOpen(false);
      setEditingProduct(null);
      setFormData({ name: '', brand: '', price: 0, stock: 0, category: 'Tạo kiểu' });
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (error) {
        console.error('Error deleting product:', error);
      }
    }
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      brand: product.brand,
      price: product.price,
      stock: product.stock,
      category: product.category,
      photoURL: product.photoURL || ''
    });
    setIsModalOpen(true);
  };

  if (loading) return <div className="text-center py-12 text-gray-500">Đang tải dữ liệu...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold">Quản lý kho hàng</h3>
        {isAdmin && (
          <button 
            onClick={() => {
              setEditingProduct(null);
              setFormData({ name: '', brand: '', price: 0, stock: 0, category: 'Tạo kiểu' });
              setIsModalOpen(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Thêm sản phẩm</span>
          </button>
        )}
      </div>

      <div className="bg-[#16191f] rounded-2xl border border-white/5 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">Ảnh</th>
              <th className="px-6 py-4 font-medium">Sản phẩm</th>
              <th className="px-6 py-4 font-medium">Thương hiệu</th>
              <th className="px-6 py-4 font-medium">Giá bán</th>
              <th className="px-6 py-4 font-medium">Tồn kho</th>
              <th className="px-6 py-4 font-medium">Trạng thái</th>
              {isAdmin && <th className="px-6 py-4 font-medium text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {products.map((product) => (
              <tr key={product.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-6 py-4">
                  <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 overflow-hidden">
                    {product.photoURL ? (
                      <img src={product.photoURL} className="w-full h-full object-cover" alt={product.name} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-600">
                        <Package className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="font-bold">{product.name}</span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">{product.brand}</td>
                <td className="px-6 py-4 font-bold text-primary">{product.price.toLocaleString()}đ</td>
                <td className="px-6 py-4 text-sm">{product.stock}</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-2 py-1 text-[10px] font-bold rounded uppercase",
                    product.stock > 5 ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                  )}>
                    {product.stock > 5 ? "Còn hàng" : product.stock > 0 ? "Sắp hết" : "Hết hàng"}
                  </span>
                </td>
                {isAdmin && (
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => openEditModal(product)} className="p-2 text-gray-400 hover:text-primary transition-colors">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(product.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500 italic">
                  Chưa có sản phẩm nào trong kho.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#16191f] w-full max-w-md rounded-2xl border border-white/10 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h4 className="text-xl font-bold">{editingProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}</h4>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Ảnh sản phẩm</label>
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
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tên sản phẩm</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Thương hiệu</label>
                <input 
                  type="text" 
                  value={formData.brand}
                  onChange={e => setFormData({...formData, brand: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Giá bán (đ)</label>
                  <input 
                    required
                    type="number" 
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: Number(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Số lượng</label>
                  <input 
                    required
                    type="number" 
                    value={formData.stock}
                    onChange={e => setFormData({...formData, stock: Number(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Danh mục</label>
                <select 
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="Tạo kiểu">Tạo kiểu</option>
                  <option value="Chăm sóc tóc">Chăm sóc tóc</option>
                  <option value="Dụng cụ">Dụng cụ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
              <button 
                type="submit"
                className="w-full py-3 bg-primary text-[#0f1115] font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              >
                <Save className="w-5 h-5" />
                <span>Lưu sản phẩm</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

