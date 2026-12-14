// Demo data: synthetic orders from 520 fictional customers, Dec 2023 to Nov 2026.
// Generated with a seeded random number generator so the data is identical on every load.
(function(){
  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = rng(42);
  const SEAS = [0.9, 0.85, 0.95, 0.95, 1.0, 0.9, 0.85, 0.95, 1.0, 1.25, 1.35, 1.2]; // Jan..Dec
  const CATS = { Electronics: 3200, Fashion: 1400, Home: 1800, Beauty: 900, Grocery: 650 };
  const CAT_NAMES = Object.keys(CATS), REGIONS = ["North", "South", "East", "West"];
  const pick = a => a[Math.floor(R() * a.length)];
  const customers = [];
  for (let i = 1; i <= 520; i++){
    const signup = Math.floor(Math.pow(R(), 1.5) * 30);
    customers.push({ id: "C" + String(1000 + i), signup, region: pick(REGIONS), fav: pick(CAT_NAMES), rate: 0.25 + R() * 0.95,
      churn: R() < 0.35 ? signup + 4 + Math.floor(R() * 18) : 99 });
  }
  const orders = [];
  for (let m = 0; m < 36; m++){
    const year = 2023 + Math.floor((11 + m) / 12), mo = (11 + m) % 12; // month 0 = Dec 2023
    const growth = 1 + 0.012 * m;
    customers.forEach(c => {
      if (m < c.signup || m >= c.churn) return;
      const exp = c.rate * SEAS[mo] * growth;
      const n = Math.floor(exp) + (R() < exp % 1 ? 1 : 0);
      for (let k = 0; k < n; k++){
        const cat = R() < 0.7 ? c.fav : pick(CAT_NAMES);
        const day = 1 + Math.floor(R() * 28);
        orders.push({ date: year + "-" + String(mo + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0"),
          cust: c.id, amount: Math.round(CATS[cat] * (0.5 + R() * 1.2) / 10) * 10, region: c.region, category: cat });
      }
    });
  }
  orders.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  window.DEMO_ORDERS = orders;
})();
