import { useState, useEffect, useCallback, useRef } from 'react';
import api, { addProduct as addProductApi, importProducts as importProductsApi } from '../services/api';

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasFetchedRef = useRef(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/public/products');
      setProducts(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    fetchProducts();
  }, [fetchProducts]);

  const addProduct = async (productData) => {
    try {
      await addProductApi(productData);
      await fetchProducts(); // Refresh list
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }

  const importProducts = async (rawData) => {
    try {
      const data = await importProductsApi(rawData);
      await fetchProducts(); // Refresh products list
      return data; // Returns { success, message, products }
    } catch (err) {
      console.error(err);
      return { success: false, message: 'Error en la importación', products: [] };
    }
  }

  return { products, loading, error, fetchProducts, addProduct, importProducts };
}
