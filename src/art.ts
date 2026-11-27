export function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
type Pt = [number, number]
export function poly(c: CanvasRenderingContext2D, pts: Pt[], color: string) {
  c.fillStyle = color
  c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fill()
}
export function crystal(purple = false) {
  const ca = canvas(48, 52),
    g = ca.getContext('2d')!,
    col = purple
      ? ['#cc8bff', '#b265ed', '#6d40b3', '#e5c2ff', '#8a4ff4']
      : ['#7afaff', '#32d8ec', '#167aaf', '#e5ffff', '#369ad3']
  poly(
    g,
    [
      [3, 42],
      [23, 32],
      [45, 42],
      [24, 51],
    ],
    '#132034',
  )
  poly(
    g,
    [
      [4, 38],
      [23, 29],
      [44, 38],
      [24, 47],
    ],
    '#30475a',
  )
  poly(
    g,
    [
      [4, 38],
      [24, 46],
      [24, 50],
      [4, 42],
    ],
    '#425568',
  )
  poly(
    g,
    [
      [24, 46],
      [44, 38],
      [44, 42],
      [24, 50],
    ],
    '#1e344d',
  )
  poly(
    g,
    [
      [8, 37],
      [23, 31],
      [40, 37],
      [24, 44],
    ],
    '#77929b',
  )
  poly(
    g,
    [
      [10, 37],
      [23, 32],
      [37, 37],
      [24, 42],
    ],
    col[2],
  )
  poly(
    g,
    [
      [14, 36],
      [23, 33],
      [33, 36],
      [24, 40],
    ],
    col[0],
  )
  const shard = (x: number, y: number, w: number, h: number) => {
    const tip: Pt = [x, y - h],
      left: Pt = [x - w, y - h * 0.43],
      right: Pt = [x + w, y - h * 0.4],
      bot: Pt = [x, y],
      mid: Pt = [x + 1, y - h * 0.38]
    poly(g, [tip, left, bot], col[1])
    poly(g, [tip, mid, bot], col[0])
    poly(g, [tip, right, mid], col[4])
    poly(g, [mid, right, bot], col[2])
    g.strokeStyle = col[3]
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(left[0], left[1])
    g.lineTo(tip[0], tip[1])
    g.lineTo(right[0], right[1])
    g.stroke()
  }
  shard(15, 36, 3, 12)
  shard(31, 36, 4, 17)
  shard(23, 39, 7, 33)
  g.fillStyle = col[3]
  g.fillRect(22, 9, 2, 2)
  g.fillRect(9, 17, 1, 3)
  g.fillRect(8, 18, 3, 1)
  g.fillRect(34, 10, 1, 2)
  return ca
}
export function toolArt(name: string) {
  const c = canvas(40, 40),
    g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  const pixel = (pts: Pt[], col: string) => poly(g, pts, col)
  if (name === 'move') {
    pixel(
      [
        [5, 23],
        [18, 14],
        [35, 21],
        [22, 31],
      ],
      '#344a55',
    )
    pixel(
      [
        [6, 21],
        [18, 14],
        [34, 20],
        [22, 27],
      ],
      '#899ba0',
    )
    pixel(
      [
        [10, 21],
        [18, 17],
        [29, 20],
        [22, 24],
      ],
      '#52677a',
    )
    pixel(
      [
        [11, 6],
        [30, 17],
        [22, 19],
        [19, 28],
      ],
      '#44324f',
    )
    pixel(
      [
        [11, 4],
        [29, 15],
        [20, 17],
        [17, 25],
      ],
      '#d9c2ff',
    )
    pixel(
      [
        [12, 6],
        [20, 16],
        [17, 21],
      ],
      '#9474cf',
    )
  } else if (name === 'eye') {
    pixel(
      [
        [6, 28],
        [26, 7],
        [33, 14],
        [12, 34],
      ],
      '#263346',
    )
    pixel(
      [
        [6, 27],
        [10, 31],
        [17, 24],
        [12, 21],
      ],
      '#a6753e',
    )
    pixel(
      [
        [10, 22],
        [23, 9],
        [29, 15],
        [15, 27],
      ],
      '#ddba76',
    )
    pixel(
      [
        [15, 17],
        [22, 10],
        [28, 15],
        [21, 22],
      ],
      '#6b929d',
    )
    pixel(
      [
        [16, 16],
        [23, 9],
        [26, 12],
        [19, 19],
      ],
      '#c7e9dc',
    )
    pixel(
      [
        [23, 6],
        [29, 5],
        [34, 9],
        [34, 14],
        [29, 18],
        [22, 12],
      ],
      '#cb9b59',
    )
    pixel(
      [
        [27, 7],
        [30, 7],
        [33, 10],
        [32, 13],
        [29, 14],
        [25, 10],
      ],
      '#65ddeb',
    )
  } else if (name === 'cube') {
    g.drawImage(crystal(true), 3, 0, 34, 38)
  } else if (name === 'link') {
    const ring = (x: number, y: number, col: string) => {
      pixel(
        [
          [x, y + 4],
          [x + 7, y],
          [x + 14, y + 4],
          [x + 14, y + 11],
          [x + 7, y + 15],
          [x, y + 11],
        ],
        col,
      )
      pixel(
        [
          [x + 3, y + 5],
          [x + 7, y + 3],
          [x + 11, y + 5],
          [x + 11, y + 9],
          [x + 7, y + 12],
          [x + 3, y + 9],
        ],
        '#242438',
      )
    }
    ring(5, 17, '#a181d6')
    ring(20, 6, '#d2b2f6')
    pixel(
      [
        [13, 22],
        [26, 11],
        [29, 14],
        [16, 25],
      ],
      '#d5c7f0',
    )
  } else {
    pixel(
      [
        [7, 28],
        [23, 7],
        [30, 10],
        [12, 34],
      ],
      '#777b94',
    )
    pixel(
      [
        [9, 28],
        [25, 7],
        [29, 9],
        [14, 31],
      ],
      '#c3c6dc',
    )
    pixel(
      [
        [17, 7],
        [23, 3],
        [33, 10],
        [30, 17],
        [25, 19],
        [16, 12],
      ],
      '#747685',
    )
    pixel(
      [
        [17, 7],
        [22, 4],
        [32, 10],
        [27, 14],
      ],
      '#c1c6c4',
    )
    pixel(
      [
        [16, 10],
        [26, 16],
        [25, 19],
        [15, 13],
      ],
      '#c69855',
    )
  }
  return c.toDataURL()
}
