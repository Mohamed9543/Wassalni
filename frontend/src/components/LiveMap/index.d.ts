// Metro resolves index.native.tsx / index.web.tsx per platform at bundle time
// (and ignores .d.ts files entirely). TypeScript, which doesn't do platform
// resolution, uses this declaration-only file to type-check imports of
// "@/components/LiveMap" without ever picking a concrete implementation.
import type { LiveMapProps } from "./types";

export * from "./types";
export declare function LiveMap(props: LiveMapProps): JSX.Element;
