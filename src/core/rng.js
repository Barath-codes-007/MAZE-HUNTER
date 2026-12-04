/**
 * Deterministic seeded PRNG (Mulberry32) used so frightened ghost
 * intersection decisions are reproducible and testable without
 * reading proprietary arcade ROM bytes.
 */
export class SeededRNG {
  constructor(seed = 0x1337cafe) {
    this.initialSeed = seed >>> 0;
    this.state = this.initialSeed;
  }

  reset(seed = this.initialSeed) {
    this.initialSeed = seed >>> 0;
    this.state = this.initialSeed;
  }

  nextFloat() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(max) {
    if (max <= 0) return 0;
    return Math.floor(this.nextFloat() * max);
  }
}
