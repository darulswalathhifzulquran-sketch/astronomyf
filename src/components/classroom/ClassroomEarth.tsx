import {useMemo} from "react";
import {useTexture} from "@react-three/drei";
import * as THREE from "three";
import {CLASSROOM_EARTH_RADIUS,observerFrame,type ObserverLocation} from "./observerGeometry";

type EarthProps={
  observer:ObserverLocation;
  showObserver:boolean;
  view:"inside"|"outside";
};

/** Earth-centric teaching model. Earth's surface is visibly separate from
 * the much larger celestial sphere. All mesh points are pure decorations:
 * moving the observer is handled by stage raycasting, not mesh pointer events.
 */
export function ClassroomEarth({observer,showObserver,view}:EarthProps){
  const texture=useTexture("/classroom-earth.svg");
  texture.colorSpace=THREE.SRGBColorSpace;
  const up=useMemo(()=>observerFrame(observer).up,[observer]);
  const orientation=useMemo(()=>
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),up),[up]);
  if(view==="inside")return null; // an interior camera must not sit inside Earth
  return <group>
    <mesh raycast={()=>null} renderOrder={2}>
      <sphereGeometry args={[CLASSROOM_EARTH_RADIUS,48,32]}/>
      <meshStandardMaterial map={texture} color="#ffffff" roughness={0.88}
        metalness={0} depthTest={false} depthWrite={false} transparent={false}/>
    </mesh>
    <mesh raycast={()=>null} renderOrder={3}>
      <sphereGeometry args={[CLASSROOM_EARTH_RADIUS+0.001,40,32]}/>
      <meshBasicMaterial color="#c6ecfd" transparent opacity={0.08}
        depthWrite={false} depthTest={false}/>
    </mesh>
    {showObserver&&<group renderOrder={4}
      position={up.clone().multiplyScalar(CLASSROOM_EARTH_RADIUS+0.006)}
      quaternion={orientation}>
      {/* A single surface-attached, upright observer with feet on Earth. */}
      <mesh raycast={()=>null} position={[0,0.009,0]}>
        <sphereGeometry args={[0.023,14,10]}/>
        <meshBasicMaterial color="#e9cf85" depthTest={false} depthWrite={false}/>
      </mesh>
      <mesh raycast={()=>null} position={[0,0.055,0]}>
        <cylinderGeometry args={[0.018,0.022,0.065,10]}/>
        <meshStandardMaterial color="#f6ecd6" roughness={0.9} depthTest={false} depthWrite={false}/>
      </mesh>
      <mesh raycast={()=>null} position={[0,0.107,0]}>
        <sphereGeometry args={[0.022,16,12]}/>
        <meshStandardMaterial color="#dfae82" roughness={0.9}/>
      </mesh>
      <mesh raycast={()=>null} position={[0,0.119,0]}>
        <sphereGeometry args={[0.023,16,10,0,Math.PI*2,0,Math.PI*.48]}/>
        <meshStandardMaterial color="#4c4244" roughness={1} depthTest={false} depthWrite={false}/>
      </mesh>
      {[-1,1].map(side=><group key={side}>
        <mesh raycast={()=>null} position={[side*0.027,0.056,0]}
          rotation={[0,0,side*0.28]}>
          <cylinderGeometry args={[0.007,0.0075,0.054,8]}/>
          <meshStandardMaterial color="#e9b78e" roughness={.9} depthTest={false} depthWrite={false}/>
        </mesh>
        <mesh raycast={()=>null} position={[side*0.0105,0.014,0]}
          rotation={[0,0,side*.16]}>
          <cylinderGeometry args={[0.009,0.01,0.051,9]}/>
          <meshStandardMaterial color="#4d7285" roughness={.94} depthTest={false} depthWrite={false}/>
        </mesh>
      </group>)}
    </group>}
  </group>;
}
