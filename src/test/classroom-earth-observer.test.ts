import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {observerCelestialSky,observerFrame,earthPointToObserver,safeObserverLocation,
  DEFAULT_OBSERVER,CLASSROOM_EARTH_RADIUS} from "../components/classroom/observerGeometry";
import {buildLayer} from "../lib/astronomy/layerGeometry";
import {sphericalRoundPoints} from "../components/classroom/freeCircleGeometry";
import {EAST,ZENITH,NORTH,SOUTH} from "../lib/astronomy/math";
const date=new Date("2026-03-20T12:00:00Z");
const one=(x:THREE.Vector3)=>expect(x.length()).toBeCloseTo(1,9);
const near=(a:THREE.Vector3,b:THREE.Vector3,tol=1e-8)=>expect(a.distanceTo(b)).toBeLessThan(tol);

describe("Earth-centred observer unit sphere, local frame and relocation",()=>{
  for(const lat of [-90,-65,-11,0,11,45,90])for(const lon of [-180,-75.8,0,75.8,145,180]){
    it(`maps Earth location ${lat},${lon} to the same observer after a double-click`,()=>{
      const at={latitude:lat,longitude:lon};
      const f=observerFrame(at);
      one(f.up);one(f.east);one(f.north);
      expect(f.up.dot(f.east)).toBeCloseTo(0,10);
      expect(f.up.dot(f.north)).toBeCloseTo(0,10);
      expect(f.north.dot(f.east)).toBeCloseTo(0,10);
      const back=earthPointToObserver(f.up.clone().multiplyScalar(CLASSROOM_EARTH_RADIUS));
      expect(back.latitude).toBeCloseTo(lat,8);
      if(Math.abs(lat)<89.999&&Math.abs(lon)<179.999)
        expect(back.longitude).toBeCloseTo(lon,8);
      for(const local of [EAST,ZENITH,NORTH,SOUTH]){
        near(f.worldToLocal(f.localToWorld(local)),local);
      }
      near(f.localToWorld(new THREE.Vector3(0,Math.sin(lat*Math.PI/180),-Math.cos(lat*Math.PI/180))),
        new THREE.Vector3(0,1,0));
      // A LOCAL horizon normal is the Earth observer's upright direction.
      near(f.localToWorld(ZENITH),f.up);
    });
  }
  it("handles null input, longitude wrapping, geographical poles and the starter observer",()=>{
    expect(safeObserverLocation({latitude:120,longitude:190})).toEqual({latitude:90,longitude:-170});
    expect(earthPointToObserver(new THREE.Vector3())).toEqual(DEFAULT_OBSERVER);
    expect(CLASSROOM_EARTH_RADIUS).toBeGreaterThan(.18);
    expect(CLASSROOM_EARTH_RADIUS).toBeLessThan(.4);
  });
});

describe("Every observer-dependent round and qous responds to the human",()=>{
  const positions=[
    {latitude:11,longitude:75.8},
    {latitude:50,longitude:75.8},
    {latitude:-35,longitude:130},
    {latitude:0,longitude:-75},
    {latitude:80,longitude:0},
  ];
  const skies=positions.map(p=>observerCelestialSky(date,p));
  it("the fixed celestial polar axis, ecliptic, equator and stars do NOT rotate when the human moves",()=>{
    for(const s of skies){
      near(s.world.P,new THREE.Vector3(0,1,0),1e-8);
      near(s.world.K,skies[0]!.world.K,1e-7);
      near(s.world.T,skies[0]!.world.T,1e-7);
      near(s.world.sun,skies[0]!.world.sun,1e-7);
      near(s.world.eclToLocal(0),skies[0]!.world.eclToLocal(0),1e-7);
      const eq=buildLayer("01_equator",s.local).lines[0]!;
      for(const p of eq.filter((_,i)=>i%20===0)){
        const w=s.frame.localToWorld(p);
        expect(w.y).toBeCloseTo(0,8);
      }
    }
  });
  it("observer horizon, zenith, meridian, altitude circles and al-muqantarat move coherently",()=>{
    const horizons:THREE.Vector3[]=[];
    for(const s of skies){
      const {frame,local}=s;
      horizons.push(frame.up);
      const horizon=buildLayer("06_horizon",local).lines[0]!;
      for(const p of horizon.filter((_,i)=>i%20===0))
        expect(frame.localToWorld(p).dot(frame.up)).toBeCloseTo(0,8);
      const meridian=buildLayer("07_meridian",local).lines[0]!;
      for(const p of meridian.filter((_,i)=>i%20===0))
        expect(frame.localToWorld(p).dot(frame.east)).toBeCloseTo(0,8);
      for(const circle of buildLayer("13_almucantars",local).lines){
        const d=frame.localToWorld(circle[0]!).dot(frame.up);
        for(const p of circle.filter((_,i)=>i%16===0))
          expect(frame.localToWorld(p).dot(frame.up)).toBeCloseTo(d,8);
      }
      expect(buildLayer("10_altitude",local).lines.length).toBeGreaterThan(0);
    }
    expect(horizons[0]!.distanceTo(horizons[1]!)).toBeGreaterThan(.4);
    expect(horizons[0]!.distanceTo(horizons[2]!)).toBeGreaterThan(.8);
  });
  it("day/night arc portions change with the observer latitude and orientation",()=>{
    const north=observerCelestialSky(date,{latitude:70,longitude:75.8});
    const south=observerCelestialSky(date,{latitude:-70,longitude:75.8});
    const dayNorth=buildLayer("26_day_arc",north.local);
    const daySouth=buildLayer("26_day_arc",south.local);
    expect(dayNorth.measure).not.toEqual(daySouth.measure);
  });
  it("reorients teacher-drawn horizon rounds and diurnal rounds with the relocated human",()=>{
    const a=observerCelestialSky(date,{latitude:11,longitude:75.8});
    const b=observerCelestialSky(date,{latitude:55,longitude:120});
    const localTap:[number,number,number]=[.6,.8,0];
    const aHorizontal=sphericalRoundPoints(localTap,"horizontal",96,
      [a.local.P.x,a.local.P.y,a.local.P.z])!;
    const bHorizontal=sphericalRoundPoints(localTap,"horizontal",96,
      [b.local.P.x,b.local.P.y,b.local.P.z])!;
    expect(aHorizontal.length).toBe(97);
    expect(bHorizontal.length).toBe(97);
    const aWorld=aHorizontal.map(p=>a.frame.localToWorld(new THREE.Vector3(...p)));
    const bWorld=bHorizontal.map(p=>b.frame.localToWorld(new THREE.Vector3(...p)));
    for(const pt of aWorld)expect(pt.dot(a.frame.up)).toBeCloseTo(.8,8);
    for(const pt of bWorld)expect(pt.dot(b.frame.up)).toBeCloseTo(.8,8);
    expect(aWorld[0]!.distanceTo(bWorld[0]!)).toBeGreaterThan(.3);
    for(const sky of [a,b]){
      const pp=sky.local.P;
      const diurnal=sphericalRoundPoints(localTap,"vertical",96,
        [pp.x,pp.y,pp.z])!;
      const fixedDeclination=new THREE.Vector3(...localTap).dot(pp);
      for(const point of diurnal){
        const worldPoint=sky.frame.localToWorld(new THREE.Vector3(...point));
        expect(worldPoint.dot(sky.world.P)).toBeCloseTo(fixedDeclination,8);
      }
    }
  });

  it("starts near Kerala with Vernal/Autumn Equinox East/West in the teaching reference",()=>{
    const sky=skies[0]!;
    // Phase is globally constant. At the original reference longitude,
    // the two equinoxes remain opposite local East/West.
    near(sky.world.eclToLocal(0),sky.frame.east,1e-6);
    near(sky.world.eclToLocal(180),sky.frame.east.clone().negate(),1e-6);
    expect(sky.location).toEqual(DEFAULT_OBSERVER);
  });
});
