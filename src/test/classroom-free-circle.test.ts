import { describe, expect, it } from "vitest";
import { sphericalRoundPoints, roundLabelAnchor } from "../components/classroom/freeCircleGeometry";

const length = (v: [number,number,number]) => Math.hypot(...v);
const closest = (a: [number,number,number], b: [number,number,number]) =>
  Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);

describe("Classroom independent spherical rounds",()=>{
  it("creates a complete horizontal small circle at exactly the tapped height",()=>{
    const tap: [number,number,number] = [0.6,0.8,0];
    const points=sphericalRoundPoints(tap,"horizontal",160)!;
    expect(points).toHaveLength(161);
    expect(points.at(-1)).toEqual(points[0]);
    expect(closest(points[0]!,tap)).toBeLessThan(1e-12);
    expect(points.every(p=>Math.abs(p[1]-.8)<1e-12)).toBe(true);
    for(const p of points){
      expect(length(p)).toBeCloseTo(1,10);
      expect(Math.hypot(p[0],p[2])).toBeCloseTo(.6,10);
    }
    expect(points.some(p=>p[0]<-.59)).toBe(true); // full round, not arc
  });

  it("draws a vertical great circle through both poles and the tapped point",()=>{
    const tap: [number,number,number] = [0,0.6,0.8];
    const points=sphericalRoundPoints(tap,"vertical",128)!;
    expect(points).toHaveLength(129);
    expect(points.at(-1)).toEqual(points[0]);
    expect(closest(points[0]!,tap)).toBeLessThan(1e-12);
    expect(points.every(p=>Math.abs(p[0])<1e-10)).toBe(true);
    expect(points.some(p=>p[1]>.999)).toBe(true);
    expect(points.some(p=>p[1]<-.999)).toBe(true);
    expect(points.some(p=>p[2]<-.79)).toBe(true); // opposite hemisphere
    for(const p of points)expect(length(p)).toBeCloseTo(1,10);
  });

  it("works for all tap quadrants and preserves the tapped point",()=>{
    const taps: [number,number,number][] = [
      [.5,.5,Math.SQRT1_2],[-.7,.5,-Math.sqrt(.26)],
      [-.3,-.8,Math.sqrt(.27)],[.3,-.8,-Math.sqrt(.27)],
    ];
    for(const tap of taps){
      const normalized=roundLabelAnchor(tap)!;
      for(const type of ["horizontal","vertical"] as const){
        const points=sphericalRoundPoints(tap,type,96)!;
        expect(closest(points[0]!,normalized)).toBeLessThan(1e-9);
        expect(points.every(p=>Math.abs(length(p)-1)<1e-9)).toBe(true);
      }
    }
  });

  it("handles poles correctly and rejects degenerate horizontal rounds",()=>{
    expect(sphericalRoundPoints([0,1,0],"horizontal")).toBeNull();
    expect(sphericalRoundPoints([0,-1,0],"horizontal")).toBeNull();
    for(const pole of [[0,1,0],[0,-1,0]] as [number,number,number][]){
      const points=sphericalRoundPoints(pole,"vertical",96)!;
      expect(points).toHaveLength(97);
      expect(points.every(p=>Math.abs(length(p)-1)<1e-9)).toBe(true);
    }
  });

  it("accepts 96-point Lite Mode or high-detail resolution, with exact closure",()=>{
    const tap: [number,number,number]=[1,0,0];
    expect(sphericalRoundPoints(tap,"horizontal",96)).toHaveLength(97);
    expect(sphericalRoundPoints(tap,"vertical",160)).toHaveLength(161);
    expect(sphericalRoundPoints(tap,"horizontal",2)).toHaveLength(49);
    expect(sphericalRoundPoints([0,0,0],"vertical")).toBeNull();
    expect(roundLabelAnchor([0,0,0])).toBeNull();
  });
});
