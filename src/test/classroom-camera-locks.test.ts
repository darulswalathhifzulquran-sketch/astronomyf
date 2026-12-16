import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {classroomLockPermissions} from "../components/classroom/classroomCameraLocks";

describe("Classroom navigation after removing Equator Camera",()=>{
  it("Select always allows freely rotating and zooming the sphere when unlocked",()=>{
    const perms=classroomLockPermissions(false,"orbit",false);
    expect(perms).toEqual({
      canInteract:true,canDraw:true,canOrbit:true,canChangeCamera:true,
    });
  });
  it("drawing and endpoint editing pause orbit without locking the entire camera",()=>{
    expect(classroomLockPermissions(false,"pen",false).canOrbit).toBe(false);
    expect(classroomLockPermissions(false,"orbit",true).canOrbit).toBe(false);
    expect(classroomLockPermissions(false,"orbit",true).canChangeCamera).toBe(true);
    expect(classroomLockPermissions(false,"circle",false).canDraw).toBe(true);
  });
  it("Full Lock still blocks movement, editing, zoom, instruments and camera",()=>{
    for(const tool of ["orbit","pen","line","circle","join","eraser","text3d"]){
      expect(classroomLockPermissions(true,tool,false))
        .toEqual({canInteract:false,canDraw:false,canOrbit:false,canChangeCamera:false});
    }
  });
  it("removes Equator Camera/Follow UI and old active state but accepts legacy saves",()=>{
    const src=readFileSync(resolve(process.cwd(),"src/components/classroom/ClassroomApp.tsx"),"utf8");
    expect(src).not.toContain("classroom-equator-lock");
    expect(src).not.toContain("setEquatorLock");
    expect(src).not.toContain("activateEquatorLock");
    expect(src).not.toContain("equatorFollowActivationPose");
    expect(src).not.toContain("data-equator-lock");
    expect(src).toContain("p.equatorLock===undefined");
    expect(src).toContain("setView(data.view)");
    expect(src).toContain("toggleFullLock");
    // The new spherical diurnal round uses the SAME pole as the built-in
    // equator geometry, rather than a hard-coded local Zenith axis.
    expect(src).toContain("sphericalRoundPoints(localTap,orientation,lite?96:160,t(localSky.P))");
  });
});
