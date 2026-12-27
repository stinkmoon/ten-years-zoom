// How each series hangs, seen from outside and opened. Worked out from the pictures (hue, lightness, ground, shape, weight)
// and then arranged by eye. The numbers are his own numbers in the series; the series pages and the index keep his order.
//
// rows: from outside, row by row. A list is a row; { stack: [...] } is a small pile of rows inside a row. Every row runs from edge to edge.
// open: the same order when the series is opened, with the pictures that were held back in their places.
// gap: white between pictures in a row, in parts of the width of the field.

export const HANG = {
  // Kobe keeps his own order. From outside his portrait stands in the middle; opened it is the first picture, on a wide screen in three rows of five.
  'kobe': { wide: [5, 5, 5] },
  // Three faces first (berries with eyes, a cake, a set of teeth). Then what lies flat on white, from violet to yellow, and the
  // two hands that share one wall. Then the uprights, from brown and white through green and blue to black and fire.
  'still-lifes': {
    rows: [[1, 24, 25], [11, 10, 12, 23, 13, 14], [16, 19, 15, 21, 22, 20, 17, 18]], gap: .013,
    open: [1, 24, 25, 9, 8, 6, 3, 5, 4, 11, 10, 12, 23, 13, 14, 7, 16, 19, 15, 21, 22, 20, 17, 18, 2],
  },
  // From white to black: thin uprights on white, dry plants, grey air, clouds, blue sky, then the dark ones.
  'removed-vantage-point': {
    grid: [6, 4], gap: .006,
    open: [7, 5, 6, 12, 11, 14, 13, 21, 3, 4, 16, 15, 20, 19, 2, 1, 10, 17, 18, 24, 9, 8, 22, 23],
  },
  // Colour first, then grey. The seven coloured panels and the candy above, the grey bubbles as a strip below. Between them the pink ring,
  // three from orange to black and white, the last of them the two parts of Dorsal Simultanagnosia, which are one picture and never hang apart, and the one black picture as a weight at the right.
  'for-the-eye': {
    rows: [[1, 3], [7, { stack: [[5, 4], [6]] }, 8], [2]], gap: .012,
    open: [1, 3, 7, 5, 4, 6, 8, 2],
  },
  // Its titles are dates, so it hangs in date order. Eleven do not fill a grid; the last two are held back from outside.
  'sunsets-in-venice': {
    grid: [3, 3], gap: .01, held: [10, 11],
    open: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
  // The outline gets looser and the weight grows: heart, star, head, two heaps, a knot, then film from edge to edge.
  'nobody-shoots-film-this-way': {
    rows: [[8, 2, 1, 4, 3], [7, 6, 5]], gap: .004,
    open: [8, 2, 1, 4, 3, 7, 6, 5],
  },
};

// The long series keep their order. From outside only full rows and columns: 60 by 36 days in 10 Years, 22 by 11 in Check Ins (all 242), 19 by 21 portraits.
export const DAYS = { 'ten-years': [60, 36, .02], 'check-ins': [22, 11, .05] }, FACES = [19, 21];      // the third number: white between two pictures, in parts of a picture's width

// The ground behind an opened picture. A studio ground goes on past the edge of the picture; the sunsets stand on the black of their
// own silhouettes; a sky gets a pale tint of itself. 10 Years and Check Ins are always on white.
export const TONES = {
  'still-lifes': ["#62e0cd", "#0b0b0b", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#ffffff", "#fefefe", "#fdfdfd", "#fdfdfd", "#fbfbfb", "#fdfdfd", "#fdfefe", "#fdfdfd", "#000000", "#060100", "#fdfdfd", "#ffffff", "#eef0f7", "#e3e9f7", "#fcfcfc", "#ededed", "#000000"],
  'kobe': ["#ffffff", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#ffffff", "#ffffff", "#fdfdfd", "#ffffff", "#ffffff", "#ffffff", "#ffffff", "#fdfdfd", "#fbfcfe", "#fbfcfe", "#fcfcfc"],
  'removed-vantage-point': ["#e6ebf5", "#e6ebf5", "#eceef1", "#eceef2", "#fafafa", "#fcfcfc", "#fdfdfd", "#171717", "#0c1012", "#e6f4f5", "#ffffff", "#ffffff", "#ffffff", "#ffffff", "#e6eef5", "#eeeeec", "#e6edf5", "#e6edf5", "#e6eff5", "#e8eef3", "#e7e7e7", "#1c1c1c", "#1c1c1c", "#e6ecf5"],
  'for-the-eye': ["#ffffff", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#0b0b0b"],
  'sunsets-in-venice': ["#100c0a", "#100a0c", "#0a0d10", "#100c0a", "#0f0a10", "#100a0b", "#100a0e", "#0a0c10", "#100a0b", "#100c0a", "#100a0b"],
  'nobody-shoots-film-this-way': ["#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfd", "#fdfdfc", "#fdfdfd", "#fdfdfd", "#fefefe"],
  'counter-portraits': '#121212',
  'good-trees': '#ffffff',      // white, so that the black film edges show
  'ten-years': '#ffffff',
  'check-ins': '#ffffff',
};

// The larger copies in img/big, in pixels. Loaded only for an opened picture. The three that are missing here exist in one size only.
export const BIG = {
  'blueberreyes-01.jpg': [1200, 1800],
  'still-lifes-01.jpg': [1600, 1200],
  'still-lifes-02.jpg': [943, 1200],
  'still-lifes-03.jpg': [943, 1200],
  'still-lifes-04.jpg': [900, 1200],
  'still-lifes-05.jpg': [1800, 1145],
  'dorsal-simultanagnosia.jpg': [1800, 1200],
  'still-lifes-10.jpg': [1600, 1200],
  'still-lifes-11.jpg': [1800, 1200],
  'still-lifes-12.jpg': [1600, 1200],
  'still-lifes-13.jpg': [900, 1200],
  'still-lifes-14.jpg': [900, 1200],
  'still-lifes-15.jpg': [900, 1200],
  'still-lifes-16.jpg': [800, 1200],
  'still-lifes-17.jpg': [896, 1200],
  'still-lifes-18.jpg': [900, 1200],
  'still-lifes-19.jpg': [800, 1067],
  'still-lifes-20.jpg': [800, 1067],
  'still-lifes-21.jpg': [800, 1067],
  'still-lifes-22.jpg': [800, 1067],
  'still-lifes-23.jpg': [1600, 1200],
  'still-lifes-25.jpg': [800, 1067],
  'kobe-01.jpg': [1200, 1200],
  'kobe-02.jpg': [800, 1067],
  'kobe-03.jpg': [800, 1067],
  'kobe-04.jpg': [800, 1067],
  'kobe-05.jpg': [800, 1067],
  'kobe-06.jpg': [800, 1068],
  'kobe-07.jpg': [800, 1067],
  'kobe-08.jpg': [800, 1067],
  'kobe-09.jpg': [800, 1067],
  'kobe-10.jpg': [800, 1067],
  'kobe-11.jpg': [800, 1067],
  'kobe-12.jpg': [800, 1067],
  'kobe-13.jpg': [800, 1067],
  'kobe-14.jpg': [800, 1067],
  'kobe-15.jpg': [800, 1067],
  'removed-vantage-point-01.jpg': [800, 1067],
  'removed-vantage-point-02.jpg': [800, 1067],
  'removed-vantage-point-03.jpg': [800, 1067],
  'removed-vantage-point-04.jpg': [800, 1067],
  'removed-vantage-point-05.jpg': [800, 1067],
  'removed-vantage-point-06.jpg': [800, 1067],
  'removed-vantage-point-07.jpg': [800, 1067],
  'removed-vantage-point-08.jpg': [800, 1067],
  'removed-vantage-point-09.jpg': [800, 1067],
  'removed-vantage-point-10.jpg': [800, 1067],
  'removed-vantage-point-11.jpg': [800, 1067],
  'removed-vantage-point-12.jpg': [800, 1067],
  'removed-vantage-point-13.jpg': [800, 1067],
  'removed-vantage-point-14.jpg': [800, 1067],
  'removed-vantage-point-15.jpg': [800, 1067],
  'removed-vantage-point-16.jpg': [800, 1067],
  'removed-vantage-point-17.jpg': [800, 1067],
  'removed-vantage-point-18.jpg': [800, 1067],
  'removed-vantage-point-19.jpg': [800, 1067],
  'removed-vantage-point-20.jpg': [800, 1067],
  'removed-vantage-point-21.jpg': [800, 1067],
  'removed-vantage-point-22.jpg': [800, 1067],
  'removed-vantage-point-23.jpg': [800, 1067],
  'removed-vantage-point-24.jpg': [800, 1067],
  'sunsets-in-venice-01.jpg': [1800, 1200],
  'sunsets-in-venice-02.jpg': [1800, 1200],
  'sunsets-in-venice-03.jpg': [1800, 1200],
  'sunsets-in-venice-04.jpg': [1800, 1200],
  'sunsets-in-venice-05.jpg': [1800, 1200],
  'sunsets-in-venice-06.jpg': [1800, 1200],
  'sunsets-in-venice-07.jpg': [1800, 1200],
  'sunsets-in-venice-08.jpg': [1800, 1200],
  'sunsets-in-venice-09.jpg': [1800, 1200],
  'sunsets-in-venice-10.jpg': [1800, 1200],
  'sunsets-in-venice-11.jpg': [1800, 1200],
  'nobody-shoots-film-this-way-01.jpg': [1350, 1800],
  'nobody-shoots-film-this-way-02.jpg': [1350, 1800],
  'nobody-shoots-film-this-way-03.jpg': [1350, 1800],
  'nobody-shoots-film-this-way-04.jpg': [1350, 1800],
  'nobody-shoots-film-this-way-05.jpg': [1350, 1800],
  'nobody-shoots-film-this-way-06.jpg': [1350, 1800],
  'nobody-shoots-film-this-way-07.jpg': [1350, 1800],
  'nobody-shoots-film-this-way-08.jpg': [1350, 1800],
};
