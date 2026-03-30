// TODO: Write unit tests for this module

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeMoney(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function getTierDiscount(customer) {
  if (!customer) return 0;
  if (customer.tier === "platinum") return 0.22;
  if (customer.tier === "gold") return 0.15;
  if (customer.tier === "silver") return 0.08;
  return 0;
}

function getLoyaltyCredit(customer) {
  const points = Number(customer?.points || 0);
  if (points >= 2000) return 12;
  if (points >= 1000) return 6;
  if (points >= 250) return 2;
  return 0;
}

function summarizeItems(items) {
  return items.reduce(
    (summary, item) => {
      const price = normalizeMoney(item?.price);
      const quantity = Number(item?.quantity || 0);
      const lineDiscount = normalizeMoney(item?.lineDiscount);
      const category = item?.category || "general";
      const taxable = item?.taxable !== false;

      if (quantity <= 0 || price < 0) {
        summary.skipped.push(item?.sku || item?.name || "unknown");
        return summary;
      }

      const gross = price * quantity;
      const cappedLineDiscount = clamp(lineDiscount, 0, gross);
      const net = gross - cappedLineDiscount;

      summary.subtotal += net;
      summary.gross += gross;
      summary.taxableSubtotal += taxable ? net : 0;
      summary.quantity += quantity;

      if (!summary.categories[category]) {
        summary.categories[category] = { subtotal: 0, quantity: 0 };
      }

      summary.categories[category].subtotal += net;
      summary.categories[category].quantity += quantity;

      if (item?.fragile) {
        summary.fragileCount += quantity;
      }

      if (item?.backorder) {
        summary.backorderCount += quantity;
      }

      return summary;
    },
    {
      subtotal: 0,
      gross: 0,
      taxableSubtotal: 0,
      quantity: 0,
      fragileCount: 0,
      backorderCount: 0,
      skipped: [],
      categories: {}
    }
  );
}

function calculateCouponDiscount(baseAmount, coupon) {
  if (!coupon || baseAmount <= 0) {
    return 0;
  }

  if (coupon.type === "percent") {
    return baseAmount * (Number(coupon.value || 0) / 100);
  }

  if (coupon.type === "fixed") {
    return Number(coupon.value || 0);
  }

  if (coupon.type === "bogo") {
    return baseAmount >= 40 ? 10 : 0;
  }

  return 0;
}

function calculateShipping(order, itemSummary, discountedSubtotal) {
  if (order?.pickup) {
    return 0;
  }

  let shipping = 7.5;

  if (discountedSubtotal >= 75) {
    shipping = 0;
  } else if (discountedSubtotal >= 50) {
    shipping = 3.5;
  }

  if (itemSummary.fragileCount > 0) {
    shipping += 4;
  }

  if (itemSummary.backorderCount > 0) {
    shipping += 2.5;
  }

  if (order?.destination === "intl") {
    shipping += 12;
  } else if (order?.destination === "remote") {
    shipping += 6;
  }

  return shipping;
}

function calculateTax(order, itemSummary, discountedSubtotal) {
  if (order?.taxable === false) {
    return 0;
  }

  const region = order?.taxRegion || "standard";
  const baseRate = region === "reduced" ? 0.05 : region === "none" ? 0 : 0.1;
  const taxableRatio = itemSummary.subtotal > 0 ? itemSummary.taxableSubtotal / itemSummary.subtotal : 0;
  const taxableAmount = discountedSubtotal * taxableRatio;

  return taxableAmount * baseRate;
}

function calculateOrderTotal(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const itemSummary = summarizeItems(items);

  const tierDiscount = itemSummary.subtotal * getTierDiscount(order?.customer);
  const loyaltyCredit = getLoyaltyCredit(order?.customer);
  const couponBase = Math.max(0, itemSummary.subtotal - tierDiscount);
  const couponDiscount = calculateCouponDiscount(couponBase, order?.coupon);

  let volumeDiscount = 0;
  if (itemSummary.quantity >= 10) {
    volumeDiscount = couponBase * 0.05;
  }

  const rawDiscount = tierDiscount + loyaltyCredit + couponDiscount + volumeDiscount;
  const discountedSubtotal = Math.max(0, itemSummary.subtotal - rawDiscount);
  const shipping = calculateShipping(order, itemSummary, discountedSubtotal);
  const tax = calculateTax(order, itemSummary, discountedSubtotal);
  const handlingFee = order?.priorityHandling ? 9 : 0;
  const total = discountedSubtotal + shipping + tax + handlingFee;

  return {
    subtotal: round2(itemSummary.subtotal),
    gross: round2(itemSummary.gross),
    discount: round2(rawDiscount),
    shipping: round2(shipping),
    tax: round2(tax),
    handlingFee: round2(handlingFee),
    total: round2(total),
    itemCount: itemSummary.quantity,
    skippedItems: itemSummary.skipped,
    categoryTotals: Object.keys(itemSummary.categories)
      .sort()
      .map((category) => ({
        category,
        subtotal: round2(itemSummary.categories[category].subtotal),
        quantity: itemSummary.categories[category].quantity
      }))
  };
}

module.exports = {
  calculateOrderTotal,
  calculateShipping,
  calculateTax,
  getLoyaltyCredit,
  getTierDiscount,
  summarizeItems
};
