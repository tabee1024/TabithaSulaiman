import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPublishedAssociations } from '../utils/publishedAssociations.js';
const entry = (slug, associations = [], extras = {}) => ({slug, publicationStatus:'published', isArchived:false, published:{title:slug, displayType:'project', associations}, ...extras});
const edge = (targetSlug, description = '') => ({targetSlug, description});
test('one edge resolves to both directions without copying directional context', () => {
    const graph = buildPublishedAssociations([entry('a',[edge('b','Built during this role')]),entry('b')]);
    assert.deepEqual(graph.get('a').map(({targetSlug,description})=>[targetSlug,description]),[['b','Built during this role']]);
    assert.deepEqual(graph.get('b').map(({targetSlug,description})=>[targetSlug,description]),[['a','']]);
});
test('explicit reciprocal descriptions win; duplicate edges do not duplicate cards', () => {
    const graph = buildPublishedAssociations([entry('a',[edge('b','One'),edge('b','Duplicate')]),entry('b',[edge('a','Two')])]);
    assert.equal(graph.get('a').length,1); assert.equal(graph.get('a')[0].description,'One');
    assert.equal(graph.get('b').length,1); assert.equal(graph.get('b')[0].description,'Two');
});
test('private, archived, missing, invalid and self targets are excluded', () => {
    const graph = buildPublishedAssociations([entry('a',[edge('draft'),edge('archived'),edge('missing'),edge('a'),edge('https://example.com'),null]),entry('draft',[edge('a')],{publicationStatus:'draft'}),entry('archived',[edge('a')],{isArchived:true}),entry('no-snapshot',[],{published:null})]);
    assert.deepEqual(graph.get('a'),[]);assert.equal(graph.size,1);
});
test('draft values never enter resolved metadata; only selected published image fields are exposed', () => {
    const b = entry('b');b.draft={title:'Private title',associations:[edge('a','Private')]};b.published.title='Public title';b.published.media=[{type:'video',src:'/video.mp4'},{type:'image',src:'/cover.webp',alt:'Cover',privateField:'not copied'}];
    const graph = buildPublishedAssociations([entry('a',[edge('b')]),b]);
    assert.equal(graph.get('a')[0].title,'Public title');assert.deepEqual(graph.get('a')[0].image,{type:'image',src:'/cover.webp',alt:'Cover'});assert.equal(graph.get('b')[0].description,'');
});
test('legacy snapshots without association fields work; linking a third entry is not transitive', () => {
    const c=entry('c');delete c.published.associations;
    const graph=buildPublishedAssociations([entry('a',[edge('b')]),entry('b',[edge('c')]),c]);
    assert.deepEqual(graph.get('a').map(x=>x.targetSlug),['b']);assert.deepEqual(graph.get('c').map(x=>x.targetSlug),['b']);
    assert.deepEqual(buildPublishedAssociations([c]).get('c'),[]);
});
