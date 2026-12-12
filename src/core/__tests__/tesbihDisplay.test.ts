import test from 'node:test';
import assert from 'node:assert/strict';
import { tesbihDisplay } from '../services/tesbihDisplay';
test('Tesbih turu toplam tekrardan ayrılır ve küsurat tam tur sayılmaz', () => {
  assert.deepEqual(tesbihDisplay(0), {repeats:'0 tekrar',rounds:'0 tam tesbih'});
  assert.deepEqual(tesbihDisplay(100), {repeats:'100 tekrar',rounds:'1 tam tesbih'});
  assert.deepEqual(tesbihDisplay(137), {repeats:'137 tekrar',rounds:'1 tam tesbih + 37 tekrar'});
  assert.deepEqual(tesbihDisplay(500), {repeats:'500 tekrar',rounds:'5 tam tesbih'});
});
