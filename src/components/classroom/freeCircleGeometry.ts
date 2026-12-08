import * as THREE from "three";

export type Vector3Tuple = [number,number,number];
export type CircleOrientation = "horizontal" | "vertical";

/** A complete, closed world-space circle, independent of the celestial shell.
 * Horizontal: parallel to the X-Z horizon plane (constant Y).
 * Vertical: upright plane spanned by world up and camera horizontal-right.
 */
export function freeCirclePoints(
  center: Vector3Tuple,
  orientation: CircleOrientation,
  radius = 0.32,
  cameraRight: Vector3Tuple = [1,0,0],
  segments = 96,
): Vector3Tuple[] {
  const r = Math.min(0.48, Math.max(0.12, Number.isFinite(radius) ? radius : 0.32));
  const count = Math.min(256, Math.max(24, Math.round(segments)));
  const right = new THREE.Vector3(cameraRight[0],0,cameraRight[2]);
  if(right.lengthSq()<0.00001)right.set(1,0,0);
  right.normalize();
  const result: Vector3Tuple[] = [];
  for(let i=0;i<=count;i++){
    const theta=2*Math.PI*i/count;
    const c=Math.cos(theta),s=Math.sin(theta);
    const p=orientation==="horizontal"
      ? [center[0]+r*c,center[1],center[2]+r*s]
      : [center[0]+r*right.x*c,center[1]+r*s,center[2]+r*right.z*c];
    result.push(p as Vector3Tuple);
  }
  result[result.length-1]=[...result[0]!] as Vector3Tuple; // exact closed seam
  return result;
}

/** Any canvas tap (including empty background) becomes a true 3D position.
 * The placement plane is in front of the outer celestial sphere, not on it.
 * A new ring of radius <= .48 stays completely outside the unit sphere.
 */
export function freeCircleCenterFromPixel(
  pixel: [number,number], camera: THREE.Camera, width:number, height:number,
):Vector3Tuple|null {
  if(width<=0||height<=0)return null;
  camera.updateMatrixWorld();
  const forward=camera.getWorldDirection(new THREE.Vector3()).normalize();
  // An outside observer looks toward the origin. An inside observer
  // looks outward through the sphere. Both place on the near exterior.
  const front=camera.position.length()>1.05
    ?camera.position.clone().normalize().multiplyScalar(1.65)
    :camera.position.clone().addScaledVector(forward,1.65);
  const raycaster=new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(pixel[0]/width*2-1,1-pixel[1]/height*2),camera);
  const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(forward,front);
  const point=raycaster.ray.intersectPlane(plane,new THREE.Vector3());
  if(!point||![point.x,point.y,point.z].every(Number.isFinite))return null;
  // Guard against wildly off-screen pointer events.
  if(point.length()>30)return null;
  if(point.length()<1.56)point.setLength(1.56);
  return [point.x,point.y,point.z];
}
