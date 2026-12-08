import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { freeCirclePoints, freeCircleCenterFromPixel } from "../components/classroom/freeCircleGeometry";

describe("Classroom free 3D Circle tool",()=>{
  it("creates a closed horizontal XZ circle with constant world height",()=>{
    const points=freeCirclePoints([0,2,0],"horizontal",0.4);
    expect(points).toHaveLength(97);
    expect(points.at(-1)).toEqual(points[0]);
    expect(points.every(p=>p[1]===2)).toBe(true);
    for(const p of points)
      expect(Math.hypot(p[0],p[2])).toBeCloseTo(.4,9);
  });
  it("creates a vertical upright plane facing the current camera heading",()=>{
    const pts=freeCirclePoints([1,0,2],"vertical",.32,[0,0,1]);
    expect(pts).toHaveLength(97);
    expect(pts.at(-1)).toEqual(pts[0]);
    expect(pts.every(p=>p[0]===1)).toBe(true);
    expect(pts.some(p=>p[1]>.25)).toBe(true);
    expect(pts.some(p=>p[1]<-.25)).toBe(true);
  });
  it("places every full circle outside the unit globe and within bounds",()=>{
    const center:[number,number,number]=[0,0,1.65];
    for(const orientation of ["horizontal","vertical"] as const){
      for(const pt of freeCirclePoints(center,orientation,.48)){
        expect(Math.hypot(...pt)).toBeGreaterThan(1.01);
      }
    }
    expect(freeCirclePoints(center,"horizontal",8).length).toBe(97);
  });
  it("maps taps anywhere on a perspective canvas into an outside 3D plane",()=>{
    const camera=new THREE.PerspectiveCamera(45,1.6,.001,80);
    camera.position.set(0,0,3.25);
    camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for(const tap of [[500,300],[100,100],[950,450]] as [number,number][]){
      const point=freeCircleCenterFromPixel(tap,camera,1000,600);
      expect(point).not.toBeNull();
      expect(Math.hypot(...point!)).toBeGreaterThanOrEqual(1.55);
      expect(point![2]).toBeCloseTo(1.65,7);
    }
  });
});
