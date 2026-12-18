declare module "*.css";
declare module "epubjs/lib/epubcfi" {
  export default class EpubCFI {
    constructor(input: string);
    spinePos: number;
    toString(): string;
  }
}
