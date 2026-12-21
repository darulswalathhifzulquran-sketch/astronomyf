import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {apparentSkyPhase,westwardMotionTangent,nextSkyMotionDegrees,DIURNAL_DEGREES_PER_SECOND}
  from "../components/classroom/celestialMotion";
import {observerCelestialSky,observerFrame,referenceCelestialRotation}
  from "../components/classroom/observerGeometry";
import {buildLayer} from "../lib/astronomy/layerGeometry";

const date=new Date("2026-03-20T12:00:00Z");
const reference=referenceCelestialRotation(date);
const near=(a:THREE.Vector3,b:THREE.Vector3,tol=1e-7)=>
  expect(a.distanceTo(b)).toBeLessThan(tol);
const sky=(longitude:number,latitude=11,earthLongitude=75.8)=>
  observerCelestialSky(date,{latitude,longitude:earthLongitude},
    apparentSkyPhase(reference,longitude));

describe("Apparent diurnal East-to-West sky motion",()=>{
  it("moves a point on the eastern horizon upward/westward, not the opposite way",()=>{
    const f=observerFrame({latitude:11,longitude:75.8});
    const tangent=westwardMotionTangent(f.east);
    expect(tangent.dot(f.up)).toBeGreaterThan(.9);
    expect(westwardMotionTangent(f.east).dot(f.east)).toBeCloseTo(0,10);
    expect(westwardMotionTangent(f.east.clone().negate()).dot(f.up))
      .toBeLessThan(-.9); // sets in west
  });
  it("preserves the celestial equator itself while moving points along it",()=>{
    const first=sky(0),second=sky(45);
    near(first.world.P,second.world.P);
    const eqA=buildLayer("01_equator",first.local).lines[0]!;
    const eqB=buildLayer("01_equator",second.local).lines[0]!;
    for(let i=0;i<eqA.length;i+=23)
      near(first.frame.localToWorld(eqA[i]!),second.frame.localToWorld(eqB[i]!));
    expect(first.world.eclToLocal(0).distanceTo(second.world.eclToLocal(0))).toBeGreaterThan(.5);
    expect(first.world.eclToLocal(0).dot(first.world.P)).toBeCloseTo(0,9);
    expect(second.world.eclToLocal(0).dot(second.world.P)).toBeCloseTo(0,9);
  });
  it("moves the Ecliptic together with the whole sky, preserving its obliquity to the Equator",()=>{
    const a=sky(0),b=sky(120);
    expect(a.world.K.distanceTo(b.world.K)).toBeGreaterThan(.15);
    expect(a.world.P.angleTo(a.world.K)).toBeCloseTo(b.world.P.angleTo(b.world.K),9);
    const eclipticA=buildLayer("02_ecliptic",a.local).lines[0]!;
    const eclipticB=buildLayer("02_ecliptic",b.local).lines[0]!;
    expect(eclipticA.length).toBe(eclipticB.length);
    for(const layer of ["03_four_poles","14_obliquity","17_star_declination","26_day_arc"]){
      const before=buildLayer(layer,a.local);
      const after=buildLayer(layer,b.local);
      expect(before.lines.length).toBeGreaterThan(0);
      expect(after.lines.length).toBeGreaterThan(0);
    }
  });
  it("keeps the horizon, local meridian and Earth/observer fixed throughout the daily motion",()=>{
    for(const observer of [{latitude:0,longitude:75.8},{latitude:60,longitude:120}]){
      const f=observerFrame(observer);
      const a=observerCelestialSky(date,observer,apparentSkyPhase(reference,0));
      const b=observerCelestialSky(date,observer,apparentSkyPhase(reference,180));
      for(const layer of ["06_horizon","07_meridian","13_almucantars"]){
        const before=buildLayer(layer,a.local).lines;
        const after=buildLayer(layer,b.local).lines;
        expect(before.length).toBe(after.length);
        for(let j=0;j<before.length;j++)for(let i=0;i<before[j]!.length;i+=16)
          near(f.localToWorld(before[j]![i]!),f.localToWorld(after[j]![i]!));
      }
      near(a.frame.up,b.frame.up);
    }
  });
  it("a full 360° day returns every celestial mark to its starting coordinates",()=>{
    const a=sky(0),b=sky(360);
    near(a.world.T,b.world.T);
    near(a.world.sun,b.world.sun);
    near(a.world.eclToLocal(90),b.world.eclToLocal(90));
    near(a.world.K,b.world.K);
  });
  it("uses 15 degrees per simulated second and avoids jumps when the tab resumes",()=>{
    expect(DIURNAL_DEGREES_PER_SECOND).toBe(15);
    expect(nextSkyMotionDegrees(355,1000)).toBeCloseTo(358.3,9);
    expect(nextSkyMotionDegrees(355,100)).toBeCloseTo(356.5,9);
    expect(nextSkyMotionDegrees(359,100)).toBeCloseTo(.5,9);
    expect(nextSkyMotionDegrees(32,100000)).toBeCloseTo(35.3,9);
  });
});
