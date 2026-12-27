package main

import "math"

// Cenários de gelo: Geleira Menor, Passo Gelado e Pico Eterno.

// iceOf é gelo azul com veios claros por dentro.
func iceOf(deep, light string) *Mat {
	a, b := hex(deep), hex(light)
	return &Mat{Bump: .5, F: func(s *Surf) {
		u, v := face(s)
		z := float64(s.Seed % 17)
		n := fbm(u*.04+z, v*.03, 5)
		s.Col = a.Lerp(b, clamp(n*1.1+.3*s.N.Z, 0, 1))
		s.Em = a.Mul(.12)
		s.Gloss, s.H = .7, n*5
		if e, _ := voronoi(u*.026+z, v*.017+u*.01, 9); e < .05 {
			s.Col = s.Col.Lerp(V{1, 1, 1}, .6*(1-e/.05))
		}
		if s.N.Z > .45 && n > .4 {
			s.Col, s.Gloss = hex("#eef8ff").Mul(.8+.3*n), 0
		}
	}}
}

func init() {
	const snow = "#e8f2fa"
	ice := iceOf("#3f86b8", "#b8e4f6")
	frost := func(tone string) Street {
		return Street{Earth: "#a8c0d4", Earth2: tone, Kind: "cobble", Stones: [3]string{"#90a4b8", "#7c90a8", "#a8b4c0"}, Gap: "#5c7894", Worn: "#d0e0ec", Cell: [2]float64{32, 21}, Half: 62}
	}
	pale := [2]string{"#8fb0c4", "#e0eef6"}

	// ---------- Geleira Menor ----------
	stageList["glacier"] = &Stage{Sun: V{-.58, .5, .64}, SunCol: V{1.12, 1.18, 1.3}, Sky: V{.44, .54, .72}, Fire: "#7ad8ff", Tint: "azul", Grass: pale, Haze: "#7aa4c8", FarHaze: "#8ab8d8", Fog: .34, Floor: frost("#dcecf6"),
		Near: func(p Pen) {
			p.cliffs(21, 93, 90, 230, .34, ice)
			igloo := func(q Pen, r float64) {
				brick := &Mat{Bump: .8, F: func(s *Surf) {
					lat := math.Asin(clamp(s.P.Z/r, 0, 1)) * r
					a := math.Atan2(s.P.Y, s.P.X) * r
					row := math.Floor(lat / (r * .2))
					w := r * .42
					u := a/w + row*.5
					e := math.Min(math.Min(u-math.Floor(u), 1-u+math.Floor(u))*w, (lat/(r*.2)-row)*r*.2)
					k := smooth(.5, 4, e)
					s.Col, s.H = hex("#7fa8c8").Lerp(hex("#e6f3fb").Mul(.86+.2*hash(int(math.Floor(u)), int(row), 3)), k), k*2
				}}
				q.Ball(r, r, r, brick, Plane{V{0, 0, -1}, 0})
				f := q.At(0, r*.9, 0)
				f.Arch(r*.9, r*.74, r*.6, 1, brick)
				f.At(0, r*.31, 0).Arch(r*.6, r*.54, 3, 1, hearth)
				f.At(0, r*.3, 0).ArchTrim(r*.62, r*.56, 8, 9, 1, stoneOf(snow, ""))
				f.At(0, r*.7, r*.4).Lit("light", r*2, "#ffb04a", .9)
			}
			igloo(p.At(420, -330, 0), 82)
			igloo(p.At(1930, -330, 0), 90)
			spires := func(q Pen, s float64) { // feixe de cristais de gelo
				for i := 0; i < 7; i++ {
					k := float64(i - 3)
					q.At(k*s*.26, 14*math.Mod(float64(i), 2), 0).Ry(k*11).Gem(s*(.17+.06*hash(i, 1, 4)), s*(1.5-.26*math.Abs(k)+.3*hash(i, 2, 4)), ice)
				}
				q.At(0, s*.5, s*.5).Lit("light", s*2, "#8fe0ff", .6)
			}
			spires(p.At(860, -330, 0), 130)
			spires(p.At(1500, -340, 0), 156)
			spires(p.At(2420, -330, 0), 140)
			q := p.At(1190, -340, 0) // arco natural
			for i := 0; i < 11; i++ {
				a := math.Pi * (float64(i) + .5) / 11
				q.At(math.Cos(a)*92, 0, math.Sin(a)*150).Ry(90-a*180/math.Pi).At(0, 0, -26).Crag(40, 62, ice)
			}
			m := p.At(2720, -330, 0) // mamute congelado
			m.Crag(120, 210, iceOf("#5aa0cc", "#c8ecfa"))
			m.At(-20, 96, 60).Tube(9, 3, bone, V{0, 0, 0}, V{-30, 14, -30}, V{-62, 20, -8}, V{-70, 20, 26})
			m.At(20, 96, 60).Tube(9, 3, bone, V{0, 0, 0}, V{30, 14, -30}, V{62, 20, -8}, V{70, 20, 26})
			for i, x := range []float64{120, 640, 1010, 1700, 2180, 2580} {
				p.At(x, -400+40*hash(i, 1, 94), 0).SnowPine(130 + 50*hash(i, 2, 94))
			}
			p.each([][2]float64{{250, -270}, {1340, -266}, {2260, -270}}, func(q Pen, i int) { q.Pool(86, 28, liquid("#3a86b4", "#c8f0ff", .1), stoneOf(snow, ""), "") })
			p.each([][2]float64{{560, -240}, {1080, -240}, {1660, -240}, {2090, -244}, {2820, -240}}, func(q Pen, i int) { q.Crystals(40, "#8fe0ff") })
			p.each([][2]float64{{330, -212}, {940, -212}, {1590, -212}, {2320, -212}}, func(q Pen, i int) { q.Torch(82) })
			p.At(760, -226, 0).Bones(30)
			p.At(1800, -226, 0).Bones(30)
			p.snowdrifts(80, 221)
		},
		Far: func(p Pen) {
			along(20, func(i int, x float64) {
				p.At(x, -120, -20).Crag(110+50*hash(i, 1, 95), 130+260*hash(i, 2, 95), ice)
				if hash(i, 3, 95) > .4 {
					p.At(x+80, 40, -20).SnowPine(80 + 50*hash(i, 4, 95))
				}
			})
		}}

	// ---------- Passo Gelado ----------
	rockS, fort, fortBig := cover(stoneOf("#6c7888", ""), snow, 10), cover(blocks("#7c8696", 34, 18, 1.7, .18), snow, 8), cover(blocks("#8a93a2", 40, 21, 1.8, .16), snow, 9)
	logS, roofS := cover(wood("#6e5140", 13, false), snow, 5), cover(woodTile, snow, 0)
	stageList["frozenPass"] = &Stage{Sun: V{-.62, .5, .56}, SunCol: V{1.3, 1.08, 1.06}, Sky: V{.46, .5, .72}, Fire: "#ffa850", Grass: pale, Haze: "#8294b8", FarHaze: "#94a4c8", Fog: .32, Floor: frost("#e4ecf6"),
		Near: func(p Pen) {
			p.cliffs(18, 103, 100, 250, .36, rockS)
			g := p.At(1440, -350, 0) // portão do passo
			for _, x := range []float64{-1, 1} {
				q := g.At(x*150, 0, 0)
				q.Box(112, 104, 22, fortBig)
				q.At(0, 0, 22).Taper(100, 92, 88, 82, 226, fort)
				q.At(0, 0, 248).Box(108, 100, 12, fortBig)
				for _, a := range []float64{0, 90, 180, 270} {
					q.At(0, 0, 260).Rz(a).At(-32, 42, 0).Box(24, 16, 22, fort)
					q.At(0, 0, 260).Rz(a).At(32, 42, 0).Box(24, 16, 22, fort)
				}
				q.At(0, 0, 260).Cone(10, 18, 13, iron)
				q.At(0, 0, 270).Blaze(38)
				q.At(0, 40, 292).Lit("fire", 220, fireColor, 1)
				q.At(0, 48, 90).Pennant(52, 124, "#2c5a94", "#dce8f4", bright)
				q.At(0, 46, 196).Window(16, 32, 1.5, fortBig, hearth)
			}
			g.Bay(196, 200, 60, 130, 152, 1.2, fort, fortBig)
			g.At(0, 24, 200).Crenels(196, 14, 22, fortBig)
			for k := -4; k <= 4; k++ {
				g.At(float64(k)*14.5, 0, 74).Box(5, 5, 74, spike)
				g.At(float64(k)*14.5, 0, 74).Rx(180).Cone(4, .4, 12, spike)
			}
			for _, s := range []float64{-1, 1} { // muralha
				p.At(1440+s*330, -390, 0).Box(260, 44, 130, fort)
				p.At(1440+s*330, -374, 130).Crenels(260, 12, 20, fortBig)
			}
			cabin := func(q Pen) { // casa de toras coberta de neve
				q.Box(172, 122, 10, fortBig)
				q.At(0, 0, 10).Box(160, 108, 74, logS)
				q.At(0, 0, 84).Gable(160, 108, 80, 18, roofS, timber)
				for _, x := range []float64{-1, 1} {
					q.At(x*77, 0, 84).GableWall(108, 80, 6, plankOld)
				}
				q.At(-34, 56, 10).Door(34, 58, 1, timberL, plank)
				q.At(36, 56, 36).SquareWindow(26, 26, timberL, hearth)
				q.At(36, 90, 48).Lit("light", 150, "#ffb04a", .9)
				q.At(46, -20, 110).Chimney(24, 62, fortBig, fortBig)
				for i := 0; i < 11; i++ { // pingentes de gelo
					q.At(float64(i)*17-86, 76, 68).Rx(180).Cone(2.6, .3, 12+12*hash(i, 1, 5), ice)
				}
			}
			cabin(p.At(420, -330, 0).Rz(7))
			cabin(p.At(2480, -330, 0).Rz(-6))
			for i, x := range []float64{80, 230, 640, 770, 2130, 2250, 2700, 2810} {
				p.At(x, -400+60*hash(i, 1, 104), 0).SnowPine(140 + 60*hash(i, 2, 104))
			}
			t := p.At(900, -390, 0) // torre de vigia
			for _, x := range []float64{-1, 1} {
				for _, y := range []float64{-1, 1} {
					t.Rod(V{x * 44, y * 40, 0}, V{x * 32, y * 32, 180}, 7, 6, log)
					t.Rod(V{x * 30, y * 30, 180}, V{x * 30, y * 30, 250}, 5, 4, timberL)
				}
			}
			t.Rod(V{-42, 42, 14}, V{34, 38, 150}, 4, 4, timberL)
			t.Rod(V{42, 42, 14}, V{-34, 38, 150}, 4, 4, timberL)
			t.At(0, 0, 178).Box(96, 92, 9, plankL)
			t.At(0, 44, 187).Crenels(92, 7, 20, timberL)
			t.At(0, 0, 250).Spire(66, 66, roofS, 4)
			t.At(0, 20, 210).Lit("fire", 140, fireColor, .9)
			p.At(1060, -256, 0).Bonfire()
			p.At(2010, -250, 0).Rz(-8).Cart()
			p.each([][2]float64{{600, -240}, {1250, -244}, {1660, -244}, {2320, -240}}, func(q Pen, i int) {
				q.Crate(36)
				q.At(38, 8, 0).Barrel(16, 38)
			})
			p.each([][2]float64{{300, -212}, {840, -212}, {1330, -214}, {1550, -214}, {1870, -212}, {2620, -212}}, func(q Pen, i int) { q.Torch(84) })
			p.snowdrifts(90, 231)
		},
		Far: func(p Pen) {
			along(12, func(i int, x float64) { p.At(x, -180, -20).Crag(190, 220+240*hash(i, 1, 105), rockS) })
			along(44, func(i int, x float64) {
				p.At(x+30*hash(i, 2, 105), 20-60*hash(i, 3, 105), -20).SnowPine(74 + 60*hash(i, 4, 105))
			})
		}}

	// ---------- Pico Eterno ----------
	white, whiteTrim := cover(blocks("#cdd4e0", 42, 24, 1.4, .1), "#f4faff", 7), blocks("#d8b45c", 40, 12, 1, .08)
	goldRoof := cover(shingles("#d0983a", 15, 13, true), "#f4faff", 0)
	peak := cover(stoneOf("#8c98b4", ""), "#f4faff", 14)
	stageList["eternalPeak"] = &Stage{Sun: V{-.56, .5, .66}, SunCol: V{1.46, 1.32, 1.12}, Sky: V{.5, .58, .78}, Fire: "#9ae8ff", Tint: "azul", Grass: pale, Haze: "#a8bce0", FarHaze: "#c0d0ec", Fog: .28,
		Floor: Street{Earth: "#c0d0e4", Earth2: "#eaf2fa", Kind: "tile", Stones: [3]string{"#c4ccd8", "#b0bacc", "#d8c48c"}, Gap: "#8c9cb8", Worn: "#e4eef8", Cell: [2]float64{96, 71}, Half: 68},
		Near: func(p Pen) {
			across(16, func(i int, x float64) { // balaustrada na beira do abismo
				if i%4 == 2 {
					p.At(x, backY+10, 0).Crag(120, 120+80*hash(i, 1, 114), peak)
					return
				}
				p.At(x, backY+30, 0).Box(182, 30, 16, white)
				for k := 0; k < 6; k++ {
					p.At(x+float64(k)*30-75, backY+30, 16).Urn(48, white, whiteTrim)
				}
				p.At(x, backY+30, 60).Box(182, 34, 11, white)
			})
			temple := func(q Pen, s float64, tiers int) { // templo de telhados em camadas
				q.At(0, 60*s, 0).Steps(120*s, 4, white)
				q.Box(270*s, 150*s, 20, white)
				z, w := 20.0, 220*s
				for i := 0; i < tiers; i++ {
					h := (92 - 14*float64(i)) * s
					q.At(0, -8, z).Box(w*.8, 96*s-14*float64(i), h, white)
					for k := 0; k < 4; k++ {
						q.At((float64(k)-1.5)*w*.27, 52*s-7*float64(i), z).Column(7*s, h, fluted("#c23c3a"), whiteTrim, false)
					}
					if i == 0 {
						q.At(0, 44*s, z).Door(52*s, 74*s, 1, whiteTrim, doorWood)
					} else {
						q.At(0, 42*s-7*float64(i), z+12).Window(26*s, 38*s, 1, whiteTrim, holyGlass)
					}
					z += h
					q.At(0, 0, z).Taper(w*1.26, 176*s-20*float64(i), w*.62, 70*s, 40*s, goldRoof)
					for _, x := range []float64{-1, 1} { // pontas viradas para cima
						q.At(x*w*.62, 80*s-10*float64(i), z).Tube(4*s, 1, gold, V{0, 0, 0}, V{x * 12 * s, 6, 5 * s}, V{x * 20 * s, 8, 22 * s})
					}
					z += 34 * s
					w *= .74
				}
				q.At(0, 0, z).Cone(9*s, 3*s, 26*s, gold)
				q.At(0, 0, z+30*s).Ball(8*s, 8*s, 9*s, gold)
			}
			temple(p.At(560, -350, 0), 1, 2)
			temple(p.At(2000, -350, 0), 1.05, 2)
			serpent := func(q Pen, c *Mat) { // dragão de pedra enrolado na coluna
				q.Column(20, 210, white, whiteTrim, false)
				var pts []V
				for i := 0; i <= 14; i++ {
					a := float64(i) * .82
					pts = append(pts, V{math.Cos(a) * 31, math.Sin(a) * 31, 16 + float64(i)*13})
				}
				pts = append(pts, V{10, 52, 214})
				q.Tube(6, 12, c, pts...)
				q.At(12, 60, 216).Ball(13, 18, 11, c)
				q.At(12, 78, 212).Ball(8, 12, 6, c)
				for _, x := range []float64{-1, 1} {
					q.At(12+x*6, 70, 222).Ball(3, 3, 3, crystal("#8fe8ff", 1.2))
					q.At(12+x*7, 50, 222).Tube(3, .8, gold, V{0, 0, 0}, V{x * 7, -12, 10}, V{x * 9, -26, 14})
				}
			}
			serpent(p.At(250, -300, 0), gold)
			serpent(p.At(870, -300, 0), gold)
			serpent(p.At(1690, -300, 0), gold)
			serpent(p.At(2310, -300, 0), gold)
			a := p.At(1280, -330, 0) // sino sagrado
			a.Box(210, 110, 18, white)
			for _, x := range []float64{-1, 1} {
				a.At(x*82, 0, 18).Cone(9, 8, 170, bark("#a83434"))
			}
			a.At(0, 0, 180).Box(230, 22, 14, bark("#a83434"))
			a.At(0, 0, 194).Gable(230, 60, 26, 14, goldRoof, whiteTrim)
			a.At(0, 0, 80).Cone(46, 38, 60, copper)
			a.At(0, 0, 138).Cone(38, 14, 18, copper)
			a.At(0, 0, 76).Cone(50, 47, 9, gold)
			a.At(0, 0, 100).Cone(45, 44, 5, gold)
			a.At(0, 0, 152).Box(3, 3, 32, iron)
			b := p.At(2640, -350, 0)
			b.Crag(130, 170, peak)
			b.At(-10, 90, 0).Crystals(110, "#8fe8ff")
			b.At(0, 150, 60).Lit("light", 220, "#8fe8ff", .8)
			for _, c := range [][4]float64{{300, 200, 540, 236}, {600, 236, 840, 200}, {1720, 200, 1980, 240}, {2040, 240, 2280, 200}, {920, 200, 1180, 206}, {1390, 206, 1640, 200}} { // bandeirolas de oração
				p.Bunting(V{c[0], -290, c[1]}, V{c[2], -290, c[3]}, 30)
			}
			for i, x := range []float64{60, 1060, 1520, 2460, 2800} {
				p.At(x, -380, 0).SnowPine(130 + 50*hash(i, 2, 115))
			}
			p.each([][2]float64{{420, -240}, {700, -240}, {1120, -244}, {1450, -244}, {1860, -240}, {2150, -240}}, func(q Pen, i int) { q.Urn(70, white, whiteTrim) })
			p.each([][2]float64{{160, -214}, {980, -214}, {1580, -214}, {2400, -214}}, func(q Pen, i int) { q.Brazier(64, gold) })
			p.snowdrifts(80, 241)
		},
		Far: func(p Pen) {
			along(10, func(i int, x float64) {
				h := 260 + 240*hash(i, 1, 116)
				p.At(x, -140, -40).Crag(170, h, peak)
				if i%3 == 1 {
					q := p.At(x+190, 0, 40)
					q.Box(150, 60, 70, white)
					q.At(0, 0, 70).Taper(200, 100, 80, 40, 40, goldRoof)
					q.At(0, 0, 106).Box(90, 44, 50, white)
					q.At(0, 0, 156).Taper(130, 70, 10, 10, 50, goldRoof)
					q.At(0, 0, -160).Crag(150, 170, peak)
				}
			})
		}}
}

// snowdrifts espalha montes de neve, pedras geladas e capim seco nas beiras.
func (p Pen) snowdrifts(n, seed int) {
	drift := &Mat{Bump: .4, F: func(s *Surf) {
		k := fbm(s.P.X*.1, s.P.Y*.14, s.Seed%9)
		s.Col, s.H = hex("#e6f0f8").Mul(.84+.26*k), k*2
	}}
	rockM := cover(stoneOf("#76859a", ""), "#eef6fc", 3)
	p.edges(n, seed, func(q Pen, i int, k float64) {
		switch i % 4 {
		case 0, 1:
			q.Ball(18+26*k, 8+8*k, 5+8*k, drift, Plane{V{0, 0, -1}, 0})
		case 2:
			q.Rz(k*360).Crag(9+13*k, 9+12*k, rockM)
		default:
			q.Tuft(12 + 9*k)
		}
	})
}
