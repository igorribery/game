package main

import "math"

// Os sete heróis da luta, de perfil. Cada um tem a pose parada, a do golpe e a do lançamento.

type Fighter struct {
	Size       Size
	Rest       Pose
	Blow, Cast []Key // o golpe acerta em t = 0.5; o lançamento termina com a magia pronta
	Swing      float64
	Draw       func(r Rig)
}

const near, far = 0, 1

func with(o Pose, change func(*Pose)) Pose { change(&o); return o }

// ---------- partes comuns ----------
type looks struct{ skin, hair, eye string }

func (h Pen) Face(f looks) {
	h.Field(V{13, 14, 14}, skin(f.skin, .12), func(q V) float64 {
		d := smin(egg(q, V{0, 0, 9}, V{9.2, 10, 10}), egg(q, V{0, 3.4, 2.6}, V{6.6, 6.4, 5.4}), 3.4)
		d = smin(d, limb(q, V{0, 9.4, 7}, V{0, 11.6, 4.6}, .8, 1.5), 1.2)
		return smin(d, limb(q, V{0, -1, 2}, V{0, -2, -5}, 4.4, 4.8), 2) * .8
	})
	for _, x := range sides {
		h.At(x*4.6, 8.2, 7.4).Rz(-x*24).Ball(2, 1.2, 2.6, flat("#fff6ec"))
		h.At(x*4.6, 8.8, 7.2).Rz(-x*24).Ball(1.3, 1.2, 2.3, flat(f.eye))
		h.At(x*4.7, 9, 10.6).Rz(-x*24).Ry(x*10).Box(5, 1.4, 1.2, flat(f.hair))
	}
	h.At(0, 9.2, .8).Ball(2.6, .8, .6, flat("#8a4a3a"))
}
func (h Pen) Ear(m *Mat, long float64) {
	for _, x := range sides {
		h.At(x*9, -.5, 7).Ball(1.5, 2.4, 3.2, m)
		if long > 0 {
			h.Rod(V{x * 9.2, -.6, 7.4}, V{x * 12.5, -long, 13}, 2.4, .3, m)
		}
	}
}

// Hair é uma touca de mechas. `back` é até onde o cabelo desce na nuca.
func (h Pen) Hair(c string, back, wild, sway float64) {
	h.At(0, -2, 10).Field(V{15, 17, 24}, skin(c, .7), func(q V) float64 {
		d := math.Max(egg(q, V{}, V{10.6, 11.2, 10.6}), q.Y-5.6+math.Abs(q.X)*.1-math.Max(0, q.Z-3)*.9)
		d = math.Max(d, -q.Z-3+math.Max(0, -q.Y)*2)
		for i := 0; i < 9; i++ {
			a := float64(i)*.72 - .35
			s, c := math.Sincos(a)
			tip := V{c * 11, -s*11 - 1, 4 + wild*(3+5*hash(i, 2, 2)) - back*.8*smooth(.2, 1, s)}
			d = smin(d, limb(q, V{c * 6.5, -s * 6, 4}, tip, 4, .8), 1.4)
		}
		for i := -2; i <= 2; i++ { // franja
			d = smin(d, limb(q, V{float64(i) * 3.2, 6, 7}, V{float64(i)*3.9 + .8, 12, 2.6 + math.Abs(float64(i))*.6}, 2.8, .5), 1)
		}
		if back > 4 {
			lag := math.Sin(sway+1) * 1.5
			for _, x := range []float64{-5, 0, 5} {
				d = smin(d, limb(q, V{x, -8, 1}, V{x * 1.1, -10.5 - lag, -back}, 4, 1.6), 2)
			}
		}
		return d * .7
	})
}

// Cowl é o capuz, aberto na frente.
func (r Rig) Cowl(out, in, trim *Mat) {
	h := r.Head
	shell := func(q V) float64 {
		d := smin(egg(q, V{0, -1.5, 9.5}, V{12.4, 13, 13}), limb(q, V{0, -9, 14}, V{0, -16, 13}, 7, 2), 4)
		d = smin(d, egg(q, V{0, -1, -4}, V{13, 11, 7}), 5)
		return d
	}
	open := func(q V) float64 { return egg(q, V{0, 13, 7.4}, V{13, 14.6, 10.6}) }
	h.Field(V{17, 22, 26}, out, func(q V) float64 { return math.Max(shell(q), -open(q)) * .7 })
	h.Field(V{17, 22, 26}, trim, func(q V) float64 {
		return math.Max(shell(q)-.7, math.Max(-open(q), open(q)-1.6)) * .7
	})
	h.At(0, -3, 9).Ball(9.8, 9, 10, in)
}

// Arms veste os dois braços com manga e mão.
func (r Rig) Arms(up, low, hand *Mat, r0, r1, cuff float64, trim *Mat) {
	for i := range sides {
		s, e, h := r.Shoulder[i], r.Elbow[i], r.H[i]
		r.Up.Rod(s, e, r0, r0*.86, up)
		r.Up.At(e.X, e.Y, e.Z).Ball(r0*.88, r0*.88, r0*.88, up)
		w := e.Lerp(h, .82)
		r.Up.Rod(e, w, r1, cuff, low)
		if trim != nil {
			r.Up.Rod(e.Lerp(h, .7), w.Add(h.Sub(e).Mul(.02)), cuff+.5, cuff+.9, trim)
		}
		r.Up.At(h.X, h.Y, h.Z).Ball(3.5, 3.5, 3.5, hand)
	}
}

// Legs veste pernas de calça, com bota até o joelho.
func (r Rig) Legs(thigh, shin, knee *Mat, r0, r1 float64) {
	for i := range sides {
		r.Root.Rod(r.Hip[i], r.Knee[i], r0, r0*.8, thigh)
		k, a := r.Knee[i], r.Ankle[i]
		r.Root.At(k.X, k.Y, k.Z).Ball(r0*.84, r0*.84, r0*.84, knee)
		r.Root.Rod(k, a, r1, r1*.8, shin)
		r.Foot(i, r1*.86, r1*1.75, 4.4, shin)
	}
}

// Torso é o tronco: cintura, peito e ombros em uma peça só.
func (r Rig) Torso(m *Mat, chest, waist float64) {
	r.Up.At(0, 0, 13).Field(V{chest + 5, chest + 4, 21}, m, func(q V) float64 {
		z := q.Z + 13
		d := smin(egg(q, V{0, 0, 7}, V{chest, chest * .82, 11}), egg(q, V{0, 0, -9}, V{waist, waist * .84, 9}), 6)
		return smin(d, limb(q, V{-chest * .72, 0, 12}, V{chest * .72, 0, 12}, 5, 5), 4)*.8 + 0*z
	})
}

// Robe é a saia da túnica: acompanha as pernas e atrasa atrás do corpo.
func (r Rig) Robe(c, dark, trim string, wide float64) {
	o := r.Pose
	base, edge, line := hex(c), hex(dark), hex(trim)
	top := r.Hip[0].Z + 5
	hem := (r.Ankle[0].Y+r.Ankle[1].Y)*.5 - math.Abs(r.Ankle[0].Y-r.Ankle[1].Y)*.18
	m := &Mat{Bump: .5, F: func(s *Surf) {
		z := s.P.Z + 24
		n := fbm(s.P.X*.22+s.P.Y*.2, z*.07, 4)
		s.Col, s.H = edge.Lerp(base, .25+.95*n), n*2
		if z < 7.6 {
			s.Col = line.Mul(.75 + .4*n)
		}
	}}
	r.Root.At(0, 0, 24).Field(V{26, 44, 26}, m, func(q V) float64 {
		z := q.Z + 24
		f := clamp((top-z)/top, 0, 1)
		y := q.Y - mix(o.Y, hem, f*f) + math.Sin(o.Sway-f*2.4)*1.6*f
		a := math.Atan2(y, q.X)
		rad := 9.4 + wide*f + math.Sin(a*7+o.Sway)*1.1*f
		d := math.Hypot(q.X*1.06, y) - rad
		p := V{q.X, q.Y, z}
		for i := range sides {
			d = smin(d, limb(p, r.Hip[i], r.Knee[i].Add(V{0, -2.4, 0}), 7, 5.2), 7)
			d = smin(d, limb(p, r.Knee[i].Add(V{0, -2.4, 0}), r.Ankle[i].Add(V{0, -1, 2}), 5.2, 6), 7)
		}
		return math.Max(math.Max(d, z-top), 3-z) * .6
	})
}

// Cape é a capa nas costas. Voa mais quanto mais rápido o corpo vai.
func (r Rig) Cape(m *Mat, width, long, wind float64) {
	o := r.Pose
	r.Up.At(0, -9, 26-long/2).Field(V{width + 4, 34, long/2 + 2}, m, func(q V) float64 {
		f := (long/2 - q.Z) / long
		y := -f*(5+wind*22) - math.Sin(o.Sway-f*4)*(1+wind*2.4)*f + math.Sin(q.X*.5+o.Sway)*.7*f
		w := width * (.72 + .36*f)
		return math.Max(math.Max(math.Abs(q.Y-y)-1.3, math.Abs(q.X)-w), math.Abs(q.Z)-long/2) * .55
	})
}

func cloak(c, trim string) *Mat {
	k, t := hex(c), hex(trim)
	return &Mat{Bump: .4, F: func(s *Surf) {
		fold := math.Sin(s.P.X * .7)
		s.Col, s.H = k.Mul(.82+.3*fold*fold), fold*1.2
		if s.P.Z < -s.Size.Z+4.4 {
			s.Col = t
		}
	}}
}

// staff põe um cajado na mão de perto e devolve a ponta.
func (r Rig) staff(low, high float64, m *Mat) Pen {
	h, d := r.H[near], r.Pose.Dir.Norm()
	r.Up.Rod(h.Sub(d.Mul(low)), h.Add(d.Mul(high)), 1.6, 1.9, m)
	tip := h.Add(d.Mul(high))
	f, _ := r.Up.F.Along(tip, tip.Add(d))
	return Pen{r.Up.S, f}
}
func (p Pen) lamp(c string, radius, power float64) {
	p.S.Lights = append(p.S.Lights, Lamp{p.F.O, radius, hex(c).Mul(power)})
}

// ---------- poses de quem lança ----------
var caster = Pose{
	Feet: [2]V{{0, -6, 0}, {0, 6, 0}}, Hands: [2]V{{-13, 22, 8}, {13, 6, 2}}, Dir: V{-.05, .2, 1}, Lean: 2, Twist: -4,
}

func casterBlow(rest Pose) []Key {
	return []Key{
		{T: 0, P: rest},
		{T: .36, P: with(rest, func(o *Pose) {
			o.Hands = [2]V{{-13, -2, 35}, {12, 18, 12}}
			o.Dir, o.Lean, o.Twist, o.Y, o.Charge, o.Nod = V{0, -.35, 1}, -7, 22, -3, 1, 6
		})},
		{T: .5, Snap: true, P: with(rest, func(o *Pose) {
			o.Hands = [2]V{{-9, 27, 21}, {13, -6, 12}}
			o.Dir, o.Lean, o.Twist, o.Y, o.Charge = V{0, 1, .3}, 15, -26, 6, .5
			o.Feet = [2]V{{-24, -13, 1}, {0, 15, 0}}
		})},
		{T: .66, P: with(rest, func(o *Pose) {
			o.Hands = [2]V{{-9, 26, 18}, {13, -5, 10}}
			o.Dir, o.Lean, o.Twist, o.Y, o.Charge = V{0, 1, .22}, 16, -24, 6, .1
			o.Feet = [2]V{{-20, -12, 1}, {0, 14, 0}}
		})},
		{T: 1, P: rest},
	}
}
func casterCast(rest Pose) []Key {
	return []Key{{T: 0, P: rest}, {T: 1, P: with(rest, func(o *Pose) {
		o.Hands = [2]V{{-15, 18, 33}, {12, 17, 12}}
		o.Dir, o.Lean, o.Charge, o.Nod = V{0, .12, 1}, -5, 1, 9
	})}}
}

// ---------- guerreiro ----------
func warriorFighter() Fighter {
	rest := Pose{
		Feet: [2]V{{0, -9, 0}, {0, 10, 0}}, Hands: [2]V{{-17, 8, 4}, {10, 15, 10}}, Lean: 5, Z: -2, Twist: 8,
		Dir: V{0, .72, .7}, Off: V{-.62, .78, .05},
	}
	silver, darker := steel("#b9c6d6", 1), steel("#7d8ba0", .7)
	blue, trim := cloak("#2459b8", "#e2ac45"), steel("#e2ac45", 1)
	return Fighter{Size: human, Rest: rest, Swing: 7,
		Blow: []Key{
			{T: 0, P: rest},
			{T: .34, P: with(rest, func(o *Pose) {
				o.Hands = [2]V{{-17, -9, 34}, {9, 17, 14}}
				o.Dir, o.Lean, o.Twist, o.Y, o.Z = V{0, -.75, .55}, -9, 34, -5, -3
				o.Feet = [2]V{{0, -11, 0}, {12, 9, 4}}
			})},
			{T: .5, Snap: true, P: with(rest, func(o *Pose) {
				o.Hands = [2]V{{-8, 26, 15}, {13, 2, 8}}
				o.Dir, o.Lean, o.Twist, o.Y, o.Z = V{0, 1, -.12}, 22, -34, 9, -6
				o.Feet = [2]V{{-30, -17, 2}, {0, 22, 0}}
			})},
			{T: .62, P: with(rest, func(o *Pose) {
				o.Hands = [2]V{{-3, 20, 1}, {14, 0, 8}}
				o.Dir, o.Lean, o.Twist, o.Y, o.Z = V{.35, .75, -.62}, 24, -38, 9, -6
				o.Feet = [2]V{{-30, -17, 2}, {0, 22, 0}}
			})},
			{T: 1, P: rest},
		},
		Cast: []Key{{T: 0, P: rest}, {T: 1, P: with(rest, func(o *Pose) {
			o.Hands[near], o.Dir, o.Lean = V{-14, 5, 36}, V{0, .1, 1}, -3
		})}},
		Draw: func(r Rig) {
			r.Cape(blue, 11, 44, .2+math.Max(0, r.Pose.Lean-5)*.05)
			r.Legs(darker, silver, silver, 6.4, 5.6)
			r.Torso(silver, 12.6, 9.6)
			r.Up.At(0, 0, 2).Oval(10.6, 9.4, .96, 3.4, trim)
			for _, y := range []float64{0, 180} { // saiote azul
				r.Up.Rz(y).At(0, 7.4, -13).Rx(-6).Taper(14, 2.4, 11, 2.4, 16, blue)
			}
			r.Up.At(0, 9.4, 13).Rx(4).Box(4, 2.4, 9, flat("#2f6fe0"))
			r.Up.At(0, 9.6, 16).Rx(4).Box(9, 2.2, 3.4, flat("#2f6fe0"))
			r.Arms(darker, silver, steel("#8f9db2", .8), 4.8, 4.4, 5, trim)
			for i, s := range sides {
				a := r.Shoulder[i]
				r.Up.At(a.X+s*1.5, a.Y, a.Z+1.5).Ball(7.6, 7.8, 6.6, silver)
				r.Up.At(a.X+s*1.8, a.Y, a.Z-2.4).Oval(7.9, 8, 1, 1.8, trim)
			}
			r.Head.At(0, -.5, -4).Oval(8, 7.6, .84, 5, silver)
			r.Head.Face(looks{"#e8b48c", "#5a3520", "#2a4c8c"})
			r.Head.Ear(skin("#e0a680", .1), 0)
			r.Head.Hair("#6b4026", 3, .5, r.Pose.Sway)
			// espada
			h, d := r.H[near], r.Pose.Dir.Norm()
			f, _ := r.Up.F.Along(h, h.Add(d))
			s := Pen{r.Up.S, f}
			s.At(0, 0, -6).Cone(1.5, 1.5, 10, bark("#5a3420"))
			s.At(0, 0, -7).Ball(2.3, 2.3, 2.3, trim)
			s.At(0, 0, 4).Box(4, 13, 2.6, trim)
			s.Rz(90).At(0, 0, 6).Poly(1.8, steel("#dfeaf6", 1.2), P2{-3, 0}, P2{3, 0}, P2{2.6, 33}, P2{0, 40}, P2{-2.6, 33})
			// escudo
			o := r.Pose.Off.Norm()
			h = r.H[far].Add(o.Mul(4))
			side := V{0, 0, 1}.Cross(o).Norm()
			e := Pen{r.Up.S, Frame{r.Up.F.P(h), r.Up.F.D(side.Mul(-1)), r.Up.F.D(o), r.Up.F.D(o.Cross(side).Mul(1))}}
			form := []P2{{-10, 12}, {-11, -2}, {-6, -13}, {0, -18}, {6, -13}, {11, -2}, {10, 12}, {0, 14}}
			e.Puff(form, false, 4, 2.6, flat("#2459b8"), trim, 2.4)
			e.At(0, 3, -9).Box(3.4, 2, 18, silver)
			e.At(0, 3, 1).Box(13, 2, 3.4, silver)
		}}
}

// ---------- mago, druida, sacerdote e mago das trevas ----------
func mageFighter() Fighter {
	robe, trim := skin("#4c2f86", .7), flat("#f0902e")
	return Fighter{Size: human, Rest: caster, Blow: casterBlow(caster), Cast: casterCast(caster), Swing: 5, Draw: func(r Rig) {
		for i := range sides {
			r.Foot(i, 4.8, 8.6, 4, skin("#3a2618", .4))
		}
		r.Robe("#53338f", "#2b1c55", "#f0902e", 8)
		r.Torso(robe, 11.4, 9)
		r.Up.At(0, 0, 1.4).Oval(10.4, 9.2, .97, 4, skin("#7a4a22", .5))
		r.Up.At(0, 9.2, 3.4).Ball(2.6, 1.6, 2.8, gold)
		r.Up.At(0, 8.6, 6).Rx(3).Box(4, 2, 18, trim)
		r.Arms(robe, robe, flat("#e6b48c"), 5, 5, 6.8, trim)
		r.Up.At(0, 0, 20).Oval(13.4, 10.6, .66, 6.5, skin("#38225f", .5))
		r.Up.At(0, 0, 19).Oval(14, 11.2, .98, 2, trim)
		r.Head.At(0, -1, -5).Oval(8.4, 8.4, .92, 5, trim)
		r.Head.Face(looks{"#ecbc94", "#2b2140", "#7a2ea0"})
		r.Head.Ear(skin("#dfa680", .1), 0)
		r.Head.Hair("#332650", 4, 1.3, r.Pose.Sway)
		tip := r.staff(26, 31, barkMat)
		for i := 0; i < 4; i++ {
			g := tip.Rz(float64(i)*90 + 45)
			g.Rod(V{0, 1, -2}, V{0, 6.5, 4}, 1.5, 1.4, gold)
			g.Rod(V{0, 6.5, 4}, V{0, 4, 12}, 1.4, .4, gold)
		}
		k := r.Pose.Charge
		tip.At(0, 0, 6).Ball(4.6+2.6*k, 4.6+2.6*k, 4.6+2.6*k, glow("#ff9a2e", 1.4+k*.5))
		tip.At(0, 0, 6).lamp("#ff8a2e", 46+44*k, .8+1.6*k)
	}}
}

func druidFighter() Fighter {
	robe := skin("#3f6b30", .8)
	fur := skin("#7a5232", .9)
	return Fighter{Size: human, Rest: caster, Blow: casterBlow(caster), Cast: casterCast(caster), Swing: 5, Draw: func(r Rig) {
		for i := range sides {
			r.Foot(i, 4.8, 8.6, 4, skin("#4a3020", .5))
		}
		r.Robe("#42702f", "#22401f", "#a87a3a", 7)
		r.Torso(robe, 11.6, 9.4)
		r.Up.At(0, 0, 1).Oval(10.6, 9.4, .97, 3.6, skin("#6b4426", .7))
		for i := 0; i < 3; i++ {
			r.Up.At(float64(i-1)*4, 9.4, -2).Rx(180).Rz(0).Leaf(8, flat("#7fb23e"))
		}
		r.Arms(robe, robe, flat("#e0aa80"), 4.8, 4.8, 6.4, skin("#a87a3a", .4))
		r.Up.At(0, -1, 20).Field(V{18, 16, 9}, fur, func(q V) float64 {
			a := math.Atan2(q.Y, q.X)
			return math.Max(egg(q, V{0, 0, -1}, V{15 + math.Sin(a*9), 12 + math.Sin(a*9), 7}), -q.Z-4+math.Sin(a*11)*1.6) * .55
		})
		r.Head.Face(looks{"#e8b48c", "#5a3a20", "#3a7a2e"})
		r.Head.Ear(skin("#dfa680", .1), 0)
		r.Head.Hair("#7a4c28", 11, .5, r.Pose.Sway)
		for i := 0; i < 7; i++ { // coroa de folhas
			a := -1.2 + float64(i)*.4
			r.Head.At(math.Sin(a)*10.4, math.Cos(a)*8.4-1, 14.5).Rz(-a*57).Rx(-30).Leaf(6, flat([]string{"#6fae3a", "#9ad04e"}[i%2]))
		}
		tip := r.staff(30, 27, barkMat)
		tip.Tube(1.8, 1, barkMat, V{0, 0, 0}, V{0, -5, 5}, V{0, -5, 12}, V{0, 0, 17})
		tip.Tube(1.8, 1, barkMat, V{0, 0, 0}, V{0, 5, 5}, V{0, 6, 10})
		tip.At(0, 5, 3).Rx(40).Leaf(8, flat("#7fb23e"))
		k := r.Pose.Charge
		tip.At(0, 0, 3).Rx(6).Gem(3.6+1.4*k, 11+2*k, glow("#6fe6ff", 1.05+k*.6))
		tip.At(0, 0, 8).lamp("#58d8ff", 44+44*k, .7+1.4*k)
	}}
}

func priestFighter() Fighter {
	robe, trim := skin("#eee8da", .35), steel("#e2b04a", 1)
	return Fighter{Size: human, Rest: caster, Blow: casterBlow(caster), Cast: casterCast(caster), Swing: 5, Draw: func(r Rig) {
		for i := range sides {
			r.Foot(i, 4.8, 8.6, 4, skin("#8a6a4a", .4))
		}
		r.Robe("#f2ecdf", "#a9a7b4", "#e2b04a", 8)
		r.Torso(robe, 11.2, 9)
		r.Up.At(0, 0, 1.4).Oval(10.2, 9, .97, 3.4, trim)
		r.Up.At(0, 8.6, -12).Rx(2).Box(6, 2.2, 32, skin("#5c8fc4", .3))
		r.Up.At(0, 10, 11).Box(2, 1.4, 8, trim)
		r.Up.At(0, 10, 14.4).Box(6, 1.4, 2, trim)
		r.Arms(robe, robe, flat("#eec09a"), 4.8, 4.8, 7, trim)
		r.Head.Face(looks{"#f0c49c", "#c89a4a", "#3a6ab0"})
		r.Cowl(robe, skin("#8a7a78", .2), trim)
		tip := r.staff(28, 28, trim)
		for i := 0; i < 2; i++ { // asas
			g := tip.Rz(float64(i) * 180)
			for j := 0; j < 3; j++ {
				g.Rod(V{0, 1, 1 + float64(j)*2}, V{0, 11 - float64(j)*2.4, 8 + float64(j)*4.4}, 2.2, .5, skin("#fff4d8", .2))
			}
		}
		k := r.Pose.Charge
		tip.At(0, 0, 8).Ball(4+2.4*k, 4+2.4*k, 4+2.4*k, glow("#ffe89a", 1.2+k*.5))
		tip.At(0, 0, 8).lamp("#ffe08a", 44+46*k, .6+1.4*k)
	}}
}

func warlockFighter() Fighter {
	robe, trim := skin("#4a2f70", .8), skin("#a878e0", .3)
	bone := skin("#d8ceb4", .4)
	return Fighter{Size: human, Rest: caster, Blow: casterBlow(caster), Cast: casterCast(caster), Swing: 5, Draw: func(r Rig) {
		for i := range sides {
			r.Foot(i, 4.8, 8.6, 4, skin("#241a2c", .4))
		}
		r.Cape(cloak("#341d4c", "#a878e0"), 11, 46, .2+math.Max(0, r.Pose.Lean-3)*.05)
		r.Robe("#4c3072", "#221438", "#a878e0", 7)
		r.Torso(robe, 11.2, 8.8)
		r.Up.At(0, 0, 1.4).Oval(10, 8.8, .97, 3.4, skin("#1c1224", .3))
		r.Up.At(0, 9, 3).Ball(3, 2, 3.4, bone)
		r.Arms(robe, robe, flat("#c9b4c8"), 4.8, 4.8, 6.8, trim)
		for i, s := range sides {
			a := r.Shoulder[i]
			r.Up.At(a.X+s*1.5, a.Y, a.Z+1).Ball(6.6, 7, 5.4, skin("#1c1224", .5))
			for j := -1; j <= 1; j++ {
				r.Up.At(a.X+s*2, a.Y+float64(j)*4, a.Z+4).Ry(s*24).Rx(float64(-j)*18).Cone(1.7, .2, 8, bone)
			}
		}
		r.Head.Face(looks{"#d8c0cc", "#e8e4f0", "#b04aff"})
		for _, x := range []float64{-6, 6} {
			r.Head.Rod(V{x, 6, 14}, V{x * 1.2, 9, -6}, 3, 1, skin("#ece8f4", .4))
		}
		r.Cowl(robe, skin("#120a1c", .2), trim)
		tip := r.staff(28, 27, skin("#2a1c30", .8))
		for i := 0; i < 3; i++ {
			g := tip.Rz(float64(i)*120 + 90)
			g.Tube(1.6, .4, bone, V{0, 0, -1}, V{0, 6, 3}, V{0, 6.4, 9}, V{0, 2.6, 15})
		}
		k := r.Pose.Charge
		tip.At(0, 0, 1.5).Gem(3.4+1.4*k, 11+2*k, glow("#b45cff", 1.2+k*.7))
		tip.At(0, 0, 7).lamp("#a04cff", 44+46*k, .8+1.6*k)
	}}
}

// ---------- arqueiro e besteiro ----------
func archerFighter() Fighter {
	rest := Pose{
		Feet: [2]V{{0, -8, 0}, {0, 8, 0}}, Hands: [2]V{{-15, 5, 1}, {11, 19, 7}}, Lean: 3, Twist: 10, Z: -1, Off: V{0, .25, 1},
	}
	aim := with(rest, func(o *Pose) {
		o.Hands = [2]V{{-6, 1, 25}, {7, 27, 25}}
		o.Off, o.Open, o.Twist, o.Lean, o.Z = V{0, -.02, 1}, 1, 26, -2, -3
		o.Feet = [2]V{{0, -12, 0}, {0, 12, 0}}
	})
	loose := with(aim, func(o *Pose) { o.Hands[near], o.Open, o.Twist = V{-15, -8, 25}, 0, 34 })
	gold2, green := steel("#d8a94a", .8), skin("#4c6a2c", .7)
	brown := skin("#5a3a22", .6)
	return Fighter{Size: human, Rest: rest, Swing: 5,
		Blow: []Key{{T: 0, P: rest}, {T: .22, P: with(aim, func(o *Pose) { o.Hands[near], o.Open = V{-1, 20, 25}, .08 })}, {T: .47, P: aim}, {T: .5, P: loose}, {T: .68, P: loose}, {T: 1, P: rest}},
		Cast: []Key{{T: 0, P: rest}, {T: .4, P: with(aim, func(o *Pose) { o.Hands[near], o.Open = V{-1, 20, 25}, .08 })}, {T: 1, P: with(aim, func(o *Pose) { o.Charge = 1 })}},
		Draw: func(r Rig) {
			r.Cape(cloak("#37562a", "#c79a3e"), 10, 38, .15+math.Max(0, r.Pose.Lean-3)*.05)
			r.Legs(green, brown, gold2, 5.6, 5)
			r.Torso(gold2, 11.2, 8.6)
			r.Up.At(0, 0, 1).Oval(9.8, 8.6, .97, 3.6, brown)
			for i := 0; i < 5; i++ {
				r.Up.Rz(float64(i)*72).At(0, 7.6, -9).Rx(-8).Taper(9, 2, 7.4, 2, 11, []*Mat{gold2, green}[i%2])
			}
			r.Up.Rod(V{-9, 6, 22}, V{8, 7.5, 5}, 1.6, 1.6, brown)
			r.Arms(green, gold2, flat("#f0c294"), 4.4, 4.2, 4.6, brown)
			for i, s := range sides {
				a := r.Shoulder[i]
				r.Up.At(a.X+s, a.Y, a.Z+1).Ball(6.2, 6.6, 5.2, gold2)
			}
			q := r.Up.At(-5, -10, 6).Ry(-20).Rx(14) // aljava
			q.Cone(4, 4.6, 21, brown)
			for i := 0; i < 4; i++ {
				q.At(float64(i%2)*4-2, float64(i/2)*4-2, 20).Cone(1.5, .9, 7, flat([]string{"#f4f0e0", "#c84a3a"}[i%2]))
			}
			r.Head.Face(looks{"#f2c89c", "#c8962e", "#2e8a4a"})
			r.Head.Ear(skin("#eebc90", .1), 9)
			r.Head.Hair("#f0c04a", 13, .3, r.Pose.Sway)
			for i := 0; i < 7; i++ {
				a := -1.2 + float64(i)*.4
				r.Head.At(math.Sin(a)*10.6, math.Cos(a)*9-1, 14).Rz(-a*57).Rx(-40).Leaf(5, flat("#58a83a"))
			}
			r.bow(gold2)
		}}
}

func (r Rig) bow(m *Mat) {
	h, d := r.H[far], r.Pose.Off.Norm()
	x := V{1, 0, 0}
	f := Pen{r.Up.S, Frame{r.Up.F.P(h), r.Up.F.D(x), r.Up.F.D(d.Cross(x)), r.Up.F.D(d)}}
	bend := r.Pose.Open
	wood := bark("#8a5a2c")
	for _, s := range sides {
		f.Tube(2, .8, wood, V{0, 0, s * 2}, V{0, 1.5 - bend, s * 11}, V{0, -2 - 4*bend, s * 20}, V{0, -7 - 5*bend, s * (26 - 3*bend)}, V{0, -5 - 4*bend, s * (30 - 3*bend)})
	}
	f.At(0, 0, -3.5).Cone(2.4, 2.4, 7, m)
	nock := V{0, -6, 0}
	if bend > .05 {
		nock = f.F.Local(r.Up.F.P(r.H[near]))
	}
	string := flat("#f4ecd8")
	for _, s := range sides {
		f.Rod(V{0, -7 - 5*bend, s * (26 - 3*bend)}, nock, .55, .55, string)
	}
	if bend > .05 { // flecha pronta
		tip := V{0, 8, 0}
		f.Rod(nock, tip, .9, .9, flat("#e8d8b0"))
		shaft, _ := f.F.Along(tip, tip.Add(tip.Sub(nock)))
		if r.Pose.Charge > .1 {
			Pen{f.S, shaft}.Ball(4.4, 4.4, 4.4, glow("#fff0b0", 1.5))
			Pen{f.S, shaft}.lamp("#ffe9a0", 80, 1.8*r.Pose.Charge)
		}
		Pen{f.S, shaft}.Cone(2, .1, 6, bright)
	}
}

func arbalistFighter() Fighter {
	rest := Pose{
		Feet: [2]V{{0, -8, 0}, {0, 8, 0}}, Hands: [2]V{{-9, 9, 6}, {6, 21, 5}}, Lean: 4, Twist: 6, Z: -1, Dir: V{0, 1, -.22},
	}
	aim := with(rest, func(o *Pose) {
		o.Hands = [2]V{{-7, 9, 22}, {5, 24, 21}}
		o.Dir, o.Lean, o.Z, o.Open, o.Nod = V{0, 1, .01}, 7, -4, 1, 4
		o.Feet = [2]V{{0, -13, 0}, {0, 12, 0}}
	})
	kick := with(aim, func(o *Pose) {
		o.Hands = [2]V{{-7, 3, 25}, {5, 18, 25}}
		o.Dir, o.Lean, o.Y, o.Open = V{0, 1, .24}, -6, -4, 0
	})
	mail, red := steel("#94a3b8", .9), skin("#a5332a", .6)
	brown, wood := skin("#4e3322", .6), wood("#8a5530", 4, true)
	return Fighter{Size: human, Rest: rest, Swing: 3,
		Blow: []Key{{T: 0, P: rest}, {T: .3, P: aim}, {T: .47, P: aim}, {T: .54, P: kick}, {T: .74, P: with(aim, func(o *Pose) { o.Open = .2 })}, {T: 1, P: rest}},
		Cast: []Key{{T: 0, P: rest}, {T: 1, P: aim}},
		Draw: func(r Rig) {
			r.Legs(brown, brown, mail, 6, 5.4)
			r.Torso(mail, 12, 9.4)
			r.Up.At(0, 0, 1).Oval(10.4, 9.2, .97, 3.8, brown)
			for i := 0; i < 4; i++ {
				r.Up.Rz(float64(i)*90+45).At(0, 7.4, -12).Rx(-8).Taper(12, 2.2, 10, 2.2, 14, red)
			}
			r.Up.Rod(V{9, 6, 22}, V{-9, 7, 4}, 1.8, 1.8, brown)
			r.Arms(red, red, skin("#6a4630", .4), 5.2, 4.8, 5.2, brown)
			for i, s := range sides {
				a := r.Shoulder[i]
				r.Up.At(a.X+s*1.4, a.Y, a.Z+1).Ball(6.8, 7, 5.6, mail)
			}
			q := r.Up.At(-8, -7, -6).Rx(16)
			q.Box(6, 6, 13, brown)
			for i := 0; i < 3; i++ {
				q.At(float64(i-1)*2, 0, 12).Cone(1, .8, 5, flat("#f0e4c8"))
			}
			r.Head.At(0, -1, -5).Oval(8.6, 8.4, .9, 5, red)
			r.Head.Face(looks{"#eab58e", "#a8441c", "#3a5a4a"})
			r.Head.Ear(skin("#dfa680", .1), 0)
			r.Head.Hair("#dc6a28", 2, .8, r.Pose.Sway)
			// besta
			a := r.H[near]
			f, _ := r.Up.F.Along(a, a.Add(r.Pose.Dir))
			b := Pen{r.Up.S, f}
			b.At(0, 0, -11).Box(5, 5, 37, wood)
			b.At(0, 0, 21).Box(6, 6, 4, mail)
			k := r.Pose.Open
			for _, s := range sides {
				b.Tube(1.9, .9, mail, V{0, 0, 24}, V{s * 8, 0, 24 - k}, V{s * 15, 0, 19 - 3*k})
				b.Rod(V{s * 15, 0, 19 - 3*k}, V{0, 3, 17 - 13*k}, .6, .6, flat("#f4ecd8"))
				// o arco também aparece de lado
				b.Tube(1.7, .8, mail, V{0, 0, 24}, V{0, s * 7, 23 - k}, V{0, s * 12, 19 - 2*k})
			}
			if k > .3 {
				b.At(0, 3.4, 4).Cone(.9, .9, 22, flat("#e8d8b0"))
				b.At(0, 3.4, 26).Cone(2, .1, 6, bright)
			}
		}}
}
