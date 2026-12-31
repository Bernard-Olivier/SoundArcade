const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/** Color in #RRGGBB or #RRGGBBAA form. */
export class Color {
  public readonly hex: string;

  public constructor(hex: string) {
    if (!HEX_COLOR_PATTERN.test(hex)) {
      throw new RangeError('Hex color must be in the format #RRGGBB or #RRGGBBAA.');
    }

    this.hex = hex;
  }
}
