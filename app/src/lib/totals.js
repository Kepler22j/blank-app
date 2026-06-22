// Pure money math — the SERVER computes amounts; never trust a client-sent total.
// All values are satang (integer). 1 THB = 100 satang.
export function computeTotals(items = [], deliveryFee = 0, serviceFee = 0) {
  const itemsAmount = items.reduce(
    (sum, it) => sum + Math.round(it.price) * Math.round(it.quantity),
    0,
  );
  return { itemsAmount, totalAmount: itemsAmount + deliveryFee + serviceFee };
}
