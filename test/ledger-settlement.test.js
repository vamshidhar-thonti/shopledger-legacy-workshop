'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ledger = require('../lib/ledger');

function fixture(totalSettled) {
  return { nextSettlementId: 501, customers: [{ id: 1, name: 'Meera Joshi',
    openingBalance: 0, totalBilled: 2432.01,
    totalSettled: totalSettled === undefined ? 1200 : totalSettled,
    balance: 1232.01 }], settlements: [] };
}

test('REGRESSION: a 500 string settlement brings Meera settled total to 1700 and balance to 732.01', () => {
  const db = fixture();
  assert.equal(ledger.listCustomers(db)[0].balance, 1232.01);
  const result = ledger.recordSettlement(db, '1', '500', 'cash', 'Counter payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.deepEqual(result.settlement, {
    id: 501, customerId: 1, customerName: 'Meera Joshi', date: result.settlement.date,
    amount: 500, mode: 'cash', note: 'Counter payment'
  });
  assert.match(result.settlement.date, /^\d{2}\/\d{2}\/\d{4}$/);
  assert.equal(db.settlements[0], result.settlement);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: numeric settlements work and default mode and note are preserved', () => {
  const result = ledger.recordSettlement(fixture(), 1, 500);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.mode, 'upi');
  assert.equal(result.settlement.note, 'Khata settlement');
});

test('REGRESSION: stored numeric strings are added numerically', () => {
  const result = ledger.recordSettlement(fixture('1200'), 1, 500);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
});

test('CURRENT BEHAVIOUR: missing customers and nonpositive payments fail without mutation', () => {
  for (const amount of [0, -1, '', null, undefined, '0', '-1']) {
    const db = fixture();
    const before = JSON.stringify(db);
    assert.deepEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false, error: 'Settlement amount must be greater than zero'
    });
    assert.equal(JSON.stringify(db), before);
  }
  assert.deepEqual(ledger.recordSettlement(fixture(), 99, 500), { ok: false, error: 'Customer not found' });
});

test('REGRESSION: nonnumeric and nonfinite payments fail without mutation', () => {
  for (const amount of ['oops', Infinity, NaN, 'Infinity']) {
    const db = fixture();
    const before = JSON.stringify(db);
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.equal(JSON.stringify(db), before);
  }
});

test('REGRESSION: repeated decimal payments retain numeric totals rounded to paise', () => {
  const db = fixture(0);
  ledger.recordSettlement(db, 1, '0.10');
  ledger.recordSettlement(db, 1, '0.20');
  assert.equal(db.customers[0].totalSettled, 0.3);
  assert.equal(db.customers[0].balance, 2431.71);
  assert.deepEqual(db.settlements.map(entry => entry.amount), [0.2, 0.1]);
});
