'use client';

import { useEffect, useMemo, useState } from 'react';
import ProductForm from '@/components/admin/ProductForm';
import './products.css';

type Category = {
  id: number | string;
  name: string;
};

type Product = {
  id: number | string;
  name: string;
  price: number;
  stock: number;
  category: string;
  categoryId?: number | string;
  image?: string;
};

export default function ProductsPage() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Search inputs
  const [nameInput, setNameInput] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [stockInput, setStockInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [search, setSearch] = useState({
    name: '',
    price: '',
    stock: '',
    category: '',
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const getToken = () => {
    if (typeof window === 'undefined') return null;

    return (
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken') ||
      sessionStorage.getItem('token') ||
      sessionStorage.getItem('accessToken')
    );
  };

  const buildHeaders = (isJson = false) => {
    const token = getToken();

    return {
      ...(isJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const normalizeCategory = (item: any): Category => {
    return {
      id: item?.id ?? item?._id ?? '',
      name: item?.name ?? item?.categoryName ?? '',
    };
  };

  const normalizeProduct = (item: any): Product => {
    const categoryName =
      item?.category?.name ??
      item?.categoryName ??
      item?.category ??
      'Chưa phân loại';

    const categoryId =
      item?.category?.id ??
      item?.categoryId ??
      item?.category_id ??
      undefined;

    return {
      id: item?.id ?? item?._id ?? '',
      name: item?.name ?? item?.productName ?? '',
      price: Number(item?.price ?? 0),
      stock: Number(item?.stock ?? item?.quantity ?? item?.inventory ?? 0),
      category: categoryName,
      categoryId,
      image: item?.image ?? item?.imageUrl ?? item?.thumbnail ?? '/no-image.png',
    };
  };

  const extractArray = (data: any) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.products)) return data.products;
    if (Array.isArray(data?.categories)) return data.categories;
    return [];
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/categories`, {
        method: 'GET',
        headers: buildHeaders(),
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Lấy danh mục thất bại (${res.status})`);
      }

      const data = await res.json();
      const list = extractArray(data).map(normalizeCategory);
      setCategories(list);
    } catch (err) {
      console.error('Fetch categories error:', err);
      setCategories([]);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await fetch(`${API_BASE_URL}/api/products`, {
        method: 'GET',
        headers: buildHeaders(),
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Lấy danh sách sản phẩm thất bại (${res.status})`);
      }

      const data = await res.json();
      const list = extractArray(data).map(normalizeProduct);
      setProducts(list);
    } catch (err: any) {
      console.error('Fetch products error:', err);
      setError(err?.message || 'Không thể tải danh sách sản phẩm');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const handleDelete = async (id: number | string) => {
    if (!confirm('Bạn có chắc muốn xóa sản phẩm này?')) return;

    try {
      setLoading(true);
      setError('');

      const res = await fetch(`${API_BASE_URL}/api/products/${id}`, {
        method: 'DELETE',
        headers: buildHeaders(),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Xóa sản phẩm thất bại (${res.status})`);
      }

      await fetchProducts();
    } catch (err: any) {
      console.error('Delete product error:', err);
      setError(err?.message || 'Xóa sản phẩm thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleSaveProduct = async (formData: any) => {
    try {
      setSubmitting(true);
      setError('');

      const matchedCategory = categories.find(
        (c) =>
          String(c.id) === String(formData?.categoryId) ||
          c.name === formData?.category,
      );

      const payload: any = {
        name: formData?.name ?? '',
        price: Number(formData?.price ?? 0),
        stock: Number(formData?.stock ?? 0),
        image: formData?.image ?? '',
      };

      // Ưu tiên categoryId nếu có
      if (formData?.categoryId || matchedCategory?.id) {
        payload.categoryId = Number(formData?.categoryId ?? matchedCategory?.id);
      } else if (formData?.category) {
        payload.category = formData.category;
      }

      const isEditing = !!editingProduct;
      const url = isEditing
        ? `${API_BASE_URL}/api/products/${editingProduct?.id}`
        : `${API_BASE_URL}/api/products`;

      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: buildHeaders(true),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(
          text || `${isEditing ? 'Cập nhật' : 'Thêm'} sản phẩm thất bại (${res.status})`,
        );
      }

      setShowForm(false);
      setEditingProduct(null);
      await fetchProducts();
    } catch (err: any) {
      console.error('Save product error:', err);
      setError(
        err?.message ||
          (editingProduct ? 'Cập nhật sản phẩm thất bại' : 'Thêm sản phẩm thất bại'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearch = () => {
    setSearch({
      name: nameInput.trim(),
      price: priceInput.trim(),
      stock: stockInput.trim(),
      category: categoryInput.trim(),
    });
    setCurrentPage(1);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchName =
        !search.name ||
        product.name.toLowerCase().includes(search.name.toLowerCase());

      const matchPrice =
        !search.price || String(product.price).includes(search.price);

      const matchStock =
        !search.stock || String(product.stock).includes(search.stock);

      const matchCategory =
        !search.category || product.category === search.category;

      return matchName && matchPrice && matchStock && matchCategory;
    });
  }, [products, search]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedProducts = filteredProducts.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  const categoryOptions = useMemo(() => {
    if (categories.length > 0) return categories.map((c) => c.name);

    return Array.from(
      new Set(
        products
          .map((p) => p.category)
          .filter((category) => category && String(category).trim() !== ''),
      ),
    );
  }, [categories, products]);

  return (
    <div className="products-page">
      <div className="products-header">
        <h1>Quản lý Sản phẩm</h1>
        <button
          className="add-btn"
          onClick={handleAddProduct}
          disabled={loading || submitting}
        >
          + Thêm sản phẩm
        </button>
      </div>

      {error && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            background: '#ffe5e5',
            color: '#c62828',
            borderRadius: '8px',
            border: '1px solid #f3b4b4',
          }}
        >
          {error}
        </div>
      )}

      <div className="search-bar">
        <input
          type="text"
          placeholder="Tên sản phẩm"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
        />

        <input
          type="number"
          placeholder="Giá"
          value={priceInput}
          onChange={(e) => setPriceInput(e.target.value)}
        />

        <input
          type="number"
          placeholder="Tồn kho"
          value={stockInput}
          onChange={(e) => setStockInput(e.target.value)}
        />

        <select
          value={categoryInput}
          onChange={(e) => setCategoryInput(e.target.value)}
        >
          <option value="">Tất cả danh mục</option>
          {categoryOptions.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <button
          className="search-btn"
          onClick={handleSearch}
          disabled={loading || submitting}
        >
          Tìm kiếm
        </button>
      </div>

      <div className="table-wrapper">
        <table className="products-table">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>Sản phẩm</th>
              <th>Giá</th>
              <th>Tồn kho</th>
              <th>Danh mục</th>
              <th style={{ textAlign: 'center' }}>Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : paginatedProducts.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>
                  Không có sản phẩm nào
                </td>
              </tr>
            ) : (
              paginatedProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <img
                      src={product.image || '/no-image.png'}
                      className="product-image"
                      alt={product.name}
                      onError={(e) => {
                        e.currentTarget.src = '/no-image.png';
                      }}
                    />
                  </td>

                  <td className="product-name">{product.name}</td>
                  <td className="product-price">
                    {Number(product.price).toLocaleString()}đ
                  </td>
                  <td className="product-stock">{product.stock}</td>
                  <td>
                    <span className="product-category">
                      {product.category || 'Chưa phân loại'}
                    </span>
                  </td>

                  <td>
                    <div className="action-buttons">
                      <button
                        className="edit-btn"
                        onClick={() => handleEditProduct(product)}
                        disabled={loading || submitting}
                      >
                        Sửa
                      </button>
                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(product.id)}
                        disabled={loading || submitting}
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <div className="pagination-info">
          Trang <strong>{safeCurrentPage}</strong> / <strong>{totalPages}</strong>
          &nbsp;·&nbsp; Tổng <strong>{filteredProducts.length}</strong> sản phẩm
        </div>

        <div className="pagination-controls">
          <button
            onClick={() => setCurrentPage(1)}
            disabled={safeCurrentPage === 1}
          >
            ««
          </button>

          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safeCurrentPage === 1}
          >
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={safeCurrentPage === page ? 'active' : ''}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={safeCurrentPage === totalPages}
          >
            ›
          </button>

          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={safeCurrentPage === totalPages}
          >
            »»
          </button>
        </div>

        <div className="pagination-size">
          <label>Bản ghi/trang:</label>
          <select value={pageSize} onChange={handlePageSizeChange}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={40}>40</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <ProductForm
              product={editingProduct}
              categories={categories}
              onClose={() => {
                if (submitting) return;
                setShowForm(false);
                setEditingProduct(null);
              }}
              onSave={handleSaveProduct}
            />
          </div>
        </div>
      )}
    </div>
  );
}