import React, { useState, useEffect } from 'react';
import {
    X, Upload, PlusCircle, CheckCircle, AlertCircle,
    PackagePlus, ClipboardList, Loader2
} from 'lucide-react';
import { clsx } from 'clsx';
import { importProducts, addProduct } from '../services/api';
import { useConfig } from '../hooks/useConfig.jsx';

const TABS = [
    { id: 'bulk', label: 'Importar Lista', icon: ClipboardList },
    { id: 'single', label: 'Nuevo Producto', icon: PackagePlus },
];

// ── Spinner inline ────────────────────────────────────────────────────────────
const Spinner = () => (
    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" />
);

export default function AddProductModal({ onClose, onDone, onLoadingChange }) {
    const { refreshDollarRate } = useConfig();

    const [activeTab, setActiveTab] = useState('bulk');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [loading, setLoading] = useState(false);
    const [loadingStep, setLoadingStep] = useState('');
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    // ── Bulk state ────────────────────────────────────────────────────────────
    const [importText, setImportText] = useState('');

    // ── Single state ──────────────────────────────────────────────────────────
    const [form, setForm] = useState({ name: '', priceUsd: '', category: '' });

    useEffect(() => {
        if (!loading) return;
        const interval = setInterval(() => {
            setElapsedSeconds((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, [loading]);

    const showStatus = (type, message) => {
        setStatus({ type, message });
        setTimeout(() => setStatus({ type: '', message: '' }), 5000);
    };

    const handleClose = () => {
        if (!loading) onClose();
    };

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleBulkImport = async () => {
        if (!importText.trim()) return;
        setLoading(true);
        setElapsedSeconds(0);
        setLoadingStep('Actualizando cotización del dólar...');
        onLoadingChange?.(true);
        setStatus({ type: '', message: '' });
        try {
            await refreshDollarRate({ silent: true });
            setLoadingStep('Normalizando y guardando productos...');
            const result = await importProducts(importText);
            if (result?.success) {
                setLoadingStep('Actualizando listado...');
                setImportText('');
                await onDone?.();
            } else {
                showStatus('error', result?.message || 'Error en la importación.');
            }
        } catch (err) {
            console.error(err);
            showStatus('error', err.response?.data?.message || 'Error en la importación.');
        } finally {
            setLoading(false);
            setLoadingStep('');
            onLoadingChange?.(false);
        }
    };

    const handleSingleAdd = async (e) => {
        e.preventDefault();
        setLoading(true);
        setElapsedSeconds(0);
        setLoadingStep('Guardando producto...');
        onLoadingChange?.(true);
        setStatus({ type: '', message: '' });
        try {
            await addProduct({
                name: form.name,
                priceUsd: Number(form.priceUsd),
                category: form.category,
            });
            setLoadingStep('Actualizando listado...');
            setForm({ name: '', priceUsd: '', category: '' });
            await onDone?.();
        } catch (err) {
            console.error(err);
            showStatus('error', err.response?.data?.message || 'Error al agregar el producto.');
        } finally {
            setLoading(false);
            setLoadingStep('');
            onLoadingChange?.(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 overflow-y-auto">
            {/* Overlay */}
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm"
                onClick={handleClose}
            />

            {/* Modal */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl flex flex-col overflow-hidden">
                {/* Loading overlay */}
                {loading && (
                    <div className="absolute inset-0 z-20 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center">
                        <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
                        <p className="text-base font-semibold text-slate-900">
                            {loadingStep || 'Procesando...'}
                        </p>
                        <p className="text-sm text-slate-500 mt-1">
                            Esto puede demorar unos segundos según el tamaño de la lista.
                        </p>
                        <span className="mt-4 inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-mono font-semibold border border-blue-100">
                            Transcurrido: {elapsedSeconds}s
                        </span>
                    </div>
                )}

                {/* Header */}
                <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                        <PlusCircle className="w-4 h-4 text-blue-600" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">Agregar Productos</h2>
                    <button
                        onClick={handleClose}
                        disabled={loading}
                        className="ml-auto p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition disabled:opacity-50"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-100 px-6">
                    {TABS.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            disabled={loading}
                            onClick={() => { if (!loading) { setActiveTab(id); setStatus({ type: '', message: '' }); } }}
                            className={clsx(
                                'flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 -mb-px transition-colors disabled:opacity-50',
                                activeTab === id
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-slate-500 hover:text-slate-700'
                            )}
                        >
                            <Icon className="w-4 h-4" />
                            {label}
                        </button>
                    ))}
                </div>

                {/* Status */}
                {status.message && (
                    <div className={clsx(
                        'mx-6 mt-4 flex items-center gap-2 text-sm px-4 py-3 rounded-xl border',
                        status.type === 'success'
                            ? 'bg-green-50 text-green-700 border-green-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                    )}>
                        {status.type === 'success'
                            ? <CheckCircle className="w-4 h-4 shrink-0" />
                            : <AlertCircle className="w-4 h-4 shrink-0" />}
                        {status.message}
                    </div>
                )}

                {/* Body */}
                <div className="p-6">
                    {/* ── Tab: Importar Lista ── */}
                    {activeTab === 'bulk' && (
                        <div className="space-y-4">
                            <p className="text-sm text-slate-500">
                                Pegá la lista de precios. Formatos soportados:{' '}
                                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">▪️ Nombre - $Precio</code>{' '}
                                o CSV{' '}
                                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">Nombre, Precio, Categoría</code>.
                            </p>

                            <textarea
                                disabled={loading}
                                className="w-full h-44 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none font-mono text-sm resize-none transition bg-slate-50 disabled:opacity-60"
                                placeholder={`► CELULARES\n▪️ iPhone 15 - $ 850\n▪️ Samsung S24 - $ 700\n\n► LAPTOPS\n▪️ MacBook Air M2 - $ 1200`}
                                value={importText}
                                onChange={(e) => setImportText(e.target.value)}
                            />

                            <div className="flex justify-end">
                                <button
                                    onClick={handleBulkImport}
                                    disabled={loading || !importText.trim()}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 disabled:opacity-50 transition font-medium text-sm shadow-sm"
                                >
                                    {loading ? <><Spinner /> Procesando...</> : <><Upload className="w-4 h-4" /> Procesar y Guardar</>}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ── Tab: Nuevo Producto ── */}
                    {activeTab === 'single' && (
                        <form onSubmit={handleSingleAdd} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Nombre del Producto <span className="text-red-400">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    disabled={loading}
                                    placeholder="ej: iPhone 16 128GB"
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition bg-slate-50 disabled:opacity-60"
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Categoría
                                </label>
                                <input
                                    type="text"
                                    disabled={loading}
                                    placeholder="ej: Celulares"
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition bg-slate-50 disabled:opacity-60"
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Precio Costo (USD) <span className="text-red-400">*</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">$</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        disabled={loading}
                                        placeholder="0.00"
                                        className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition font-mono bg-slate-50 disabled:opacity-60"
                                        value={form.priceUsd}
                                        onChange={(e) => setForm({ ...form, priceUsd: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 transition font-medium text-sm shadow-sm shadow-blue-200"
                                >
                                    {loading ? <><Spinner /> Guardando...</> : <><PackagePlus className="w-4 h-4" /> Agregar Producto</>}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
