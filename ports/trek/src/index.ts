export { autover } from "./autover.js";
export type { AutomaticOverrideDependencies } from "./autover.js";
export { attack } from "./attack.js";
export type { AttackDependencies } from "./attack.js";
export { abandon } from "./abandon.js";
export type { AbandonDependencies } from "./abandon.js";
export { damaged } from "./damaged.js";
export { damage } from "./damage.js";
export type { DamageDependencies } from "./damage.js";
export { destruct } from "./destruct.js";
export type { DestructDependencies } from "./destruct.js";
export { capture, selectklingon } from "./capture.js";
export type { CaptureDependencies } from "./capture.js";
export { dock, undock } from "./dock.js";
export type { DockDependencies } from "./dock.js";
export { dumpme } from "./dumpme.js";
export type { DumpDependencies } from "./dumpme.js";
export { getcodi } from "./getcodi.js";
export type { CourseDistance, CourseDistanceInput } from "./getcodi.js";
export { help } from "./help.js";
export type { HelpDependencies } from "./help.js";
export {
  completeName,
  getcodpar,
  getfltpar,
  getintpar,
  getynpar,
  splitParameters,
} from "./getpar.js";
export type { Conversion } from "./getpar.js";
export { events } from "./events.js";
export type { EventDependencies } from "./events.js";
export {
  lengthLabel,
  LENGTH_LABELS,
  skillLabel,
  SKILL_LABELS,
} from "./gameLabels.js";
export { impulse } from "./impulse.js";
export type { ImpulseDependencies } from "./impulse.js";
export { compkldist } from "./compkl.js";
export { checkcond } from "./checkcond.js";
export type { CheckConditionDependencies } from "./checkcond.js";
export { checkOut } from "./checkOut.js";
export { dcrept } from "./dcrept.js";
export {
  dumpgame,
  restartgame,
  DEFAULT_DUMP_FILE,
  SAVE_VERSION,
} from "./dumpgame.js";
export { dumpssradio } from "./dumpssradio.js";
export { computer, kalc } from "./computer.js";
export type { ComputerDependencies, ComputerRequest } from "./computer.js";
export { cgetc } from "./cgetc.js";
export type { CharacterInput } from "./cgetc.js";
export { out } from "./out.js";
export {
  Etc,
  Event,
  Game,
  Move,
  Now,
  Param,
  Quad,
  Sect,
  Ship,
  Trek,
} from "./externs.js";
export { phaser } from "./phaser.js";
export type {
  PhaserBank,
  PhaserDependencies,
  PhaserRequest,
} from "./phaser.js";
export { COMMAND_TABLE, playTurn, resolveCommand } from "./play.js";
export type { CommandAction, PlayDependencies } from "./play.js";
export { initquad, sector } from "./initquad.js";
export type { InitQuadrantDependencies } from "./initquad.js";
export { klmove } from "./klmove.js";
export type { KlingonMoveDependencies } from "./klmove.js";
export { killb, killd, killk, kills } from "./kill.js";
export type { KillDependencies } from "./kill.js";
export { lrscan } from "./lrscan.js";
export { lose, LOSS_MESSAGES } from "./lose.js";
export type { LoseDependencies } from "./lose.js";
export { MathRandom } from "./ranf.js";
export type { Random } from "./ranf.js";
export { move } from "./move.js";
export type { MoveDependencies } from "./move.js";
export { nova } from "./nova.js";
export type { NovaDependencies } from "./nova.js";
export { ram } from "./ram.js";
export type { RamDependencies } from "./ram.js";
export { rest } from "./rest.js";
export type { RestDependencies } from "./rest.js";
export { score } from "./score.js";
export { main } from "./main.js";
export { setup } from "./setup.js";
export type { SetupDependencies, SetupOptions } from "./setup.js";
export {
  reschedule,
  schedule,
  unschedule,
  xresched,
  xsched,
} from "./schedule.js";
export type { ScheduleDependencies, ScheduleTrace } from "./schedule.js";
export { setwarp } from "./setwarp.js";
export { shield } from "./shield.js";
export type { ShieldDependencies } from "./shield.js";
export { snova } from "./snova.js";
export type { SupernovaDependencies } from "./snova.js";
export { CONDITION_NAMES, srscan } from "./srscan.js";
export type { ShortRangeDependencies } from "./srscan.js";
export { systemname } from "./systemname.js";
export { randcourse, torped } from "./torped.js";
export type { TorpedoDependencies, TorpedoRequest } from "./torped.js";
export { visual } from "./visual.js";
export { captureTimeSnapshot, warp } from "./warp.js";
export type { WarpDependencies } from "./warp.js";
export { win } from "./win.js";
export type { WinDependencies } from "./win.js";
export * from "./trek.js";
