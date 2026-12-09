/** Single source of truth for the Classroom Full Lock.
 *
 * Equator Camera/Follow was retired: no camera framing or navigation
 * restrictions apply outside of Full Lock. Keep this small pure helper so
 * pointer, editor and OrbitControls permissions can be regression-tested.
 */
export function classroomLockPermissions(
  fullLocked:boolean,
  selectedTool:string,
  editingEndpoint:boolean,
){
  return {
    canInteract:!fullLocked,
    canDraw:!fullLocked,
    canOrbit:!fullLocked&&selectedTool==="orbit"&&!editingEndpoint,
    canChangeCamera:!fullLocked,
  };
}
