import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {equatorCameraFrame,classroomLockPermissions} from "../components/classroom/classroomCameraLocks";

describe("Classroom Equator Lock camera",()=>{
  for(const latitude of [0,20,45,80,90,-45,-90]){
    const theta=THREE.MathUtils.degToRad(latitude);
    const pole=new THREE.Vector3(0,Math.sin(theta),-Math.cos(theta));
    for(const aspect of [0.48,0.5625,1,1.78]){
      it(`fully frames the equatorial great circle at lat ${latitude} and aspect ${aspect}`,()=>{
        const frame=equatorCameraFrame(pole,aspect);
        expect(frame.position.clone().normalize().distanceTo(pole.clone().normalize())).toBeLessThan(1e-10);
        expect(frame.up.dot(pole)).toBeCloseTo(0,9);
        expect(frame.up.length()).toBeCloseTo(1,9);
        expect(frame.distance).toBeGreaterThanOrEqual(3.25);
        const camera=new THREE.PerspectiveCamera(45,aspect,0.002,80);
        camera.position.copy(frame.position);
        camera.up.copy(frame.up);
        camera.lookAt(frame.target);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        const u=frame.up;
        const v=new THREE.Vector3().crossVectors(pole,u).normalize();
        for(let i=0;i<180;i++){
          const angle=2*Math.PI*i/180;
          const point=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
          const projected=point.project(camera);
          expect(Math.abs(projected.x)).toBeLessThan(.90);
          expect(Math.abs(projected.y)).toBeLessThan(.90);
          expect(projected.z).toBeLessThan(1);
        }
      });
    }
  }
  it("rejects an invalid equatorial pole",()=>{
    expect(()=>equatorCameraFrame(new THREE.Vector3())).toThrow();
  });
});

describe("Equator and Full Lock permissions",()=>{
  it("equator lock freezes orbit and camera directions but still allows editing",()=>{
    const p=classroomLockPermissions(true,false,"orbit",false);
    expect(p).toEqual({canInteract:true,canDraw:true,canOrbit:false,canChangeCamera:false});
  });
  it("full lock blocks movement, camera, and editing in all tools",()=>{
    for(const tool of ["orbit","pen","line","circle","join","eraser","text3d"]){
      for(const equatorLock of [false,true]){
        const p=classroomLockPermissions(equatorLock,true,tool,false);
        expect(p).toEqual({canInteract:false,canDraw:false,canOrbit:false,canChangeCamera:false});
      }
    }
  });
  it("normal select allows free orbit when not editing an endpoint",()=>{
    expect(classroomLockPermissions(false,false,"orbit",false).canOrbit).toBe(true);
    expect(classroomLockPermissions(false,false,"orbit",true).canOrbit).toBe(false);
    expect(classroomLockPermissions(false,false,"pen",false).canOrbit).toBe(false);
  });
});
