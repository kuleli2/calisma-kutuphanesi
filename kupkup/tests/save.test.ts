import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { World } from '../src/world/world';
import { B } from '../src/world/blocks';
import { applyEdits, compactLog, expandLog, exportWorldFile, importWorldFile, serializeEdits, SAVE_FORMAT, SAVE_VERSION, type SaveData } from '../src/save/serialize';
import { copyWorld, deleteWorld, listWorlds, loadWorld, renameWorld, saveWorld } from '../src/save/db';
import type { Action } from '../src/world/actions';

function makeSave(world: World, log: Action[]): SaveData {
  return {
    format: SAVE_FORMAT, version: SAVE_VERSION, id: 'w1', name: 'Kalem', seed: world.seed,
    created: 1, updated: 2, timeOfDay: 0.3,
    player: { id: 'p1', name: 'A', color: '#fff', x: 1, y: 50, z: 2, yaw: 0.5, pitch: 0, size: 'tiny', flying: true },
    hotbar: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    edits: serializeEdits(world),
    log: compactLog(log),
  };
}

describe('save & load', () => {
  it('only stores changed blocks and restores them exactly', () => {
    const w = new World('kayit');
    w.setBlock(1, 70, 1, B.Gold, 4);
    w.setBlock(-20, 70, 33, B.Brick);
    w.setBlock(5, 2, 5, B.Air);
    const edits = serializeEdits(w);
    expect(Object.keys(edits).length).toBe(2);
    const w2 = new World('kayit');
    applyEdits(w2, JSON.parse(JSON.stringify(edits)));
    expect(w2.getBlock(1, 70, 1)).toBe(B.Gold);
    expect(w2.getPaint(1, 70, 1)).toBe(4);
    expect(w2.getBlock(-20, 70, 33)).toBe(B.Brick);
    expect(w2.getBlock(5, 2, 5)).toBe(B.Air);
    expect(w2.getBlock(6, 0, 6)).toBe(B.Bedrock);
  });

  it('rebuilds the portal index after loading', () => {
    const w = new World('kapi');
    w.setBlock(0, 70, 0, B.PortalOrange);
    w.setBlock(30, 70, -3, B.PortalOrange);
    const w2 = new World('kapi');
    applyEdits(w2, serializeEdits(w));
    expect(w2.portals.get(B.PortalOrange)?.size).toBe(2);
  });

  it('compacts and expands the action log', () => {
    const log: Action[] = [{ id: 'x', playerId: 'p1', type: 'paint', pos: [1, 2, 3], blockId: 4, color: 7, time: 99 }];
    const back = expandLog(JSON.parse(JSON.stringify(compactLog(log))));
    expect(back[0]).toMatchObject({ playerId: 'p1', type: 'paint', pos: [1, 2, 3], blockId: 4, color: 7, time: 99 });
  });

  it('exports and imports a compressed .kupkup file', async () => {
    const w = new World('dosya');
    w.setBlock(3, 60, 3, B.Glass);
    const data = makeSave(w, []);
    const bytes = await exportWorldFile(data);
    expect(bytes[0]).toBe(0x1f); // gzip magic
    const back = await importWorldFile(bytes);
    expect(back).toEqual(data);
    await expect(importWorldFile(new TextEncoder().encode('{"hello":1}'))).rejects.toThrow();
  });

  it('stores, lists, renames, copies and deletes worlds in IndexedDB', async () => {
    const w = new World('idb');
    w.setBlock(0, 70, 0, B.Planks);
    const data = makeSave(w, []);
    await saveWorld(data, 'data:image/png;base64,');
    expect((await listWorlds()).map((m) => m.name)).toEqual(['Kalem']);
    const loaded = await loadWorld('w1');
    expect(loaded?.edits).toEqual(data.edits);
    expect(loaded?.player.size).toBe('tiny');
    await renameWorld('w1', 'Kale');
    const copy = await copyWorld('w1', 'Kale 2');
    expect(copy?.id).not.toBe('w1');
    expect((await listWorlds()).length).toBe(2);
    await deleteWorld('w1');
    const rest = await listWorlds();
    expect(rest.map((m) => m.name)).toEqual(['Kale 2']);
    expect(rest[0].blocksChanged).toBe(1);
  });
});
