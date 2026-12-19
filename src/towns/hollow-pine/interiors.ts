import type { TownInteriors } from '../types';

/* Hollow Pine interiors: rooms, contents, beds and the reason for each building's place.
   Room: [name, width share, what is inside, beds]. Rows run from the front (street side) to the back.
   Blender layouts fix furniture placement for converted buildings. See docs/architecture/interiors.md. */
export const interiors: TownInteriors = {
  visitors: [
    [
      'Miners from the upper diggings',
      '6 to 10',
      'Saturday nights',
      'They come down to the Pine Knot to drink and play cards, buy supplies at the store, and see the doctor. Some take a lodge bed, the rest walk back up by lantern.',
    ],
    [
      'The mail sled',
      '1 or 2',
      'Once a week',
      'The driver leaves his team at the livery, sleeps one night at the lodge and leaves with the outgoing mail.',
    ],
    [
      'Loggers',
      '4 to 6',
      'Winter',
      'They cut on the east slope and sell logs to the sawmill. They camp in the woods near the antler circle, and they do not like it.',
    ],
    [
      'A fur buyer and a circuit judge',
      '1 or 2',
      'Spring and autumn',
      'They rent a lodge room for a week. The judge holds court in the saloon card room, and the sheriff keeps the cells ready.',
    ],
  ],
  buildings: {
    'Hollow Pine lodge': {
      building: 'hollow-pine-lodge',
      role: 'Lodge and meals',
      why: 'It is the first big house on the street from the north road. Travellers come in cold and see its lit windows first. The livery is at the far end, so guests walk the whole street past the store and the saloon.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.55,
              r: [
                [
                  'Dining hall',
                  0.62,
                  'Long table with benches, a big stove, antlers on the wall, a clock, a sideboard of plates.',
                  0,
                ],
                [
                  'Front desk',
                  0.38,
                  'Counter, key board, coat hooks, the register. The stairs go up here.',
                  0,
                ],
              ],
            },
            {
              h: 0.45,
              r: [
                [
                  'Kitchen',
                  0.5,
                  'Iron range, cupboard of plates, pots on a rail, a work table, a water barrel.',
                  0,
                ],
                [
                  'Ma Lindqvist',
                  0.5,
                  'One bed, a chest, her late husband\u2019s rifle on the wall, a warm stove pipe.',
                  1,
                ],
              ],
            },
          ],
        },
        {
          n: 'Upper floor',
          rows: [
            {
              h: 0.5,
              r: [
                ['Room A', 0.5, 'Two beds for travellers, a wash stand, a rag rug.', 2],
                ['Room B', 0.5, 'Two beds, a wash stand.', 2],
              ],
            },
            {
              h: 0.5,
              r: [
                ['Room C', 0.5, 'One bed for a long-stay guest.', 1],
                ['Drying room', 0.5, 'Wet coats and boots hang on racks round the stove.', 0],
              ],
            },
          ],
        },
      ],
    },
    'Store and post office': {
      building: 'store-and-post-office',
      role: 'Trade and mail',
      why: 'It stands next to the lodge. Mail comes in on the sled to the lodge door and crosses to the post window in a minute. The family lives upstairs to guard the goods.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.6,
              r: [
                [
                  'Shop',
                  0.68,
                  'Counter with a scale, shelves of flour, coffee, nails, wool socks, lamp oil and ore pans, a cracker barrel and two chairs by the stove.',
                  0,
                ],
                [
                  'Post office',
                  0.32,
                  'Pigeon holes, a small counter, mail sacks, a notice board.',
                  0,
                ],
              ],
            },
            {
              h: 0.4,
              r: [
                [
                  'Storeroom',
                  0.55,
                  'Crates, barrels and sacks from the last wagon before the snow.',
                  0,
                ],
                ['Kitchen', 0.45, 'Range, cupboard, table. The stairs go up from here.', 0],
              ],
            },
          ],
        },
        {
          n: 'Upper floor',
          rows: [
            {
              h: 0.55,
              r: [
                ['The Haugens', 0.55, 'One wide bed, a chest, a picture of the old country.', 2],
                ['Grandmother', 0.45, 'One bed by the warm stove pipe.', 1],
              ],
            },
            {
              h: 0.45,
              r: [['Box room', 1, 'Linen, winter clothes, the store\u2019s spare stock.', 0]],
            },
          ],
        },
      ],
    },
    'Sheriff and jail': {
      building: 'sheriff-and-jail',
      role: 'Law',
      why: 'It stands in the middle of the west row, straight across from the saloon. From the office window the sheriff sees the saloon door all night.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.55,
              r: [
                [
                  'Office',
                  1,
                  'Desk with a lamp, rifle rack, notice board of wanted men, a stove and the key ring.',
                  0,
                ],
              ],
            },
            {
              h: 0.45,
              r: [
                ['Cell 1', 0.32, 'A cot and a bucket behind iron bars.', 0],
                ['Cell 2', 0.3, 'A cot behind iron bars.', 0],
                [
                  'Quarters',
                  0.38,
                  'Two beds for the sheriff and his deputy, a rifle on the wall.',
                  2,
                ],
              ],
            },
          ],
        },
      ],
    },
    'Doctor and barber': {
      building: 'doctor-and-barber',
      role: 'Doctor and barber',
      why: 'It stands between the jail and the school. Miners hurt at the mine come down the street, and the doctor can reach the school or the jail in a few steps.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.55,
              r: [
                [
                  'Barber shop',
                  0.5,
                  'Barber chair, mirror and wash stand, a shelf of tonics, a waiting chair, a stove.',
                  0,
                ],
                ['Surgery', 0.5, 'Exam table, a glass cabinet of bottles, a desk with a lamp.', 0],
              ],
            },
            {
              h: 0.45,
              r: [
                ['Bedroom', 1, 'One wide bed for Doc Ames and his wife, a chest, a wash stand.', 2],
              ],
            },
          ],
        },
      ],
    },
    Schoolhouse: {
      building: 'schoolhouse',
      role: 'School and meeting hall',
      why: 'It stands near the middle of town, away from the saloon. On Sundays without a pastor it is also the meeting hall. Its bell rings for school, for fire and for a lost child in the snow.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.74,
              r: [
                [
                  'Classroom',
                  1,
                  'Rows of desks, a blackboard, the teacher\u2019s desk, a globe, a big stove.',
                  0,
                ],
              ],
            },
            {
              h: 0.26,
              r: [
                ['Teacher\u2019s room', 0.55, 'One bed for Miss Holm, a wash stand, books.', 1],
                ['Cloakroom', 0.45, 'Coat hooks, boots, the wood box.', 0],
              ],
            },
          ],
        },
      ],
    },
    'Livery stable': {
      building: 'livery-stable',
      role: 'Horses and sleds',
      why: 'It stands at the south end of the west row, the last building before the bridge road. Teams come in from the valley road and stop here first. The corral climbs the slope behind it.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.7,
              r: [['Stalls', 1, 'Five stalls with horses, hay bales, feed boxes, a sled.', 0]],
            },
            {
              h: 0.3,
              r: [
                ['Tack room', 0.5, 'Saddles and harness on racks, shelves of tack.', 0],
                ['Hostler\u2019s room', 0.5, 'One bed for old Lars, a stove.', 1],
              ],
            },
          ],
        },
      ],
    },
    'Pine Knot saloon': {
      building: 'pine-knot-saloon',
      role: 'Saloon',
      why: 'It stands at the north end of the east row, opposite the lodge, so every traveller and every miner from the diggings passes its door. The sheriff watches it from across the street.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.62,
              r: [
                [
                  'Bar room',
                  1,
                  'Long bar with a mirror and bottles, round tables, a piano, a card table, a stove and antlers.',
                  0,
                ],
              ],
            },
            {
              h: 0.38,
              r: [
                ['Kitchen', 0.5, 'Range, pots, a table for the cook.', 0],
                ['Storeroom', 0.5, 'Whiskey, beer kegs, crates. The stairs go up here.', 0],
              ],
            },
          ],
        },
        {
          n: 'Upper floor',
          rows: [
            {
              h: 0.5,
              r: [
                ['Owner\u2019s room', 0.5, 'One bed for Big Nils, the strong box under it.', 1],
                ['Barman\u2019s room', 0.5, 'One bed.', 1],
              ],
            },
            {
              h: 0.5,
              r: [
                ['Cook\u2019s room', 0.5, 'One bed.', 1],
                [
                  'Card room',
                  0.5,
                  'Private card table for the high game and the judge\u2019s court.',
                  0,
                ],
              ],
            },
          ],
        },
      ],
    },
    'Assay and mine office': {
      building: 'assay-and-mine-office',
      role: 'Mine business',
      why: 'It stands next to the saloon on the east row, on the path the miners take down from the diggings. They weigh their ore here first, then walk next door to spend the money.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.6,
              r: [
                [
                  'Assay room',
                  0.6,
                  'Desk, small furnace, a scale on a table, shelves of ore samples.',
                  0,
                ],
                ['Mine office', 0.4, 'Desk with claim maps, a safe, a notice board.', 0],
              ],
            },
            { h: 0.4, r: [['Assayer\u2019s room', 1, 'One bed for Mr. Dahl, a stove.', 1]] },
          ],
        },
      ],
    },
    Smithy: {
      building: 'smithy',
      role: 'Work and home',
      why: 'It stands in the middle of the east row. The sawmill, the mine carts and the sleds all need iron work. Its fire is far from the lodge and the store.',
      fl: [
        {
          n: 'Forge',
          rows: [
            {
              h: 0.65,
              r: [
                [
                  'Forge',
                  0.65,
                  'Stone forge with a hood, anvil, bellows, quench trough, tools on the wall.',
                  0,
                ],
                ['Tool wall', 0.35, 'Saw blades waiting for the file, chain, cart wheels.', 0],
              ],
            },
            {
              h: 0.35,
              r: [
                ['Coal and iron', 1, 'Charcoal sacks, bar iron. A ladder goes up to the loft.', 0],
              ],
            },
          ],
        },
        {
          n: 'Loft',
          rows: [
            {
              h: 1,
              r: [['Loft', 1, 'Two beds for the smith and his son, warm from the forge below.', 2]],
            },
          ],
        },
      ],
    },
    Bunkhouse: {
      building: 'bunkhouse',
      role: 'Lodging',
      why: 'It stands next to the sawmill, so the hands walk to work in the dark without crossing the street.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.45,
              r: [['Stove room', 1, 'Big stove, a card table, a wood box, wet boots.', 0]],
            },
            { h: 0.55, r: [['Bunks', 1, 'Two double bunks and one single for five hands.', 5]] },
          ],
        },
      ],
    },
    Sawmill: {
      building: 'sawmill',
      role: 'Work',
      why: 'It stands on the river bank so the water wheel can drive the saw. A flume brings faster water from upstream.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.62,
              r: [
                [
                  'Saw floor',
                  1,
                  'Log carriage and a circular saw. A belt runs from the wheel shaft.',
                  0,
                ],
              ],
            },
            {
              h: 0.38,
              r: [
                ['Lumber stacks', 0.6, 'Boards drying under the roof.', 0],
                ['Filing room', 0.4, 'Saw files, spare teeth, oil.', 0],
              ],
            },
          ],
        },
      ],
    },
    'Widow Carr\u2019s cabin': {
      building: 'widow-carrs-cabin',
      role: 'Home',
      why: 'It stands between the street and the river, close to the bridge road. The widow sells eggs to everyone who passes.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.5,
              r: [
                [
                  'Kitchen and living',
                  1,
                  'Stone hearth, table, rocking chair, a hen box by the warm wall.',
                  0,
                ],
              ],
            },
            {
              h: 0.5,
              r: [
                ['Widow Carr', 0.45, 'One bed.', 1],
                ['Son and wife', 0.55, 'One wide bed and a cradle for the baby on the way.', 2],
              ],
            },
          ],
        },
      ],
    },
    'Cabin of the Olsens': {
      building: 'cabin-of-the-olsens',
      role: 'Home',
      why: 'It stands on its own levelled pad above the street, with a stone base on the downhill side. The family wanted a view of the valley.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.55,
              r: [
                ['Main room', 1, 'Stone hearth, loom, table, skis and snowshoes by the door.', 0],
              ],
            },
            {
              h: 0.45,
              r: [
                ['Parents', 0.5, 'One wide bed.', 2],
                ['Girls', 0.5, 'Two small beds.', 2],
              ],
            },
          ],
        },
      ],
    },
    'Cabin of Swede Pete': {
      building: 'cabin-of-swede-pete',
      role: 'Home',
      why: 'It stands highest on the slope, near the mine path. Pete and his brother walk to the mine in ten minutes.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 1,
              r: [
                ['One room', 1, 'Two bunks, a stove, ore samples on the shelf, a card table.', 2],
              ],
            },
          ],
        },
      ],
    },
    Chapel: {
      building: 'chapel',
      role: 'Church',
      why: 'It stands across the river on the east bank. The founders wanted the dead on the far side of the water.',
      fl: [
        {
          n: 'Ground floor',
          rows: [
            {
              h: 0.75,
              r: [['Nave', 1, 'Pews, an altar with candles, a small organ, a stove.', 0]],
            },
            {
              h: 0.25,
              r: [
                ['Pastor Nygaard', 0.5, 'One bed.', 1],
                ['Sexton', 0.5, 'One bed and the graveyard tools.', 1],
              ],
            },
          ],
        },
      ],
    },
  },
};
