/**
 * One-Euro Filter (Casiez et al., CHI 2012)
 * Adaptive low-pass filter used in motion capture & VR:
 * - Locks static holds (Handstand, OAHS, Planche, Front Lever) with near-zero jitter
 * - Tracks explosive movements (Muscle-up, FL Raise, Push-up) with zero phase lag
 */
export class OneEuroFilter {
  constructor(freq = 30, minCutoff = 1.2, beta = 0.04, dCutoff = 1.0) {
    this.freq = freq;
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrev = null;
  }

  alpha(cutoff, dt) {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / dt);
  }

  filter(x, timestampSec) {
    if (this.tPrev === null || this.xPrev === null) {
      this.xPrev = x;
      this.dxPrev = 0;
      this.tPrev = timestampSec;
      return x;
    }

    const dt = Math.max(1e-4, timestampSec - this.tPrev);
    this.tPrev = timestampSec;

    const dx = (x - this.xPrev) / dt;
    const edx = this.dxPrev + this.alpha(this.dCutoff, dt) * (dx - this.dxPrev);
    this.dxPrev = edx;

    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    const filtered = this.xPrev + this.alpha(cutoff, dt) * (x - this.xPrev);
    this.xPrev = filtered;
    return filtered;
  }

  reset() {
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrev = null;
  }
}

export class SkeletonFilterBank {
  constructor(numLandmarks = 33) {
    this.filters = Array.from({ length: numLandmarks }, () => ({
      x: new OneEuroFilter(30, 1.35, 0.055, 1.0),
      y: new OneEuroFilter(30, 1.35, 0.055, 1.0),
      z: new OneEuroFilter(30, 1.10, 0.035, 1.0)
    }));
  }

  apply(rawLandmarks, timestampSec) {
    return rawLandmarks.map((lm, i) => {
      const f = this.filters[i];
      return {
        x: f.x.filter(lm.x, timestampSec),
        y: f.y.filter(lm.y, timestampSec),
        z: f.z.filter(lm.z || 0, timestampSec),
        visibility: lm.visibility ?? 1
      };
    });
  }

  reset() {
    this.filters.forEach(f => {
      f.x.reset();
      f.y.reset();
      f.z.reset();
    });
  }
}
