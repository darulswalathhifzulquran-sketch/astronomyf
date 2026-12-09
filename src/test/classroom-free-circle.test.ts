import {describe,expect,it} from "vitest";
import {sphericalRoundPoints,roundLabelAnchor,type Vector3Tuple} from "../components/classroom/freeCircleGeometry";

const length=(v:Vector3Tuple)=>Math.hypot(...v);
const dot=(a:Vector3Tuple,b:Vector3Tuple)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const gap=(a:Vector3Tuple,b:Vector3Tuple)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const normalize=(v:Vector3Tuple):Vector3Tuple=>{const n=length(v);return [v[0]/n,v[1]/n,v[2]/n];};
const P:Vector3Tuple=[0,0,-1];

describe("Classroom independent spherical Round tool",()=>{
  it("preserves the already-correct Horizontal circle at the tapped horizon height",()=>{
    const tap:Vector3Tuple=[.6,.8,0];
    const pts=sphericalRoundPoints(tap,"horizontal",160,P)!;
    expect(pts).toHaveLength(161);
    expect(pts.at(-1)).toEqual(pts[0]);
    expect(gap(pts[0]!,tap)).toBeLessThan(1e-12);
    for(const pt of pts){
      expect(pt[1]).toBeCloseTo(.8,12);
      expect(length(pt)).toBeCloseTo(1,11);
      expect(Math.hypot(pt[0],pt[2])).toBeCloseTo(.6,11);
    }
    expect(pts.some(pt=>pt[0]<-.59)).toBe(true);
  });

  it("draws Vertical as مدار يومي with constant declination, not a meridian through poles",()=>{
    const tap:Vector3Tuple=[.6,.8,0];
    const pts=sphericalRoundPoints(tap,"vertical",128,P)!;
    const declination=dot(tap,P);
    expect(pts).toHaveLength(129);
    expect(pts.at(-1)).toEqual(pts[0]);
    expect(gap(pts[0]!,tap)).toBeLessThan(1e-12);
    for(const pt of pts){
      expect(dot(pt,P)).toBeCloseTo(declination,11);
      expect(length(pt)).toBeCloseTo(1,11);
      // Never passes through either celestial pole: not a pole-to-pole loop.
      expect(Math.abs(dot(pt,P))).toBeLessThan(.95);
    }
  });

  it("uses the REAL celestial polar axis when tilted relative to the horizon",()=>{
    const poles:Vector3Tuple[]=[
      [0,0,-1], [0,.5,-Math.sqrt(.75)], [0,Math.SQRT1_2,-Math.SQRT1_2],
      normalize([1,2,-3]), normalize([-1,.3,.6]),
    ];
    const taps:Vector3Tuple[]=[
      [0,.6,.8],[.8,.6,0],[-.48,.8,.36],[0,-.8,.6],
    ];
    for(const pole of poles)for(const tap of taps){
      const pts=sphericalRoundPoints(tap,"vertical",160,pole)!;
      const normalTap=normalize(tap);
      const d=dot(normalTap,pole);
      expect(gap(pts[0]!,normalTap)).toBeLessThan(1e-9);
      expect(pts.at(-1)).toEqual(pts[0]);
      for(const pt of pts){
        expect(dot(pt,pole)).toBeCloseTo(d,9);
        expect(length(pt)).toBeCloseTo(1,9);
      }
    }
  });

  it("at declination 0 follows the celestial equator rather than a pole-to-pole great circle",()=>{
    const pole=normalize([0,.5,-Math.sqrt(.75)]);
    const tap:Vector3Tuple=[1,0,0]; // dot(tap,pole)=0
    const pts=sphericalRoundPoints(tap,"vertical",96,pole)!;
    for(const pt of pts){
      expect(dot(pt,pole)).toBeCloseTo(0,10);
      expect(length(pt)).toBeCloseTo(1,10);
    }
  });

  it("does not manufacture a circle at the chosen axis pole",()=>{
    expect(sphericalRoundPoints([0,1,0],"horizontal",96,P)).toBeNull();
    expect(sphericalRoundPoints([0,-1,0],"horizontal",96,P)).toBeNull();
    expect(sphericalRoundPoints(P,"vertical",96,P)).toBeNull();
    expect(sphericalRoundPoints([0,0,1],"vertical",96,P)).toBeNull();
    // Horizontal near Y pole is separate from the celestial-pole declination rule.
    expect(sphericalRoundPoints([0,.8,.6],"horizontal",96,P)).not.toBeNull();
    expect(sphericalRoundPoints([0,0,0],"vertical",96,P)).toBeNull();
    expect(sphericalRoundPoints([1,0,0],"vertical",96,[0,0,0])).toBeNull();
    expect(roundLabelAnchor([0,0,0])).toBeNull();
  });

  it("supports Lite and desktop sampling while maintaining one exact closure vertex",()=>{
    const tap:Vector3Tuple=[1,0,0];
    expect(sphericalRoundPoints(tap,"horizontal",96,P)).toHaveLength(97);
    expect(sphericalRoundPoints(tap,"vertical",160,P)).toHaveLength(161);
    expect(sphericalRoundPoints(tap,"vertical",2,P)).toHaveLength(49);
    expect(roundLabelAnchor([2,0,0])).toEqual([1,0,0]);
  });
});
