import { describe, expect, it, vi } from 'vitest';
import { SceneType, type IScene } from '../../../src/domain/models/scene';
import { SceneManager } from '../../../src/domain/services/scene-manager';

class FakeScene implements IScene {
  public constructor(
    private readonly name: string,
    private readonly calls: string[],
  ) {}

  public onEnter(): void {
    this.calls.push(`${this.name} enter`);
  }

  public onExit(): void {
    this.calls.push(`${this.name} exit`);
  }

  public onSuspend(): void {
    this.calls.push(`${this.name} suspend`);
  }

  public onResume(): void {
    this.calls.push(`${this.name} resume`);
  }

  public update(): void {
    this.calls.push(`${this.name} update`);
  }

  public render(): void {
    this.calls.push(`${this.name} render`);
  }
}

function createManager() {
  const calls: string[] = [];
  const manager = new SceneManager();
  const factory = { createScene: (sceneType: SceneType) => new FakeScene(sceneType, calls) };
  manager.setSceneFactory(factory);

  return { manager, factory, calls };
}

describe('SceneManager', () => {
  it('enters the scene built by the factory', () => {
    const { manager, calls } = createManager();

    manager.changeScene(SceneType.MainMenu);

    expect(calls).toEqual(['main-menu enter']);
  });

  it('exits the previous scene before entering the next', () => {
    const { manager, calls } = createManager();

    manager.changeScene(SceneType.MainMenu);
    manager.changeScene(SceneType.Run);

    expect(calls).toEqual(['main-menu enter', 'main-menu exit', 'run enter']);
  });

  it('throws without a factory', () => {
    expect(() => {
      new SceneManager().changeScene(SceneType.MainMenu);
    }).toThrow();
  });

  it('allows the factory to be set only once', () => {
    const { manager, factory } = createManager();

    expect(() => {
      manager.setSceneFactory(factory);
    }).toThrow();
  });

  it('exits the active scene and runs the exit handler on exit', () => {
    const { manager, calls } = createManager();
    const onExit = vi.fn();
    manager.setExitHandler(onExit);
    manager.changeScene(SceneType.MainMenu);

    manager.changeScene(SceneType.Exit);
    manager.update(0.016);
    manager.render();

    expect(onExit).toHaveBeenCalledOnce();
    expect(calls).toEqual(['main-menu enter', 'main-menu exit']);
  });

  it('dispatches update, render, suspend and resume to the active scene only', () => {
    const { manager, calls } = createManager();
    manager.update(0.016);
    manager.render();
    manager.suspend();
    manager.resume();
    expect(calls).toEqual([]);

    manager.changeScene(SceneType.Run);
    manager.update(0.016);
    manager.render();
    manager.suspend();
    manager.resume();

    expect(calls).toEqual(['run enter', 'run update', 'run render', 'run suspend', 'run resume']);
  });
});
