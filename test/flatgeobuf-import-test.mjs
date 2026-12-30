import api from '../mapshaper.js';
import assert from 'assert';
import { fixPath } from './helpers';

async function importFixture(name) {
  var path = fixPath('data/flatgeobuf/' + name);
  return api.internal.importFileAsync(path);
}

describe('flatgeobuf import', function () {
  it('imports an empty FlatGeobuf file', async function () {
    var dataset = await importFixture('empty.fgb');
    assert.equal(dataset.layers.length, 1);
    assert.equal(dataset.layers[0].geometry_type, undefined);
    assert.equal(dataset.layers[0].shapes, undefined);
  });

  it('missing values are imported as null, in the order of the fields', async function () {
    var csv = 'a,b,c,x,y\n,1,,0,0\nfoo,,,1,1';
    var fgb = await api.applyCommands('-i a.csv -points x=x y=y -filter-fields a,b,c -each "a = a || null, c = null" -o a.fgb', {'a.csv': csv});
    var out = await api.applyCommands('-i a.fgb -filter "c === null" -o a.json format=json -o a.csv', fgb);
    assert.deepEqual(JSON.parse(out['a.json']), [{a: null, b: 1, c: null}, {a: 'foo', b: null, c: null}]);
    assert.equal(String(out['a.csv']), 'a,b,c\n,1,\nfoo,,');
  });

  it('imports countries fixture from FlatGeobuf test suite', async function () {
    var dataset = await importFixture('countries.fgb');
    assert.equal(dataset.layers.length, 1);
    assert.equal(dataset.layers[0].geometry_type, 'polygon');
    assert(dataset.layers[0].shapes.length > 0);
    assert.equal(dataset.info.flatgeobuf_crs.org, 'EPSG');
    assert.equal(dataset.info.flatgeobuf_crs.code, 4326);
    assert.equal(typeof dataset.info.flatgeobuf_crs.wkt, 'string');
    assert(dataset.info.flatgeobuf_crs.wkt.includes('GEOGCRS['));
    assert.equal(dataset.info.crs_string, 'epsg:4326');
    // Parsed header is metadata used internally during import only;
    // it should not be retained on the imported dataset.
    assert.equal(dataset.info.flatgeobuf_header, undefined);
    assert.equal(dataset.layers[0].data.getFields().indexOf('FID'), -1);
  });

  it('imports poly00 fixture from FlatGeobuf test suite', async function () {
    var dataset = await importFixture('poly00.fgb');
    assert.equal(dataset.layers.length, 1);
    assert.equal(dataset.layers[0].geometry_type, 'polygon');
    assert(dataset.layers[0].shapes.length > 0);
  });

  it('imports poly01 fixture from FlatGeobuf test suite', async function () {
    var dataset = await importFixture('poly01.fgb');
    assert.equal(dataset.layers.length, 1);
    assert.equal(dataset.layers[0].geometry_type, 'polygon');
    assert(dataset.layers[0].shapes.length > 0);
  });

  it('imports an async format used as a command source', async function () {
    var path = fixPath('data/flatgeobuf/poly00.fgb');
    await api.runCommands('-i "' + path + '" -clip source="' + path + '"');
  });
});
