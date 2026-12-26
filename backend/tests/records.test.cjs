const test = require('node:test');
const assert = require('node:assert/strict');
const { refId, pageSize, csvCell } = require('../dist/utils/records.js');
test('populated refs and empty assignments', () => {
  assert.equal(refId({_id:'abc'}),'abc');
  assert.equal(refId('abc'),'abc');
  assert.equal(refId(null),'');
  assert.equal(refId({_id:{toString:()=> 'object-id'}}),'object-id');
});
test('pagination is bounded', () => {
  assert.equal(pageSize('100000',10),100);
  assert.equal(pageSize('-99',10),1);
  assert.equal(pageSize({bad:true},10),10);
});
test('CSV handles formulas, zeros and escaped quotes', () => {
  assert.equal(csvCell(0),'"0"');
  assert.equal(csvCell('Hello "world"'),'"Hello ""world"""');
  assert.equal(csvCell('=SUM(A1:A2)'),'"\'=SUM(A1:A2)"');
  assert.equal(csvCell(-3),'"-3"');
});
