export function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('shopcart-v2-cart') || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([key,q]) => /^\d+:[\w -]+$/.test(key) && Number.isInteger(q) && q > 0 && q <= 10));
  } catch { return {}; }
}
