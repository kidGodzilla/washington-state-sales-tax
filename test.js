/**
 * Simple set of tests in the command line
 */
let { taxForOrder, taxRates, allRates } = require('./index.js');

taxRates = allRates[allRates.length - 1]; // Used to test the latest (future) rate table

const mapquestKey = ''; // Add your mapquest API key to test with Mapquest

function clear (n) {
    if (!n) n = 25;
    for (var i = 0; i < n; i++) console.log(' ');
}

function logJSON (obj) {
    console.log(JSON.stringify(obj, undefined, 2));
}

clear();

console.log('Selected Rate Table Expires:', taxRates.expires);
clear(1);

// Outlook, WA 98938 - Yakima County Unincorp. Areas - Inferred tax rate
taxForOrder({
    amount: 100,
    zip: 98938
}, function (data) {
    clear(5);
    console.log('Sales tax information for Outlook, WA 98938 - Yakima County Unincorp. Areas (using inferred tax rate)');
    logJSON(data);
});


if (mapquestKey) {
    // Outlook, WA 98938 - Yakima County Unincorp. Areas - 7.9% combined tax rate
    taxForOrder({
        amount: 100,
        zip: 98938,
        mapquestKey: mapquestKey
    }, function (data) {
        clear(5);
        console.log('Sales tax information for Outlook, WA 98938 - Yakima County Unincorp. Areas (tax rate via county, with Mapquest API for county lookup)');
        logJSON(data);
    });
}


// Seattle, WA 98101 - Exact match: Seattle - 10.1% combined tax rate
taxForOrder({
    amount: 100,
    zip: 98101
}, function (data) {
    clear(5);
    console.log('Sales tax information for Seattle, WA 98101');
    logJSON(data);
});


// 10001 Manhattan, New York City, NY – Out of state (no tax collected)
taxForOrder({
    amount: 100,
    zip: 10001
}, function (data) {
    clear(5);
    console.log('Sales tax information for 10001 Manhattan, New York City');
    logJSON(data);
});


// 123456 Invalid zip code
taxForOrder({
    amount: 100,
    zip: 123456
}, function (data) {
    clear(5);
    console.log('Sales tax information for an invalid zip code (123456):');
    logJSON(data);
    clear(5);
});

// Cities split across counties (Bothell, Auburn, Pacific, Milton) have no plain
// city entry in the rate table. They should use the highest county rate and be
// flagged as inferred, not fall through to the flat 10.25% fallback.
const assert = require('assert');
[
    { zip: 98012, city: 'Bothell', expectedLocation: 'BOTHELL/SNOHOMISH' },
    { zip: 98001, city: 'Auburn', expectedLocation: 'AUBURN/KING RTA' },
].forEach(({ zip, city, expectedLocation }) => {
    taxForOrder({ amount: 100, zip }, function (data) {
        assert.strictEqual(data.taxLocaleString, expectedLocation, city + ': picked ' + data.taxLocaleString);
        assert.strictEqual(data.rate, data.totalTaxRate, city + ': rate should come from the table');
        assert.strictEqual(data.inferred, true, city + ': split city rate should be flagged as inferred');
        assert.strictEqual(data.multipleJurisdictions, true);
        assert.ok(data.candidateLocations.length >= 2, city + ': should list every candidate');
        console.log('OK split city', city, zip, data.taxLocaleString, data.rate);
    });
});

// A city with a single entry is unchanged
taxForOrder({ amount: 100, zip: 98101 }, function (data) {
    assert.strictEqual(data.taxLocaleString, 'Seattle');
    assert.strictEqual(data.inferred, false);
    assert.strictEqual(data.multipleJurisdictions, undefined);
    console.log('OK single city Seattle', data.rate);
});
