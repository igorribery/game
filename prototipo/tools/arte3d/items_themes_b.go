package main

import "math"

// Druida, bruxo, arqueiro e besteiro: o que cada tema põe em cada peça.

// ---------- do Jardim Perdido ----------
var gardenTheme = &theme{
	cloth: &Mat{F: leaves("#0e4a3c", "#3aa86a", .5).F}, lining: woven(hex("#c84a9a"), .1), hide: bark("#5a5a40"), wood: bark("#6a6a4a"), feather: plate(hex("#f08ac8"), .2),
	two: P3{"#0d4f44", "#4fd08a"}, tone: "#a8d0a8", form: 1,
	adorn: func(p Pen, k *kit, name string) {
		const pink, violet, coral = "#ff6ab4", "#a86aff", "#ff8a5a"
		switch name {
		case "branch":
			q := p.Ry(45)
			q.At(0, 4, 22).Orchid(11, pink)
			q.At(12, 3, 14).Orchid(6.6, violet)
			q.At(-8, 3, 4).Orchid(6, coral)
			q.At(12, 4, 31).Ry(-30).Butterfly(7, "#5ad8ff")
		case "antlers":
			q := p.At(0, 0, -8)
			for i, c := range []string{violet, coral, pink, coral, violet} {
				a := rad(150 - float64(i)*30)
				q.At(math.Cos(a)*15, math.Sin(a)*12, -4).Orchid(7.4-math.Abs(float64(i)-2), c)
			}
			q.Both(func(r Pen) { r.At(18, 1, 17).Orchid(5.4, pink); r.At(17, 1, 27).Ry(-20).Butterfly(5, "#5ad8ff") })
		case "leafCloak":
			p.Both(func(q Pen) {
				q.At(14, 6, 16).Orchid(8.6, pink)
				q.At(9, 12, -2).Orchid(5, violet)
				q.At(13, 11, -16).Orchid(5.6, coral)
			})
			p.At(0, 13, -6).Orchid(6.6, pink)
		case "leafPants":
			p.Both(func(q Pen) {
				q.At(13, 9, 7).Orchid(7.4, pink)
				q.At(7, 11, -8).Orchid(5.6, violet)
				q.At(14, 9, -19).Orchid(6, coral)
			})
			p.At(0, 11, 14).Butterfly(7, "#5ad8ff")
		case "rootBoots":
			pair(p, func(q Pen) {
				q.At(1, 9, 13).Orchid(7.4, pink)
				q.At(10, 7, -9).Orchid(5.6, violet)
				q.At(-7, 4, -1).Orchid(5, coral)
			})
		case "sproutRing":
			q := p.At(0, 3, 14)
			q.Orchid(13, pink)
			p.At(0, 3, -9).Both(func(r Pen) { r.At(14, 0, 5).Orchid(5.6, violet); r.At(11, 0, -11).Orchid(5, coral) })
		case "leafNecklace":
			p.At(0, 6, -9).Orchid(12, pink)
			p.At(0, 3, 0).Both(func(q Pen) { q.At(15, 0, 0).Orchid(6.6, violet); q.At(20, 0, 12).Orchid(5, coral) })
		case "worldSeed": // muda numa ruína, coberta de flor
			p.Both(func(q Pen) {
				q.At(15, 3, -26).Column(3, 22, fluted("#c8c4a8"), stoneOf("#b8b498", ""), false)
				q.At(9, 11, -16).Orchid(6, coral)
			})
			p.At(0, 13, 4).Orchid(8.6, pink)
			p.At(0, 2, 24).Orchid(8, violet)
		}
	}}

// ---------- do Inverno ----------
var snowPuff = &Mat{Bump: .3, F: func(s *Surf) {
	n := fbm(s.P.X*.3, s.P.Z*.3, 4)
	s.Col, s.H = hex("#c4dcee").Lerp(hex("#ffffff"), clamp(.35+.9*s.N.Z+.3*n, 0, 1)), n*2
}}

var winterTheme = &theme{
	cloth: snowPuff, lining: woven(hex("#c8303c"), .1), hide: bark("#6a4a3a"), wood: bark("#8a7a70"), feather: snowPuff,
	two: P3{"#143c30", "#4a8a6a"}, tone: "#d0e8f8", form: 2, forms: map[string]int{"sproutRing": 0, "leafNecklace": 1, "worldSeed": 0},
	adorn: func(p Pen, k *kit, name string) {
		flake := crystal("#d8f4ff", .6)
		switch name {
		case "branch":
			q := p.Ry(45)
			q.At(0, 4, 23).Flake(13, flake)
			q.At(-5, 3, 6).Ry(-50).Fir(17)
			q.At(5, 3, 2).Ry(50).Fir(15)
			q.At(0, 5, 5).Holly(3.4)
		case "antlers":
			q := p.At(0, 0, -8)
			q.At(0, 14, -3).Flake(9, flake)
			q.Both(func(r Pen) {
				r.At(9, 12, -5).Ry(62).Fir(18)
				r.At(8, 14, -7).Holly(3)
				for i := 0; i < 3; i++ { // neve nos chifres
					r.At(14+float64(i)*4, 1, 11+float64(i)*5).Ball(4, 3, 2.4, snowPuff)
				}
			})
		case "leafCloak":
			for i := 0; i < 9; i++ { // gola e barra de neve
				a := rad(float64(i) * 22.5)
				p.At(math.Cos(a)*15, 3+math.Sin(a)*8, 16).Ball(5.6, 5, 4.6, snowPuff)
			}
			for i := -3; i <= 3; i++ {
				p.At(float64(i)*5.8, 5, -25).Ball(4.6, 5, 3.6, snowPuff)
			}
			p.At(0, 13, 0).Flake(9, flake)
			p.At(0, 14, 13).Holly(3)
		case "leafPants":
			p.Both(func(q Pen) {
				q.At(12, 11, -3).Flake(7.4, flake)
				for i := -2; i <= 2; i++ {
					q.At(11+float64(i)*3.4, 5, -23).Ball(3.8, 4.6, 3.6, snowPuff)
					q.At(11+float64(i)*3.4, 6, -25).Rx(180).Cone(1.4, .1, 6+3*hash(i+3, 1, 1), flake)
				}
			})
			p.At(0, 11, 13).Holly(3.4)
		case "rootBoots":
			pair(p, func(q Pen) {
				for i := -2; i <= 2; i++ {
					q.At(float64(i)*3.6, 5-math.Abs(float64(i)), 15).Ball(4.2, 5, 4, snowPuff)
				}
				q.At(0, 10, 2).Flake(6.6, flake)
				q.At(11, 2, -11).Ball(8, 6, 3.4, snowPuff)
			})
		case "sproutRing":
			q := p.At(0, 3, 14)
			q.Flake(14, flake)
			q.At(0, 3, 0).Jewel(3.4, k)
			p.At(0, 2, -9).Both(func(r Pen) { r.At(8, 0, 14).Ry(70).Fir(13); r.At(5, 3, 13).Holly(2.4) })
		case "leafNecklace":
			q := p.At(0, 6, -10)
			q.Flake(14, flake)
			q.At(0, 2, 0).Jewel(3.4, k)
			p.At(0, 3, 0).Both(func(r Pen) { r.At(12, 0, 1).Ry(128).Fir(14); r.At(14, 2, 5).Holly(2.6) })
		case "worldSeed": // pinha sob a neve
			for i := 0; i < 7; i++ {
				a := rad(float64(i) * 30)
				p.At(math.Cos(a)*8, 4+math.Sin(a)*5, 13).Ball(6, 5, 5, snowPuff)
			}
			p.At(0, 0, 17).Fir(17)
			p.At(0, 16, -4).Flake(8, flake)
			p.Both(func(r Pen) { r.At(9, 6, -23).Ry(56).Fir(16); r.At(6, 12, -20).Holly(2.6) })
		}
	}}

// ---------- da Lua Negra ----------
var moonSilver = glow("#d8ccff", .55)

var moonTheme = &theme{
	cloth: night("#241c3c", "#e8e0ff"), lining: woven(hex("#6a4ab0"), .1), hide: woven(hex("#3a3050"), .1), wood: bark("#3a3048"), feather: plate(hex("#8a7ac8"), .3),
	two: P3{"#4a4260", "#c8a8ff"}, tone: "#8a80b8", form: 1, forms: map[string]int{"hood": 2, "ragPants": 1, "boneRing": 0, "toothTalisman": 0, "darkSkull": 1},
	adorn: func(p Pen, k *kit, name string) {
		silver := &Mat{F: moonSilver.F}
		switch name {
		case "skullStaff": // a foice é uma meia-lua inteira
			q := p.Ry(45)
			q.At(0, -2, 18).Crescent(19, 0, silver)
			q.At(0, 3, 33).Eclipse(5.6, k)
		case "hood":
			p.At(0, -7, 12).Crescent(23, 0, silver)
			p.At(0, 12, 18).Eclipse(5, k)
			p.Both(func(q Pen) { q.At(17, 6, -14).Star(4, moonSilver) })
		case "tatters":
			p.At(0, 9, 8).Eclipse(7, k)
			p.Both(func(q Pen) { q.At(17, 1, 20).Crescent(8, 24, silver); q.At(9, 8, -16).Star(4, moonSilver) })
		case "ragPants":
			p.At(0, 11, 13).Eclipse(6.4, k)
			p.Both(func(q Pen) { q.At(11, 8, 1).Crescent(6, 0, silver); q.At(12, 8, -12).Star(3.6, moonSilver) })
		case "clawBoots":
			pair(p, func(q Pen) {
				q.At(0, 9, 7).Eclipse(5.4, k)
				q.At(-8, 0, 2).Crescent(9, -90, silver)
			})
		case "boneRing":
			q := p.At(0, 3, 13)
			q.At(0, -2, 0).Crescent(15, 0, silver)
			q.At(0, 3, 3).Eclipse(9, k)
		case "toothTalisman":
			q := p.At(0, 4, -13)
			q.Crescent(14, 0, silver)
			q.At(0, 3, 3).Eclipse(8, k)
			q.Both(func(r Pen) { r.At(10, 1, 15).Star(3.6, moonSilver) })
		case "darkSkull":
			p.At(0, -9, 12).Crescent(27, 0, silver)
			p.At(0, 14, 15).Eclipse(5, k)
		}
	}}

// ---------- do Kraken ----------
var krakenSkin = spotted("#7a2a5a", "#ff8ab0")

var krakenTheme = &theme{
	cloth: spotted("#145a68", "#3ac8c0"), lining: spotted("#5a1e4a", "#c85a8a"), hide: spotted("#0e3e4c", "#2a8a90"), wood: bark("#3a5a60"), feather: spotted("#8a3a6a", "#ffb0c8"),
	two: P3{"#7aa8a0", "#ffe04a"}, tone: "#5aa0a8", form: 0, forms: map[string]int{"hood": 0, "darkSkull": 1, "skullStaff": 0, "clawBoots": 0, "ragPants": 0, "boneRing": 1, "toothTalisman": 1},
	adorn: func(p Pen, k *kit, name string) {
		eye := func(q Pen, r float64) { // olho amarelo de lula
			q.Ball(r*1.3, r*.7, r*1.2, krakenSkin)
			q.At(0, r*.4, 0).Ball(r, r*.6, r*.9, crystal("#ffd83a", .8))
			q.At(0, r*.9, 0).Box(r*1.2, r*.2, r*.3, black)
		}
		switch name {
		case "skullStaff":
			q := p.Ry(45)
			for i, a := range []float64{-70, -34, 0, 34, 70} {
				s := float64(i - 2)
				q.At(0, -2+math.Abs(s), 22).Ry(a).Tentacle(3, krakenSkin, V{0, 0, 0}, V{2, 0, 8}, V{-3 - s, 1, 14}, V{4 + s, 1, 20})
			}
			q.Tentacle(2.4, krakenSkin, V{-3, 2, 10}, V{4, 3, 2}, V{-4, 3, -8}, V{3, 3, -18}, V{-1, 3, -26})
		case "hood": // o capuz é a cabeça do bicho
			p.At(0, -1, 14).Ball(17, 11, 17, krakenSkin)
			p.Both(func(q Pen) {
				eye(q.At(8.4, 10, 13), 3.6)
				q.Tentacle(3.4, krakenSkin, V{14, 4, 2}, V{22, 5, -6}, V{19, 7, -16}, V{26, 6, -24})
				q.Tentacle(3, krakenSkin, V{9, 9, -8}, V{12, 11, -15}, V{6, 11, -21}, V{10, 10, -28})
			})
		case "tatters":
			p.Both(func(q Pen) {
				q.Tentacle(3.6, krakenSkin, V{12, 3, 18}, V{22, 3, 20}, V{26, 4, 10}, V{20, 5, 3})
				q.Tentacle(3.2, krakenSkin, V{6, 8, -8}, V{11, 9, -16}, V{5, 9, -22}, V{12, 8, -29})
			})
			eye(p.At(0, 9, 8), 5)
		case "ragPants":
			p.Both(func(q Pen) {
				q.Tentacle(4, krakenSkin, V{10, 7, 13}, V{17, 8, 4}, V{7, 9, -5}, V{16, 7, -15}, V{9, 6, -26})
				q.Tentacle(2.8, krakenSkin, V{14, 2, 12}, V{22, 2, 10}, V{23, 2, 0}, V{27, 2, -5})
			})
			eye(p.At(0, 10, 13), 4)
		case "clawBoots":
			pair(p, func(q Pen) {
				for i := 0; i < 3; i++ {
					y := 7 - float64(i)*6
					q.Tentacle(3, krakenSkin, V{8, y, -14}, V{17, y, -18}, V{23, y, -16}, V{22 + float64(i), y, -9})
				}
				eye(q.At(1, 8, 7), 4)
			})
		case "boneRing":
			q := p.At(0, 3, 12)
			for i := 0; i < 6; i++ {
				q.Ry(float64(i)*46-115).Tentacle(2.8, krakenSkin, V{0, 0, 4}, V{3, 0, 10}, V{-2, 0, 15}, V{4, 0, 20})
			}
			eye(q.At(0, 4, 0), 7)
		case "toothTalisman":
			q := p.At(0, 5, -8)
			for i := 0; i < 5; i++ {
				u := float64(i - 2)
				q.At(u*4, 0, -4).Ry(180-u*20).Tentacle(2.8, krakenSkin, V{0, 0, 0}, V{2, 0, 7}, V{-3, 0, 13}, V{2, 0, 19})
			}
			q.At(0, 0, 2).Ball(11, 7, 11, krakenSkin)
			q.Both(func(r Pen) { eye(r.At(5, 6, 1), 2.8) })
		case "darkSkull": // tentáculos saem do crânio
			p.Both(func(q Pen) {
				q.Tentacle(3.6, krakenSkin, V{8, 4, 13}, V{18, 4, 20}, V{26, 4, 14}, V{23, 5, 5})
				q.Tentacle(3.2, krakenSkin, V{12, 4, -14}, V{21, 5, -12}, V{26, 5, -20}, V{20, 6, -26})
				q.Tentacle(3, krakenSkin, V{3, 5, 16}, V{8, 5, 25}, V{3, 5, 31}, V{10, 5, 34})
			})
			p.At(0, 14, 12).Jewel(3, k)
		}
	}}

// ---------- da Fênix ----------
var phoenixTheme = &theme{
	cloth: scaled("#9a1a1c", "#ff8a2e", 5, 5), lining: scaled("#c8401a", "#ffd04a", 5, 4), hide: leather(hex("#7a2c1e")), wood: bark("#a8481e"), feather: scaled("#d8301a", "#ffb23c", 7, 6),
	two: P3{"#e0401a", "#ffc84a"}, tone: "#ffb080", form: 1, forms: map[string]int{"longbow": 3, "hunterBoots": 3, "fangPendant": 2, "thumbGuard": 1},
	adorn: func(p Pen, k *kit, name string) {
		bird := func(q Pen, s float64) { // cabeça da ave, virada para +x
			q.Ball(s, s*.8, s*.95, k.cloth)
			q.At(s*.8, 0, -s*.1).Ry(100).Cone(s*.42, .1, s*1.1, k.trim)
			q.At(s*.4, s*.7, s*.2).Ball(s*.2, s*.16, s*.2, glow("#fff2a0", 1.2))
			for i := 0; i < 3; i++ {
				q.At(-s*.3, 0, s*.6).Ry(-20-float64(i)*28).Plume(s*(2-.25*float64(i)), k)
			}
		}
		switch name {
		case "longbow":
			q := p.Ry(45)
			for _, z := range []float64{-1, 1} {
				r := q
				if z < 0 {
					r.F.C = r.F.C.Mul(-1)
				}
				for i := 0; i < 4; i++ {
					r.At(-15+float64(i)*2.4, -1, 4+float64(i)*7).Ry(-74+float64(i)*20).Plume(17-float64(i), k)
				}
			}
		case "hunterCap":
			p.At(-4, -3, 4).Ry(-20).PlumeFan(4, 24, 28, k)
			bird(p.At(21, 6, 2), 6)
		case "jerkin":
			p.Both(func(q Pen) { q.At(13, 3, 16).Ry(54).PlumeFan(3, 26, 18, k) })
			p.At(0, 9, 3).Both(func(q Pen) { q.At(1, 0, 0).Ry(48).Leaf(11, k.feather); q.At(1, .4, -3).Ry(76).Leaf(9, k.feather) })
			p.At(0, 11, 3).Jewel(3.6, k)
		case "hunterBreeches":
			p.Both(func(q Pen) {
				q.At(13, 3, 9).Ry(118).PlumeFan(3, 24, 17, k)
				for i := -1; i <= 1; i++ {
					q.At(11+float64(i)*4.4, 7, -10).Ry(180-float64(i)*14).Plume(17, k)
				}
			})
		case "hunterBoots":
			pair(p, func(q Pen) { q.At(-4, 3, 13).Ry(-58).PlumeFan(3, 25, 21, k); q.At(6, 7, -9).Ry(96).Plume(14, k) })
		case "thumbGuard":
			q := p.Ry(14)
			bird(q.At(-1, 12, 18), 7.6)
			q.Both(func(r Pen) { r.At(9, 8, -6).Ry(50).PlumeFan(3, 26, 19, k) })
		case "fangPendant":
			q := p.At(0, 4, 2)
			q.At(0, 0, -3).Ry(180).PlumeFan(5, 22, 27, k)
			bird(q.At(0, 4, 2), 6)
		}
	}}

// ---------- da Tormenta ----------
var stormCloud = &Mat{Bump: .4, F: func(s *Surf) {
	n := fbm(s.W.X*.16, s.W.Z*.16, 6)
	s.Col, s.H = hex("#3c4a62").Lerp(hex("#aebfd4"), clamp(.3+.55*s.N.Z+.5*(n-.4), 0, 1)), n*2
}}

var stormTheme = &theme{
	cloth: sky2("#2c4458", "#7c98b0", func(s *Surf, c V) V { // redemoinhos de vento
		w := math.Sin(math.Hypot(s.P.X-4, s.P.Z+3)*.7 + 2*math.Atan2(s.P.Z+3, s.P.X-4))
		return c.Lerp(hex("#cfe0ee"), .5*smooth(.72, .95, w))
	}), lining: woven(hex("#24384c"), .1), hide: leather(hex("#4a5a6a")), wood: bark("#5a6a7a"), feather: plate(hex("#5a7894"), .3),
	two: P3{"#3a5a78", "#a8e8ff"}, tone: "#8aa8c0", form: 2, forms: map[string]int{"hunterBreeches": 2, "fangPendant": 1, "hunterBoots": 1, "thumbGuard": 2},
	adorn: func(p Pen, k *kit, name string) {
		wind := glow("#bff2ff", .75)
		zap := glow("#8ff0ff", 1.2)
		gust := func(q Pen, s float64) { // rajada que se enrola na ponta
			q.Tube(s*.1, s*.03, wind, V{-s, 0, 0}, V{-s * .3, 0, s * .14}, V{s * .5, 0, 0}, V{s * .95, 0, s * .3}, V{s * .62, 0, s * .56}, V{s * .42, 0, s * .32})
		}
		switch name {
		case "longbow":
			q := p.Ry(45)
			q.At(-14, 1, 0).Ry(-45).Cloud(8, stormCloud)
			q.At(-3, 2, 28).Ry(-45).Cloud(6.6, stormCloud)
			q.At(-3, 2, -29).Ry(-45).Cloud(6.6, stormCloud)
			q.At(-18, 3, 3).Ry(-60).Bolt(16, 1.8, zap)
			q.At(-18, 3, -3).Ry(-116).Bolt(16, 1.8, zap)
		case "hunterCap":
			p.At(-3, 2, 13).Cloud(12, stormCloud)
			p.At(-12, 9, 8).Ry(190).Bolt(18, 2, zap)
			gust(p.At(4, 13, 3), 13)
		case "jerkin":
			p.Both(func(q Pen) { q.At(16, 3, 14).Cloud(8.4, stormCloud); q.At(19, 4, 11).Ry(170).Bolt(16, 1.8, zap) })
			gust(p.At(0, 11, 0), 12)
		case "hunterBreeches":
			p.Both(func(q Pen) { q.At(11.5, 4, -21).Cloud(9, stormCloud); q.At(12, 10, 9).Ry(178).Bolt(21, 2, zap) })
		case "hunterBoots":
			pair(p, func(q Pen) {
				q.At(0, 2, 13).Cloud(9, stormCloud)
				q.At(3, 9, 9).Ry(168).Bolt(19, 1.8, zap)
				q.At(5, 3, -22).Cloud(8, stormCloud)
			})
		case "thumbGuard":
			q := p.Ry(14)
			q.At(0, 9, -17).Cloud(13, stormCloud)
			q.Both(func(r Pen) { r.At(8, 12, 8).Ry(44).Bolt(19, 2, zap) })
			gust(q.At(0, 18, -2), 13)
		case "fangPendant":
			q := p.At(0, 6, 0)
			q.Cloud(11, stormCloud)
			for _, x := range []float64{-7, 0, 7} {
				q.At(x, 2, 0).Ry(180-x*2).Bolt(26-math.Abs(x), 2.2, zap)
			}
		}
	}}

// ---------- do Escavador ----------
var diggerTheme = &theme{
	cloth: strata("#c89a5a", "#a87440", "#d8b070", "#8a5a34"), lining: leather(hex("#5a4030")), hide: leather(hex("#a8683a")), wood: bark("#8a6a44"), feather: plate(hex("#d8b070"), .2),
	two: P3{"#a87440", "#ffd86a"}, tone: "#c8b090", form: 1, forms: map[string]int{"crossbow": 0, "goggles": 1, "gearRing": 0, "pocketWatch": 0, "dungarees": 1, "combatBoots": 1},
	adorn: func(p Pen, k *kit, name string) {
		pick := func(q Pen, s float64) { // picareta
			q.Cone(s*.08, s*.09, s, k.wood)
			q.At(0, 0, s*.86).Both(func(r Pen) { r.Tube(s*.12, s*.02, k.metal, V{0, 0, 0}, V{s * .3, 0, -s * .02}, V{s * .52, 0, -s * .2}) })
			q.At(0, 0, s*.8).Box(s*.2, s*.2, s*.16, k.trim)
		}
		headlamp := func(q Pen, r float64) {
			q.Rx(-90).Cone(r*1.2, r*1.4, r, k.trim)
			q.At(0, r*.9, 0).Ball(r, r*.5, r, glow("#fff0a0", 1.1))
		}
		switch name {
		case "crossbow": // a ponta é uma broca
			q := p.Ry(45)
			q.At(0, 2, 19).Drill(7, 24, k)
			q.At(0, 2, 8).Cone(6, 7, 10, k.metal)
			headlamp(q.At(0, 6, 5), 3)
		case "goggles":
			q := p.Rz(-10)
			q.At(0, 0, 3).Cone(20, 21, 3, k.trim) // capacete de mineiro
			q.At(0, 0, 6).Ball(19.4, 17.4, 18, strata("#e8b83a", "#d8a02e", "#f0c85a"), Plane{V{0, 0, -1}, 0})
			headlamp(q.At(0, 15, 14), 5.4)
			q.At(0, -1, 22).Box(4, 24, 3, k.trim)
		case "coat":
			pick(p.At(13, -6, -12).Ry(18), 42)
			p.At(-18, 3, 17).Ry(-26).Drill(6.6, 17, k)
			headlamp(p.At(8, 9, 13), 3)
		case "dungarees":
			p.Both(func(q Pen) { q.At(8.4, 8, -13).Rx(-66).Drill(4.6, 11, k) })
			pick(p.At(12, -5, -8).Ry(14), 40)
			headlamp(p.At(0, 7, 11), 4.4)
		case "combatBoots":
			pair(p, func(q Pen) {
				q.At(15, 0, -14).Ry(92).Drill(7, 17, k)
				q.At(-10, 0, -24).Ball(6, 8, 6, strata("#8a5a34", "#a87440"))
			})
		case "gearRing": // brocas em volta do anel
			for i := 0; i < 6; i++ {
				p.Ry(float64(i)*60).At(0, 1, 18).Drill(4.6, 12, k)
			}
			p.At(0, 6, 15).Jewel(3.4, k)
		case "pocketWatch": // bússola de túnel
			q := p.At(-2, 0, -9)
			pick(q.At(-14, -5, -16).Ry(40), 46)
			q.At(0, 0, -13).Rx(180).Drill(5, 11, k)
			headlamp(q.At(0, 7, 9), 2.6)
		}
	}}

// ---------- do Colosso ----------
var colossusPlate = riveted("#b87a3c", "#4aa08c")

var colossusTheme = &theme{
	cloth: colossusPlate, lining: riveted("#3f6a66", "#8a5a34"), hide: riveted("#8a5a34", "#4aa08c"), wood: riveted("#6a4a34", "#4a8a7c"), feather: plate(hex("#c88a4a"), .4),
	two: P3{"#4aa08c", "#ffa63a"}, tone: "#c08a50", form: 3, forms: map[string]int{"goggles": 1, "coat": 2, "pocketWatch": 3, "gearRing": 1, "combatBoots": 3},
	adorn: func(p Pen, k *kit, name string) {
		switch name {
		case "crossbow": // canhão de caldeira
			q := p.Ry(45)
			q.At(0, 2, 2).Cone(8, 8, 22, colossusPlate)
			q.At(0, 2, 24).Cone(8, 10, 7, k.trim)
			q.At(0, 2, 30.6).Cone(7.4, 7.4, 1, glow("#ff9a2e", 1))
			q.Both(func(r Pen) { r.At(9, 0, 4).Ry(6).Piston(2.6, 18, k) })
			q.At(0, 10, 10).Furnace(3.4, k)
		case "goggles": // elmo de autômato
			q := p.Rz(-10)
			q.At(0, 0, 8).Ball(19.6, 17.6, 16, colossusPlate, Plane{V{0, 0, -1}, 0})
			q.At(0, 0, 6).Cone(20, 20, 4, k.trim)
			q.Both(func(r Pen) { r.At(19, 0, 2).Ry(90).Cone(7, 6, 5, k.trim); r.At(23, -1, 2).Ry(8).Piston(2.4, 24, k) })
			for i := -2; i <= 2; i++ {
				q.At(float64(i)*4, 13, -12).Box(2.4, 6, 9, k.metal)
			}
		case "coat":
			p.Both(func(q Pen) {
				q.At(19, 0, 11).Ball(10, 9, 9, colossusPlate)
				q.At(19, 0, 9).Cone(10.4, 10.4, 3, k.trim)
				q.At(16, -6, 14).Ry(12).Piston(3, 20, k)
			})
			p.At(0, 9, 5).Furnace(7, k)
		case "dungarees":
			p.At(0, 6, 11).Furnace(7, k)
			p.Both(func(q Pen) {
				q.At(9, 4, -12).Ball(7.4, 7, 6, colossusPlate)
				q.At(14, -2, -5).Ry(8).Piston(3, 26, k)
				q.At(8.6, 1, -28).Cone(8, 7, 8, colossusPlate)
			})
		case "combatBoots":
			pair(p, func(q Pen) {
				q.At(14, 0, -19).Ball(11, 11, 12, colossusPlate, Plane{V{0, 0, -1}, 0})
				q.At(-10, 2, -14).Ry(-8).Piston(3.4, 28, k)
				q.At(1, 8, 3).Furnace(4.4, k)
			})
		case "gearRing": // punho do colosso segura o anel
			q := p.At(0, 4, 16)
			q.Box(22, 12, 13, colossusPlate)
			for i := 0; i < 4; i++ {
				q.At(-8.2+float64(i)*5.5, 6, 2).Box(5, 6, 9, k.metal)
				q.At(-8.2+float64(i)*5.5, 9, 8).Ball(1.1, 1, 1.1, k.trim)
			}
			q.At(0, 0, 13).Cone(8, 7, 5, k.trim)
		case "pocketWatch": // relógio de caldeira
			q := p.At(-2, 0, -9)
			for i := 0; i < 8; i++ {
				q.Ry(float64(i)*45+22).At(0, 0, 15).Box(8, 8, 6, colossusPlate)
			}
			q.Both(func(r Pen) { r.At(17, 0, -8).Piston(2.8, 22, k) })
		}
	}}
