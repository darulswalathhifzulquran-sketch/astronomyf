import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {equatorCameraFrame,followEquatorCamera,classroomLockPermissions} from "../components/classroom/classroomCameraLocks";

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

describe("Equator Follow preserves the full round under sphere movement",()=>{
  const aspects=[0.48,0.5625,1,1.78];
  for(const latitude of [-90,-45,0,30,65,90]){
    const theta=THREE.MathUtils.degToRad(latitude);
    const pole=new THREE.Vector3(0,Math.sin(theta),-Math.cos(theta));
    for(const aspect of aspects){
      it(`tracks arbitrary orbit and zoom on lat ${latitude}, aspect ${aspect}`,()=>{
        const base=equatorCameraFrame(pole,aspect);
        const tangent=base.up;
        const sideways=new THREE.Vector3().crossVectors(pole,tangent).normalize();
        const desiredDirs=[
          pole.clone(), pole.clone().negate(),
          tangent.clone(), sideways.clone(),
          tangent.clone().negate(),
          pole.clone().addScaledVector(tangent,.8).normalize(),
          pole.clone().multiplyScalar(-.8).addScaledVector(sideways,.6).normalize(),
        ];
        for(const direction of desiredDirs){
          for(const zoom of [1.35,2,5,11]){
            const requested=direction.clone().multiplyScalar(zoom);
            const tracked=followEquatorCamera(requested,pole,aspect);
            const angle=THREE.MathUtils.radToDeg(tracked.clone().normalize().angleTo(pole));
            expect(angle).toBeLessThanOrEqual(52.000001);
            expect(tracked.length()).toBeGreaterThanOrEqual(zoom-1e-6);
            const camera=new THREE.PerspectiveCamera(45,aspect,.002,80);
            camera.position.copy(tracked);
            camera.up.copy(base.up);
            camera.lookAt(0,0,0);
            camera.updateProjectionMatrix();camera.updateMatrixWorld();
            // Every sampled equator point must stay clearly inside the
            // camera viewport, with its geometric center at screen center.
            for(let i=0;i<180;i++){
              const a=2*Math.PI*i/180;
              const point=tangent.clone().multiplyScalar(Math.cos(a))
                .addScaledVector(sideways,Math.sin(a));
              const projected=point.project(camera);
              expect(Math.abs(projected.x)).toBeLessThan(.92);
              expect(Math.abs(projected.y)).toBeLessThan(.92);
              expect(projected.z).toBeLessThan(1);
            }
            expect(new THREE.Vector3().project(camera).x).toBeCloseTo(0,8);
            expect(new THREE.Vector3().project(camera).y).toBeCloseTo(0,8);
          }
        }
      });
    }
  }
  it("keeps an allowed orbit direction and user zoom without snapping back",()=>{
    const pole=new THREE.Vector3(0,.6,-.8);
    const side=new THREE.Vector3(1,0,0);
    const requested=pole.clone().multiplyScalar(8).addScaledVector(side,1).normalize().multiplyScalar(8);
    const next=followEquatorCamera(requested,pole,1.5);
    expect(next.distanceTo(requested)).toBeLessThan(1e-9);
  });
});

describe("Equator and Full Lock permissions",()=>{
  it("equator follow allows Select orbit while still permitting editing",()=>{
    const p=classroomLockPermissions(true,false,"orbit",false);
    expect(p).toEqual({canInteract:true,canDraw:true,canOrbit:true,canChangeCamera:false});
    expect(classroomLockPermissions(true,false,"pen",false).canOrbit).toBe(false);
    expect(classroomLockPermissions(true,false,"orbit",true).canOrbit).toBe(false);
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
