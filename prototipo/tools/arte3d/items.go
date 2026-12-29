package main

import (
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
	"path/filepath"
	"runtime"
	"sync"
)

// piece desenha um espaço de equipamento. A ordem é a de SLOTS em shared/catalog.ts.
type piece struct {
	name string
	cls  string
	draw func(Pen, *kit)
}

var pieces = []piece{
	{"sword", "warrior", sword}, {"shield", "warrior", shield}, {"greatHelm", "warrior", greatHelm}, {"cuirass", "warrior", cuirass},
	{"scepter", "priest", scepter}, {"mitre", "priest", mitre}, {"vestment", "priest", vestment},
	{"fireStaff", "mage", fireStaff}, {"witchHat", "mage", witchHat}, {"mantle", "mage", mantle},
	{"branch", "druid", branch}, {"antlers", "druid", antlers}, {"leafCloak", "druid", leafCloak},
	{"skullStaff", "warlock", skullStaff}, {"hood", "warlock", hood}, {"tatters", "warlock", tatters},
	{"longbow", "archer", longbow}, {"hunterCap", "archer", hunterCap}, {"jerkin", "archer", jerkin},
	{"crossbow", "arbalist", crossbow}, {"goggles", "arbalist", goggles}, {"coat", "arbalist", coat},
	{"plateLegs", "warrior", plateLegs}, {"sabatons", "warrior", sabatons}, {"signet", "warrior", signet}, {"medal", "warrior", medal},
	{"cassock", "priest", cassock}, {"sandals", "priest", sandals}, {"weddingBand", "priest", weddingBand}, {"rosary", "priest", rosary}, {"reliquary", "priest", reliquary},
	{"balloonPants", "mage", balloonPants}, {"curledShoes", "mage", curledShoes}, {"arcaneRing", "mage", arcaneRing}, {"moonAmulet", "mage", moonAmulet}, {"flameOrb", "mage", flameOrb},
	{"leafPants", "druid", leafPants}, {"rootBoots", "druid", rootBoots}, {"sproutRing", "druid", sproutRing}, {"leafNecklace", "druid", leafNecklace}, {"worldSeed", "druid", worldSeed},
	{"ragPants", "warlock", ragPants}, {"clawBoots", "warlock", clawBoots}, {"boneRing", "warlock", boneRing}, {"toothTalisman", "warlock", toothTalisman}, {"darkSkull", "warlock", darkSkull},
	{"hunterBreeches", "archer", hunterBreeches}, {"hunterBoots", "archer", hunterBoots}, {"thumbGuard", "archer", thumbGuard}, {"fangPendant", "archer", fangPendant},
	{"dungarees", "arbalist", dungarees}, {"combatBoots", "arbalist", combatBoots}, {"gearRing", "arbalist", gearRing}, {"pocketWatch", "arbalist", pocketWatch},
}

func at(k *kit, v ...float64) float64 { return v[min(k.t, len(v)-1)] }

// ---------- guerreiro ----------
func sword(p Pen, k *kit) {
	p = p.Ry(45).At(0, 0, -30)
	w, l := at(k, 4.8, 3.2, 4.2, 6.8, 5.6, 6, 6.2), at(k, 33, 50, 48, 49, 51, 52, 53)
	blade := k.metal
	if k.t == 6 {
		blade = crystal("#8fdcff", .55)
	}
	pts := []P2{{w, 0}, {w, l * .8}, {0, l}, {-w, l * .8}, {-w, 0}}
	switch k.t {
	case 2, 3:
		pts = []P2{{w, 0}, {w * .78, l * .4}, {w * 1.05, l * .78}, {0, l}, {-w * 1.05, l * .78}, {-w * .78, l * .4}, {-w, 0}}
	case 4: // lâmina serrilhada
		pts = []P2{{w, 0}, {w * .7, 8}, {w * 1.6, 13}, {w * .75, 17}, {w * 1.6, 23}, {w * .75, 27}, {w * 1.5, 33}, {w * .7, 37}, {0, l}, {-w * .7, 37}, {-w * 1.5, 33}, {-w * .75, 27}, {-w * 1.6, 23}, {-w * .75, 17}, {-w * 1.6, 13}, {-w * .7, 8}, {-w, 0}}
	case 5, 6:
		pts = []P2{{w * .8, 0}, {w * 1.1, 6}, {w * .75, 14}, {w * 1.1, l * .74}, {0, l}, {-w * 1.1, l * .74}, {-w * .75, 14}, {-w * 1.1, 6}, {-w * .8, 0}}
	}
	q := p.At(0, 0, 14)
	for i := range pts { // a grade da silhueta é centrada
		pts[i][1] -= 26
	}
	q.At(0, 0, 26).Puff(pts, false, w, 2.2, blade, nil, 0)
	if k.t >= 2 {
		q.At(0, 2, 2).Box(w*.42, 1.4, l*.62, k.dark)
	}
	if k.t >= 4 {
		for i := 0; i < 3; i++ {
			q.At(0, 2.6, 7+float64(i)*9).Ball(1.2, .9, 2.4, k.gem)
		}
	}
	p.At(0, 0, 2).Cone(2, 2.2, 12, k.hide)
	for i := 0; i < 3; i++ {
		p.At(0, 0, 4+float64(i)*3.4).Cone(2.5, 2.5, 1, k.trim)
	}
	knob := at(k, 3.2, 3.2, 3.2, 4.8, 3.2)
	p.Ball(knob, knob, knob, k.trim)
	g := p.At(0, 0, 14)
	switch {
	case k.t < 2:
		g.At(0, 0, -1).Box(at(k, 13, 21), 4, 3, k.trim)
	case k.t < 4:
		g.Both(func(q Pen) { q.Tube(2.2, 1.2, k.trim, V{0, 0, 0}, V{6, 0, .4}, V{11, 0, 4}, V{12, 0, 7}) })
		g.At(0, 2, 0).Jewel(3, k)
	case k.t == 4:
		g.Both(func(q Pen) { q.Ry(76).Spike(2.6, 15, k.trim); q.At(5, 0, 0).Ry(24).Spike(1.8, 9, k.trim) })
		g.At(0, 2, 0).Jewel(3.4, k)
	default:
		g.Both(func(q Pen) { q.At(2, 0, 0).Wing(at(k, 0, 0, 0, 0, 0, 15, 17), 4, k.feather) })
		g.At(0, 3, 0).Jewel(4, k)
	}
}

func shield(p Pen, k *kit) {
	boards := &Mat{Bump: .6, F: func(s *Surf) { wood("#8a6238", 7, false).F(s) }}
	field := &Mat{F: func(s *Surf) { // brasão em quartos
		if (s.P.X > 0) != (s.P.Z > 2) {
			k.lining.F(s)
			s.Col = s.Col.Mul(.8)
			return
		}
		k.cloth.F(s)
	}}
	heater := func(s float64) []P2 {
		return mirror(P2{0, -28 * s}, P2{13 * s, -17 * s}, P2{21 * s, -1 * s}, P2{22 * s, 14 * s}, P2{21 * s, 23 * s}, P2{8 * s, 21 * s}, P2{0, 25 * s})
	}
	cross := func() {
		p.At(0, 6.4, -22).Box(4, 2, 43, k.trim)
		p.At(0, 6.4, 3).Box(38, 2, 4, k.trim)
	}
	switch k.t {
	case 0:
		var c []P2
		for i := 0; i < 24; i++ {
			s, co := math.Sincos(float64(i) * math.Pi / 12)
			c = append(c, P2{co * 24, s * 24})
		}
		p.Puff(c, false, 9, 4, boards, k.metal, 3)
		p.At(0, 3, 0).Ball(7, 6, 7, k.metal)
	case 1:
		p.Puff(heater(.98), true, 10, 5, boards, k.metal, 3)
		p.At(0, 4, 2).Ball(6, 5, 6, k.metal)
		for i := 0; i < 6; i++ {
			s, c := math.Sincos(float64(i)*math.Pi/3 + .5)
			p.At(c*13, 5, 3+s*13).Ball(1.6, 1.4, 1.6, k.metal)
		}
	case 2:
		p.Puff(heater(1.05), true, 10, 6, field, k.trim, 3.2)
		cross()
		p.At(0, 7, 5).Jewel(5, k)
	case 3: // escudo de torre
		p.Puff(mirror(P2{0, -30}, P2{12, -26}, P2{19, -18}, P2{19, 20}, P2{13, 26}, P2{0, 30}), true, 9, 6, field, k.metal, 4)
		p.At(0, 6, 3).Rx(-90).Cone(11, 9, 2.4, k.metal)
		p.At(0, 8, 3).Jewel(6, k)
		for _, z := range []float64{-20, 22} {
			p.At(0, 6, z).Ball(2.4, 2, 2.4, k.metal)
		}
	case 4:
		p.Both(func(q Pen) {
			for i, a := range []float64{40, 75, 105, 135} {
				q.At(14, 0, 14-float64(i)*10).Ry(a).Spike(4, 18, k.trim)
			}
		})
		p.Puff(heater(.95), true, 9, 6, k.metal, k.trim, 3)
		p.At(0, 5, 3).Skull(9, k)
	case 5:
		p.At(0, -3, 6).Both(func(q Pen) { q.At(9, 0, -4).Wing(25, 5, k.feather) })
		p.Puff(heater(.86), true, 9, 6, k.cloth, k.trim, 3.6)
		for i := 0; i < 8; i++ {
			p.At(0, 6, 4).Ry(float64(i)*45).Spike(2, 15, k.trim)
		}
		p.At(0, 7, 4).Jewel(6, k)
	case 6:
		p.Both(func(q Pen) {
			for i, a := range []float64{18, 48, 80, 112, 142} {
				q.At(9, -1, 10-float64(i)*7).Ry(a).Gem(4.4, 21-float64(i), crystal([]string{"#7fe9ff", "#b79cff"}[i%2], .6))
			}
		})
		p.Puff(heater(.84), true, 9, 6, k.metal, k.trim, 3)
		p.At(0, 6, 3).Hoop(10, 1.4, k.trim)
		p.At(0, 6, 3).Jewel(7, k)
	}
}

func greatHelm(p Pen, k *kit) {
	p = p.Rz(-14)
	if k.t >= 3 && k.t != 5 { // chifres
		p.Both(func(q Pen) {
			l := at(k, 0, 0, 0, 9, 13, 0, 11)
			m := k.trim
			if k.t == 6 {
				m = crystal("#9fe8ff", .5)
			}
			q.Tube(4, .5, m, V{13, 0, 5}, V{21, 0, 8}, V{26, 0, 14}, V{25, 0, 14 + l})
		})
	}
	if k.t == 5 {
		p.Both(func(q Pen) { q.At(14, 0, 4).Wing(23, 5, k.feather) })
	}
	if k.t >= 2 && k.t != 4 { // penacho
		n := 9
		for i := 0; i < n; i++ {
			a := float64(i)*17 - 50
			p.At(0, -2, 6).Ry(a).At(0, 0, 13+at(k, 0, 0, 4, 6, 0, 7, 8)).Ball(4, 3, 7, k.cloth)
		}
	}
	p.At(0, 0, 4).Ball(17, 17, 18, k.metal, Plane{V{0, 0, -1}, 6})
	p.At(0, 0, -22).Oval(15, 15, 17.0/15, 21, k.metal)
	if k.t == 0 { // capacete aberto com proteção de nariz
		p.At(0, 8, -20).Box(15, 14, 17, black)
		p.At(0, 15.6, -14).Box(4, 4, 20, k.metal)
		p.At(0, 0, -4).Cone(17.8, 17.8, 5, k.trim)
		return
	}
	p.At(0, 0, -2).Cone(17.6, 17.6, 4, k.trim)
	p.At(0, 2, -7.4).Cone(16.2, 16.2, 4, black)
	p.At(0, 14.6, -22).Taper(4, 6, 5, 6, 40, k.trim)
	for i := 0; i < 3; i++ { // respiros
		for _, x := range []float64{-1, 1} {
			p.Rz(x*(24+float64(i)*13)).At(0, 16.2, -18).Box(1.6, 2, 7, black)
		}
	}
	p.At(0, 0, -23).Cone(17, 16.4, 3, k.trim)
	if k.t >= 2 {
		p.At(0, 17.2, 7).Jewel(at(k, 0, 0, 2.6, 3.2, 3.8, 4, 4.4), k)
	}
	if k.t == 4 {
		for i := 0; i < 5; i++ {
			p.At(0, 0, 4).Rx(50-float64(i)*25).At(0, 0, 16).Spike(3, 11, k.trim)
		}
	}
}

func cuirass(p Pen, k *kit) {
	p.At(0, -4, 22).Oval(9, 6, 1.1, 5, k.dark)
	body := mirror(P2{0, -13}, P2{12, -12}, P2{16, 2}, P2{18, 15}, P2{9, 22}, P2{0, 18})
	for i := 0; i < 3; i++ { // saiote de lâminas
		w := 13 + float64(i)*2.6
		p.At(0, -float64(i), -14-float64(i)*5).Oval(w, 8, .93, 6, k.metal)
	}
	p.Puff(body, true, 13, 9, k.metal, k.trim, 1.8)
	p.At(0, 8.6, -10).Box(1.6, 2, 27, k.trim)
	p.At(0, 1, -14).Oval(12.6, 8.6, 1, 4, k.hide)
	p.At(0, 9, -12).Box(6, 2, 5, k.trim)
	if k.t == 0 {
		p.Both(func(q Pen) { q.At(18, 0, 14).Ball(6.5, 6, 6, k.hide) })
		return
	}
	p.Both(func(q Pen) {
		for i := 2; i >= 0; i-- {
			q.At(19+float64(i)*1.6, 1, 14-float64(i)*4.4).Ball(at(k, 7, 8, 9, 10, 10, 10, 10)-float64(i), 8, 5.4, k.metal)
		}
		q.At(19, 3, 17).Ry(24).Oval(9, 7, 1, 1.6, k.trim)
		switch k.t {
		case 3:
			q.At(24, 1, 18).Ry(35).Spike(3, 10, k.trim)
		case 4:
			for i := 0; i < 3; i++ {
				q.At(16+float64(i)*5, 1, 18-float64(i)*1.5).Ry(8+float64(i)*24).Spike(2.8, 12, k.trim)
			}
		case 5:
			q.At(13, -4, 16).Wing(20, 5, k.feather)
		case 6:
			for i := 0; i < 3; i++ {
				q.At(16+float64(i)*4, 0, 17).Ry(6+float64(i)*24).Gem(3, 14-float64(i)*2, crystal("#9fe8ff", .6))
			}
		}
	})
	if k.t == 2 || k.t == 3 { // tabardo
		p.At(0, 9, -21).Box(9, 2, 15, k.cloth)
	}
	if k.t >= 2 {
		p.At(0, 9.4, 8).Jewel(at(k, 0, 0, 3.4, 4.2, 4.6, 5, 5.4), k)
	}
}

// ---------- sacerdote ----------
func scepter(p Pen, k *kit) {
	p = p.Ry(45).At(0, 0, -34)
	p.Cone(1.9, 1.9, 48, k.metal)
	p.Ball(2.8, 2.8, 2.8, k.trim)
	for i := 0; i < 4; i++ {
		p.At(0, 0, 8+float64(i)*7).Cone(2.6, 2.6, 1.6, k.trim)
	}
	h := p.At(0, 0, 50)
	if k.t >= 2 {
		h.At(0, 0, 3).Hoop(at(k, 0, 0, 7.5, 12, 12.5, 13.5, 14), 1.3, k.trim)
		n := 8
		for i := 0; i < n && (k.t == 4 || k.t == 6); i++ {
			h.At(0, 0, 3).Ry(float64(i)*360/float64(n)+22).At(0, 0, 12).Spike(1.8, at(k, 0, 0, 0, 0, 6, 7, 8), k.trim)
		}
	}
	h.At(0, 0, -4).Cone(2, 5, 4, k.trim)
	s := at(k, 1, 1.1, 1.2, 1.1, 1.1, 1.1, 1.15)
	arms := k.trim
	if k.t == 6 {
		arms = crystal("#9fe8ff", .8)
	}
	h.At(0, 0, -1).Box(4.4*s, 3.4, 17*s, arms) // cruz
	h.At(0, 0, 6*s).Box(17*s, 3.4, 4.4*s, arms)
	if k.t >= 1 {
		h.At(0, 2, 8*s).Jewel(at(k, 0, 2.6, 3.2, 4, 4.2, 4.6, 5), k)
	}
	if k.t >= 2 {
		h.Both(func(q Pen) { q.At(9*s, 0, 8.2*s).Ball(2.6, 2.4, 3, k.metal) })
		h.At(0, 0, 17*s).Ball(2.6, 2.4, 3, k.metal)
	}
	if k.t >= 5 {
		h.At(0, -2, -4).Both(func(q Pen) { q.At(3, 0, 0).Ry(26).Wing(15, 4, k.feather) })
	}
}

func mitre(p Pen, k *kit) {
	p.At(0, -4, 0).Both(func(q Pen) { // fitas de trás
		q.At(9, 0, -22).Ry(-7).Puff(mirror(P2{0, -7}, P2{4, -8}, P2{3.4, 10}, P2{0, 10}), false, 2, 1, k.cloth, k.trim, 1.2)
	})
	if k.t >= 5 {
		p.At(0, -6, 6).Hoop(25, 1.5, glow(k.glow, .9))
	}
	hi := at(k, 20, 23, 26, 28, 29, 29, 30)
	back := mirror(P2{0, -16}, P2{15, -14}, P2{19, 4}, P2{10, hi - 9}, P2{0, hi - 3})
	p.At(0, -5, 1).Puff(back, true, 8, 4, k.lining, nil, 0)
	front := mirror(P2{0, -18}, P2{15, -16}, P2{19, 2}, P2{11, hi - 12}, P2{0, hi})
	p.Puff(front, true, 11, 8, k.cloth, k.trim, at(k, 1.4, 2, 2.6, 3, 3, 3, 3))
	p.At(0, 0, -17).Oval(16, 9.6, 1.04, 7, k.trim)
	if k.t >= 1 {
		for i := -2; i <= 2; i++ {
			a := float64(i) * .42
			p.At(math.Sin(a)*16, math.Cos(a)*9.4, -13.4).Jewel(at(k, 0, 1.2, 1.7, 2, 2.2, 2.4, 2.6), k)
		}
	}
	p.At(0, 8.6, -6).Box(3.4, 2, 23, k.trim)
	p.At(0, 8.6, 5).Box(15, 2, 3.4, k.trim)
	if k.t >= 2 {
		p.At(0, 10, 6.6).Jewel(at(k, 0, 0, 2.6, 3.2, 3.6, 4, 4), k)
	}
	if k.t >= 3 {
		p.At(0, 0, hi-1).Ball(2.6, 2.6, 2.6, k.trim)
	}
	if k.t == 4 {
		p.Both(func(q Pen) { q.At(17, 0, -8).Ry(30).Spike(3, 17, k.trim) })
	}
	if k.t >= 5 {
		p.Both(func(q Pen) { q.At(16, 0, -10).Ry(-8).Wing(18, 4, k.feather) })
	}
}

func sleeves(p Pen, k *kit, w, drop float64, m, edge *Mat, trim float64) {
	p.Both(func(q Pen) {
		q.At(0, -2, 0).Puff([]P2{{10, 21}, {17, 17}, {24 + w*.4, drop + 6}, {27 + w*.3, drop}, {17 - w*.2, drop - 5}, {14, 6}}, true, 6, 5, m, edge, trim)
	})
}

func vestment(p Pen, k *kit) {
	sleeves(p, k, 4, -8, k.cloth, k.trim, at(k, .1, 1.6, 2, 2.6))
	p.Puff(mirror(P2{0, -29}, P2{17, -28}, P2{14, -8}, P2{11, 4}, P2{14, 18}, P2{7, 23}, P2{0, 20}), true, 9, 7, k.cloth, k.trim, at(k, .1, 1.4, 1.8, 2.2))
	p.Both(func(q Pen) { // estola
		q.At(5.6, 6.6, -4).Ry(-2).Box(5, 2, 24, k.trim)
		q.At(6.4, 6.4, -25).Box(5.4, 2, 23, k.trim)
		if k.t >= 1 {
			q.At(6.4, 7.6, -20).Box(1.4, 1.4, 6, k.lining)
			q.At(6.4, 7.6, -18).Box(4, 1.4, 1.4, k.lining)
		}
	})
	p.At(0, 0, 18).Oval(8, 6, 1.1, 4, k.trim)
	if k.t == 0 {
		p.At(0, 2, -4).Oval(11, 7, 1, 2.4, k.hide)
		return
	}
	p.At(0, 7.4, 4).Hoop(4.6, .8, k.trim)
	p.At(0, 8, 4).Jewel(at(k, 0, 2, 2.6, 3.2, 3.6, 4, 4), k)
	if k.t >= 3 {
		p.Both(func(q Pen) { q.At(14, 1, 18).Ball(7, 6, 4, k.trim) })
	}
	if k.t == 4 {
		p.Both(func(q Pen) { q.At(16, 1, 19).Ry(34).Spike(3, 13, k.trim) })
	}
	if k.t >= 5 {
		p.At(0, -6, 8).Both(func(q Pen) { q.At(8, 0, 0).Wing(24, 5, k.feather) })
		p.At(0, -5, 24).Hoop(7, 1, glow(k.glow, 1))
	}
}

// ---------- mago ----------
func fireStaff(p Pen, k *kit) {
	p = p.Ry(45).At(0, 0, -36)
	p.Cone(1.7, 2.2, 50, k.wood)
	p.Ball(2.6, 2.6, 3, k.trim)
	for _, z := range []float64{16, 28, 44} {
		p.At(0, 0, z).Cone(2.9, 2.9, 2.4, k.trim)
	}
	h := p.At(0, 0, 48)
	n := int(at(k, 2, 3, 4, 4, 5, 6, 6))
	for i := 0; i < n; i++ { // garras que seguram a pedra
		r := at(k, 6, 6.6, 7.4, 8, 9, 9, 9.4)
		h.Rz(360/float64(n)*float64(i)+90).Tube(1.8, .5, k.trim, V{0, 1, 0}, V{r, 0, 4}, V{r, 0, 11}, V{r * .5, 0, 17})
	}
	fire := []*Mat{crystal("#b06a4a", .15), crystal("#ff8a3c", .5), crystal("#ff7a2b", .7), crystal("#ff9a2b", .9), crystal("#ff3a2b", 1), crystal("#ffd45a", 1), crystal("#9fdcff", 1)}[k.t]
	if k.two != nil {
		fire = crystal(k.two[1], .9)
	}
	h.At(0, 0, 2).Gem(at(k, 3.4, 4, 4.8, 5.2, 5.6, 5.8, 6), at(k, 12, 14, 17, 19, 20, 21, 22), fire)
	h.At(0, 0, 3).Rx(180).Gem(at(k, 3.4, 4, 4.8, 5.2, 5.6, 5.8, 6), 4, fire)
	if k.t >= 2 { // labaredas
		n := int(at(k, 0, 0, 3, 5))
		for i := 0; i < n; i++ {
			a := (float64(i) - float64(n-1)/2) * 32
			h.At(0, -3, 6).Ry(a).At(0, 0, 6).Cone(3, .2, 15+4*hash(i, 2, k.t), glow([]string{"#ff7a1f", "#ffb83c", "#ff2b2b", "#ffd45a", "#8fc8ff"}[min(4, k.t-2)], .8))
			if k.two != nil {
				h.S.Prims[len(h.S.Prims)-1].M = glow(k.two[i%2], .8)
			}
		}
	}
	if k.t >= 5 {
		h.At(0, 0, 9).Rx(18).Hoop(14, 1, k.trim)
	}
}

func witchHat(p Pen, k *kit) {
	p = p.At(0, 0, -4)
	bend := at(k, 6, 8, 10, 12, 13, 12, 13)
	p.At(0, 0, -16).Rx(-7).Oval(27, 17, .97, 2.6, k.cloth) // aba
	p.At(0, 0, -14.4).Rx(-7).Oval(27.4, 17.4, 1, 1.1, k.trim)
	p.At(0, 0, -13.2).Rx(-7).Oval(25.4, 15.4, .97, 1.4, k.cloth)
	cone := []P2{{-14, -14}, {14, -14}, {11, -2}, {8, 10}, {bend, 21}, {bend + 9, 24}, {bend + 6, 31}, {bend - 6, 31}, {-4, 22}, {-9, 6}, {-12, -4}}
	p.At(0, 1, 0).Puff(cone, true, 10, 9, k.cloth, nil, 0)
	p.At(0, 1, -13).Oval(14.8, 10.6, .92, 6, k.trim) // faixa
	p.At(0, 11, -12.6).Box(8, 2, 6.4, k.metal)
	p.At(0, 11.8, -11.4).Box(4.6, 2, 4, k.lining)
	star := func(x, z, s float64) {
		for i := 0; i < 5; i++ {
			p.At(x, 9.4, z).Ry(float64(i)*72).Cone(s*.42, .1, s, k.gem)
		}
	}
	if k.t >= 1 {
		star(1, 1, at(k, 0, 3.4, 4, 4.4, 4.6, 5, 5))
	}
	if k.t >= 2 {
		star(4, 14, 3)
		star(-5, 9, 2.4)
	}
	if k.t >= 3 {
		p.At(0, 12, -10).Jewel(at(k, 0, 0, 0, 3, 3.4, 3.8, 4), k)
		p.At(bend+9, 1, 24).Ball(2.6, 2.6, 2.6, k.trim)
	}
	if k.t == 4 {
		for i := 0; i < 7; i++ {
			a := rad(float64(i)*24 + 18)
			p.At(math.Cos(a)*22, math.Sin(a)*14, -13).Spike(2.2, 9, k.trim)
		}
	}
	if k.t == 5 {
		p.Both(func(q Pen) { q.At(13, 3, -10).Wing(20, 4, k.feather) })
	}
	if k.t == 6 {
		p.At(3, 0, 8).Rx(20).Ry(14).Hoop(20, .9, k.trim)
		for i := 0; i < 5; i++ {
			a := rad(float64(i)*72 + 10)
			p.At(3+math.Cos(a)*20, 7, 8+math.Sin(a)*20).Ball(2.2, 2.2, 2.2, k.gem)
		}
	}
}

func mantle(p Pen, k *kit) {
	// capa aberta na frente, com gola alta e túnica por baixo
	p.At(0, -5, 0).Puff(mirror(P2{0, -28}, P2{22, -29}, P2{19, -8}, P2{17, 12}, P2{10, 21}, P2{0, 22}), true, 8, 5, k.lining, nil, 0)
	p.At(0, -4, 0).Both(func(q Pen) { // gola
		h := at(k, 25, 27, 29, 31, 32, 32, 32)
		q.Puff([]P2{{2, 17}, {13, 18}, {15, h}, {8, h - 5}}, true, 3, 2.4, k.cloth, k.trim, 1.5)
	})
	p.Puff(mirror(P2{0, -27}, P2{13, -26}, P2{11, -4}, P2{12, 14}, P2{6, 20}, P2{0, 14}), true, 8, 5.4, woven(tint("#6a5f86", k.glow, .22), .1), nil, 0)
	p.At(0, 3, 0).Both(func(q Pen) {
		q.Puff([]P2{{4, 19}, {13, 19}, {21, 8}, {23, -10}, {25, -28}, {9, -29}, {7, -8}, {6, 4}}, true, 7, 5.6, k.cloth, k.trim, at(k, 1, 1.6, 2, 2.6, 2.6, 2.6, 2.6))
		if k.t >= 2 {
			for i := 0; i < 3; i++ {
				q.At(17+float64(i)*1.4, 6.4, 2-float64(i)*10).Ry(45).Box(3, 1.2, 3, k.gem)
			}
		}
		if k.t >= 3 {
			q.At(15, 2, 16).Ball(7.6, 7, 5, k.trim)
		}
		if k.t == 4 {
			q.At(17, 2, 18).Ry(28).Spike(3, 12, k.trim)
			q.At(21, 2, 14).Ry(60).Spike(2.6, 9, k.trim)
		}
		if k.t == 5 {
			q.At(15, 3, 18).Ry(-20).Wing(15, 4, k.feather)
		}
		if k.t == 6 {
			q.At(16, 3, 17).Ry(16).Gem(3.6, 14, k.gem)
			q.At(21, 3, 13).Ry(46).Gem(3, 11, k.gem)
		}
	})
	p.At(0, 4, -5).Oval(10, 6, 1, 4.4, k.trim) // faixa da cintura
	p.At(0, 8, -25).Box(5, 1.6, 21, k.trim)
	p.At(0, 9.4, -17).Ry(45).Box(4, 1.6, 4, k.gem)
	p.At(0, 9, 16).Jewel(at(k, 2, 2.6, 3.2, 4, 4.2, 4.4, 4.6), k)
}

// ---------- druida ----------
func branch(p Pen, k *kit) {
	p = p.Ry(45)
	green := leaves("#2f6a2c", "#9cd25a", .5)
	if k.t == 2 {
		green = leaves("#1f6a6a", "#7ae0d0", .5)
	} else if k.t == 3 {
		green = leaves("#8a4416", "#f0b03c", .5)
	}
	if k.two != nil {
		green = leaves(k.two[0], k.two[1], .5)
	}
	green.Leaf = false
	if k.t >= 4 && k.two == nil {
		green = &Mat{F: k.feather.F}
	}
	p.Tube(1.7, 2.6, k.wood, V{0, 0, -35}, V{2, 0, -22}, V{-2, 0, -8}, V{1.6, 0, 4}, V{-1, 0, 13})
	r := at(k, 7, 8, 9, 10, 10.6, 11, 11.4)
	p.Tube(2.6, .8, k.wood, V{-1, 0, 12}, V{-r, 0, 18}, V{-r * .9, 0, 27}, V{0, 0, 32}, V{r * .8, 0, 28}, V{r * .7, 0, 21}) // voluta
	p.Tube(2, .6, k.wood, V{0, 0, 11}, V{6, 0, 14}, V{11, 0, 13}, V{14, 0, 17})
	if k.t >= 1 {
		p.Tube(1.6, .5, k.wood, V{-1, 0, -6}, V{-7, 0, -3}, V{-9, 0, 2})
	}
	n := int(at(k, 2, 5, 7, 8, 8, 9, 10))
	spots := []P2{{14, 17}, {-9, 2}, {-10, 25}, {9, 27}, {2, -20}, {-3, -10}, {7, 14}, {0, 33}, {-11, 17}, {12, 13}}
	for i := 0; i < n; i++ {
		p.At(spots[i][0], 1.5, spots[i][1]).Ry(hash(i, 1, 2)*300).Leaf(7, green)
		p.At(spots[i][0], 1.5, spots[i][1]).Ry(hash(i, 1, 2)*300+70).Leaf(5.6, green)
	}
	stone := k.gem
	if k.t < 3 {
		stone = crystal([]string{"#7a9a6a", "#5ce07a", "#6ee7f5"}[k.t], .2+.25*float64(k.t))
	}
	if k.two != nil {
		stone = crystal(k.two[1], .7)
	}
	p.At(-.6, 0, 22-r*.5).Gem(r*.42, r*1.15, stone)
	if k.t >= 3 {
		for i := 0; i < 3; i++ {
			p.At(-3+float64(i)*3, 3, -14+float64(i)*8).Ball(1.6, 1.4, 1.6, k.gem)
		}
	}
	if k.t >= 5 {
		p.At(-.6, 0, 22).Hoop(r+4, .8, glow(k.glow, .9))
	}
}

func antlers(p Pen, k *kit) {
	horn := leather(hex([]string{"#a08a68", "#b89a6a", "#c8b48a", "#e0a848", "#5a2430", "#fff0cc", "#a8e8ff"}[k.t]))
	if k.t == 6 {
		horn = crystal("#a8ecff", .4)
	}
	if k.two != nil {
		horn = k.wood
	}
	s := at(k, .62, .76, .88, 1, 1.05, 1.08, 1.1)
	p = p.At(0, 0, -8)
	p.Both(func(q Pen) {
		q.Tube(3, 1, horn, V{9, 0, 2}, V{15 * s, 0, 13 * s}, V{24 * s, 0, 20 * s}, V{23 * s, 0, 34 * s})
		q.Tube(1.9, .5, horn, V{14 * s, 0, 11 * s}, V{13 * s, 0, 20 * s}, V{9 * s, 0, 27 * s})
		if k.t >= 1 {
			q.Tube(1.8, .5, horn, V{21 * s, 0, 17 * s}, V{27 * s, 0, 19 * s}, V{29 * s, 0, 26 * s})
		}
		if k.t >= 3 {
			q.Tube(1.6, .4, horn, V{18 * s, 0, 16 * s}, V{17 * s, 0, 25 * s}, V{16 * s, 0, 32 * s})
		}
	})
	green := leaves("#2b6428", "#94c94e", .55)
	green.Leaf = false
	if k.t == 0 {
		green = leaves("#5a5230", "#b0a068", .5)
	} else if k.t == 3 {
		green = leaves("#8a4416", "#f0b03c", .5)
	} else if k.t == 4 {
		green = leaves("#5a1420", "#d8434a", .5)
	} else if k.t == 5 {
		green = leaves("#c8a23c", "#fff0b0", .5)
	} else if k.t == 6 {
		green = leaves("#4a78d8", "#a8f0ff", .5)
	}
	if k.two != nil {
		green = leaves(k.two[0], k.two[1], .55)
	}
	green = &Mat{F: green.F}
	p.At(0, 0, -11).Oval(16, 11, 1.06, 10, k.hide) // tiara de couro e a grinalda
	for i := 0; i < 17; i++ {
		a := rad(float64(i)*13 - 14)
		up := 1.0
		if i%2 == 0 {
			up = -1
		}
		p.At(math.Cos(a)*16.4, math.Sin(a)*11.4, -5.4).Ry(math.Cos(a)*50+up*24).Rx(-16).At(0, 0, -2).Leaf(at(k, 8, 10, 11, 12), green)
	}
	p.At(0, 13, -7).Jewel(at(k, 2.4, 3, 3.8, 4.4, 4.6, 5, 5.2), k)
	if k.t >= 2 {
		p.Both(func(q Pen) {
			q.At(8, 12, -6).Ball(2, 1.6, 2, flat("#d8434a"))
			q.At(11, 11, -8).Ball(1.7, 1.4, 1.7, flat("#d8434a"))
		})
	}
}

func leafCloak(p Pen, k *kit) {
	a, b := "#2c5e2a", "#8cc04c"
	switch k.t {
	case 0:
		a, b = "#5a5230", "#a89a60"
	case 1:
		a, b = "#4a8a2a", "#c8e46a"
	case 2:
		a, b = "#174a3a", "#4fa880"
	case 3:
		a, b = "#8a4416", "#f0b03c"
	case 4:
		a, b = "#4a1220", "#d04048"
	case 5:
		a, b = "#c09a3c", "#fff4c4"
	case 6:
		a, b = "#3a66c8", "#a8f4ff"
	}
	if k.two != nil {
		a, b = k.two[0], k.two[1]
	}
	leafy := &Mat{F: leaves(a, b, .6).F}
	p.At(0, -3, 0).Puff(mirror(P2{0, -26}, P2{19, -25}, P2{18, 0}, P2{15, 14}, P2{8, 22}, P2{0, 21}), true, 9, 6, k.hide, nil, 0)
	rows := int(at(k, 5, 6, 6, 7))
	for r := 0; r < rows; r++ { // fileiras de folhas, de baixo para cima
		z := -18 + float64(r)*34/float64(rows)
		w := 20 - float64(r)*8/float64(rows)
		n := 9 - r%2
		for i := 0; i < n; i++ {
			u := (float64(i)+.5)/float64(n)*2 - 1
			p.At(u*w, 3+5*math.Sqrt(math.Max(0, 1-u*u))+float64(r)*.35, z).Ry(180-u*26).Rx(6).Leaf(at(k, 11, 12, 12.6, 12), leafy)
		}
	}
	p.At(0, 4, 17).Oval(9, 6, 1.1, 4.4, k.trim)
	p.At(0, 10.4, 15).Jewel(at(k, 2.2, 2.8, 3.4, 4, 4.4, 4.6, 5), k)
	p.At(0, 6, -9).Oval(17, 6.4, 1, 3, k.hide)
	p.At(0, 12.6, -10).Box(5, 2, 5, k.trim)
	p.Both(func(q Pen) {
		n := int(at(k, 2, 3, 4, 4))
		for i := 0; i < n; i++ {
			q.At(12, 5, 16).Ry(50+float64(i)*28).Leaf(at(k, 12, 13, 14, 15), leafy)
		}
		if k.t >= 3 {
			q.Tube(2.2, .5, k.wood, V{13, 4, 16}, V{19, 4, 21}, V{20, 4, 28})
			q.Tube(1.6, .4, k.wood, V{17, 4, 19}, V{24, 4, 21}, V{27, 4, 26})
		}
	})
}

// ---------- mago das trevas ----------
func skullStaff(p Pen, k *kit) {
	p = p.Ry(45)
	bone := steel("#d6caa8", .15)
	p.At(0, 0, -36).Cone(1.8, 2, 48, k.wood)
	for i := 0; i < 5; i++ { // vértebras
		p.At(0, 0, -30+float64(i)*8).Ball(3, 2.8, 1.9, bone)
	}
	p.At(0, 0, -36).Rx(180).At(0, 0, -2).Spike(2.4, 5, k.trim)
	if k.t >= 2 { // foice de osso ou metal
		l := at(k, 0, 0, 17, 21, 24, 24, 25)
		m := k.metal
		if k.t == 6 {
			m = crystal("#b79cff", .5)
		}
		blade := []P2{{0, 9}, {l * .6, 8}, {l, -2}, {l * 1.12, -14}, {l * .74, -5}, {l * .4, 0}, {0, 2}}
		p.At(2, -1, 13).Puff(blade, true, 4, 1.8, m, k.trim, 1)
		if k.t >= 4 {
			p.At(-2, -1, 13).Flip().Puff([]P2{{0, 8}, {l * .5, 7}, {l * .74, -3}, {l * .36, 1}, {0, 2}}, true, 4, 1.8, m, k.trim, 1)
		}
	}
	p.At(0, 1, 18).Skull(at(k, 7, 7.6, 8, 8.4, 8.6, 8.8, 9), k)
	if k.t >= 1 {
		p.At(0, 0, 21).Both(func(q Pen) {
			q.Tube(2.2, .4, []*Mat{bone, bone, bone, k.trim, k.trim, k.trim, k.gem}[k.t], V{5, 0, 2}, V{10, 0, 5}, V{10, 0, 12 + float64(k.t)*.6})
		})
	}
	if k.t >= 3 { // chama sombria
		for i := 0; i < 5; i++ {
			p.At(0, -2, 22).Ry(float64(i)*18-36).Cone(3, .2, 13+5*hash(i, 4, 4), glow([]string{"#b852ff", "#ff2b5a", "#ffe08a", "#7fe9ff"}[k.t-3], .7))
		}
	}
}

func hood(p Pen, k *kit) {
	if k.t >= 3 {
		horn := k.trim
		if k.t == 6 {
			horn = k.gem
		}
		p.Both(func(q Pen) {
			q.Tube(4, .5, horn, V{11, -2, 12}, V{21, -2, 18}, V{25, -2, 25}, V{at(k, 0, 0, 0, 20, 17, 23, 25), -2, at(k, 0, 0, 0, 30, 32, 33, 33)})
		})
	}
	cape := mirror(P2{0, -28}, P2{12, -24}, P2{25, -27}, P2{22, -12}, P2{17, 4}, P2{14, 17}, P2{6, 25}, P2{0, 28})
	p.Puff(cape, true, 11, 9, k.cloth, nil, 0)
	p.At(0, 5, 1).Puff(mirror(P2{0, -13}, P2{9, -10}, P2{12, 2}, P2{8, 13}, P2{0, 18}), true, 5, 6, k.cloth, k.trim, at(k, 1.4, 1.8, 2.2, 2.4)) // borda do capuz
	p.At(0, 8.2, 0).Puff(mirror(P2{0, -10}, P2{7, -8}, P2{9, 2}, P2{6, 10}, P2{0, 14}), true, 4, 3.6, flat("#07050a"), nil, 0)
	eyes := [7]string{"#8a7aa0", "#a86ae0", "#b852ff", "#ffb02e", "#ff2b45", "#fff0a8", "#7fe9ff"}[k.t]
	if k.two != nil {
		eyes = k.two[1]
	}
	p.Both(func(q Pen) { // olhos
		q.At(3.8, 12, 1).Ry(-14).Ball(2.5, .8, at(k, .8, 1, 1.2, 1.4), glow(eyes, 1.2))
	})
	if k.t >= 1 {
		p.At(0, 9, -17).Skull(at(k, 0, 4, 4.6, 5, 5.4, 5.4, 5.6), k)
	} else {
		p.At(0, 9, -17).Ball(3, 2, 3, k.trim)
	}
	if k.t >= 2 {
		p.At(0, 11.4, 17.6).Jewel(at(k, 0, 0, 2, 2.6, 3, 3, 3.2), k)
	}
	if k.t >= 4 {
		p.Both(func(q Pen) {
			q.At(19, 3, -10).Ry(48).Spike(3, 12, k.trim)
			q.At(21, 3, -19).Ry(72).Spike(2.6, 10, k.trim)
		})
	}
}

func tatters(p Pen, k *kit) {
	rag := func(q Pen) { // manga rasgada
		q.At(0, -2, 0).Puff([]P2{{9, 20}, {17, 16}, {24, -3}, {28, -17}, {23, -13}, {21, -20}, {18, -12}, {15, -16}, {13, 4}}, false, 6, 5, k.cloth, nil, 0)
	}
	p.Both(rag)
	p.Puff([]P2{{-7, 22}, {-14, 17}, {-11, 2}, {-15, -14}, {-18, -30}, {-12, -23}, {-8, -31}, {-4, -22}, {0, -29}, {4, -23}, {8, -31}, {12, -23}, {18, -30}, {15, -14}, {11, 2}, {14, 17}, {7, 22}}, false, 8, 7, k.cloth, nil, 0)
	p.At(0, 2, 0).Puff([]P2{{-4, 19}, {4, 19}, {3, -4}, {6, -22}, {2, -17}, {0, -25}, {-2, -17}, {-6, -22}, {-3, -4}}, false, 4, 6.6, k.lining, k.trim, .9)
	p.At(0, 1, -6).Oval(11, 7.4, 1, 4, k.hide)
	p.At(0, 9, -4).Skull(at(k, 3.6, 4.4, 4.8, 5.2), k)
	bone := steel("#d6caa8", .15)
	if k.t >= 3 {
		bone = k.trim
	}
	p.Both(func(q Pen) { // costelas e ombreiras de osso
		for i := 0; i < int(at(k, 0, 2, 3, 3)); i++ {
			q.Tube(1.3, .7, bone, V{1, 8.6, 12 - float64(i)*4.4}, V{8, 7.4, 13 - float64(i)*4.4}, V{11, 3, 9 - float64(i)*4.4})
		}
		if k.t >= 2 {
			q.At(15, 2, 17).Skull(at(k, 0, 0, 5.4, 6, 6.4, 6.6, 6.8), k)
		}
		if k.t >= 3 {
			q.At(18, 1, 20).Ry(20).Spike(2.4, at(k, 0, 0, 0, 9, 12, 12, 12), k.trim)
			q.At(21, 1, 17).Ry(54).Spike(2.4, at(k, 0, 0, 0, 8, 11, 11, 11), k.trim)
		}
		if k.t == 6 {
			q.At(7, 7, -20).Ball(1.8, 1.4, 3, k.gem)
		}
	})
	p.At(0, -3, 20).Oval(9, 5, 1.3, 5, k.lining)
}

// ---------- arqueiro ----------
func longbow(p Pen, k *kit) {
	p = p.Ry(45)
	m := k.wood
	if k.t >= 3 {
		m = k.metal
	}
	if k.t == 6 {
		m = crystal("#8fdcff", .5)
	}
	r := at(k, 1.8, 2, 2.3, 2.5, 2.7, 2.7, 2.7)
	p.Tube(r, r*.45, m, V{-15, 0, 0}, V{-13, 0, 14}, V{-4, 0, 27}, V{at(k, 4, -1, -3, -7), 0, 33})
	p.Tube(r, r*.45, m, V{-15, 0, 0}, V{-13, 0, -14}, V{-4, 0, -27}, V{at(k, 4, -1, -3, -7), 0, -33})
	str := flat("#e8e0cc")
	if k.t >= 3 {
		str = glow(k.glow, .8)
	}
	p.Rod(V{-1, 0, 31}, V{8, 0, 0}, .5, .5, str)
	p.Rod(V{-1, 0, -31}, V{8, 0, 0}, .5, .5, str)
	p.At(-15, 0, -5).Cone(3, 3, 10, k.hide)
	for _, z := range []float64{-7, 5} {
		p.At(-15, 0, z).Cone(3.4, 3.4, 2, k.trim)
	}
	// flecha
	p.Rod(V{8, 0, 0}, V{-29, 0, 0}, .9, .9, k.wood)
	tip := k.metal
	if k.t >= 2 {
		tip = k.gem
	}
	p.At(-26, 0, 0).Ry(-90).Gem(3, 9, tip)
	for _, s := range []float64{-1, 1} {
		p.At(5, 0, s*1.6).Ry(90).Ball(1.8, .8, 5, k.cloth)
	}
	p.Both(func(q Pen) {})
	for _, s := range []float64{-1, 1} {
		q := p
		if s < 0 {
			q.F.C = q.F.C.Mul(-1)
		}
		switch {
		case k.t == 1:
			q.At(-13, 0, 14).Leaf(8, &Mat{F: k.cloth.F})
		case k.t == 2:
			q.At(-13, 2, 14).Jewel(2.4, k)
		case k.t == 3:
			q.At(-12, 0, 15).Ry(-50).Spike(2.4, 10, k.trim)
			q.At(-13, 2, 12).Jewel(2.8, k)
		case k.t == 4:
			for i := 0; i < 3; i++ {
				q.At(-14+float64(i)*3, 0, 10+float64(i)*6).Ry(-64+float64(i)*18).Spike(2.2, 9, k.trim)
			}
		case k.t >= 5:
			q.At(-13, 0, 9).Flip().Ry(-10).Wing(15, 4, k.feather)
			q.At(-13, 2, 9).Jewel(3, k)
		}
	}
}

func hunterCap(p Pen, k *kit) {
	// gorro de caçador visto de lado, com pena
	n := int(at(k, 1, 1, 2, 2, 3, 3, 3))
	for i := n - 1; i >= 0; i-- {
		q := p.At(3, -2-float64(i), 0).Ry(38 + float64(i)*17)
		l := 33 - float64(i)*4
		c := k.feather
		if k.t < 3 && k.two == nil {
			c = plate(hex([]string{"#a89a80", "#c8443c", "#e8e4d8"}[k.t]), .1)
		}
		q.At(0, 0, l*.55).Ball(4, 1.2, l*.46, c)
		q.Rod(V{0, 1, 2}, V{0, 1, l}, .7, .3, k.trim)
	}
	crown := []P2{{-21, -7}, {-17, 6}, {-6, 15}, {8, 15}, {17, 7}, {20, -6}, {4, -10}}
	p.Puff(crown, true, 12, 10, k.cloth, nil, 0)
	p.At(-3, 6, 6).Ry(74).Ball(1, 5, 12, k.lining)
	brim := []P2{{-23, -9}, {-10, -5}, {10, -6}, {22, -9}, {31, -17}, {16, -17}, {-8, -17}, {-22, -15}}
	p.At(0, 4, 0).Puff(brim, true, 5, 9, k.cloth, k.trim, at(k, .8, 1.4, 1.8, 2))
	p.At(0, 9, -7).Rod(V{-20, -3, -1}, V{20, -3, 0}, 1.6, 1.6, k.hide)
	p.At(4, 12, -7).Jewel(at(k, 1.8, 2.4, 3, 3.6, 4, 4.2, 4.4), k)
	if k.t >= 3 { // máscara de metal
		p.At(-14, 9, 1).Ball(4, 3, 4, k.metal)
		p.At(-6, 11, 3).Ball(3.4, 3, 3.4, k.metal)
	}
	if k.t == 4 {
		for i := 0; i < 4; i++ {
			p.At(-16+float64(i)*8, 0, 9+3*math.Sin(float64(i))).Ry(-30+float64(i)*20).Spike(2.4, 10, k.trim)
		}
	}
	if k.t >= 5 {
		p.At(-10, 10, -4).Flip().Ry(8).Wing(20, 4, k.feather)
	}
	if k.t == 6 {
		p.At(0, 0, 0).Rx(12).Hoop(27, .8, glow(k.glow, .9))
	}
}

func lacing(p Pen, k *kit, z0, z1 float64) {
	for z := z0; z < z1; z += 4.4 {
		p.At(0, 0, z).Ry(56).At(0, 0, -4).Cone(.6, .6, 8, k.trim)
		p.At(0, 0, z).Ry(-56).At(0, 0, -4).Cone(.6, .6, 8, k.trim)
	}
}

func jerkin(p Pen, k *kit) {
	// colete de couro sobre túnica curta, com alça da aljava
	p.At(0, -3, 0).Both(func(q Pen) {
		q.Puff([]P2{{11, 20}, {19, 15}, {23, 2}, {16, -1}, {13, 7}}, true, 5, 5, k.cloth, k.trim, at(k, .1, 1.2, 1.4))
	})
	for i := 0; i < 5; i++ { // abas da túnica
		x := float64(i)*7.4 - 14.8
		p.At(x, 1, -17).Puff(mirror(P2{0, -10}, P2{4.6, -7}, P2{4.4, 8}, P2{0, 8}), false, 3, 4, []*Mat{k.cloth, k.hide}[i%2], k.trim, at(k, .1, .8, 1))
	}
	p.Puff(mirror(P2{0, -14}, P2{13, -13}, P2{11, 0}, P2{15, 14}, P2{8, 22}, P2{0, 15}), true, 10, 7.6, k.hide, k.trim, at(k, .8, 1.2, 1.6))
	p.At(0, 7.4, 0).Box(1.4, 2, 14, black)
	lacing(p.At(0, 8.6, 0), k, 1, 13)
	p.At(0, 1, -13).Oval(13, 8, 1, 4, k.trim)
	p.At(0, 9.4, -13).Box(6, 2, 5, k.metal)
	p.At(0, 6.8, 2).Ry(38).At(0, 0, -19).Box(4, 3, 37, k.lining) // alça
	if k.t >= 1 {
		p.At(-9, 9, 13).Jewel(at(k, 0, 1.8, 2.4, 2.8, 3, 3.2, 3.4), k)
	}
	p.At(17, -5, 8).Ry(16).At(0, 0, -8).Cone(5, 5.6, 22, k.hide) // aljava
	for i := 0; i < 3; i++ {
		p.At(19+float64(i)*3, -5, 22).Ry(16).Ball(1.6, 1, 5, k.feather)
	}
	if k.t >= 3 {
		p.Both(func(q Pen) { q.At(15, 1, 17).Ball(7, 6.6, 5, k.metal); q.At(16, 1, 13).Ball(7, 6.4, 4.4, k.metal) })
	}
	if k.t == 4 {
		p.Both(func(q Pen) { q.At(18, 1, 19).Ry(38).Spike(2.6, 11, k.trim) })
	}
	if k.t >= 5 {
		p.Both(func(q Pen) { q.At(14, 0, 18).Ry(-6).Wing(17, 4, k.feather) })
	}
}

// ---------- besteiro ----------
func crossbow(p Pen, k *kit) {
	p = p.Ry(45)
	arm := k.metal
	if k.t == 0 {
		arm = k.wood
	}
	stock := beam([]string{"#7a5838", "#a8743a", "#4e3628", "#7a3a1c", "#6e3440", "#e2d3a8", "#8a98d8"}[k.t])
	p.At(0, 0, -32).Taper(9, 5, 5.4, 5, 16, stock) // coronha
	p.At(0, 0, -17).Box(5.6, 5, 40, stock)
	p.At(0, 2.6, -14).Box(2, 1.4, 37, k.trim)
	p.At(5, 0, -12).Ry(18).Box(2, 2, 7, k.trim) // gatilho
	w := at(k, 20, 22, 24, 25, 26, 26, 26)
	b := p.At(0, 0, 19)
	b.Both(func(q Pen) {
		q.Tube(2.8, 1, arm, V{0, 0, 0}, V{w * .5, 0, -1}, V{w * .85, 0, -6}, V{w, 0, at(k, -12, -13, -14, -13)})
		q.Rod(V{w - .5, 0, -13}, V{0, 1, -17}, .55, .55, flat("#e8e0cc"))
		switch k.t {
		case 2:
			q.At(w*.55, 2, -1.4).Jewel(2.2, k)
		case 3:
			q.At(w*.5, 0, 0).Ry(20).Spike(2.6, 9, k.trim)
			q.At(w*.9, 0, -8).Ball(3, 2.6, 3, k.trim)
		case 4:
			for i := 0; i < 3; i++ {
				q.At(w*(.3+.25*float64(i)), 0, -float64(i)*2).Ry(10+float64(i)*18).Spike(2.2, 9, k.trim)
			}
		case 5:
			q.At(5, -2, 0).Ry(-4).Wing(19, 4, k.feather)
		case 6:
			for i := 0; i < 3; i++ {
				q.At(w*(.3+.25*float64(i)), 0, -float64(i)*2).Ry(8+float64(i)*20).Gem(2.6, 11, crystal("#9fe8ff", .6))
			}
		}
	})
	b.At(0, 0, -4).Box(8, 7, 8, k.trim)
	if k.t >= 1 {
		b.At(0, 4, 0).Jewel(at(k, 0, 2, 2.6, 3, 3.4, 3.6, 3.8), k)
	}
	p.Rod(V{0, 4, 0}, V{0, 4, 27}, 1, 1, stock) // virote
	tip := k.metal
	if k.t >= 3 {
		tip = k.gem
	}
	p.At(0, 4, 26).Gem(3, 8, tip)
	b.At(0, 0, 4).Hoop(4, 1.1, k.metal) // estribo
	if k.t >= 2 {
		p.At(0, 4, -6).Cone(2.6, 2.6, 12, k.metal) // luneta
		p.At(0, 4, 5).Cone(3.4, 3.4, 2, k.trim)
	}
}

func goggles(p Pen, k *kit) {
	p = p.Rz(-10)
	if k.t >= 5 {
		p.Both(func(q Pen) { q.At(15, 0, 0).Wing(22, 5, k.feather) })
	}
	p.At(0, 0, 0).Ball(19, 17, 22, k.hide, Plane{V{0, 0, -1}, 5}) // touca de couro
	p.At(0, 0, -5).Cone(19, 18.4, 3, k.trim)
	p.Both(func(q Pen) { // abas das orelhas
		q.At(16, 0, -14).Puff(mirror(P2{0, -13}, P2{4, -9}, P2{5.6, 8}, P2{0, 9}), true, 4, 7, k.hide, k.trim, at(k, .6, 1, 1.4))
		q.At(16.4, 5, -25).Box(2, 1.6, 6, k.trim)
	})
	for i := 0; i < 3; i++ { // costuras
		p.Rz(float64(i-1)*46).Tube(.8, .8, k.trim, V{0, 17.6, -1}, V{0, 14.6, 13}, V{0, 5, 21.6})
	}
	p.At(0, 0, 1).Cone(19.2, 18.8, 5, k.lining) // tira dos óculos
	lens := crystal([]string{"#7a94a0", "#5ce07a", "#5a9cff", "#ffb02e", "#ff3d58", "#ffe48a", "#7fe9ff"}[k.t], .35+.08*float64(k.t))
	if k.two != nil {
		lens = crystal(k.two[1], .7)
	}
	r := at(k, 5.8, 6.2, 6.8, 7.2, 7.4, 7.6, 7.8)
	p.Both(func(q Pen) {
		g := q.At(7.8, 15, 3.4).Rz(-14).Rx(-90)
		g.Cone(r+1.8, r+1, 5, k.metal)
		g.At(0, 0, 3.4).Cone(r-.6, r-.6, 2.4, lens)
		g.At(-r*.35, -r*.35, 5.2).Ball(1.5, 1.5, .8, glow("#ffffff", .9))
		if k.t >= 2 {
			for i := 0; i < 6; i++ {
				g.Rz(float64(i)*60+30).At(r+1, 0, 4.4).Ball(1, 1, 1, k.trim)
			}
		}
		if k.t == 4 {
			q.At(13, 4, 14).Ry(36).Spike(3, 15, k.trim)
			q.At(6, 4, 20).Ry(14).Spike(3, 11, k.trim)
		}
	})
	if k.t >= 3 { // lente extra de mira
		q := p.At(8, 21, 4).Rx(-90)
		q.Cone(4.6, 4, 5, k.trim)
		q.At(0, 0, 4).Cone(3, 3, 1.6, lens)
		p.At(0, 14, 16).Jewel(3, k)
	}
	if k.t == 6 {
		for i := 0; i < 5; i++ {
			p.At(0, 0, 0).Ry(float64(i)*26-52).At(0, -3, 20).Gem(3, 12, k.gem)
		}
	}
}

func coat(p Pen, k *kit) {
	// casaco longo com chapas rebitadas e cartucheira de virotes
	p.Both(func(q Pen) {
		q.At(0, -3, 0).Puff([]P2{{10, 20}, {19, 17}, {24, 0}, {25, -13}, {17, -14}, {14, 4}}, true, 5, 5, k.cloth, nil, 0)
		q.At(21, 1, -13).Ry(-4).Box(9, 9, 6, k.hide)
	})
	p.At(0, -2, 0).Puff(mirror(P2{0, -20}, P2{8, -29}, P2{20, -28}, P2{14, -6}, P2{14, 16}, P2{7, 22}, P2{0, 20}), false, 7, 6, k.cloth, k.trim, at(k, .8, 1.2, 1.6, 2))
	p.Puff(mirror(P2{0, -9}, P2{11, -8}, P2{12, 6}, P2{13, 15}, P2{6, 20}, P2{0, 12}), true, 8, 7.6, k.hide, nil, 0)
	for r := 0; r < 3; r++ { // chapas
		for i := 0; i < 4; i++ {
			x := (float64(i) - 1.5) * 5.6
			if k.t >= 1 {
				p.At(x, 7.4-math.Abs(x)*.1, -5+float64(r)*6).Rx(-4).Box(4.8, 1.8, 5, k.metal)
			}
			p.At(x, 9, -2.6+float64(r)*6).Ball(.9, .8, .9, k.trim)
		}
	}
	p.Both(func(q Pen) { // lapelas
		q.At(0, 7, 0).Puff([]P2{{1, 10}, {6, 21}, {12, 19}, {8, 8}}, false, 2, 2.4, k.cloth, k.trim, 1)
	})
	b := p.At(0, 10, 3).Ry(-40)
	b.At(0, 0, -20).Box(5, 2, 40, k.lining)
	for i := 0; i < 6; i++ {
		b.At(0, 1.6, -15+float64(i)*5.6).Ry(90).At(0, 0, -4).Cone(1.2, 1.1, 7, []*Mat{k.wood, k.metal}[min(1, k.t)])
		b.At(0, 1.6, -15+float64(i)*5.6).Ry(90).At(0, 0, 3).Cone(1.3, .1, 3.4, k.gem)
	}
	p.At(0, 1, -12).Oval(12, 7.6, 1, 4, k.hide)
	p.At(0, 9, -12.6).Box(6, 2, 5.4, k.trim)
	if k.t >= 2 { // ombreira só no braço que segura a besta
		for i := 1; i >= 0; i-- {
			p.At(-18-float64(i)*1.6, 2, 15-float64(i)*5).Ball(8.6, 7.6, 5.4, k.metal)
		}
		p.At(-18, 9, 16).Jewel(at(k, 0, 0, 2.2, 2.8, 3, 3.2, 3.4), k)
	}
	if k.t == 3 || k.t == 4 {
		for i := 0; i < int(at(k, 0, 0, 0, 1, 3)); i++ {
			p.At(-15-float64(i)*4.4, 2, 19-float64(i)*2).Ry(-14-float64(i)*24).Spike(2.6, 11, k.trim)
		}
	}
	if k.t >= 5 {
		p.At(0, -5, 8).Both(func(q Pen) { q.At(10, 0, 6).Wing(21, 5, k.feather) })
	}
}

// ---------- folha ----------
const slot, levels = 64, 9

// icon desenha a peça e, do nível 150 em diante, os enfeites do tema por cima.
func icon(it piece, t, tier int) []Pixel {
	return shoot(func(p Pen, k *kit) {
		it.draw(p, k)
		if t >= 7 {
			themes[it.cls][t-7].adorn(p, k, it.name)
		}
	}, newKit(it.cls, it.name, t, tier))
}

func shoot(draw func(Pen, *kit), k *kit) []Pixel {
	s := &Scene{Sun: V{-.55, .72, .62}.Norm(), SunCol: V{1.35, 1.27, 1.1}, Sky: V{.5, .54, .64}}
	draw(Pen{s, World}, k)
	s.Build()
	// tudo cabe no quadro, com 3 pontos de folga
	se, ce := math.Sincos(rad(10))
	lo, hi := V{1e9, 1e9, 0}, V{-1e9, -1e9, 0}
	probe := s.Render(Shot{W: 100, H: 100, El: 10, SS: 1, Scale: 1, Ox: -50, Oy: -50, AO: 1})
	for i, p := range probe {
		if p.A > 0 {
			lo = min3(lo, V{float64(i%100) - 50, float64(i/100) - 50, 0})
			hi = max3(hi, V{float64(i%100) - 49, float64(i/100) - 49, 0})
		}
	}
	_, _ = se, ce
	scale := math.Min(1.12, 57/math.Max(hi.X-lo.X, hi.Y-lo.Y))
	sh := Shot{W: slot, H: slot, El: 10, SS: 4, Scale: scale, AO: 9, AOAmt: .7,
		Ox: (lo.X+hi.X)/2 - slot/2/scale, Oy: (lo.Y+hi.Y)/2 - slot/2/scale}
	px := s.Render(sh)
	Ink(px, slot, slot, 3, .62)
	return px
}

// items grava uma folha por classe: uma linha por item, em ordem de espaço e nível, e uma coluna por raridade.
func items(out string) {
	sheets := map[string][]piece{}
	for _, it := range pieces {
		sheets[it.cls] = append(sheets[it.cls], it)
	}
	var wg sync.WaitGroup
	gate := make(chan bool, max(1, runtime.NumCPU()*2/3))
	for cls, slots := range sheets {
		img := image.NewNRGBA(image.Rect(0, 0, slot*7, slot*levels*len(slots)))
		var cells sync.WaitGroup
		for r, it := range slots {
			for i := 0; i < 7*levels; i++ {
				cells.Add(1)
				gate <- true
				go func() {
					defer cells.Done()
					t, tier := i/7, i%7
					stamp(img, icon(it, t, tier), tier*slot, (r*levels+t)*slot, tier)
					<-gate
				}()
			}
		}
		wg.Add(1)
		go func() {
			defer wg.Done()
			cells.Wait()
			savePNG(img, filepath.Join(out, cls+".png"))
		}()
	}
	wg.Wait()
}

func savePNG(img image.Image, path string) {
	f, err := os.Create(path)
	if err != nil {
		panic(err)
	}
	defer f.Close()
	if err := png.Encode(f, img); err != nil {
		panic(err)
	}
}

// stamp recorta com borda dura, põe o contorno preto e, nas raridades altas, uma aura.
func stamp(img *image.NRGBA, px []Pixel, ox, oy, t int) {
	solid := func(x, y int) bool { return x >= 0 && y >= 0 && x < slot && y < slot && px[y*slot+x].A >= .5 }
	aura := hex(tierGlow[t])
	for y := 0; y < slot; y++ {
		for x := 0; x < slot; x++ {
			p := px[y*slot+x]
			if solid(x, y) {
				c := p.Col.Mul(1 / p.A)
				ch := func(v float64) uint8 {
					v = math.Max(0, v)
					v /= 1 + .16*v*v
					return uint8(clamp(math.Round(math.Sqrt(v)*255/7)*7, 0, 255))
				}
				img.SetNRGBA(ox+x, oy+y, color.NRGBA{ch(c.X), ch(c.Y), ch(c.Z), 255})
				continue
			}
			near := 9.0
			for b := -4; b <= 4; b++ {
				for a := -4; a <= 4; a++ {
					if solid(x+a, y+b) {
						near = math.Min(near, math.Hypot(float64(a), float64(b)))
					}
				}
			}
			switch {
			case near <= 1:
				img.SetNRGBA(ox+x, oy+y, color.NRGBA{11, 14, 19, 255})
			case t >= 4 && near < 5:
				a := (1 - (near-1)/4) * []float64{.34, .46, .56}[t-4]
				img.SetNRGBA(ox+x, oy+y, color.NRGBA{uint8(math.Sqrt(aura.X) * 255), uint8(math.Sqrt(aura.Y) * 255), uint8(math.Sqrt(aura.Z) * 255), uint8(a * 255)})
			}
		}
	}
}

// proof grava uma prova rápida: uma linha por item, os níveis de `first` em diante, cada um na raridade de mesmo número.
func proof(out string, from, to, first int) {
	img := image.NewNRGBA(image.Rect(0, 0, slot*levels, slot*(to-from)))
	var cells sync.WaitGroup
	for r, it := range pieces[from:to] {
		for t := first; t < levels; t++ {
			cells.Add(1)
			go func() {
				defer cells.Done()
				tier := []int{0, 1, 2, 3, 4, 5, 6, 2, 5}[t]
				stamp(img, icon(it, t, tier), t*slot, r*slot, tier)
			}()
		}
	}
	cells.Wait()
	savePNG(img, out)
}
