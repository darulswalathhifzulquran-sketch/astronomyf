/** Independent full rounds drawn ON the Classroom unit celestial sphere.
 *
 * Every point lies on x² + y² + z² = 1. Horizontal rounds are latitude-like
 * small circles in a constant-height Y plane. Vertical rounds are meridian-like
 * great circles in a plane containing the Y (zenith/nadir) axis.
 *
 * The tap is always on the resulting circle; there is no outside placement
 * plane, radius control, or arbitrary off-sphere center.
 */
export type Vector3Tuple = [number,number,number];
export type CircleOrientation = "horizontal" | "vertical";

const DEFAULT_SEGMENTS = 128;

/** Return a closed unit-sphere loop; null means a degenerate horizontal
 * circle at a pole, where no round could be drawn at the requested height. */
export function sphericalRoundPoints(
  tap: Vector3Tuple,
  orientation: CircleOrientation,
  segments = DEFAULT_SEGMENTS,
): Vector3Tuple[] | null {
  if(!tap.every(Number.isFinite))return null;
  const length=Math.hypot(tap[0],tap[1],tap[2]);
  if(length<1e-10)return null;
  const px=tap[0]/length, py=tap[1]/length, pz=tap[2]/length;
  const count=Math.max(48,Math.min(256,Math.round(segments)));
  const points:Vector3Tuple[]=[];
  const theta0=Math.atan2(pz,px);

  if(orientation==="horizontal"){
    // The circle is the intersection of the sphere with y = py.
    const r=Math.sqrt(Math.max(0,1-py*py));
    if(r<0.04)return null;
    for(let i=0;i<count;i++){
      const a=theta0+Math.PI*2*i/count;
      points.push([r*Math.cos(a),py,r*Math.sin(a)]);
    }
  }else{
    // Through both poles and the tapped position. This always produces a
    // proper great circle. At the poles, choose the fixed E/W meridian.
    const horizontalLength=Math.hypot(px,pz);
    const hx=horizontalLength<1e-8?1:px/horizontalLength;
    const hz=horizontalLength<1e-8?0:pz/horizontalLength;
    // Parameter chosen so point[0] equals the tapped location (except exactly
    // at the poles, where all meridians meet).
    const start=Math.atan2(py,horizontalLength);
    for(let i=0;i<count;i++){
      const a=start+Math.PI*2*i/count;
      points.push([hx*Math.cos(a),Math.sin(a),hz*Math.cos(a)]);
    }
  }
  // Explicitly close with the exact first value so join/snapping and Save
  // get one logically closed polyline without a numerical seam.
  points.push([...points[0]!] as Vector3Tuple);
  return points;
}

/** Sphere-surface anchor for the optional round label, at the tapped point,
 * rather than the opposite/back side of the full closed loop. */
export function roundLabelAnchor(tap: Vector3Tuple): Vector3Tuple | null {
  const distance=Math.hypot(...tap);
  if(!Number.isFinite(distance)||distance<1e-10)return null;
  return [tap[0]/distance,tap[1]/distance,tap[2]/distance];
}
