import * as THREE from "three";
import {computeSky, alignEquinoxesEastWest, type SkyState} from "@/lib/astronomy/sky";
import {DEG} from "@/lib/astronomy/math";

/** Radius in the existing unit celestial sphere; deliberately schematic. */
export const CLASSROOM_EARTH_RADIUS=0.265;
export type ObserverLocation={latitude:number;longitude:number};
export const DEFAULT_OBSERVER:ObserverLocation={latitude:11,longitude:75.8};

const NORTH_POLE=new THREE.Vector3(0,1,0);
const REFERENCE_LONGITUDE=75.8;
const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
export const normalizeLongitude=(longitude:number)=>
  longitude>=-180&&longitude<180?longitude:((longitude+180)%360+360)%360-180;

export function safeObserverLocation(o:ObserverLocation):ObserverLocation {
  return {
    latitude:Number.isFinite(o.latitude)?clamp(o.latitude,-90,90):DEFAULT_OBSERVER.latitude,
    longitude:Number.isFinite(o.longitude)?normalizeLongitude(o.longitude):DEFAULT_OBSERVER.longitude,
  };
}

/** Earth-fixed frame: +Y is geographic North, lon 0 lies along +Z,
 * and +X is geographic East at Greenwich. Orthogonal, proper-handed.
 * Existing Classroom local axes are +X East, +Y Zenith, +Z South.
 */
export function observerFrame(location:ObserverLocation){
  const o=safeObserverLocation(location),lat=o.latitude*DEG,lon=o.longitude*DEG;
  const up=new THREE.Vector3(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon));
  const east=new THREE.Vector3(Math.cos(lon),0,-Math.sin(lon));
  const north=new THREE.Vector3(-Math.sin(lat)*Math.sin(lon),Math.cos(lat),-Math.sin(lat)*Math.cos(lon));
  const south=north.clone().negate();
  const localToWorld=(v:THREE.Vector3)=>new THREE.Vector3()
    .addScaledVector(east,v.x).addScaledVector(up,v.y).addScaledVector(south,v.z);
  const worldToLocal=(v:THREE.Vector3)=>new THREE.Vector3(
    v.dot(east),v.dot(up),v.dot(south),
  );
  return {up,east,north,south,localToWorld,worldToLocal};
}

/** Actual tangent compass directions, used by BOTH labels and camera
 * presets. Never swap visual N/E strings without updating their geometry:
 * equator and horizon meet at the true East/West compass positions.
 */
export function observerCompassPositions(location:ObserverLocation){
  const frame=observerFrame(location);
  return [
    {name:"N",label:"North",direction:frame.north},
    {name:"S",label:"South",direction:frame.south},
    {name:"E",label:"East",direction:frame.east},
    {name:"W",label:"West",direction:frame.east.clone().negate()},
  ] as const;
}

export function earthPointToObserver(point:THREE.Vector3):ObserverLocation{
  if(!Number.isFinite(point.lengthSq())||point.lengthSq()<1e-12)
    return {...DEFAULT_OBSERVER};
  const p=point.clone().normalize();
  return safeObserverLocation({
    latitude:Math.asin(clamp(p.y,-1,1))/DEG,
    longitude:Math.atan2(p.x,p.z)/DEG,
  });
}

/** A single global phase keeps the existing reference teaching orientation:
 * the vernal equinox is East at the default longitude. It is calculated ONCE
 * for the reference date, then applied identically for every Earth observer.
 * Do not run alignEquinoxesEastWest separately for each observer: that would
 * erroneously drag the ecliptic and stars along with the movable human.
 */
export function referenceCelestialRotation(date:Date):THREE.Quaternion{
  const ref={latitude:0,longitude:REFERENCE_LONGITUDE};
  const f=observerFrame(ref);
  const raw=computeSky(date,ref.latitude,ref.longitude);
  const aligned=alignEquinoxesEastWest(raw);
  const from=f.localToWorld(raw.eclToLocal(0)).normalize();
  const to=f.localToWorld(aligned.eclToLocal(0)).normalize();
  const signed=Math.atan2(NORTH_POLE.dot(new THREE.Vector3().crossVectors(from,to)),from.dot(to));
  return new THREE.Quaternion().setFromAxisAngle(NORTH_POLE,signed);
}

export function observerCelestialSky(date:Date,location:ObserverLocation,phase?:THREE.Quaternion){
  const locationSafe=safeObserverLocation(location);
  const frame=observerFrame(locationSafe);
  const rotation=phase??referenceCelestialRotation(date);
  const source=computeSky(date,locationSafe.latitude,locationSafe.longitude);
  // Roundtrip through the fixed world frame when rotating celestial vectors:
  // P and observer meridian-Q are local/earth-fixed and must NOT be phased.
  const celestial=(v:THREE.Vector3)=>frame.worldToLocal(
    frame.localToWorld(v).applyQuaternion(rotation));
  const local:SkyState={
    ...source,
    K:celestial(source.K),T:celestial(source.T),
    sun:celestial(source.sun),
    moon:source.moon?celestial(source.moon):null,
    eclToLocal:(l,b=0)=>celestial(source.eclToLocal(l,b)),
  };
  const world:SkyState={
    ...local,
    P:frame.localToWorld(local.P),S:frame.localToWorld(local.S),
    Q:frame.localToWorld(local.Q),K:frame.localToWorld(local.K),
    T:frame.localToWorld(local.T),sun:frame.localToWorld(local.sun),
    moon:local.moon?frame.localToWorld(local.moon):null,
    eclToLocal:(l,b=0)=>frame.localToWorld(local.eclToLocal(l,b)),
  };
  return {location:locationSafe,frame,local,world};
}

/** Ray-cast the actual small Earth, not the outer celestial sphere. Used
 * for double-click, mobile double-tap and the Move Observer pick mode. */
export function earthObserverFromScreen(
  x:number,y:number,width:number,height:number,camera:THREE.Camera,
):ObserverLocation|null{
  if(width<=0||height<=0||x<0||x>width||y<0||y>height)return null;
  camera.updateMatrixWorld();
  const ray=new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(x/width*2-1,1-y/height*2),camera);
  const p=ray.ray.intersectSphere(
    new THREE.Sphere(new THREE.Vector3(0,0,0),CLASSROOM_EARTH_RADIUS),
    new THREE.Vector3(),
  );
  return p?earthPointToObserver(p):null;
}
