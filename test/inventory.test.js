'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(overrides) {
  return Object.assign({ id: 1, sku: 'DRY', name: 'Dry goods', stock: 10, reserved: 3, price: 100 }, overrides);
}

for (const fixture of [
  { sku: 'DRY', name: 'A2 Cow Ghee', stock: 1, reserved: 0 },
  { sku: 'SPICE', name: 'Chilli powder', stock: 4, reserved: 3 }
]) {
  test('REGRESSION: permits the last sellable unit of ' + fixture.sku, () => {
    const p = product(fixture);
    assert.equal(inventory.getSellableStock(p), 1);
    assert.deepEqual(inventory.check([p], [{ id: p.id, qty: 1 }]), { ok: true });
    inventory.reserve([p], [{ id: p.id, qty: 1 }]);
    assert.equal(p.stock, fixture.stock - 1);
    assert.equal(p.reserved, fixture.reserved);
    assert.equal(inventory.getSellableStock(p), 0);
  });
}

test('CURRENT BEHAVIOUR: below available succeeds without mutating stock, above available fails', () => {
  const p = product();
  const before = Object.assign({}, p);
  assert.deepEqual(inventory.check([p], [{ id: 1, qty: 6 }]), { ok: true });
  assert.equal(inventory.check([p], [{ id: 1, qty: 8 }]).ok, false);
  assert.deepEqual(p, before);
});

test('CURRENT BEHAVIOUR: zero sellable stock and unknown products are rejected', () => {
  assert.equal(inventory.check([product({ stock: 3 })], [{ id: 1, qty: 1 }]).ok, false);
  assert.deepEqual(inventory.check([], [{ id: 99, qty: 1 }]), { ok: false, msg: 'Unknown product 99' });
  assert.equal(inventory.getSellableStock(product({ stock: 2 })), 0);
});

test('CURRENT BEHAVIOUR: committing an order deducts physical stock and preserves wholesale holds', () => {
  const p = product();
  inventory.reserve([p], [{ id: '1', qty: '2' }]);
  assert.equal(p.stock, 8);
  assert.equal(p.reserved, 3);
});

test('REGRESSION: releasing order-shaped items restores physical stock and preserves holds', () => {
  const p = product({ stock: 8 });
  inventory.release([p], [{ id: '1', qty: '2' }]);
  assert.equal(p.stock, 10);
  assert.equal(p.reserved, 3);
});

test('REGRESSION: cancelling pending order 1007 restores stock exactly once', () => {
  const db = { products: [product({ stock: 8 })], orders: [{
    id: 1007, status: 'pending', paymentMode: 'cash', items: [{ id: 1, qty: 2 }]
  }] };
  assert.equal(orders.cancel(db, '1007').ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.equal(db.products[0].stock, 10);
  assert.equal(db.products[0].reserved, 3);
  assert.equal(orders.cancel(db, 1007).ok, false);
  assert.equal(db.products[0].stock, 10);
});

test('CURRENT BEHAVIOUR: release skips unknown items', () => {
  const p = product();
  const before = Object.assign({}, p);
  inventory.release([p], [{ id: 99, qty: 2 }]);
  assert.deepEqual(p, before);
});
