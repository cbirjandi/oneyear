/* =====================================================================
   STORY FILE — all text, characters, maps and choices. Edit freely.
   =====================================================================

   SCENES
     my_scene: {
       say: [ ["cameron", "Hi."], ["", "Narration has an empty name."] ],
       choices: [ { text: "Option", next: "other_scene" } ],   // optional
       next: "other_scene",        // or "map:town" to walk around a map.
                                   // Leave out next AND choices to return to the map.
       set: { flowers: "roses" },  // optional: set variables
       objective: "Text shown at the top of the screen"
     }

   A choice can roll a d20:  roll: { who: "cameron", stat: "CHA", dc: 12, success: "a", fail: "b" }
   A choice can be for one class only:  if: "cameronClass == Bard"
   Branch on a variable:  branch: [ { if: "bouquet >= 1", go: "a" }, { else: "b" } ]
   Special scenes:  { type: "ride", next: "..." }   { type: "end", title: "...", text: "..." }

   Use {flowers} in text to insert a variable ({Flowers} = capitalized).
   Test a scene directly:  index.html?scene=meet   or a map:  index.html?map=uchi_cam
   ===================================================================== */

window.STORY = {
  title: "CAMERON & ANA",
  subtitle: "A ONE-YEAR QUEST",

  /* ---------- CHARACTERS ----------
     look = sprite colors. stats = base modifiers (class bonus is added). */
  characters: {
    cameron: {
      name: "Cameron", color: "#41a6f6",
      look: { hair: "#4a2f1d", skin: "#e8b48a", shirt: "#3b5dc9", pants: "#29366f" },
      stats: { STR: 1, DEX: 1, CON: 1, INT: 1, WIS: 0, CHA: 2 }
    },
    ana: {
      name: "Ana", color: "#ef7d57",
      look: { hair: "#2b1b14", skin: "#e8b48a", shirt: "#b13e53", pants: "#333c57", longHair: true },
      stats: { STR: 0, DEX: 1, CON: 1, INT: 2, WIS: 2, CHA: 3 }
    },
    florist: {
      name: "Florist", color: "#a7f070",
      look: { hair: "#94b0c2", skin: "#e8b48a", shirt: "#f4f4f4", pants: "#566c86", apron: "#38b764" }
    },
    biscuit: { name: "Biscuit", color: "#ffcd75" }
  },

  /* ---------- CLASSES ---------- */
  party: ["cameron", "ana"],
  classes: {
    Fighter:   { desc: "Trained and steady.",      bonus: { STR: 1, DEX: 1, CON: 1 } },
    Barbarian: { desc: "Strong and hard to stop.", bonus: { STR: 2, CON: 1 } },
    Rogue:     { desc: "Quick and quiet.",         bonus: { DEX: 2, INT: 1 } },
    Wizard:    { desc: "Smart. Knows some magic.", bonus: { INT: 2, WIS: 1 } },
    Cleric:    { desc: "Calm and wise.",           bonus: { WIS: 2, CON: 1 } },
    Bard:      { desc: "Charming. Sings a lot.",   bonus: { CHA: 2, DEX: 1 } }
  },

  defaults: { flowers: "none", bouquet: 3 },

  /* ---------- MAP LAYOUTS ----------
     . grass   , path   f flowers   T tree   x fence
     R roof    # house wall   W window   D door
     A awning  c counter
     B inside wall   _ floor   t table   m mat
     (Every row must be the same length.) */
  layouts: {
    town: [
      "TTTTTTTTTTTTTTTTTTTT",
      "T.RRRR......AAAA...T",
      "T.#WW#......cccc...T",
      "T.#D##.............T",
      "T..,...............T",
      "T..,,,,,,,,,,,,,...T",
      "T..f.........,.....T",
      "T.ff.........,.....T",
      "T............,..xxxT",
      "T..T.........,,,,..T",
      "T......T...........T",
      "T..................T",
      "TTTTTTTTTTTTTTTTTTTT"
    ],
    uchi: [
      "BBBBWWBBBBWWBBBB",
      "B______________B",
      "B_t___t___t_cccB",
      "B______________B",
      "B______________B",
      "B_t___t___t____B",
      "B______________B",
      "B______________B",
      "B______mm______B",
      "BBBBBBBDDBBBBBBB"
    ]
  },

  ride: {
    seconds: 30,
    bouquetMax: 3
  },

  /* ---------- CHAPTERS ---------- */
  chapters: [
    {
      number: 1,
      title: "When can I bring you flowers?",
      start: "intro",

      maps: {
        town: {
          layout: "town", player: "cameron", start: [3, 4],
          objective: "Buy flowers at the stall.",
          things: [
            { at: [13, 3], sprite: "florist", talk: "florist" },
            { at: [17, 9], sprite: "horse",   talk: "horse" }
          ]
        },
        uchi_ana: {
          layout: "uchi", player: "ana", start: [7, 5],
          objective: "Wait for Cameron.",
          things: [
            { at: [4, 0], talk: "window" }, { at: [5, 0], talk: "window" },
            { at: [10, 0], talk: "window" }, { at: [11, 0], talk: "window" },
            { at: [6, 5], talk: "table" }
          ]
        },
        uchi_cam: {
          layout: "uchi", player: "cameron", start: [7, 8],
          objective: "Give Ana the flowers.",
          things: [
            { at: [7, 5], sprite: "ana", talk: "meet" }
          ]
        }
      },

      scenes: {
        intro: {
          say: [
            ["cameron", "When can I bring you flowers?"],
            ["ana", "Tonight. Uchi, 7pm?"],
            ["cameron", "See you there."]
          ],
          next: "map:town"
        },

        /* --- Town --- */
        florist: { branch: [ { if: "flowers != none", go: "florist_after" }, { else: "florist_buy" } ] },
        florist_buy: {
          say: [ ["florist", "Evening. What can I get you?"] ],
          choices: [
            { text: "Red roses",  set: { flowers: "red roses" },  next: "florist_done" },
            { text: "Sunflowers", set: { flowers: "sunflowers" }, next: "florist_done" },
            { text: "Tulips",     set: { flowers: "tulips" },     next: "florist_done" }
          ]
        },
        florist_done: {
          say: [ ["florist", "Good choice. Have a nice night."] ],
          objective: "Ride to Uchi. Biscuit is by the fence."
        },
        florist_after: { say: [ ["florist", "Good luck tonight."] ] },

        horse: { branch: [ { if: "flowers == none", go: "horse_wait" }, { else: "horse_ride" } ] },
        horse_wait: { say: [ ["", "Biscuit is ready. You still need flowers."] ] },
        horse_ride: {
          say: [ ["", "Ride to Uchi?"] ],
          choices: [ { text: "Let's go", next: "ride" }, { text: "Not yet" } ]
        },

        ride: { type: "ride", next: "arrive" },

        arrive: { branch: [
          { if: "bouquet >= 3", go: "arrive_good" },
          { if: "bouquet >= 1", go: "arrive_ok" },
          { else: "arrive_bad" }
        ] },
        arrive_good: { say: [ ["", "You get to Uchi right at 7. The {flowers} made it in one piece."] ], next: "map:uchi_ana" },
        arrive_ok:   { say: [ ["", "You get to Uchi right at 7. The {flowers} are a little beat up."] ], next: "map:uchi_ana" },
        arrive_bad:  { say: [ ["", "You get to Uchi a minute late. The {flowers} are mostly stems."] ], next: "map:uchi_ana" },

        /* --- Uchi, as Ana --- */
        window: {
          say: [ ["", "Look out the window?"] ],
          choices: [
            { text: "Look", roll: { who: "ana", stat: "WIS", dc: 10, success: "window_yes", fail: "window_no" } },
            { text: "Leave it" }
          ]
        },
        window_yes: { say: [ ["ana", "Is that a guy on a horse?"] ] },
        window_no:  { say: [ ["", "Just the parking lot."] ] },

        table: {
          say: [ ["", "Sit down and wait?"] ],
          choices: [ { text: "Sit down", next: "door" }, { text: "Not yet" } ]
        },
        door: { say: [ ["", "The door opens."] ], next: "map:uchi_cam" },

        /* --- Uchi, as Cameron --- */
        meet: {
          say: [ ["", "There she is."] ],
          choices: [
            { text: "\"These are for you.\"", roll: { who: "cameron", stat: "CHA", dc: 8,  success: "hand_ok",  fail: "hand_fail" } },
            { text: "Kneel and offer them",   roll: { who: "cameron", stat: "CHA", dc: 13, success: "kneel_ok", fail: "kneel_fail" } },
            { text: "Sing her a line",        if: "cameronClass == Bard",      roll: { who: "cameron", stat: "CHA", dc: 11, success: "bard_ok", fail: "bard_fail" } },
            { text: "Make the flowers glow",  if: "cameronClass == Wizard",    roll: { who: "cameron", stat: "INT", dc: 11, success: "wiz_ok",  fail: "wiz_fail" } },
            { text: "Pull out her chair",     if: "cameronClass == Barbarian", roll: { who: "cameron", stat: "STR", dc: 10, success: "barb_ok", fail: "barb_fail" } }
          ]
        },
        hand_ok:    { say: [ ["cameron", "These are for you."] ], next: "reaction" },
        hand_fail:  { say: [ ["cameron", "These are for... you. Hi."] ], next: "reaction" },
        kneel_ok:   { say: [ ["", "You kneel and hold out the {flowers}. The next table claps."] ], next: "reaction" },
        kneel_fail: { say: [ ["", "You kneel too fast and bump the table. Ana laughs."] ], next: "reaction" },
        bard_ok:    { say: [ ["", "You sing one line. Ana tries not to smile."] ], next: "reaction" },
        bard_fail:  { say: [ ["", "Your voice cracks. Ana laughs anyway."] ], next: "reaction" },
        wiz_ok:     { say: [ ["", "The {flowers} start to glow."] ], next: "reaction" },
        wiz_fail:   { say: [ ["", "Nothing happens. You hand them over the normal way."] ], next: "reaction" },
        barb_ok:    { say: [ ["", "You pull out her chair. Smooth."] ], next: "reaction" },
        barb_fail:  { say: [ ["", "You pull too hard. The chair ends up across the room."] ], next: "reaction" },

        reaction: { branch: [ { if: "bouquet >= 1", go: "react_good" }, { else: "react_stems" } ] },
        react_good: { say: [ ["ana", "You actually brought flowers."] ], next: "dinner" },
        react_stems: {
          say: [ ["ana", "What happened to them?"], ["cameron", "Long ride."], ["ana", "I love them anyway."] ],
          next: "dinner"
        },
        dinner: {
          say: [
            ["", "Dinner goes by fast."],
            ["ana", "So when can you bring me flowers again?"],
            ["cameron", "Every chance I get."]
          ],
          next: "end"
        },
        end: { type: "end", title: "CHAPTER 1 COMPLETE", text: "Reward: a second date." }
      }
    }
  ]
};
