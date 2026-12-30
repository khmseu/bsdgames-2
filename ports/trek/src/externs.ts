/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { createGameState } from "./trek.js";

// Global-compatible state exports, equivalent to the C globals in externs.c.
export const Trek = createGameState();
export const Ship = Trek.Ship;
export const Game = Trek.Game;
export const Move = Trek.Move;
export const Param = Trek.Param;
export const Now = Trek.Now;
export const Etc = Trek.Etc;
export const Quad = Trek.Quad;
export const Sect = Trek.Sect;
export const Event = Trek.Event;
export const Trace = 0;
