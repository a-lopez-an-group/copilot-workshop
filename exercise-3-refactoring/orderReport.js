// TODO: Refactor this code to improve readability and maintainability

function doStuff(xs, taxRate, now = new Date()) {
  let a = [];
  let b = 0;
  let c = 0;
  let d = {};
  let f = { open: 0, packed: 0, delayed: 0, cancelled: 0, unknown: 0 };
  let g = {};
  let h = { vip: 0, regular: 0, pickup: 0, shipped: 0, flagged: 0 };
  let e = now.toISOString().slice(0, 10);

  for (let i = 0; i < xs.length; i++) {
    let q = xs[i];
    if (!q || !q.lines || !q.lines.length) {
      continue;
    }

    let t = 0;
    let z = 0;
    let bad = false;
    let names = [];
    let extra = 0;
    let weight = 0;
    let freeShip = false;
    let zone = q.zone || "local";
    let stat = q.status || "unknown";
    let dep = q.department || "general";
    let lineKinds = {};

    if (typeof f[stat] !== "number") {
      f[stat] = 0;
    }
    f[stat] += 1;

    if (!g[dep]) {
      g[dep] = { revenue: 0, orders: 0, units: 0 };
    }

    for (let j = 0; j < q.lines.length; j++) {
      let m = q.lines[j];
      if (!m || m.qty <= 0) {
        continue;
      }

      let p = m.price * m.qty;
      let serviceFee = 0;
      let promo = 0;
      let lineWeight = (m.weight || 0) * m.qty;

      if (m.kind === "service") {
        serviceFee = 15;
      }
      if (m.kind === "gift") {
        p = 0;
      }
      if (m.kind === "bundle" && m.qty >= 3) {
        promo = 5;
      }
      if (m.price < 0 || m.manualReview) {
        bad = true;
      }
      if (m.fragile) {
        extra += 2 * m.qty;
      }

      p = p + serviceFee - promo;
      t += p;
      z += m.qty;
      weight += lineWeight;
      names.push((m.name || "item") + (m.fragile ? "*" : ""));

      if (!d[m.kind || "other"]) {
        d[m.kind || "other"] = 0;
      }
      d[m.kind || "other"] += p;

      if (!lineKinds[m.kind || "other"]) {
        lineKinds[m.kind || "other"] = 0;
      }
      lineKinds[m.kind || "other"] += 1;
    }

    let disc = 0;
    if (q.customer && q.customer.vip) {
      disc = t * 0.2;
      h.vip += 1;
    } else if (t > 250) {
      disc = 25;
      h.regular += 1;
    } else if (t > 100) {
      disc = 10;
      h.regular += 1;
    } else {
      h.regular += 1;
    }

    if (q.coupon === "FREESHIP") {
      freeShip = true;
    }
    if (q.coupon === "BULK10" && z >= 10) {
      disc += 10;
    }

    let ship = 5;
    if (q.pickup) {
      ship = 0;
      h.pickup += 1;
    } else if (t - disc > 80) {
      ship = 0;
      h.shipped += 1;
    } else {
      h.shipped += 1;
    }

    if (zone === "remote") {
      ship += 7;
    }
    if (zone === "intl") {
      ship += 15;
    }
    if (weight > 20) {
      ship += 6;
    }
    if (freeShip && ship > 0) {
      ship = 0;
    }

    let taxBase = t - disc;
    if (q.taxExempt) {
      taxBase = 0;
    }
    let tax = taxBase * taxRate;
    let finalTotal = t - disc + tax + ship + extra;

    if (q.status === "cancelled") {
      finalTotal = 0;
      z = 0;
      tax = 0;
      ship = 0;
      extra = 0;
    }

    b += finalTotal;
    c += z;
    g[dep].revenue += finalTotal;
    g[dep].orders += 1;
    g[dep].units += z;

    if (bad) {
      h.flagged += 1;
    }

    a.push({
      id: q.id || "unknown",
      customer: q.customer ? q.customer.name || "guest" : "guest",
      segment: q.customer && q.customer.vip ? "vip" : "standard",
      status: stat,
      zone,
      department: dep,
      date: e,
      items: names.join(", "),
      itemCount: z,
      lineKinds,
      subtotal: Number(t.toFixed(2)),
      discount: Number(disc.toFixed(2)),
      shipping: Number(ship.toFixed(2)),
      extra: Number(extra.toFixed(2)),
      tax: Number(tax.toFixed(2)),
      total: Number(finalTotal.toFixed(2)),
      flagged: bad
    });
  }

  a.sort(function (l, r) {
    if (l.total < r.total) return 1;
    if (l.total > r.total) return -1;
    if (l.status < r.status) return -1;
    if (l.status > r.status) return 1;
    return 0;
  });

  let s = "Order Report (" + e + ")\n";
  s += "====================\n";

  for (let i = 0; i < a.length; i++) {
    s +=
      a[i].id +
      " | " +
      a[i].customer +
      " | " +
      a[i].status +
      " | " +
      a[i].zone +
      " | " +
      a[i].items +
      " | total=" +
      a[i].total +
      (a[i].flagged ? " | CHECK" : "") +
      "\n";
  }

  s += "--------------------\n";
  s += "orders=" + a.length + "\n";
  s += "units=" + c + "\n";
  s += "revenue=" + Number(b.toFixed(2)) + "\n";
  s += "byType=" + JSON.stringify(d) + "\n";
  s += "status=" + JSON.stringify(f) + "\n";
  s += "departments=" + JSON.stringify(g) + "\n";
  s += "mix=" + JSON.stringify(h) + "\n";

  return {
    report: s,
    rows: a,
    totals: {
      orders: a.length,
      units: c,
      revenue: Number(b.toFixed(2)),
      byType: d,
      byStatus: f,
      byDepartment: g,
      mix: h
    }
  };
}

module.exports = { doStuff };
