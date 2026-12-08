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

/** A full lock blocks all canvas/editor/sidebar controls, not only rotation.
 * Equator lock alone blocks orbit rotation while leaving drawing enabled.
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
    canOrbit:!fullLocked&&!equatorLocked&&selectedTool==="orbit"&&!editingEndpoint,
    canChangeCamera:!fullLocked&&!equatorLocked,
  };
}
