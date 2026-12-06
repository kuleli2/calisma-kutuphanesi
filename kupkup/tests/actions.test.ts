import { describe, expect, it } from 'vitest';
import { World } from '../src/world/world';
import { Session, UNDO_LIMIT } from '../src/world/session';
import { PlayerRegistry } from '../src/world/players';
import { LocalTransport } from '../src/net/transport';
import { applyAction } from '../src/world/actions';
import { B } from '../src/world/blocks';
import { mirrorPos } from '../src/features/mirror';
import { portalDestination } from '../src/features/portals';
import { TimeMachine } from '../src/features/timeMachine';

function setup(seed = 'eylem') {
  const world = new World(seed);
  const players = new PlayerRegistry();
  players.add({ id: 'p1', name: 'Test', color: '#f00', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, size: 'normal', flying: false, isLocal: true });
  const transport = new LocalTransport('p1');
  const session = new Session(world, players, transport);
  return { world, session, transport };
}

const Y = 80; // high up: always air

describe('actions', () => {
  it('place / break / paint go through the transport and change the world', () => {
    const { world, session, transport } = setup();
    const seen: string[] = [];
    transport.onMessage((m) => { if (m.type === 'action') seen.push(m.action.type); });
    session.dispatch({ type: 'place', pos: [1, Y, 1], blockId: B.Brick });
    expect(world.getBlock(1, Y, 1)).toBe(B.Brick);
    session.dispatch({ type: 'paint', pos: [1, Y, 1], blockId: B.Brick, color: 5 });
    expect(world.getPaint(1, Y, 1)).toBe(5);
    session.dispatch({ type: 'break', pos: [1, Y, 1], blockId: 0 });
    expect(world.getBlock(1, Y, 1)).toBe(B.Air);
    expect(seen).toEqual(['place', 'paint', 'break']);
    expect(session.log.length).toBe(3);
  });

  it('cannot place into an occupied cell or break bedrock', () => {
    const { world } = setup();
    world.setBlock(2, Y, 2, B.Stone);
    expect(applyAction(world, { id: 'a', playerId: 'p', type: 'place', pos: [2, Y, 2], blockId: B.Gold, time: 0 })).toBeNull();
    expect(applyAction(world, { id: 'b', playerId: 'p', type: 'break', pos: [2, 0, 2], blockId: 0, time: 0 })).toBeNull();
    expect(world.getBlock(2, 0, 2)).toBe(B.Bedrock);
  });

  it('undo and redo restore exact states', () => {
    const { world, session } = setup();
    session.dispatch({ type: 'place', pos: [0, Y, 0], blockId: B.Planks });
    session.dispatch({ type: 'paint', pos: [0, Y, 0], blockId: B.Planks, color: 3 });
    session.undo();
    expect(world.getBlock(0, Y, 0)).toBe(B.Planks);
    expect(world.getPaint(0, Y, 0)).toBe(0);
    session.undo();
    expect(world.getBlock(0, Y, 0)).toBe(B.Air);
    expect(session.canUndo()).toBe(false);
    session.redo();
    expect(world.getBlock(0, Y, 0)).toBe(B.Planks);
    session.redo();
    expect(world.getPaint(0, Y, 0)).toBe(3);
    expect(session.canRedo()).toBe(false);
  });

  it('a new action clears the redo stack', () => {
    const { session } = setup();
    session.dispatch({ type: 'place', pos: [0, Y, 0], blockId: B.Planks });
    session.undo();
    expect(session.canRedo()).toBe(true);
    session.dispatch({ type: 'place', pos: [1, Y, 0], blockId: B.Planks });
    expect(session.canRedo()).toBe(false);
  });

  it('groups (mirror placements) are undone together', () => {
    const { world, session } = setup();
    const g = session.newGroup();
    session.dispatch({ type: 'place', pos: [3, Y, 0], blockId: B.Glass, group: g });
    session.dispatch({ type: 'place', pos: [-4, Y, 0], blockId: B.Glass, group: g });
    session.undo();
    expect(world.getBlock(3, Y, 0)).toBe(B.Air);
    expect(world.getBlock(-4, Y, 0)).toBe(B.Air);
  });

  it(`keeps only the last ${UNDO_LIMIT} changes`, () => {
    const { session } = setup();
    for (let i = 0; i < UNDO_LIMIT + 10; i++) session.dispatch({ type: 'place', pos: [i, Y, 5], blockId: B.Stone });
    let n = 0;
    while (session.undo()) n++;
    expect(n).toBe(UNDO_LIMIT);
  });

  it('balloons float up until they hit something, and can be undone', () => {
    const { world, session } = setup();
    world.setBlock(7, Y + 5, 7, B.Stone);
    session.dispatch({ type: 'place', pos: [7, Y, 7], blockId: B.Balloon });
    expect(world.getBlock(7, Y, 7)).toBe(B.Air);
    expect(world.floaters.length).toBe(1);
    for (let i = 0; i < 200; i++) session.tick(1 / 30);
    expect(world.floaters.length).toBe(0);
    expect(world.getBlock(7, Y + 4, 7)).toBe(B.Balloon);
    session.undo();
    expect(world.getBlock(7, Y + 4, 7)).toBe(B.Air);
  });
});

describe('features', () => {
  it('mirror positions across the plane', () => {
    expect(mirrorPos([5, 1, 2], { enabled: true, axis: 'x', plane: 0.5 })).toEqual([-5, 1, 2]);
    expect(mirrorPos([0, 1, 2], { enabled: true, axis: 'x', plane: 0.5 })).toBeNull();
    expect(mirrorPos([1, 1, 3], { enabled: true, axis: 'z', plane: 0 })).toEqual([1, 1, -4]);
  });

  it('links two portals of the same colour', () => {
    const { world, session } = setup();
    session.dispatch({ type: 'place', pos: [0, Y, 0], blockId: B.PortalBlue });
    expect(portalDestination(world, 0, Y, 0)).toBeNull();
    session.dispatch({ type: 'place', pos: [20, Y, 5], blockId: B.PortalBlue });
    session.dispatch({ type: 'place', pos: [9, Y, 9], blockId: B.PortalGreen });
    expect(portalDestination(world, 0, Y, 0)).toEqual([20, Y, 5]);
    expect(portalDestination(world, 20, Y, 5)).toEqual([0, Y, 0]);
    expect(portalDestination(world, 9, Y, 9)).toBeNull();
  });

  it('time machine replays the log into an identical world', () => {
    const { world, session } = setup('film');
    for (let i = 0; i < 12; i++) session.dispatch({ type: 'place', pos: [i, Y, 0], blockId: B.Brick });
    session.dispatch({ type: 'break', pos: [3, Y, 0], blockId: 0 });
    session.dispatch({ type: 'paint', pos: [4, Y, 0], blockId: B.Brick, color: 9 });
    session.undo();
    const tm = new TimeMachine('film', session.log);
    tm.speed = 20;
    while (!tm.done) tm.step(0.5);
    for (let i = 0; i < 12; i++) {
      expect(tm.world.getBlock(i, Y, 0)).toBe(world.getBlock(i, Y, 0));
      expect(tm.world.getPaint(i, Y, 0)).toBe(world.getPaint(i, Y, 0));
    }
    tm.restart();
    expect(tm.world.getBlock(0, Y, 0)).toBe(B.Air);
  });
});
