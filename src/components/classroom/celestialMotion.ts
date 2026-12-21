import * as THREE from "three";
import {DEG} from "@/lib/astronomy/math";

/** Fixed Earth-pointing north celestial pole in the Earth-centred model. */
export const EARTH_CELESTIAL_AXIS=new THREE.Vector3(0,1,0);
export const DIURNAL_DEGREES_PER_SECOND=15; // 360° in 24 simulated seconds

/** Positive angle advances the ENTIRE apparent sky from east to west.
 * The Earth and the observer's horizon do not rotate in this model.
 * Because the equator is normal to this axis, its circular locus remains
 * stationary even though individual equatorial points circulate westward.
 */
export function apparentSkyPhase(
  reference:THREE.Quaternion,
  westwardDegrees:number,
):THREE.Quaternion{
  const degrees=Number.isFinite(westwardDegrees)?westwardDegrees:0;
  return new THREE.Quaternion()
    .setFromAxisAngle(EARTH_CELESTIAL_AXIS,-degrees*DEG)
    .multiply(reference);
}

/** Tangent of the APPARENT diurnal motion. Positive follows east to west. */
export function westwardMotionTangent(
  point:THREE.Vector3,pole:THREE.Vector3=EARTH_CELESTIAL_AXIS,
):THREE.Vector3{
  const velocity=new THREE.Vector3().crossVectors(pole,point).negate();
  return velocity.lengthSq()<1e-12?new THREE.Vector3():velocity.normalize();
}

/** Keep playback steps small on resumed background tabs. */
export function nextSkyMotionDegrees(current:number,elapsedMs:number,speed=DIURNAL_DEGREES_PER_SECOND){
  if(!Number.isFinite(current))current=0;
  if(!Number.isFinite(elapsedMs)||elapsedMs<=0)return ((current%360)+360)%360;
  const step=Math.min(220,elapsedMs)*speed/1000;
  return (((current+step)%360)+360)%360;
}
