import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {observerCompassPositions,observerCelestialSky,referenceCelestialRotation}
 from "../components/classroom/observerGeometry";
import {apparentSkyPhase,westwardMotionTangent}
 from "../components/classroom/celestialMotion";
import {buildLayer} from "../lib/astronomy/layerGeometry";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";

const date=new Date("2026-03-20T12:00:00Z");
const ref=referenceCelestialRotation(date);

describe("Sphere compass, Equator, Ecliptic and controls are aligned",()=>{
  for(const latitude of [-65,-11,0,11,45,88]){
    for(const longitude of [-175,0,75.8,165]){
      it(`real East/West equator crossings at ${latitude},${longitude}`,()=>{
        const observer={latitude,longitude};
        const compass=observerCompassPositions(observer);
        expect(compass.map(c=>c.name)).toEqual(["N","S","E","W"]);
        const f=observerCelestialSky(date,observer,apparentSkyPhase(ref,47));
        const east=compass.find(c=>c.name==="E")!.direction;
        const west=compass.find(c=>c.name==="W")!.direction;
        const north=compass.find(c=>c.name==="N")!.direction;
        const south=compass.find(c=>c.name==="S")!.direction;
        expect(east.dot(f.frame.up)).toBeCloseTo(0,9);
        expect(west.dot(f.frame.up)).toBeCloseTo(0,9);
        expect(east.dot(f.world.P)).toBeCloseTo(0,9);
        expect(west.dot(f.world.P)).toBeCloseTo(0,9);
        expect(east.dot(west)).toBeCloseTo(-1,9);
        expect(north.dot(south)).toBeCloseTo(-1,9);
        expect(westwardMotionTangent(east,f.world.P).dot(f.frame.up))
          .toBeGreaterThan(0);
        expect(westwardMotionTangent(west,f.world.P).dot(f.frame.up))
          .toBeLessThan(0);
        const equator=buildLayer("01_equator",f.local).lines[0]!;
        for(const point of equator.filter((_,i)=>i%18===0)){
          const world=f.frame.localToWorld(point);
          expect(world.dot(f.world.P)).toBeCloseTo(0,8);
        }
      });
    }
  }
  it("camera N/S/E/W presets and displayed cardinal labels share one observer frame",()=>{
    const source=readFileSync(resolve(process.cwd(),"src/components/classroom/ClassroomApp.tsx"),"utf8");
    expect(source).toContain('directions&&observerCompassPositions(observer).map(c=>');
    expect(source).toContain('...observerCompassPositions(observer).map(c=>');
    expect(source).toContain('showEquatorMotion={visible.includes("01_equator")}');
    expect(source).toContain('showEclipticMotion={visible.includes("02_ecliptic")}');
    expect(source).toContain('apparentSkyPhase(celestialPhase,diurnalDegrees)');
    expect(source).toContain('setDiurnalPlaying(false);');
  });
});
