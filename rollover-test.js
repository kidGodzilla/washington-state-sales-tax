/**
 * A process started in one quarter must quote the next quarter's rates after the rollover,
 * without a restart. Fakes the clock: load on 2026-12-28, quote Seattle on 2027-01-05.
 */
const assert = require('assert');
const RealDate = Date;
let now = new RealDate('2026-12-28T18:00:00Z').getTime();
global.Date = class extends RealDate {
    constructor (...a) { a.length ? super(...a) : super(now); }
    static now () { return now; }
};

const { taxForOrder } = require('./index.js');

taxForOrder({ amount: 1000, zip: '98101' }, before => {
    assert.strictEqual(before.rate, 0.1055, 'Q4 2026 Seattle rate before the rollover');

    now = new RealDate('2027-01-05T18:00:00Z').getTime();
    taxForOrder({ amount: 1000, zip: '98101' }, after => {
        assert.strictEqual(after.rate, 0.1066, 'Q1 2027 Seattle rate after the rollover');
        assert.strictEqual(after.amount_to_collect, 106.6);
        assert.strictEqual(after.expired, false);
        console.log('rollover-test: ok');
    });
});
