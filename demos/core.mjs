export function createBook() {
  return { price: 1000, sequence: 0, bids: [] };
}

export function placeBid(book, amount, bidder) {
  if (!Number.isFinite(amount) || amount <= book.price || !bidder.trim()) {
    throw new Error('Enter a bidder and an amount above the current bid.');
  }
  const bid = { sequence: ++book.sequence, amount, bidder: bidder.trim() };
  book.price = amount;
  book.bids.unshift(bid);
  return bid;
}

export function submitRsvp(records, requestId, name, attending, size) {
  name = name.trim();
  if (!requestId || !name || name.length > 100 || !Number.isInteger(size) ||
      (attending ? size < 1 || size > 6 : size !== 0)) {
    throw new Error('Enter a name and a valid party size.');
  }
  const entry = { name, attending, size };
  if (records.has(requestId)) {
    if (JSON.stringify(records.get(requestId)) !== JSON.stringify(entry)) {
      throw new Error('This request ID was already used with different answers.');
    }
    return false;
  }
  records.set(requestId, entry);
  return true;
}

export function filterProducts(data, filters) {
  const descendants = new Set();
  if (filters.category) {
    descendants.add(Number(filters.category));
    for (const c of data.categories) {
      if (descendants.has(c.parent)) descendants.add(c.id);
    }
  }
  return data.products.filter(p =>
    (!filters.category || descendants.has(p.category)) &&
    (!filters.brand || p.brand === Number(filters.brand)) &&
    (!filters.stock || (filters.stock === 'low' ? p.stock > 0 && p.stock <= 5 : p.stock > 0)) &&
    (!filters.max || p.price <= Number(filters.max)) &&
    (!filters.search || p.name.toLowerCase().includes(filters.search.toLowerCase())));
}

export function holdSeat(holds, seat, owner, now = Date.now()) {
  if (!/^[A-C][1-6]$/.test(seat) || !owner.trim()) throw new Error('Choose a seat and guest.');
  const existing = holds.get(seat);
  if (existing && existing.expires > now) return false;
  holds.set(seat, { owner: owner.trim(), expires: now + 300000 });
  return true;
}

export function reconcile(documents) {
  const seen = new Set();
  let debit = 0, credit = 0;
  for (const doc of documents) {
    const key = [doc.company, doc.id, doc.year].join(':');
    if (seen.has(key)) continue;
    seen.add(key);
    for (const item of doc.items) {
      const cents = Math.round(Number(item.amount) * 100);
      if (!Number.isSafeInteger(cents) || cents < 0 || !['S','H'].includes(item.side)) {
        throw new Error('Invalid ledger line.');
      }
      if (item.side === 'S') debit += cents;
      else credit += cents;
    }
  }
  return { documents: seen.size, debit: debit / 100, credit: credit / 100, balanced: debit === credit };
}

export function emi(principal, annualRate, years) {
  const months = years * 12, rate = annualRate / 1200;
  if (!(principal > 0 && rate >= 0 && months > 0)) throw new Error('Invalid loan terms.');
  return rate === 0 ? principal / months : principal * rate / -Math.expm1(-months * Math.log1p(rate));
}

export function amortize(principal, annualRate, years) {
  const payment = emi(principal, annualRate, years);
  const rate = annualRate / 1200;
  const rows = [];
  let balance = principal;
  for (let year = 1; year <= years; year++) {
    let paid = 0, interest = 0;
    for (let month = 0; month < 12; month++) {
      const charge = balance * rate;
      const portion = Math.min(balance, payment - charge);
      interest += charge;
      paid += portion;
      balance = Math.max(0, balance - portion);
    }
    rows.push({ year, principal: paid, interest, balance });
  }
  return { payment, rows };
}

// Standardized PCA using covariance and orthogonal power iteration.
export function pca(rows, count) {
  if (rows.length < 3 || rows.length > 1000 || !Array.isArray(rows[0]) ||
      rows[0].length < 2 || rows[0].length > 12 ||
      rows.some(r => r.length !== rows[0].length || r.some(v => !Number.isFinite(v)))) {
    throw new Error('Provide 3–1,000 numeric rows and 2–12 columns.');
  }
  const n = rows.length, d = rows[0].length;
  if (!Number.isInteger(count) || count < 1 || count > d) throw new Error('Invalid component count.');
  const mean = Array.from({length:d}, (_,j) => rows.reduce((s,r) => s+r[j],0)/n);
  const sd = mean.map((m,j) => Math.sqrt(rows.reduce((s,r) => s+(r[j]-m)**2,0)/n));
  if (sd.some(s => s < 1e-12)) throw new Error('Remove constant columns before PCA.');
  const scaled = rows.map(r => r.map((v,j) => (v-mean[j])/sd[j]));
  const cov = Array.from({length:d}, (_,i) => Array.from({length:d}, (_,j) =>
    scaled.reduce((s,r) => s+r[i]*r[j],0)/n));
  const dot = (a,b) => a.reduce((s,v,i) => s+v*b[i],0);
  const basis = [], eigenvalues = [];
  for (let k=0; k<count; k++) {
    let v = Array.from({length:d}, (_,j) => Math.sin((j+1)*(k+1)*1.37));
    const orthogonalize = a => {
      for (const b of basis) {
        const projection = dot(a,b);
        a = a.map((x,i) => x-projection*b[i]);
      }
      return a;
    };
    for (let iteration=0; iteration<250; iteration++) {
      let next = orthogonalize(cov.map(row => dot(row,v)));
      const norm = Math.sqrt(dot(next,next));
      if (norm < 1e-12) {
        next = orthogonalize(Array.from({length:d}, (_,j) => j===k ? 1 : 0));
        const fallbackNorm = Math.sqrt(dot(next,next));
        if (fallbackNorm < 1e-12) break;
        v = next.map(x => x/fallbackNorm);
        break;
      }
      next = next.map(x => x/norm);
      const delta = Math.min(Math.sqrt(next.reduce((s,x,i)=>s+(x-v[i])**2,0)),
        Math.sqrt(next.reduce((s,x,i)=>s+(x+v[i])**2,0)));
      v = next;
      if (delta < 1e-9) break;
    }
    const lambda = Math.max(0, dot(v,cov.map(row => dot(row,v))));
    basis.push(v);
    eigenvalues.push(lambda);
  }
  return {
    explained: Math.min(100, 100*eigenvalues.reduce((s,x)=>s+x,0)/d),
    eigenvalues, projected: scaled.map(r => basis.map(v => dot(r,v)))
  };
}

export function samplePca() {
  let seed = 42;
  const random = () => { seed = (1664525*seed + 1013904223) >>> 0; return seed/4294967296; };
  return Array.from({length:120}, (_,i) => {
    const a = Math.sin(i/9), b = Math.cos(i/13);
    return [a+0.05*random(), 2*a+b+0.05*random(), b+0.05*random(), a-b+0.05*random()];
  });
}

export function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const rows = lines.map(line => line.split(',').map(cell => cell.trim() === '' ? NaN : Number(cell)));
  if (rows[0]?.some(v => !Number.isFinite(v))) rows.shift();
  return rows;
}
