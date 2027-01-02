import { useState, useRef, useEffect } from "react";
import { useCart } from "../context/CartContext";

interface Product {
  id: number;
  name: string;
  description: string;
  price: string;
  stock_quantity: number;
  image_url?: string | null;
}

interface ProductCardProps {
  item: Product;
}

export default function ProductCard({ item }: ProductCardProps) {
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const pendingRef = useRef(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      if (feedbackTimer.current) {
        clearTimeout(feedbackTimer.current);
      }
    };
  }, []);
  const { addToCart } = useCart();

  const isOutOfStock = item.stock_quantity <= 0;

  const handleAddToCart = async () => {
    if (isOutOfStock || quantity > item.stock_quantity || pendingRef.current) return;

    pendingRef.current = true;

    if (feedbackTimer.current) {
      clearTimeout(feedbackTimer.current);
    }

    setIsAdding(true);
    setIsAdded(false);
    setAddError(null);

    try {
      const result = await addToCart(item, quantity);

      if (!mountedRef.current) return;

      if (result.success) {
        setIsAdded(true);

        feedbackTimer.current = setTimeout(() => {
          setIsAdded(false);
        }, 2000);
      } else {
        setAddError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setAddError('Sepet işlemi başarısız. Lütfen tekrar deneyin.');
      }
    } finally {
      pendingRef.current = false;

      if (mountedRef.current) {
        setIsAdding(false);
      }
    }
  };

  function minQuantity() {
    if (quantity <= 1) return;

    setQuantity(quantity - 1);
  }

  function maxQuantity() {
    if (quantity >= item.stock_quantity) return;

    setQuantity(quantity + 1);
  }

  return (
    <article className="group flex flex-col h-full overflow-hidden bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-200 hover:shadow-md transition-all duration-200">

      {/* Ürün Görsel Alanı */}
      <div className="relative flex items-center justify-center h-48 bg-white overflow-hidden">

        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.name}
            loading="lazy"
            className="w-full h-full object-contain p-4"
          />
        ) : (
          <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-16 h-16 text-slate-400"
          aria-hidden="true"
        >
          <path d="m3 7 9-4 9 4v10l-9 4-9-4z" />
          <path d="m3 7 9 4 9-4M12 11v10M7.5 5l9 4" />
        </svg>
        )}

        <span
          className={`absolute top-3 right-3 rounded-md px-2.5 py-1 text-xs font-medium ${
            isOutOfStock
              ? 'bg-white text-red-600'
              : 'bg-white text-emerald-700'
          }`}
        >
          {isOutOfStock ? 'Stokta Yok' : 'Stokta'}
        </span>

      </div>

      {/* Ürün Bilgileri */}
      <div className="flex flex-col flex-1 p-5">

        <h3 className="text-base font-semibold text-slate-900 leading-snug">
          {item.name}
        </h3>

        <p className="mt-2 text-sm text-slate-500 leading-relaxed break-words">
          {item.description || 'Açıklama belirtilmemiş.'}
        </p>

        <div className="mt-auto pt-5">

          <p className="text-2xl font-bold tracking-tight text-slate-900">
            {Number(item.price).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY'
            })}
          </p>

          {!isOutOfStock && (
            <p className="mt-1 text-xs text-slate-500">
              Stok: {item.stock_quantity} adet
            </p>
          )}

          {/* Sepet İşlemleri */}
          <div className="mt-5 pt-4 border-t border-slate-100">

            {isOutOfStock ? (

              <button
                type="button"
                disabled
                className="w-full py-2.5 rounded-lg bg-slate-100 text-slate-400 text-sm font-semibold cursor-not-allowed"
              >
                Stokta Yok
              </button>

            ) : (

              <div className="flex flex-col gap-3">

                {/* Adet Seçimi */}
                <div className="flex items-center justify-between">

                  <span className="text-sm text-slate-500">
                    Adet
                  </span>

                  <div className="inline-flex items-center rounded-lg border border-slate-200 overflow-hidden">

                    <button
                      type="button"
                      onClick={minQuantity}
                      disabled={quantity <= 1}
                      aria-label="Adedi azalt"
                      className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        className="w-4 h-4"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14" />
                      </svg>
                    </button>

                    <span className="min-w-10 h-9 px-2 flex items-center justify-center border-x border-slate-200 text-sm font-semibold text-slate-900">
                      {quantity}
                    </span>

                    <button
                      type="button"
                      onClick={maxQuantity}
                      disabled={quantity >= item.stock_quantity}
                      aria-label="Adedi artır"
                      className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        className="w-4 h-4"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14M12 5v14" />
                      </svg>
                    </button>

                  </div>
                </div>

                {/* Sepete Ekle */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isAdding || quantity > item.stock_quantity}
                  aria-busy={isAdding}
                  aria-live="polite"
                  className={`w-full flex items-center justify-center gap-2 ${isAdded ? "bg-green-600 hover:bg-green-700" : "bg-indigo-600 hover:bg-indigo-700"} disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-semibold transition-all duration-200 cursor-pointer`}
                >
                  {isAdding ? (
                    <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" />
                  ) : isAdded ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                      <path d="M3 3h2l2.5 12h11L21 7H6" />
                      <circle cx="9" cy="20" r="1" />
                      <circle cx="18" cy="20" r="1" />
                    </svg>
                  )}

                  {isAdding ? 'Ekleniyor...' : isAdded ? 'Eklendi!' : 'Sepete Ekle'}
                </button>

                {addError && (
                  <p role="alert" className="text-xs text-red-600">
                    {addError}
                  </p>
                )}

              </div>

            )}

          </div>
        </div>
      </div>

    </article>
  );
}