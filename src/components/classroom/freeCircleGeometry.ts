/** Independent full rounds on the unit celestial sphere.
 *
 * "Horizontal" is a horizon-parallel circle at the tap's fixed Y coordinate.
 * "Vertical" is the user's traditional مدار يومي (diurnal/declination
 * circle), whose plane is PERPENDICULAR to the celestial polar axis and
 * parallel to معدل النهار (celestial equator). It NEVER traces a meridian
 * through the celestial poles.
 *
 * The selected tap belongs to the new closed circle, and all generated
 * vertices lie on the actual sphere x²+y²+z²=1. The drawing is independent
 * of the preloaded reference-circle visibility.
 */
export type Vector3Tuple=[number,number,number];
export type CircleOrientation="horizontal"|"vertical";
const DEFAULT_SEGMENTS=128;
const UNIT_POLE:Vector3Tuple=[0,0,-1];

export function sphericalRoundPoints(
  tap:Vector3Tuple,
  orientation:CircleOrientation,
  segments=DEFAULT_SEGMENTS,
  celestialPole:Vector3Tuple=UNIT_POLE,
):Vector3Tuple[]|null{
  if(!tap.every(Number.isFinite))return null;
  const len=Math.hypot(...tap);
  if(len<1e-10)return null;
  const px=tap[0]/len,py=tap[1]/len,pz=tap[2]/len;
  const count=Math.max(48,Math.min(256,Math.round(segments)));
  const points:Vector3Tuple[]=[];

  if(orientation==="horizontal"){
    // Preserve the original correct horizon-parallel circle unchanged.
    const radius=Math.sqrt(Math.max(0,1-py*py));
    if(radius<0.04)return null;
    const startingAngle=Math.atan2(pz,px);
    for(let i=0;i<count;i++){
      const angle=startingAngle+2*Math.PI*i/count;
      points.push([radius*Math.cos(angle),py,radius*Math.sin(angle)]);
    }
  }else{
    // مدار يومي: every point has the same declination:
    //   dot(point,celestialPole) = dot(tap,celestialPole).
    // Its circle plane is parallel to the actual celestial equator.
    if(!celestialPole.every(Number.isFinite))return null;
    const poleLength=Math.hypot(...celestialPole);
    if(poleLength<1e-10)return null;
    const nx=celestialPole[0]/poleLength;
    const ny=celestialPole[1]/poleLength;
    const nz=celestialPole[2]/poleLength;
    const declinationSin=px*nx+py*ny+pz*nz;
    const radialX=px-declinationSin*nx;
    const radialY=py-declinationSin*ny;
    const radialZ=pz-declinationSin*nz;
    const radius=Math.hypot(radialX,radialY,radialZ);
    // At the celestial poles this is a single point, not a full round.
    if(radius<0.04)return null;
    const ux=radialX/radius,uy=radialY/radius,uz=radialZ/radius;
    // Unit tangent in the equatorial plane. Orient consistently around pole.
    const vx=ny*uz-nz*uy;
    const vy=nz*ux-nx*uz;
    const vz=nx*uy-ny*ux;
    for(let i=0;i<count;i++){
      const angle=2*Math.PI*i/count;
      const a=radius*Math.cos(angle),b=radius*Math.sin(angle);
      points.push([
        declinationSin*nx+a*ux+b*vx,
        declinationSin*ny+a*uy+b*vy,
        declinationSin*nz+a*uz+b*vz,
      ]);
    }
  }
  // Keep the same exact first/last coordinate for closed Join/Save semantics.
  points.push([...points[0]!] as Vector3Tuple);
  return points;
}

/** Place optional unboxed label at the teacher's tapped position. */
export function roundLabelAnchor(tap:Vector3Tuple):Vector3Tuple|null{
  const n=Math.hypot(...tap);
  if(!Number.isFinite(n)||n<1e-10)return null;
  return [tap[0]/n,tap[1]/n,tap[2]/n];
}
