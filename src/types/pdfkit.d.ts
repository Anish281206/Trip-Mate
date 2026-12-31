declare module "pdfkit" {
  export interface StandardFontData {
    name: string;
    [key: string]: unknown;
  }
  export function registerStdFonts(...fonts: StandardFontData[]): void;
}

declare module "pdfkit/standard-fonts/Helvetica" {
  import type { StandardFontData } from "pdfkit";
  const font: StandardFontData;
  export default font;
}

declare module "pdfkit/standard-fonts/HelveticaBold" {
  import type { StandardFontData } from "pdfkit";
  const font: StandardFontData;
  export default font;
}

declare module "pdfkit/standard-fonts/HelveticaOblique" {
  import type { StandardFontData } from "pdfkit";
  const font: StandardFontData;
  export default font;
}

declare module "pdfkit/standard-fonts/HelveticaBoldOblique" {
  import type { StandardFontData } from "pdfkit";
  const font: StandardFontData;
  export default font;
}
