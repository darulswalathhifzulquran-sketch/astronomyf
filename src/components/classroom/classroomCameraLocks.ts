import * as THREE from "three";

/** Fixed face-on camera framing of the true equatorial great circle.
 * The camera looks down the north celestial pole, so the equator remains
 * centred as a whole round, independent of observer latitude and screen size.
 * Aspect-aware distance prevents clipping on narrow Android portrait screens.
 */
export function equatorCameraFrame(
  pole: THREE.Vector3,
  aspect = 1,
  fovDegrees = 45,
): {position:THREE.Vector3;up:THREE.Vector3;target:THREE.Vector3;distance:number} {
  const axis=pole.clone().normalize();
  if(!Number.isFinite(axis.lengthSq())||axis.lengthSq()<0.95)
    throw new Error("Equator lock requires a valid celestial pole");
  const zenith=new THREE.Vector3(0,1,0);
  const up=zenith.addScaledVector(axis,-zenith.dot(axis));
  if(up.lengthSq()<1e-8){
    // At the geographic poles, zenith and pole align. Use East as screen up.
    up.set(1,0,0).addScaledVector(axis,-axis.x);
  }
  up.normalize();
  const halfVertical=THREE.MathUtils.degToRad(fovDegrees/2);
  const verticalTan=Math.tan(halfVertical);
  const horizontalTan=verticalTan*Math.max(0.2,Math.min(5,aspect));
  // Include ~18% breathing room for the equator line and teaching labels.
  const distance=Math.max(3.25,1.18/Math.min(verticalTan,horizontalTan));
  return {
    position:axis.multiplyScalar(distance),
    up,target:new THREE.Vector3(0,0,0),distance,
  };
}

/** Keep the full celestial equator centred and in frame WHILE the teacher
 * drags/zooms the sphere. The eye follows an orbit close enough to the
 * equatorial pole that the full ring never collapses to an edge-on line.
 *
 * This retains the user's orbital azimuth and requested zoom whenever safe,
 * only gently limiting the viewing latitude and too-close camera distance.
 * OrbitControls.target stays at the sphere centre and remains interactive.
 */
export function followEquatorCamera(
  requested: THREE.Vector3,
  pole: THREE.Vector3,
  aspect = 1,
  fovDegrees = 45,
  maxTiltDegrees = 52,
): THREE.Vector3 {
  const axis=pole.clone().normalize();
  if(!Number.isFinite(axis.lengthSq())||axis.lengthSq()<0.95)
    throw new Error("Equator tracking requires a valid celestial pole");
  const direction=requested.clone();
  if(!Number.isFinite(direction.lengthSq())||direction.lengthSq()<1e-8)
    return equatorCameraFrame(pole,aspect,fovDegrees).position;

  const requestedDistance=direction.length();
  direction.normalize();
  const maxTilt=THREE.MathUtils.degToRad(maxTiltDegrees);
  const dot=THREE.MathUtils.clamp(direction.dot(axis),-1,1);
  const limited=dot<Math.cos(maxTilt);
  if(limited){
    const tangent=direction.addScaledVector(axis,-dot);
    if(tangent.lengthSq()<1e-10){
      // From exactly the opposite pole, the azimuth is undefined.
      tangent.copy(equatorCameraFrame(axis,aspect,fovDegrees).up);
    }
    tangent.normalize();
    direction.copy(axis).multiplyScalar(Math.cos(maxTilt))
      .addScaledVector(tangent,Math.sin(maxTilt)).normalize();
  }
  // Fit the *equatorial ring*, rather than the entire solid globe.
  // The old distance-1 bound over-zoomed immediately after switching ON:
  // the first orbit event would jump from distance 3.25 to ~3.9 (desktop).
  // Now the initial face-on and tracking distances are consistent.
  const vfov=Math.max(10,Math.min(150,fovDegrees))*Math.PI/180;
  const tanHalf=Math.tan(vfov/2);
  const ratio=Math.max(0.2,Math.min(5,aspect));
  const tilt=Math.acos(THREE.MathUtils.clamp(direction.dot(axis),-1,1));
  const minDistance=Math.max(3.25,Math.sin(tilt)+1.16/Math.min(tanHalf,tanHalf*ratio));
  return direction.multiplyScalar(Math.max(requestedDistance,minDistance));
}

/** On the first Equator Lock activation the camera MUST snap to the
 * equatorial pole. Later resize/render updates instead retain the orbit the
 * user already chose. Keep this decision separate from state mutation.
 */
export function equatorFollowActivationPose(
  wasTracking: boolean,
  previousPosition: THREE.Vector3,
  pole: THREE.Vector3,
  aspect = 1,
  fovDegrees = 45,
): THREE.Vector3 {
  return wasTracking
    ? followEquatorCamera(previousPosition,pole,aspect,fovDegrees)
    : equatorCameraFrame(pole,aspect,fovDegrees).position;
}

/** A full lock blocks all canvas/editor/sidebar controls, not only rotation.
 * Equator tracking keeps orbit movement enabled in Select mode and readjusts
 * its camera on change. Only Full Lock freezes movement and editing.
 */
export function classroomLockPermissions(
  equatorLocked:boolean,
  fullLocked:boolean,
  selectedTool:string,
  editingEndpoint:boolean,
){
  return {
    canInteract:!fullLocked,
    canDraw:!fullLocked,
    canOrbit:!fullLocked&&selectedTool==="orbit"&&!editingEndpoint,
    canChangeCamera:!fullLocked&&!equatorLocked,
  };
}
