import { Color } from '../abstractions/color';

/** Named colors shared by all scenes. */
export class ColorPalette {
  public readonly background: Color = new Color('#0B1026');
  public readonly accent: Color = new Color('#F15BB5');
  public readonly primary: Color = new Color('#2B2D42');
  public readonly secondary: Color = new Color('#9B5DE5');
  public readonly tertiary: Color = new Color('#00F5D4');
}

/** Visual theme shared by all scenes. */
export class Theme {
  public readonly colorPalette: ColorPalette = new ColorPalette();
  public readonly fontSize: number = 22;
}
