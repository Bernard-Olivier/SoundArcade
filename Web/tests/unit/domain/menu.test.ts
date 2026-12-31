import { describe, expect, it, vi } from 'vitest';
import { Input } from '../../../src/abstractions/input';
import { ControlItem } from '../../../src/domain/models/control-item';
import { Menu } from '../../../src/domain/models/menu';
import { MenuItem } from '../../../src/domain/models/menu-item';
import { Theme } from '../../../src/domain/theme';
import { MockInput } from '../mocks/mock-input';
import { MockRenderer } from '../mocks/mock-renderer';
import { MockTts } from '../mocks/mock-tts';

const MENU_TITLE = 'Test Menu';

function createMenu() {
  const input = new MockInput();
  const tts = new MockTts();
  const renderer = new MockRenderer();
  const theme = new Theme();
  const onPressed = [vi.fn(), vi.fn(), vi.fn()] as const;
  const menu = new Menu(input, tts, renderer, theme, MENU_TITLE, [
    new MenuItem(theme, 'First', onPressed[0]),
    new MenuItem(theme, 'Second', onPressed[1]),
    new MenuItem(theme, 'Third', onPressed[2]),
  ]);

  return { input, tts, renderer, onPressed, menu };
}

describe('Menu', () => {
  it('rejects empty items', () => {
    expect(
      () => new Menu(new MockInput(), new MockTts(), new MockRenderer(), new Theme(), MENU_TITLE, []),
    ).toThrow(RangeError);
  });

  it('announces the title and first item', () => {
    const { menu, tts } = createMenu();

    menu.selectFirstItem();

    expect(tts.spoken).toEqual([MENU_TITLE, 'First']);
  });

  it('moves down, announces and presses the selected item', () => {
    const { menu, input, tts, onPressed } = createMenu();

    input.press(Input.Down);
    menu.update();
    input.press(Input.Enter);
    menu.update();

    expect(tts.spoken).toEqual(['Second']);
    expect(onPressed[0]).not.toHaveBeenCalled();
    expect(onPressed[1]).toHaveBeenCalledOnce();
  });

  it('wraps from the first item to the last', () => {
    const { menu, input, tts } = createMenu();

    input.press(Input.Up);
    menu.update();

    expect(tts.lastSpokenText).toBe('Third');
  });

  it('wraps from the last item to the first', () => {
    const { menu, input, tts } = createMenu();

    for (const expected of ['Second', 'Third', 'First']) {
      input.press(Input.Down);
      menu.update();
      expect(tts.lastSpokenText).toBe(expected);
    }
  });

  it('announces once when up and down arrive in the same frame', () => {
    const { menu, input, tts } = createMenu();

    input.press(Input.Up);
    input.press(Input.Down);
    menu.update();

    expect(tts.history).toEqual(['First']);
  });

  it('repeats the current item without moving, and resets on selecting the first', () => {
    const { menu, input, tts } = createMenu();
    input.press(Input.Down);
    menu.update();

    menu.announce();
    expect(tts.spoken).toEqual([MENU_TITLE, 'Second']);

    menu.selectFirstItem();
    expect(tts.spoken).toEqual([MENU_TITLE, 'First']);
  });

  it('announces the current value of a control on focus', () => {
    const input = new MockInput();
    const tts = new MockTts();
    const theme = new Theme();
    const control = new ControlItem(theme, 'Level', [{ value: 1, label: 'Low' }], 1, vi.fn());
    const menu = new Menu(input, tts, new MockRenderer(), theme, MENU_TITLE, [control, new MenuItem(theme, 'Back', vi.fn())]);

    menu.selectFirstItem();
    expect(tts.lastSpokenText).toBe('Level, Low');

    for (const expected of ['Back', 'Level, Low']) {
      input.press(Input.Down);
      menu.update();
      expect(tts.lastSpokenText).toBe(expected);
    }
  });

  it('draws the title and every item', () => {
    const { menu, renderer } = createMenu();

    menu.render();

    expect(renderer.screenTexts).toEqual([MENU_TITLE, 'First', 'Second', 'Third']);
  });
});

describe('ControlItem', () => {
  const options = [
    { value: 1, label: 'Low' },
    { value: 2, label: 'Medium' },
    { value: 3, label: 'High' },
  ];

  it('speaks its label and current value', () => {
    expect(new ControlItem(new Theme(), 'Level', options, 2, vi.fn()).spokenText).toBe('Level, Medium');
  });

  it('cycles both ways and wraps', () => {
    const onValueChanged = vi.fn();
    const control = new ControlItem(new Theme(), 'Level', options, 1, onValueChanged);

    control.cycle(-1);
    control.cycle(1);
    control.onPressed();

    expect(onValueChanged.mock.calls).toEqual([[3], [1], [2]]);
    expect(control.value).toBe(2);
  });

  it('rejects an initial value that is not an option', () => {
    expect(() => new ControlItem(new Theme(), 'Level', options, 9, vi.fn())).toThrow(RangeError);
  });

  it('draws its label and current value', () => {
    const renderer = new MockRenderer();

    new ControlItem(new Theme(), 'Level', options, 3, vi.fn()).render(renderer, 0, 0, false);

    expect(renderer.screenTexts).toEqual(['Level', 'High']);
  });
});
