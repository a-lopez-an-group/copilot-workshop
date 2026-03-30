// TODO: Compare outputs of different prompts

/*
Prompt example 1 - vague:
"Complete this function."

Prompt example 2 - better:
"Implement summarizeOrders so it groups orders by region and returns total revenue,
order count, and average order value for each region. Ignore cancelled orders."

Prompt example 3 - detailed:
"Implement summarizeOrders in JavaScript. Input is an array of order objects with
shape: { id, region, status, amount }. Ignore orders where status is 'cancelled' or
amount is not a positive number. Return an array sorted by highest revenue first.
Each item should be { region, orderCount, revenue, averageOrderValue }. Round money
fields to 2 decimals."
*/

function summarizeOrders(orders) {
  return [];
}

module.exports = { summarizeOrders };
