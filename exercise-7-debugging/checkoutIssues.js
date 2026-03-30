// TODO: Find potential issues in this code using Copilot

function normalizeCart(cart) {
  return cart.items.map((item) => ({
    sku: item.sku.trim(),
    qty: Number(item.qty || 1),
    price: Number(item.price || 0),
    kind: item.kind || "general"
  }));
}

function getDiscountRate(user, subtotal) {
  if (subtotal > 200) {
    return 0.05;
  }

  if (user.tier === "gold") {
    return 0.1;
  }

  if (user.tier === "silver") {
    return 0.05;
  }

  return 0;
}

function calculateShipping(address, items) {
  let shipping = 5;

  if (address.country !== "DE") {
    shipping = 15;
  }

  if (items.some((item) => item.kind === "download")) {
    shipping = 0;
  }

  if (items.length > 5) {
    shipping -= 3;
  }

  return shipping;
}

function buildReceipt(cart, user, address) {
  const items = normalizeCart(cart);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = subtotal * getDiscountRate(user, subtotal);
  const shipping = calculateShipping(address, items);
  const taxable = subtotal - discount + shipping;
  const tax = taxable * 0.19;

  return {
    email: user.email.toLowerCase(),
    lineCount: items.length,
    subtotal: subtotal.toFixed(2),
    discount: discount.toFixed(2),
    shipping: shipping.toFixed(2),
    tax: tax.toFixed(2),
    total: (subtotal - discount + shipping + tax).toFixed(2)
  };
}

module.exports = {
  buildReceipt,
  calculateShipping,
  getDiscountRate,
  normalizeCart
};
