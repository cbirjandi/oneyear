/* =====================================================================
   STORY FILE  —  every word the player reads lives here. Edit freely!
   =====================================================================

   QUICK GUIDE
   -----------
   Each chapter has a `start` scene and a list of `scenes`. A scene looks like:

     my_scene_id: {
       speaker: "cameron",          // a key from `characters` below ("narrator" = no name)
       bg: "uchi",                  // optional: a key from `backgrounds` below
       text: "Words to show.",      // use {flowers} or {bouquet} to insert variables ({Flowers} = capitalized)
       next: "another_scene_id"     // where to go when the player clicks
     }

   Instead of `next`, a scene can offer CHOICES:

       choices: [
         { text: "Say hi", next: "say_hi" },
         { text: "Set a variable", set: { mood: "happy" }, next: "x" },
         { text: "Roll the dice!", roll: { who: "cameron", stat: "CHA", dc: 12,
                                           success: "it_worked", fail: "oops" } }
       ]

   Other scene types:
     { type: "perspective", who: "ana", text: "Meanwhile...", next: "..." }   // switch POV
     { type: "ride", next: "..." }                                            // horseback mini-game
     { type: "end", title: "...", text: "..." }                               // chapter complete
     { branch: [ { if: "bouquet >= 3", go: "a" }, { else: "b" } ] }            // jump based on a variable

   Rules of thumb:
     • Keep the quotes and commas — if the game shows a blank screen, a comma is usually missing.
     • Apostrophes inside "double quotes" are fine: "Don't be late."
     • To test a scene directly, open:  index.html?scene=SCENE_ID
   ===================================================================== */

window.STORY = {
  title: "Cameron & Ana",
  subtitle: "A One-Year Quest",
  tagline: "An anniversary adventure in several chapters",

  /* ---------------- CHARACTERS ----------------
     stats are base D&D-style modifiers added to d20 rolls.
     The class picked at the start adds its bonus on top. */
  characters: {
    narrator: { name: "", color: "#d9b66b" },
    cameron: {
      name: "Cameron", initial: "C", color: "#6b9cf0",
      title: "Knight-Errant of Flower Delivery",
      stats: { STR: 1, DEX: 1, CON: 1, INT: 1, WIS: 0, CHA: 2 }
    },
    ana: {
      name: "Ana", initial: "A", color: "#ec7a98",
      title: "The Hot Date (Legendary)",
      stats: { STR: 0, DEX: 1, CON: 1, INT: 2, WIS: 2, CHA: 3 }
    },
    florist: { name: "Old Fern, the Florist", initial: "F", color: "#8fc98a" },
    biscuit: { name: "Biscuit, Trusty Steed", initial: "B", color: "#c79a6b" },
    host:    { name: "Uchi Host", initial: "U", color: "#b3a3d9" }
  },

  /* ---------------- PARTY & CLASSES ----------------
     `party` = who picks a class when a new game starts.
     Each class adds `bonus` to that character's stats.
     In scenes you can use {cameronClass} / {anaClass} in text, and
     show a choice only for one class with:  if: "cameronClass == Bard"  */
  party: ["cameron", "ana"],
  classes: {
    Fighter: { emoji: "⚔️", desc: "Brave and sturdy. Charges in heart-first.",        bonus: { STR: 2, CON: 1 } },
    Rogue:   { emoji: "🗡️", desc: "Quick and sneaky. Always has a plan B.",           bonus: { DEX: 2, INT: 1 } },
    Wizard:  { emoji: "🔮", desc: "Clever and curious. Knows a little magic.",       bonus: { INT: 2, WIS: 1 } },
    Cleric:  { emoji: "✨", desc: "Kind and wise. Keeps the whole party together.",  bonus: { WIS: 2, CON: 1 } },
    Bard:    { emoji: "🎻", desc: "Charming and funny. Has a song for everything.",  bonus: { CHA: 2, DEX: 1 } },
    Paladin: { emoji: "🛡️", desc: "Loyal and devoted. Keeps every promise.",         bonus: { STR: 1, CHA: 1, CON: 1 } }
  },

  /* ---------------- BACKGROUNDS ----------------
     Each is a CSS gradient plus a big emoji for the scene. */
  backgrounds: {
    phone:   { sky: "linear-gradient(#2a2445, #4b3a6b)", art: "📱", label: "Cameron's room" },
    florist: { sky: "linear-gradient(#3d5c3a, #8bb174)", art: "💐", label: "The Enchanted Flower Stall" },
    stable:  { sky: "linear-gradient(#f2a65a, #c9576b)", art: "🐎", label: "The Stables · 6:41 PM" },
    road:    { sky: "linear-gradient(#e7895c, #6a3d6b)", art: "🛣️", label: "The Road to Uchi" },
    uchi:    { sky: "linear-gradient(#1c1f33, #3b2d4f)", art: "🍣", label: "Uchi" },
    night:   { sky: "linear-gradient(#0f1226, #2d2350)", art: "🌙", label: "Later that night" }
  },

  /* ---------------- DEFAULT VARIABLES ---------------- */
  defaults: { flowers: "flowers", bouquet: 3 },

  /* ---------------- CHAPTERS ---------------- */
  chapters: [
    {
      number: 1,
      title: "When can I bring you flowers?",
      start: "c1_open",
      scenes: {

        /* ---- Cameron gets the date ---- */
        c1_open: {
          type: "perspective", who: "cameron",
          text: "Our story begins with Cameron.",
          next: "c1_intro"
        },
        c1_intro: {
          speaker: "narrator", bg: "phone",
          text: "Somewhere in the realm, a phone glows in the dark. For days you've been talking to someone funny, clever, and devastatingly cute. Tonight you finally gather your courage and type the question.",
          next: "c1_ask"
        },
        c1_ask: {
          speaker: "cameron", bg: "phone",
          text: "When can I bring you flowers?",
          next: "c1_reply"
        },
        c1_reply: {
          speaker: "ana", bg: "phone",
          text: "Tonight. Uchi. 7pm. Don't be late 😊",
          next: "c1_react"
        },
        c1_react: {
          speaker: "narrator", bg: "phone",
          text: "A date. With Ana. TONIGHT. How do you respond?",
          choices: [
            { text: "Play it cool: \"Sounds good.\"", next: "c1_react_cool" },
            { text: "Panic internally, then type \"Can't wait!\"", next: "c1_react_panic" },
            { text: "Immediately start polishing your armor", next: "c1_react_armor" }
          ]
        },
        c1_react_cool: {
          speaker: "narrator", bg: "phone",
          text: "Smooth. Effortless. You then stare at the ceiling for eight straight minutes, smiling like an idiot.",
          next: "c1_shop"
        },
        c1_react_panic: {
          speaker: "narrator", bg: "phone",
          text: "Your heart does a backflip. Your thumbs do not. It takes four tries to spell \"can't\" correctly.",
          next: "c1_shop"
        },
        c1_react_armor: {
          speaker: "narrator", bg: "phone",
          text: "You don't own armor, so you iron your best shirt. Twice. It counts.",
          next: "c1_shop"
        },

        /* ---- The flower shop ---- */
        c1_shop: {
          speaker: "narrator", bg: "florist",
          text: "You arrive at the Enchanted Flower Stall. An ancient florist peers at you over tiny spectacles.",
          next: "c1_shop_ask"
        },
        c1_shop_ask: {
          speaker: "florist", bg: "florist",
          text: "Ah. A first date. I can smell the nerves from here. What will it be, young knight?",
          choices: [
            { text: "🌹 Red roses — classic and bold", set: { flowers: "red roses" }, next: "c1_shop_done" },
            { text: "🌻 Sunflowers — bright, like her", set: { flowers: "sunflowers" }, next: "c1_shop_done" },
            { text: "🌷 Tulips — sweet but not too much", set: { flowers: "tulips" }, next: "c1_shop_done" },
            { text: "💐 A little bit of everything", set: { flowers: "wildflowers" }, next: "c1_shop_done" }
          ]
        },
        c1_shop_done: {
          speaker: "florist", bg: "florist",
          text: "{Flowers}. A fine choice. But guard them well. The road to Uchi is perilous, and the geese are restless this time of year.",
          next: "c1_stable"
        },

        /* ---- Saddle up ---- */
        c1_stable: {
          speaker: "narrator", bg: "stable",
          text: "6:41 PM. Nineteen minutes. Your trusty steed stamps the ground impatiently.",
          next: "c1_biscuit"
        },
        c1_biscuit: {
          speaker: "biscuit", bg: "stable",
          text: "Neigh. (Translation: Get on. We are going to be late.)",
          next: "c1_ride_intro"
        },
        c1_ride_intro: {
          speaker: "narrator", bg: "road",
          text: "Ride to Uchi! Press SPACE or tap to JUMP over things on the road. Don't jump into the birds overhead! Every hit costs part of the bouquet.",
          choices: [ { text: "🐎 Ride!", next: "c1_ride" } ]
        },
        c1_ride: { type: "ride", next: "c1_arrive" },

        /* ---- Arrival depends on how the bouquet survived ---- */
        c1_arrive: {
          branch: [
            { if: "bouquet >= 3", go: "c1_arrive_perfect" },
            { if: "bouquet >= 1", go: "c1_arrive_ok" },
            { else: "c1_arrive_stems" }
          ]
        },
        c1_arrive_perfect: {
          speaker: "narrator", bg: "uchi",
          text: "You pull up to Uchi at 6:59 PM. The {flowers} are flawless. Not a single petal lost. Biscuit looks smug.",
          next: "c1_pov_ana"
        },
        c1_arrive_ok: {
          speaker: "narrator", bg: "uchi",
          text: "You pull up to Uchi at 7:00 PM sharp. The {flowers} are a little windswept, but honestly? It gives them character.",
          next: "c1_pov_ana"
        },
        c1_arrive_stems: {
          speaker: "narrator", bg: "uchi",
          text: "You pull up to Uchi at 7:01 PM, clutching what used to be {flowers}. It is now mostly stems. A goose is wearing one of the petals.",
          next: "c1_pov_ana"
        },

        /* ---- Switch to Ana ---- */
        c1_pov_ana: {
          type: "perspective", who: "ana",
          text: "Meanwhile, inside Uchi...",
          next: "c1_ana_wait"
        },
        c1_ana_wait: {
          speaker: "narrator", bg: "uchi",
          text: "Ana sits at a table, sipping water and absolutely not checking the door every eleven seconds. What do you do while you wait?",
          choices: [
            { text: "Check the time (again)", next: "c1_ana_time" },
            { text: "Order edamame. Strategically.", next: "c1_ana_edamame" },
            { text: "Look out the window", roll: { who: "ana", stat: "WIS", dc: 10, success: "c1_ana_spot", fail: "c1_ana_nospot" } }
          ]
        },
        c1_ana_time: {
          speaker: "ana", bg: "uchi",
          text: "6:59... If he's late, he'd better have a really good story.",
          next: "c1_ana_hooves"
        },
        c1_ana_edamame: {
          speaker: "narrator", bg: "uchi",
          text: "The edamame arrives. You now have a snack AND something to do with your hands. Flawless strategy.",
          next: "c1_ana_hooves"
        },
        c1_ana_spot: {
          speaker: "ana", bg: "uchi",
          text: "Wait. Is that... a man on a horse? Holding {flowers}? ...Oh no. Oh, he's cute.",
          next: "c1_ana_hooves"
        },
        c1_ana_nospot: {
          speaker: "narrator", bg: "uchi",
          text: "You see a parking lot and a very confused pigeon. Nothing to report.",
          next: "c1_ana_hooves"
        },
        c1_ana_hooves: {
          speaker: "narrator", bg: "uchi",
          text: "The sound of hooves echoes outside. The whole restaurant goes quiet. The door swings open...",
          next: "c1_pov_cam"
        },

        /* ---- Back to Cameron: the big moment ---- */
        c1_pov_cam: {
          type: "perspective", who: "cameron",
          text: "Back to Cameron...",
          next: "c1_see_her"
        },
        c1_see_her: {
          speaker: "narrator", bg: "uchi",
          text: "There she is. Ana. Somehow even prettier than her pictures. Your heart rolls a natural 20. Your mouth will have to make its own check.",
          choices: [
            { text: "Hand them over: \"These are for you.\"",
              roll: { who: "cameron", stat: "CHA", dc: 8, success: "c1_simple_win", fail: "c1_simple_fail" } },
            { text: "Kneel dramatically and present the {flowers}",
              roll: { who: "cameron", stat: "CHA", dc: 13, success: "c1_kneel_win", fail: "c1_kneel_fail" } },
            { text: "Open with a sushi pun",
              roll: { who: "cameron", stat: "CHA", dc: 16, success: "c1_pun_win", fail: "c1_pun_fail" } },
            { text: "🎻 Serenade her (Bard only)", if: "cameronClass == Bard",
              roll: { who: "cameron", stat: "CHA", dc: 11, success: "c1_song_win", fail: "c1_song_fail" } },
            { text: "🔮 Make the flowers sparkle with magic (Wizard only)", if: "cameronClass == Wizard",
              roll: { who: "cameron", stat: "INT", dc: 11, success: "c1_magic_win", fail: "c1_magic_fail" } },
            { text: "🛡️ Swear a solemn oath to be a great date (Paladin only)", if: "cameronClass == Paladin",
              roll: { who: "cameron", stat: "CON", dc: 10, success: "c1_oath_win", fail: "c1_oath_fail" } }
          ]
        },

        c1_simple_win: {
          speaker: "cameron", bg: "uchi",
          text: "Hi. These are for you.",
          next: "c1_ana_flowers"
        },
        c1_simple_fail: {
          speaker: "cameron", bg: "uchi",
          text: "Hi. These are for... me. For YOU. From me. Hi.",
          next: "c1_ana_flowers"
        },
        c1_kneel_win: {
          speaker: "narrator", bg: "uchi",
          text: "You drop to one knee like a knight returning from a quest and present the {flowers}. A nearby table applauds. Ana covers her face, laughing.",
          next: "c1_ana_flowers"
        },
        c1_kneel_fail: {
          speaker: "narrator", bg: "uchi",
          text: "You drop to one knee... and keep going, gracefully sliding into a full sit on the floor. You present the {flowers} from down there. Ana is laughing so hard she has to hold the table.",
          next: "c1_ana_flowers"
        },
        c1_pun_win: {
          speaker: "cameron", bg: "uchi",
          text: "I'd tell you a sushi pun, but it might be a little... raw. Anyway, these are for you.",
          next: "c1_ana_flowers"
        },
        c1_pun_fail: {
          speaker: "cameron", bg: "uchi",
          text: "You look... uh... very... sushi tonight. Wait. No. These are for you.",
          next: "c1_ana_flowers"
        },

        c1_song_win: {
          speaker: "narrator", bg: "uchi",
          text: "You sing four bars of an original song called \"Ana (Please Like These {Flowers})\". The sushi chefs harmonize. Ana is blushing.",
          next: "c1_ana_flowers"
        },
        c1_song_fail: {
          speaker: "narrator", bg: "uchi",
          text: "Your voice cracks on the first note. You commit anyway. Ana is laughing, but in a way that says she'll be humming it later.",
          next: "c1_ana_flowers"
        },
        c1_magic_win: {
          speaker: "narrator", bg: "uchi",
          text: "With a wave of your hand, the {flowers} shimmer with tiny lights. Ana's eyes go wide. Okay, that was actually really cool.",
          next: "c1_ana_flowers"
        },
        c1_magic_fail: {
          speaker: "narrator", bg: "uchi",
          text: "You wave your hand. The {flowers} now smell faintly of soy sauce. Ana insists it's an improvement.",
          next: "c1_ana_flowers"
        },
        c1_oath_win: {
          speaker: "cameron", bg: "uchi",
          text: "I solemnly swear to ask good questions, share my edamame, and walk you to your car. These are for you.",
          next: "c1_ana_flowers"
        },
        c1_oath_fail: {
          speaker: "cameron", bg: "uchi",
          text: "I solemnly swear to... uh... be... here. At dinner. With you. These are for you.",
          next: "c1_ana_flowers"
        },

        /* ---- Ana's reaction depends on the bouquet ---- */
        c1_ana_flowers: {
          branch: [
            { if: "bouquet >= 1", go: "c1_ana_loves" },
            { else: "c1_ana_stems" }
          ]
        },
        c1_ana_loves: {
          speaker: "ana", bg: "uchi",
          text: "You actually brought me {flowers}. ...Okay, you're off to a really good start.",
          next: "c1_dinner"
        },
        c1_ana_stems: {
          speaker: "ana", bg: "uchi",
          text: "...Are these stems?",
          next: "c1_stems_2"
        },
        c1_stems_2: {
          speaker: "cameron", bg: "uchi",
          text: "There were flowers. There was a goose. It's a long story.",
          next: "c1_stems_3"
        },
        c1_stems_3: {
          speaker: "ana", bg: "uchi",
          text: "I want to hear the whole thing. Sit down. I love them.",
          next: "c1_dinner"
        },

        /* ---- Dinner & ending ---- */
        c1_dinner: {
          speaker: "narrator", bg: "night",
          text: "The night goes by in a blur of sushi, laughter, and conversation that feels like it's been going on for years. Before you know it, the restaurant is closing.",
          next: "c1_goodbye"
        },
        c1_goodbye: {
          speaker: "ana", bg: "night",
          text: "So... when can you bring me flowers again?",
          next: "c1_goodbye_2"
        },
        c1_goodbye_2: {
          speaker: "cameron", bg: "night",
          text: "Every chance I get.",
          next: "c1_end"
        },
        c1_end: {
          type: "end",
          title: "Chapter 1 Complete",
          text: "Quest reward: a second date ✦\nAchievement unlocked: Delivered the flowers.",
          teaser: "Chapter 2: Coming soon..."
        }
      }
    }

    /* To add Chapter 2, put a comma after the } above and copy the chapter shape:
    ,{
      number: 2,
      title: "Your chapter title",
      start: "c2_open",
      scenes: { c2_open: { speaker: "narrator", text: "...", next: "..." } }
    }
    */
  ],

  /* ---------------- HORSEBACK RIDE SETTINGS ---------------- */
  ride: {
    seconds: 35,           // how long the ride lasts
    bouquetMax: 3,         // how many hits the flowers can take
    groundObstacles: ["🪵", "🚧", "🛒", "🦆", "🚲"],   // jump over these
    airObstacles: ["🐦", "🕊️"],                        // DON'T jump into these
    hitLines: [
      "A petal flies away!",
      "A goose stole a petal!",
      "The flowers are fine. Mostly.",
      "Biscuit says sorry.",
      "Ow! (The flowers, not you.)"
    ],
    finishLine: "You made it to Uchi!"
  }
};
