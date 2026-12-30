# Trek history

The following historical note is retained from the original `trek/main.c`.
It is attribution and maintainer commentary, not a statement about the
TypeScript implementation.

```text
 ####  #####    #    ####          #####  ####   #####  #   #
#        #     # #   #   #           #    #   #  #      #  #
 ###     #    #####  ####            #    ####   ###    ###
    #    #    #   #  #  #            #    #  #   #      #  #
####     #    #   #  #   #           #    #   #  #####  #   #
```

C version by Eric P. Allman, May 1976, at the University of California,
Berkeley, with help from Jeff Poskanzer and Pete Rubinstein.

Allman also thanked the Berkeley players who were willing to play the
undebugged game. He particularly thanked Nick Whyte for substantial
suggestions about the game's content, including the name of the `capture`
command.

The original note invited comments, questions, suggestions, bug fixes, and
improvements to be sent to:

```text
Eric P. Allman
Project INGRES
Electronics Research Laboratory
Cory Hall
University of California
Berkeley, California 94720
```

Allman described Trek as an ongoing project and wanted to hear about any
changes people made.

The FORTRASH version was by Kay R. Fisher at DEC, with "countless others." It
was adapted from the original BASIC program by Mike Mayfield of Centerline
Engineering.

Additional inspiration came from the FORTRAN version by David Matuszek and
Paul Reynolds, which ran on the CDC 7600 at Lawrence Berkeley Laboratory and
was maintained by Andy Davidson. That version was also available at LLL and
LMSC. Allman described it as the major inspiration for this version of the
game and said that he had "ripped off a whole lot of code."

Minor input also came from the "Battelle Version 7A" by Joe Miller of
Battelle-Columbus Laboratories and Ross Pavlac. That version was written in
December 1974 and extensively modified in June 1975. It was adapted from the
FTN version by Ron Williams of CDC Sunnyvale, itself adapted from the Basic
version distributed by DEC. It included material from T. T. Terry and Jim
Korp of the University of Texas, Hicks at the University of Pennsylvania,
and Rick Maus of Georgia Tech. Allman noted that the version was difficult
to read, which hampered translation, but that it supplied the idea of
inhabited star systems.

The original note gives permission to use, copy, and modify all or part of the
program and related documentation, provided that references to the authors
are maintained.

## Notes to the maintainer

The original C build used an `xTRACE` compile option to include trace
information. It could be removed when memory was scarce.

Some Trek code was intentionally difficult to read because it had been
optimized for space. Allman compiled it for the PDP-11/40 environment with no
separated instruction and data space and, often, without floating-point
hardware. The code was kept available to users of the 11/40 and to systems
without floating-point hardware, and reentrancy added another space
constraint.

The portable C library was used to make I/O transportable across C
implementations. Allman described the Bell Labs portable C library as very
buggy and said he had rewritten much of the library, making it smaller and
cleaner. Trek exercised bugs in that library and in section III UNIX
routines. One cited problem was an `alloc()` bug that could request a large
memory block and fail badly when little memory remained. The resulting library
was offered separately by the original author.

These build and memory constraints describe the historical implementation.
The TypeScript port keeps the gameplay intent, but uses Node.js I/O, managed
memory, and explicit typed state instead.
