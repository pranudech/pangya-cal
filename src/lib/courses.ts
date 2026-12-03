/** Tee→pin charts from pangya.wiki / pangya.eu (community data). elev null = distance only. */

export type Pin = { yards: number; elev: number | null };
export type Hole = { n: number; par: number; pins: Pin[] };
export type Course = { id: string; name: string; nameTh: string; holes: Hole[] };

function h(n: number, par: number, pins: [number, number | null][]): Hole {
  return {
    n,
    par,
    pins: pins.map(([yards, elev]) => ({ yards, elev })),
  };
}

/**
 * Blue Lagoon — cross-checked:
 * - yards: pangya.wiki ≈ Thai (mewsic/sahachart) ≈ pangya.eu (rounded)
 * - elev: pangya.wiki + pangya.eu (holes 1–3 exact)
 * - hole 11 pin3: wiki typo 264y → 364y (Thai mewsic)
 * - hole 5 pin2: wiki 490y vs Thai 493y → keep wiki (has elev)
 * - hole 18 pin3: wiki 425y vs Thai 427y → keep wiki (has elev)
 */
const blueLagoon: Course = {
  id: "blue-lagoon",
  name: "Blue Lagoon",
  nameTh: "บลู ลากูน",
  holes: [
    h(1, 4, [[415.96, -0.7], [417.11, -0.56], [425.17, -0.98]]),
    h(2, 3, [[224.42, -3.41], [227.72, -3.65], [230.83, -3.1]]),
    h(3, 4, [[368.4, 0.15], [371.59, 0.33], [381.1, 0.27]]),
    h(4, 4, [[369, -3.04], [371, -3.25], [375, -3.46]]),
    h(5, 5, [[486, -5.91], [490, -7.55], [507, -6.49]]),
    h(6, 3, [[215, -2.2], [216, -2.64], [226, -2.5]]),
    h(7, 5, [[485, -3.18], [488, -3.17], [490, -3.08]]),
    h(8, 4, [[416, -0.48], [426, -0.52], [430, -0.27]]),
    h(9, 4, [[383, 0.3], [383, 0.35], [388, 0.24]]),
    h(10, 3, [[283, -2.97], [289, -2.67], [291, -2.48]]),
    h(11, 4, [[356, -6.27], [357, -6.12], [364, -5.94]]),
    h(12, 5, [[543, -12.6], [544, -13.2], [554, -13.1]]),
    h(13, 4, [[428, -0.38], [442, -0.82], [443, -1.07]]),
    h(14, 4, [[425, -6.63], [441, -6.11], [441, -6.23]]),
    h(15, 5, [[261, -0.05], [270, -0.05], [279, -0.04]]),
    h(16, 3, [[220, -6.25], [231, -5.52], [236, -5.41]]),
    h(17, 4, [[416, -24.2], [417, -24.4], [439, -24.8]]),
    h(18, 4, [[409, -4.82], [415, -5.02], [425, -5.21]]),
  ],
};

/** Blue Water — holes 1–3 from pangya.eu; Front 4–9 elev from wiki; Back distance-only */
const blueWater: Course = {
  id: "blue-water",
  name: "Blue Water",
  nameTh: "บลู วอเตอร์",
  holes: [
    h(1, 4, [[409.21, -0.42], [437.83, -1.17], [446.24, -1.55]]),
    h(2, 3, [[213.31, -3.48], [227.83, -2.99], [235.75, -2.96]]),
    h(3, 4, [[378.73, -0.28], [391.71, -0.06], [398.29, -0.32]]),
    h(4, 4, [[376, -2.94], [379, -2.84], [392, -2.32]]),
    h(5, 5, [[507, -6.23], [507, -6.33], [509, -6.46]]),
    h(6, 3, [[235, -3.16], [239, -3.53], [243, -3.28]]),
    h(7, 5, [[506, -3.21], [507, -3.25], [512, -3.05]]),
    h(8, 4, [[434, -0.31], [439, -0.35], [445, -0.17]]),
    h(9, 4, [[383, 0.33], [395, 0.27], [401, 0.05]]),
    h(10, 3, [[292, null], [307, null], [310, null]]),
    h(11, 4, [[364, null], [371, null], [390, null]]),
    h(12, 5, [[533, null], [544, null], [558, null]]),
    h(13, 4, [[424, null], [439, null], [441, null]]),
    h(14, 4, [[457, null], [462, null], [472, null]]),
    h(15, 5, [[272, null], [283, null], [286, null]]),
    h(16, 3, [[227, null], [236, null], [246, null]]),
    h(17, 4, [[403, null], [442, null], [453, null]]),
    h(18, 4, [[405, null], [434, null], [444, null]]),
  ],
};

/** Sepia Wind — elev for 1–3 from pangya.eu; rest distance-only */
const sepiaWind: Course = {
  id: "sepia-wind",
  name: "Sepia Wind",
  nameTh: "ซีเปีย วินด์",
  holes: [
    h(1, 4, [[406.87, -7.17], [414.82, -7.77], [415.43, -7.52]]),
    h(2, 3, [[291.51, -7.2], [299.36, -7.21], [299.24, -7.53]]),
    h(3, 4, [[414.24, -1.76], [419.35, -1.4], [433.9, -1.33]]),
    h(4, 4, [[451, null], [464, null], [466, null]]),
    h(5, 5, [[473, null], [479, null], [485, null]]),
    h(6, 4, [[415, null], [429, null], [439, null]]),
    h(7, 3, [[231, null], [240, null], [245, null]]),
    h(8, 4, [[410, null], [421, null], [440, null]]),
    h(9, 5, [[487, null], [492, null], [499, null]]),
    h(10, 4, [[384, null], [387, null], [398, null]]),
    h(11, 5, [[584, null], [588, null], [591, null]]),
    h(12, 4, [[443, null], [447, null], [452, null]]),
    h(13, 3, [[224, null], [227, null], [236, null]]),
    h(14, 4, [[354, null], [372, null], [384, null]]),
    h(15, 4, [[413, null], [417, null], [424, null]]),
    h(16, 3, [[248, null], [255, null], [262, null]]),
    h(17, 5, [[474, null], [482, null], [484, null]]),
    h(18, 4, [[385, null], [395, null], [402, null]]),
  ],
};

/** Wind Hill — holes 1–3 with elev (pangya.eu); rest TBD */
const windHill: Course = {
  id: "wind-hill",
  name: "Wind Hill",
  nameTh: "วินด์ ฮิลล์",
  holes: [
    h(1, 4, [[423.17, -7.58], [434.48, -7.95], [437.68, -8.72]]),
    h(2, 3, [[303.07, -7.67], [311.76, -8.28], [319.69, -7.68]]),
    h(3, 4, [[438.98, -2.08], [444.01, -1.52], [448.43, -1.47]]),
  ],
};

/** Pink Wind — holes 1–3 (pangya.eu) */
const pinkWind: Course = {
  id: "pink-wind",
  name: "Pink Wind",
  nameTh: "พิงก์ วินด์",
  holes: [
    h(1, 4, [[337.78, -3.44], [352.09, -3.36], [356.74, -3.37]]),
    h(2, 3, [[211.21, -2.76], [223.29, -2.33], [231.31, -2.66]]),
    h(3, 4, [[364.78, -2.1], [373.38, -2.1], [377.85, -2.1]]),
  ],
};

/** Eastern Valley Front 9 (pang-ya.fandom) */
const easternValley: Course = {
  id: "eastern-valley",
  name: "Eastern Valley",
  nameTh: "อีสเทิร์น แวลลีย์",
  holes: [
    h(1, 4, [[388, -14.5], [396, -14.9], [402, -14.8]]),
    h(2, 5, [[514, -0.13], [515, -0.09], [521, -0.04]]),
    h(3, 3, [[198, -0.33], [204, -0.33], [204, -0.42]]),
    h(4, 4, [[401, -0.68], [407, -0.69], [408, -0.68]]),
    h(5, 4, [[366, -1.76], [373, -1.76], [373, -1.76]]),
    h(6, 4, [[386, 0.09], [389, 0.1], [390, 0.1]]),
    h(7, 5, [[480, -1.6], [488, -1.59], [493, -1.7]]),
    h(8, 3, [[258, -7.85], [267, -8.03], [269, -8.18]]),
    h(9, 4, [[290, -1.66], [294, -1.73], [299, -1.73]]),
  ],
};

/** West Wiz 1–3 (pangya.eu) */
const westWiz: Course = {
  id: "west-wiz",
  name: "West Wiz",
  nameTh: "เวสต์ วิซ",
  holes: [
    h(1, 4, [[368.53, -7.98], [371.49, -7.87], [380.57, -8.04]]),
    h(2, 3, [[207.44, -3.01], [211.23, -2.92], [220.86, -2.69]]),
    h(3, 4, [[426.87, -21.8], [431.13, -21.7], [443.03, -21.6]]),
  ],
};

export const COURSES: Course[] = [
  blueLagoon,
  blueWater,
  sepiaWind,
  windHill,
  pinkWind,
  easternValley,
  westWiz,
];

export function getCourse(id: string): Course | undefined {
  return COURSES.find((c) => c.id === id);
}
