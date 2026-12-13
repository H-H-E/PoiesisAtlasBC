declare module 'seedrandom/lib/alea.js' {
  export default function alea(seed: string): (() => number) & { double(): number; int32(): number };
}
