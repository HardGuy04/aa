'use client';
import { useState, useEffect } from 'react';

interface ProductFormProps {
  product?: any;
  onClose: () => void;
  onSave: (product: any) => void;
}

export default function ProductForm({ product, onClose, onSave }: ProductFormProps) {
  const [form, setForm] = useState({
    name: product?.name || '',
    price: product?.price || '',
    stock: product?.stock || '',
    category: product?.category || 'Tạ',
    tags: product?.tags || [],
  });
  const [images, setImages] = useState<string[]>(product?.images || []);

  const handleImageUpload = (e: any) => {
    const files = Array.from(e.target.files);
    const urls = files.map((file: any) => URL.createObjectURL(file));
    setImages([...images, ...urls]);
  };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    onSave({ ...form, price: Number(form.price), stock: Number(form.stock), images });
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-auto">
        <div className="p-8">
          <h2 className="text-2xl font-bold mb-6">{product ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label>Tên sản phẩm</label>
              <input
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full border rounded-xl px-4 py-3 mt-1"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label>Giá (đ)</label>
                <input
                  type="number"
                  value={form.price}
                  onChange={e => setForm({ ...form, price: e.target.value })}
                  className="w-full border rounded-xl px-4 py-3 mt-1"
                  required
                />
              </div>
              <div>
                <label>Tồn kho</label>
                <input
                  type="number"
                  value={form.stock}
                  onChange={e => setForm({ ...form, stock: e.target.value })}
                  className="w-full border rounded-xl px-4 py-3 mt-1"
                  required
                />
              </div>
            </div>

            <div>
              <label>Danh mục</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full border rounded-xl px-4 py-3 mt-1"
              >
                <option>Tạ</option>
                <option>Máy tập</option>
                <option>Quần áo</option>
                <option>Phụ kiện</option>
              </select>
            </div>

            <div>
              <label>Upload nhiều ảnh (có thể chọn nhiều)</label>
              <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="mt-2" />
              <div className="flex gap-3 mt-4 flex-wrap">
                {images.map((img, i) => (
                  <img key={i} src={img} className="w-20 h-20 object-cover rounded-xl" />
                ))}
              </div>
            </div>

            <div className="flex gap-4 pt-6">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-4 border rounded-2xl font-medium"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-medium hover:bg-blue-700"
              >
                Lưu sản phẩm
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}