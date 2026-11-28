'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');

function fixture() {
  return { orders: [
    { id: 1001, date: '28/12/2021', customer: 'Meera Joshi', coupon: '', status: 'completed' },
    { id: 1004, date: '30/01/2022', customer: 'Walk-in', coupon: 'SAVE10', status: 'cancelled' },
    { id: 1008, date: '15/03/2022', customer: 'Meera Joshi', coupon: '', status: 'pending' }
  ] };
}

function ids(db, filters) {
  return orders.list(db, filters).map(order => order.id);
}

test('REGRESSION: history sorts newest dates first across months and years', () => {
  const db = fixture();
  assert.deepEqual(ids(db), [1008, 1004, 1001]);
  assert.deepEqual(db.orders.map(order => order.id), [1001, 1004, 1008]);
});

test('REGRESSION: January through March range includes both boundary orders', () => {
  assert.deepEqual(ids(fixture(), { from: '2022-01-30', to: '2022-03-15' }), [1008, 1004]);
});

test('REGRESSION: from-only range compares chronological dates', () => {
  assert.deepEqual(ids(fixture(), { from: '2022-03-15' }), [1008]);
});

test('REGRESSION: to-only range compares chronological dates', () => {
  assert.deepEqual(ids(fixture(), { to: '2022-01-30' }), [1004, 1001]);
});

test('CURRENT BEHAVIOUR: matching day boundaries are inclusive', () => {
  assert.deepEqual(ids(fixture(), { from: '2022-03-15', to: '15/03/2022' }), [1008]);
});

test('CURRENT BEHAVIOUR: search and status filters combine without mutating source orders', () => {
  const db = fixture();
  const before = JSON.stringify(db);
  assert.deepEqual(ids(db, { search: ' meera ', status: 'pending' }), [1008]);
  assert.deepEqual(ids(db, { search: 'save10', status: 'all' }), [1004]);
  assert.deepEqual(ids(db, { search: '1001' }), [1001]);
  assert.equal(JSON.stringify(db), before);
});

test('CURRENT BEHAVIOUR: date utility and fiscal year keep their existing public formats', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.getFiscalYear('2022-03-15'), 'FY21-22');
  assert.equal(dates.getFiscalYear('01/04/2022'), 'FY22-23');
});

test('REGRESSION: equal dates retain input order', () => {
  const db = { orders: [{ id: 1, date: '15/03/2022' }, { id: 2, date: '2022-03-15' }] };
  assert.deepEqual(ids(db), [1, 2]);
});
