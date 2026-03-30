// TODO: Ask Copilot to review this code and suggest improvements

function getStuff(list) {
  const out = [];

  for (let i = 0; i < list.length; i++) {
    const x = list[i];
    const orders = Array.isArray(x.orders) ? x.orders : [];
    let spent = 0;
    let open = 0;

    for (let j = 0; j < orders.length; j++) {
      const y = orders[j];
      if (y.status === "open") {
        open += 1;
      }
      spent += Number(y.amount || 0);
    }

    let level = "basic";
    if (spent > 1000) {
      level = "gold";
    } else if (spent > 500) {
      level = "silver";
    }

    out.push({
      id: x.id,
      n: x.name,
      spent,
      open,
      level,
      summary: x.name + " has " + open + " open orders and spent " + spent
    });
  }

  return out.sort((a, b) => b.spent - a.spent);
}

function printStuff(list) {
  let s = "Members\n";
  s += "-------\n";

  for (let i = 0; i < list.length; i++) {
    s += list[i].n + " | " + list[i].level + " | " + list[i].spent + "\n";
  }

  return s;
}

module.exports = {
  getStuff,
  printStuff
};
