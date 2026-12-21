import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {buildLayer} from "../lib/astronomy/layerGeometry";
import {LAYERS} from "../data/layers";
import {observerCelestialSky,observerFrame,referenceCelestialRotation}
  from "../components/classroom/observerGeometry";
import {apparentSkyPhase} from "../components/classroom/celestialMotion";
import {EAST,NORTH,ZENITH} from "../lib/astronomy/math";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";

const DATE=new Date("2026-03-20T12:00:00Z");
const REFERENCE=referenceCelestialRotation(DATE);
const EPS=1e-7;
const near=(v:THREE.Vector3,target:THREE.Vector3)=>
  expect(v.distanceTo(target)).toBeLessThan(EPS);

function checkFullCircle(
  points:THREE.Vector3[],
  normal:THREE.Vector3,
  offset=0,
){
  expect(points.length).toBeGreaterThanOrEqual(130);
  expect(points[0]!.distanceTo(points.at(-1)!)).toBeLessThan(1e-9);
  for(let i=0;i<points.length;i+=11){
    const p=points[i]!;
    expect(p.length()).toBeCloseTo(1,8);
    expect(p.dot(normal)).toBeCloseTo(offset,7);
  }
  // Great and small rounds must never degrade into a handful of points.
  expect(points[0]!.distanceTo(points[39]!)).toBeGreaterThan(.1);
}

describe("All 10 great astronomical circles & 3 small-circle groups",()=>{
  const positions=[
    {latitude:11,longitude:75.8},  // default Kerala
    {latitude:0,longitude:0},
    {latitude:-35,longitude:130},
    {latitude:55,longitude:-90},
    {latitude:80,longitude:20},
  ];
  for(const observer of positions)for(const phase of [0,38,145,270]){
    it(`preserves correct pole/plane construction at ${observer.latitude},${observer.longitude}; sky ${phase}°`,()=>{
      const sky=observerCelestialSky(DATE,observer,
        apparentSkyPhase(REFERENCE,phase));
      const {local:s,frame}=sky;
      const n=(a:THREE.Vector3,b:THREE.Vector3)=>
        new THREE.Vector3().crossVectors(a,b).normalize();
      const get=(id:string)=>buildLayer(id,s).lines[0]!;
      const tests=[
        ["01_equator",s.P,0],
        ["02_ecliptic",s.K,0],
        ["03_four_poles",n(s.P,s.K),0],
        ["04_declination",n(s.P,s.T),0],
        ["05_latitude",n(s.K,s.T),0],
        ["06_horizon",ZENITH,0],
        ["07_meridian",EAST,0],
        ["08_first_vertical",NORTH,0],
        ["09_mid_sky",n(ZENITH,s.K),0],
        ["10_altitude",n(ZENITH,s.T),0],
      ] as const;
      for(const [id,normal,offset] of tests){
        const layer=buildLayer(id,s);
        expect(layer.lines.length, id).toBe(1);
        checkFullCircle(layer.lines[0]!,normal,offset);
      }

      // The meridian alone contains both local geographic N/S, both
      // horizon poles, and both actual celestial poles at every location.
      const meridian=EAST;
      for(const v of [NORTH,NORTH.clone().negate(),ZENITH,
        ZENITH.clone().negate(),s.P,s.S])
        expect(v.dot(meridian)).toBeCloseTo(0,9);
      // The prime vertical passes through the horizon E/W and Z/Nadir,
      // is perpendicular to the meridian, and NOT a pole-to-pole hour circle.
      expect(EAST.dot(NORTH)).toBeCloseTo(0,10);
      for(const v of [EAST,EAST.clone().negate(),ZENITH,ZENITH.clone().negate()])
        expect(v.dot(NORTH)).toBeCloseTo(0,10);
      // Mid-sky of vision: both horizon and ecliptic poles, unlike the meridian.
      const midNormal=n(ZENITH,s.K);
      expect(midNormal.dot(s.K)).toBeCloseTo(0,9);
      expect(midNormal.dot(ZENITH)).toBeCloseTo(0,9);

      const daily=buildLayer("11_daily_circles",s).lines;
      expect(daily).toHaveLength(5);
      const ds=[-45,-20,20,45].map(d=>Math.sin(d*Math.PI/180));
      ds.push(s.T.dot(s.P));
      daily.forEach((points,i)=>checkFullCircle(points,s.P,ds[i]!));
      const latitude=buildLayer("12_latitude_circles",s).lines;
      expect(latitude).toHaveLength(4);
      for(const [i,deg] of [-40,-15,15,40].entries())
        checkFullCircle(latitude[i]!,s.K,Math.sin(deg*Math.PI/180));
      const almucantars=buildLayer("13_almucantars",s).lines;
      expect(almucantars).toHaveLength(4);
      for(const [i,deg] of [15,30,45,60].entries())
        checkFullCircle(almucantars[i]!,ZENITH,Math.sin(deg*Math.PI/180));

      // All displayed world-space points undergo the SAME observer frame.
      for(const point of get("07_meridian").filter((_,i)=>i%20===0)){
        const world=frame.localToWorld(point);
        expect(world.dot(frame.east)).toBeCloseTo(0,9);
      }
      for(const point of get("09_mid_sky").filter((_,i)=>i%20===0)){
        const world=frame.localToWorld(point);
        expect(world.dot(frame.localToWorld(midNormal))).toBeCloseTo(0,9);
      }
    });
  }

  it("meridian / horizon / prime vertical remain observer-fixed while mid-vision rotates with ecliptic",()=>{
    const observer={latitude:11,longitude:75.8};
    const a=observerCelestialSky(DATE,observer,apparentSkyPhase(REFERENCE,0));
    const b=observerCelestialSky(DATE,observer,apparentSkyPhase(REFERENCE,91));
    for(const name of ["06_horizon","07_meridian","08_first_vertical"]){
      const p=buildLayer(name,a.local).lines[0]!;
      const q=buildLayer(name,b.local).lines[0]!;
      p.forEach((point,i)=>{if(i%18===0)near(point,q[i]!);});
    }
    expect(a.world.K.distanceTo(b.world.K)).toBeGreaterThan(.1);
    const k0=new THREE.Vector3().crossVectors(ZENITH,a.local.K).normalize();
    const k1=new THREE.Vector3().crossVectors(ZENITH,b.local.K).normalize();
    expect(Math.abs(k0.dot(k1))).toBeLessThan(.99);
    expect(a.local.P.x).toBeCloseTo(0,12);
    expect(observerFrame(observer).up.length()).toBeCloseTo(1,12);
  });

  it("never invents an arbitrary circle when poles or target coincide",()=>{
    const original=observerCelestialSky(DATE,{latitude:11,longitude:75.8}).local;
    const zenithAligned={...original,K:ZENITH.clone()};
    const southAligned={...original,K:ZENITH.clone().negate()};
    expect(buildLayer("09_mid_sky",zenithAligned).lines).toEqual([]);
    expect(buildLayer("09_mid_sky",southAligned).lines).toEqual([]);
    expect(buildLayer("04_declination",{...original,T:original.P.clone()}).lines).toEqual([]);
    expect(buildLayer("05_latitude",{...original,T:original.K.clone()}).lines).toEqual([]);
    expect(buildLayer("10_altitude",{...original,T:ZENITH.clone()}).lines).toEqual([]);
  });

  it("activates all 10 real great circles without fabricated #9 fallback",()=>{
    const great=LAYERS.filter(l=>l.group==="great");
    expect(great).toHaveLength(10);
    expect(great.every(l=>l.status!=="review")).toBe(true);
    const small=LAYERS.filter(l=>l.group==="small");
    expect(small).toHaveLength(3);
    expect(small.every(l=>l.status!=="review")).toBe(true);
    const source=readFileSync(resolve(process.cwd(),"src/components/classroom/ClassroomApp.tsx"),"utf8");
    expect(source).toContain("const localLines=geometry.lines;");
    expect(source).not.toContain('layer.num===9?');
    // Three historically disputed arcs remain visibly unverified instead
    // of silently inventing geometry in an astronomy teaching tool.
    expect(LAYERS.filter(l=>l.status==="review").map(l=>l.num))
      .toEqual([28,29,30]);
  });
});
