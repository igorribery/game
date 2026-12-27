package main

import "math"

// Os dez monstros da luta. São modelados virados para a direita, como os heróis, e espelhados no fim.

// Beat é o momento da animação em medidas simples, de 0 a 1.
type Beat struct{ Run, Move, Wind, Hit, Hurt, Fall, Breath, T float64 }

func beat(move string, t float64) (b Beat) {
	b.T = t
	switch move {
	case "idle":
		b.Breath = math.Sin(2 * math.Pi * t)
	case "run":
		b.Run, b.Move = t, 1
	case "blow":
		b.Wind = smooth(0, .34, t) * (1 - smooth(.41, .5, t))
		b.Hit = smooth(.41, .5, t) * (1 - smooth(.62, 1, t))
	case "cast":
		b.Wind = smooth(0, .4, t)
		b.Breath = math.Sin((t-.4)/.6*4*math.Pi) * smooth(.4, .5, t)
	case "hurt":
		b.Hurt = math.Sin(math.Pi * math.Pow(t, .6))
	case "fall":
		b.Fall = math.Pow(smooth(0, .8, t), 2)
		b.Hurt = math.Sin(math.Pi * math.Min(1, t*1.4))
	}
	return b
}

func beastActor(name string, w, h int, scale float64, pose func(Pen, string, float64)) actor {
	return actor{Name: name, Yaw: 66, Boss: true, W: w, H: h, Foot: 16, Scale: scale, Pose: pose}
}
func bruteActor(name string, w, h int, scale float64, f Fighter) actor {
	return beastActor(name, w, h, scale, func(p Pen, move string, t float64) { f.Draw(p.Rig(f.Size, f.pose(move, t))) })
}

func bossSize(name string) float64 {
	if name == "dragon" || name == "demon" || name == "cyclops" {
		return 1.4
	}
	return 1.75
}

func beasts() []actor {
	return []actor{
		beastActor("rat", 136, 84, 1.06, Rat),
		beastActor("bug", 132, 88, 1, Beetle),
		beastActor("rotworm", 156, 100, 1, Worm),
		bruteActor("troll", 156, 116, .78, trollFighter()),
		bruteActor("orc", 150, 112, .8, orcFighter()),
		bruteActor("minotaur", 164, 124, .8, minotaurFighter()),
		bruteActor("skeleton", 146, 110, .8, skeletonFighter()),
		bruteActor("cyclops", 176, 138, .84, cyclopsFighter()),
		bruteActor("demon", 184, 142, .84, demonFighter()),
		beastActor("dragon", 200, 142, .84, Dragon),
	}
}

// ---------- os que andam em pé ----------
func hideOf(c, belly string) *Mat {
	a, b := hex(c), hex(belly)
	return &Mat{Bump: .6, F: func(s *Surf) {
		n := fbm(s.P.X*.18+s.P.Y*.12, s.P.Z*.18+s.P.Y*.14, 31)
		s.Col = a.Lerp(b, smooth(.35, .95, s.N.Y)*.6).Mul(.72 + .52*n)
		s.H = n * 2.4
	}}
}

// brutish são os golpes de quem bate de cima para baixo.
func brutish(rest Pose) Fighter {
	up := with(rest, func(o *Pose) {
		o.Hands = [2]V{{-19, -4, 40}, {17, 14, 20}}
		o.Dir, o.Lean, o.Twist, o.Y, o.Nod = V{0, -.8, .5}, rest.Lean-17, 26, -5, 6
		o.Feet = [2]V{{0, -12, 0}, {14, 8, 5}}
		o.Open = 1
	})
	return Fighter{Rest: rest, Swing: 8,
		Blow: []Key{{T: 0, P: rest}, {T: .36, P: up},
			{T: .5, Snap: true, P: with(rest, func(o *Pose) {
				o.Hands = [2]V{{-10, 32, 19}, {18, 0, 6}}
				o.Dir, o.Lean, o.Twist, o.Y, o.Z, o.Open = V{0, 1, .16}, rest.Lean+15, -30, 9, rest.Z-6, 1
				o.Feet = [2]V{{-28, -18, 2}, {0, 20, 0}}
			})},
			{T: .64, P: with(rest, func(o *Pose) {
				o.Hands = [2]V{{-8, 29, 9}, {18, -2, 6}}
				o.Dir, o.Lean, o.Twist, o.Y, o.Z, o.Open = V{.1, .95, -.12}, rest.Lean+17, -32, 9, rest.Z-6, .4
				o.Feet = [2]V{{-28, -18, 2}, {0, 20, 0}}
			})}, {T: 1, P: rest}},
		Cast: []Key{{T: 0, P: rest}, {T: 1, P: with(up, func(o *Pose) {
			o.Hands = [2]V{{-22, 4, 42}, {22, 10, 38}}
			o.Dir, o.Twist, o.Nod = V{0, -.2, 1}, 4, 16
		})}},
	}
}

// Brute veste um corpo largo: barriga, peito, braços grossos e pernas curtas.
func (r Rig) Brute(m *Mat, chest, belly, arm, leg float64) {
	r.Up.At(0, 0, 12).Field(V{chest + 12, chest + 10, 27}, m, func(q V) float64 {
		d := smin(egg(q, V{0, 2, -9}, V{belly, belly * .92, 14}), egg(q, V{0, 0, 8}, V{chest, chest * .74, 14}), 8)
		for _, x := range sides {
			d = smin(d, egg(q, V{x * chest * .82, 0, 11}, V{arm * 1.35, arm * 1.35, arm * 1.3}), 4)
			d = smin(d, egg(q, V{x * chest * .4, chest * .52, 9}, V{chest * .46, 5, 6.4}), 3)
		}
		return d * .72
	})
	for i := range sides {
		s, e, h := r.Shoulder[i], r.Elbow[i], r.H[i]
		mid := s.Add(h).Mul(.5)
		r.Up.At(mid.X, mid.Y, mid.Z).Field(V{34, 34, 34}, m, func(q V) float64 {
			q = q.Add(mid)
			d := smin(limb(q, s, e, arm, arm*.8), limb(q, e, h, arm*.94, arm*.66), 2.4)
			return smin(d, egg(q, h, V{arm * .84, arm * .84, arm * .84}), 2) * .8
		})
		k, a := r.Knee[i], r.Ankle[i]
		c := r.Hip[i].Add(a).Mul(.5)
		r.Root.At(c.X, c.Y, c.Z).Field(V{24, 34, 34}, m, func(q V) float64 {
			q = q.Add(c)
			return smin(limb(q, r.Hip[i], k, leg*1.12, leg*.84), limb(q, k, a, leg*.86, leg*.62), 3) * .8
		})
	}
}
func (r Rig) grip() Pen { // eixo z ao longo da arma
	h := r.H[near]
	f, _ := r.Up.F.Along(h, h.Add(r.Pose.Dir))
	return Pen{r.Up.S, f}
}
func (h Pen) glare(x, y, z, size float64, c string) {
	for _, s := range sides {
		h.At(s*x, y, z).Ball(size, size*.8, size*.8, glow(c, 1.3))
		h.At(s*x, y+size*.5, z).Ball(size*.4, size*.5, size*.6, flat("#1a0a06"))
	}
}
func (h Pen) tusks(x, y, z, r, l float64) {
	for _, s := range sides {
		h.At(s*x, y, z).Rx(-12).Cone(r, .3, l, flat("#f2e8c8"))
	}
}

func trollFighter() Fighter {
	size := Size{Hip: 34, HipW: 9.5, Shoulder: 27, ShoulderW: 20, Neck: 27, Thigh: 17.5, Shin: 17.5, Arm: 20, Fore: 20}
	f := brutish(Pose{Feet: [2]V{{0, -9, 0}, {0, 10, 0}}, Hands: [2]V{{-25, 15, -8}, {21, 14, -4}}, Lean: 15, Dir: V{-.1, 1, .38}, Z: -1})
	f.Size = size
	hide, fur, bone := hideOf("#2f8a5c", "#8ab87a"), skin("#6e4a2c", .9), skin("#e4d8b8", .4)
	f.Draw = func(r Rig) {
		r.Brute(hide, 18, 17, 7.6, 9)
		for i := range sides {
			r.Foot(i, 7, 12.5, 5.6, hide)
		}
		r.Up.At(0, 2, -4).Oval(17, 15.4, 1, 5, fur)
		for i := 0; i < 8; i++ {
			r.Up.Rz(float64(i)*45).At(0, 14.5, -18).Rx(5).Taper(12, 3, 14, 3, 18, fur)
		}
		r.Up.At(0, 18, -2).Rx(-10).Skull(4.4, &kit{gem: black})
		h := r.Head
		h.Field(V{16, 20, 19}, hide, func(q V) float64 {
			d := smin(egg(q, V{0, 1, 5}, V{10.4, 11, 9.6}), egg(q, V{0, 7, -1}, V{9.6, 8.6, 6.6}), 4)
			d = smin(d, limb(q, V{-6, 10, 7}, V{6, 10, 7}, 2.8, 2.8), 2.4)
			return smin(d, limb(q, V{0, 10, 6}, V{0, 17, 1.6}, 2.2, 3.4), 1.6) * .72
		})
		h.At(0, 14.4, -2.4).Ball(6, 2.2, 1.1+1.8*r.Pose.Open, flat("#2a0e10"))
		h.glare(4.8, 11.6, 4.6, 2.1, "#ffd23a")
		h.tusks(5, 14.6, -4, 1.7, 7)
		for _, x := range sides {
			h.Rod(V{x * 9, -1, 6}, V{x * 18, -7, 12}, 3.4, .4, hide)
		}
		for i := 0; i < 5; i++ {
			h.At(0, 5-float64(i)*3.6, 13.4-float64(i)*float64(i)*.7).Rx(-10+float64(i)*22).Cone(3, .3, 9, flat("#a83a26"))
		}
		a := r.Shoulder[near]
		s := r.Up.At(a.X, a.Y, a.Z+3)
		s.Ball(10.6, 10.6, 7, fur)
		for i := -1; i <= 1; i++ {
			s.At(-3, float64(i)*5.4, 4).Ry(-18).Rx(float64(-i)*20).Cone(2, .2, 9, bone)
		}
		g := r.grip()
		g.At(0, 0, -9).Cone(2.6, 3.6, 24, barkMat)
		g.At(0, 0, 15).Cone(4, 8.4, 25, barkMat)
		g.At(0, 0, 40).Ball(8.4, 8.4, 3.4, barkMat)
		g.At(0, 0, 19).Hoop(6, 1.4, iron)
		for i := 0; i < 9; i++ {
			g.Rz(float64(i)*80).At(0, 6, 24+float64(i%3)*6).Rx(-90).Cone(1.9, .2, 7, bright)
		}
	}
	return f
}

func orcFighter() Fighter {
	size := Size{Hip: 36, HipW: 8, Shoulder: 27, ShoulderW: 17.5, Neck: 29, Thigh: 18.5, Shin: 18.5, Arm: 17, Fore: 17}
	f := brutish(Pose{Feet: [2]V{{0, -9, 0}, {0, 10, 0}}, Hands: [2]V{{-22, 13, -4}, {18, 13, 2}}, Lean: 9, Dir: V{-.1, .95, .5}, Z: -1})
	f.Size = size
	hide, lth, bone := hideOf("#5a8a38", "#98ac58"), skin("#5c3c26", .7), skin("#e4d8b8", .4)
	red := skin("#a02a22", .5)
	f.Draw = func(r Rig) {
		r.Brute(hide, 16, 12.6, 6.6, 7.8)
		for i := range sides {
			r.Root.Rod(r.Knee[i].Lerp(r.Ankle[i], .25), r.Ankle[i], 7, 6, lth)
			r.Foot(i, 6, 11, 5, lth)
			r.Up.Rod(r.Elbow[i].Lerp(r.H[i], .4), r.Elbow[i].Lerp(r.H[i], .85), 6.6, 6, lth)
		}
		r.Up.At(0, 1, 4).Oval(14, 12, 1.1, 15, lth)
		r.Up.At(0, 1, -3).Oval(13.6, 12, 1, 5, lth)
		r.Up.At(0, 12.8, -1).Skull(3.6, &kit{gem: black})
		for i := 0; i < 8; i++ {
			r.Up.Rz(float64(i)*45).At(0, 12, -17).Rx(6).Taper(10, 2.4, 11, 2.4, 16, []*Mat{red, lth}[i%2])
		}
		h := r.Head
		h.Field(V{15, 18, 18}, hide, func(q V) float64 {
			d := smin(egg(q, V{0, 0, 7}, V{9.4, 10.4, 9.6}), egg(q, V{0, 5.6, 0}, V{8.8, 8, 6.4}), 3.4)
			d = smin(d, limb(q, V{-5, 9.4, 9}, V{5, 9.4, 9}, 2, 2), 2)
			return smin(d, egg(q, V{0, 12, 4}, V{2.8, 2.4, 2.2}), 1.6) * .75
		})
		h.At(0, 12.6, -.6).Ball(5, 1.8, .9+1.6*r.Pose.Open, flat("#2a0e10"))
		h.glare(4.4, 10, 6.8, 1.8, "#ffb03a")
		h.tusks(4.4, 13, -2.4, 1.5, 6.4)
		for _, x := range sides {
			h.Rod(V{x * 8, -1, 7}, V{x * 14, -7, 10}, 2.8, .3, hide)
		}
		h.At(0, -3, 14.6).Ball(5.6, 6.6, 5, skin("#1c1518", .5))
		h.Tube(3, .6, skin("#1c1518", .5), V{0, -5, 17}, V{0, -11, 19}, V{0, -16 - r.Pose.Lean*.1, 12})
		for i, s := range sides {
			a := r.Shoulder[i]
			o := r.Up.At(a.X+s*2, a.Y, a.Z+3)
			o.Ball(9.4, 9.6, 7, lth)
			for j := -1; j <= 1; j++ {
				o.At(s*3, float64(j)*5, 4).Ry(s*24).Rx(float64(-j)*20).Cone(1.8, .2, 8, bone)
			}
		}
		g := r.grip()
		g.At(0, 0, -14).Cone(1.9, 1.9, 56, barkMat)
		blade := steel("#b9c4cc", 1)
		g.Rz(90).At(0, 0, 34).Poly(2.4, blade, P2{1, -5}, P2{12, -11}, P2{16, 0}, P2{12, 12}, P2{1, 6})
		g.Rz(90).At(0, 0, 34).Poly(2.4, blade, P2{-1, 5}, P2{-9, 7}, P2{-11, 0}, P2{-9, -7}, P2{-1, -5})
		g.At(0, 0, 42).Cone(2, .2, 8, bright)
	}
	return f
}

func minotaurFighter() Fighter {
	size := Size{Hip: 40, HipW: 8.6, Shoulder: 30, ShoulderW: 19, Neck: 31, Thigh: 20.5, Shin: 20.5, Arm: 19, Fore: 19}
	f := brutish(Pose{Feet: [2]V{{0, -10, 0}, {0, 10, 0}}, Hands: [2]V{{-24, 13, -5}, {20, 13, 0}}, Lean: 12, Dir: V{-.1, .95, .5}, Z: -2})
	f.Size = size
	hide, mane, horn := hideOf("#8a5a38", "#b98a5a"), skin("#3e2618", .8), skin("#efe4c4", .3)
	red, brass := skin("#b02a28", .5), steel("#d8a040", 1)
	f.Draw = func(r Rig) {
		r.Brute(hide, 18, 13, 7.4, 8.4)
		for i := range sides {
			r.Root.At(r.Ankle[i].X, r.Ankle[i].Y, r.Ankle[i].Z).Rx(r.Pose.Feet[i].X).At(0, 2, -4).Oval(6.6, 8, .74, 8, skin("#241812", .4))
			r.Up.Rod(r.Elbow[i].Lerp(r.H[i], .45), r.Elbow[i].Lerp(r.H[i], .82), 6.8, 6.2, brass)
		}
		r.Up.At(0, 1, -4).Oval(14.4, 12.6, 1, 6, red)
		r.Up.At(0, 13.4, -1).Ball(4, 2, 4, brass)
		for i := 0; i < 8; i++ {
			r.Up.Rz(float64(i)*45).At(0, 13, -19).Rx(6).Taper(11, 2.6, 11, 2.6, 18, []*Mat{red, skin("#5c3c26", .7)}[i%2])
		}
		r.Up.At(0, -4, 25).Ball(14, 11, 9, mane)
		h := r.Head
		h.Field(V{15, 24, 18}, hide, func(q V) float64 {
			d := smin(egg(q, V{0, 0, 7}, V{9.4, 10.6, 9.4}), limb(q, V{0, 5, 4}, V{0, 16, -1}, 6.6, 5), 3)
			return smin(d, limb(q, V{-4.6, 8, 9.4}, V{4.6, 8, 9.4}, 1.8, 1.8), 2) * .78
		})
		h.At(0, 18.6, -.6).Ball(5.2, 3, 4, skin("#c49a7a", .3))
		for _, x := range sides {
			h.At(x*2.2, 21, .2).Ball(1, .8, 1.1, flat("#1a0c0a"))
			h.Rod(V{x * 8, -2, 8}, V{x * 15, -5, 5}, 2.8, .6, hide)
			h.Tube(3.4, .4, horn, V{x * 6, 1, 13}, V{x * 14, 2, 15}, V{x * 17, 7, 22}, V{x * 14, 12, 28})
		}
		h.At(0, 21.6, -2.6).Rx(90).Hoop(2.4, .7, brass)
		h.At(0, 17, -4.6).Ball(3.8, 3, .8+1.4*r.Pose.Open, flat("#3a1012"))
		h.glare(4.8, 8.8, 6.8, 1.8, "#ff5a3a")
		h.At(0, 0, 15).Ball(5.6, 7.6, 4, mane)
		// cauda
		wag := math.Sin(r.Pose.Sway) * 3
		r.Up.Tube(1.8, 1.2, hide, V{0, -11, -4}, V{0, -20, -8}, V{wag, -25, -18})
		r.Up.At(wag, -26, -21).Ball(3, 3, 5, mane)
		g := r.grip()
		g.At(0, 0, -16).Cone(2, 2, 62, barkMat)
		blade := steel("#a8bcc8", 1.1)
		for _, a := range []float64{90, -90} {
			g.Rz(a).At(0, 0, 37).Poly(2.6, blade, P2{1, -5}, P2{12, -13}, P2{17, -5}, P2{17, 5}, P2{12, 13}, P2{1, 5})
		}
		g.At(0, 0, 32).Cone(3.4, 3.4, 10, brass)
	}
	return f
}

func cyclopsFighter() Fighter {
	size := Size{Hip: 40, HipW: 11, Shoulder: 34, ShoulderW: 24, Neck: 34, Thigh: 20.5, Shin: 20.5, Arm: 23, Fore: 23}
	f := brutish(Pose{Feet: [2]V{{0, -11, 0}, {0, 11, 0}}, Hands: [2]V{{-30, 15, -9}, {25, 15, -4}}, Lean: 13, Dir: V{-.1, 1, .4}, Z: -1})
	f.Size = size
	hide, fur, bone := hideOf("#c09a70", "#e8cfa4"), skin("#6e4a2c", .9), skin("#e4d8b8", .4)
	f.Draw = func(r Rig) {
		r.Brute(hide, 22, 20, 9.4, 10.6)
		for i := range sides {
			r.Foot(i, 8.4, 14.5, 6.4, hide)
			r.Up.Rod(r.Elbow[i].Lerp(r.H[i], .5), r.Elbow[i].Lerp(r.H[i], .84), 8.8, 8, fur)
		}
		r.Up.At(0, 2, -6).Oval(20.4, 18.4, 1, 6, fur)
		for i := 0; i < 9; i++ {
			r.Up.Rz(float64(i)*40).At(0, 17.6, -23).Rx(5).Taper(13, 3, 16, 3, 21, fur)
		}
		h := r.Head
		h.Field(V{17, 19, 21}, hide, func(q V) float64 {
			d := smin(egg(q, V{0, 0, 9}, V{11, 12, 11.6}), egg(q, V{0, 5, 0}, V{10.4, 9.4, 7.6}), 4)
			d = smin(d, limb(q, V{-6, 10, 14.4}, V{6, 10, 14.4}, 2.6, 2.6), 2)
			return smin(d, egg(q, V{0, 14, 4.6}, V{3.4, 3, 2.8}), 2) * .75
		})
		h.At(-1.2, 11, 9.6).Ball(5.6, 3, 4.6, flat("#fff4e0"))
		h.At(-1.8, 13, 9.4).Ball(2.8, 1.6, 3, glow("#e8842a", .9))
		h.At(-2.2, 14.3, 9.4).Ball(1.3, .8, 1.8, flat("#140a08"))
		h.At(0, 13.4, -1).Ball(6, 2, 1+2.4*r.Pose.Open, flat("#3a1210"))
		h.tusks(4, 14, -2.6, 1.6, 5)
		h.At(0, 1, 19).Cone(3, .3, 9, bone)
		for _, x := range sides {
			h.At(x*11, -1, 7).Ball(2.4, 3.4, 4.6, hide)
		}
		g := r.grip()
		g.At(0, 0, -11).Cone(3, 4.4, 28, barkMat)
		g.At(0, 0, 17).Cone(4.6, 10, 32, barkMat)
		g.At(0, 0, 49).Ball(10, 10, 4, barkMat)
		for i := 0; i < 11; i++ {
			g.Rz(float64(i)*80).At(0, 7, 27+float64(i%3)*8).Rx(-90).Cone(2.4, .2, 9, bone)
		}
	}
	return f
}

func demonFighter() Fighter {
	size := Size{Hip: 42, HipW: 9, Shoulder: 32, ShoulderW: 20, Neck: 33, Thigh: 21.5, Shin: 21.5, Arm: 20, Fore: 20}
	f := brutish(Pose{Feet: [2]V{{0, -11, 0}, {0, 11, 0}}, Hands: [2]V{{-24, 18, 6}, {21, 18, 8}}, Lean: 13, Dir: V{0, .9, .4}, Z: -3})
	f.Size = size
	hide, horn := hideOf("#c0302a", "#e8704a"), skin("#3a2a2c", .5)
	claw := flat("#f0e0c0")
	web := &Mat{Bump: .4, F: func(s *Surf) {
		n := fbm(s.P.X*.12, s.P.Z*.12, 8)
		s.Col, s.H = hex("#8c1c24").Lerp(hex("#e0583a"), n*.8), n*2
	}}
	f.Draw = func(r Rig) {
		r.Brute(hide, 18.6, 12.6, 7.4, 8.4)
		for i := range sides {
			r.Foot(i, 6.4, 11, 5, horn)
			d := r.H[i].Sub(r.Elbow[i]).Norm()
			for j := -1; j <= 1; j++ {
				a := r.H[i].Add(d.Mul(4)).Add(V{float64(j) * 3, 0, 0})
				r.Up.Rod(a, a.Add(d.Mul(8)).Add(V{0, 2, -2}), 1.7, .2, claw)
			}
		}
		r.Up.At(0, 1, -5).Oval(13.8, 12, 1, 5, horn)
		for i := 0; i < 8; i++ {
			r.Up.Rz(float64(i)*45).At(0, 12.4, -19).Rx(6).Taper(8, 2.6, 11, 2.6, 17, skin("#4a2226", .6))
		}
		// asas
		flap := math.Sin(r.Pose.Sway)*9 + 24*r.Pose.Open
		for _, x := range sides {
			w := r.Up.At(x*7, -9, 22).Rz(-x * 52).Ry(-x * flap * .5)
			tip := func(a, l float64) P2 { return P2{x * math.Cos(rad(a)) * l, math.Sin(rad(a)) * l} }
			bones := []P2{tip(78+flap*.4, 52), tip(40+flap*.3, 58), tip(8, 52), tip(-28, 40)}
			for i, b := range bones {
				w.Rod(V{}, V{b[0], 0, b[1]}, 2.6, .8, horn)
				if i > 0 {
					a := bones[i-1]
					m := P2{(a[0] + b[0]) * .43, (a[1] + b[1]) * .43}
					first, second := []P2{{0, 0}, m, a}, []P2{{0, 0}, b, m}
					if x < 0 {
						first, second = []P2{{0, 0}, a, m}, []P2{{0, 0}, m, b}
					}
					w.Poly(1.2, web, first...)
					w.Poly(1.2, web, second...)
				}
			}
		}
		h := r.Head
		h.Field(V{15, 18, 18}, hide, func(q V) float64 {
			d := smin(egg(q, V{0, 0, 7}, V{9, 10.2, 9.4}), egg(q, V{0, 6, .6}, V{7.6, 8, 6}), 3)
			d = smin(d, limb(q, V{-5.4, 8.8, 9.6}, V{0, 11, 7.6}, 1.8, 1.4), 1.6)
			return smin(d, limb(q, V{5.4, 8.8, 9.6}, V{0, 11, 7.6}, 1.8, 1.4), 1.6) * .75
		})
		h.At(0, 13, -.4).Ball(4.6, 1.8, 1+2*r.Pose.Open, glow("#ff9a2e", .9))
		h.glare(4.4, 10, 6.8, 1.9, "#ffe04a")
		h.tusks(3.6, 13.4, -2.6, 1.2, 4)
		for _, x := range sides {
			h.Tube(3.4, .4, horn, V{x * 5, 2, 13}, V{x * 11, -2, 19}, V{x * 13, 2, 27}, V{x * 10, 9, 31})
			h.Rod(V{x * 8, -1, 7}, V{x * 14, -7, 12}, 2.6, .3, hide)
		}
		wag := math.Sin(r.Pose.Sway+1) * 4
		r.Up.Tube(3, 1.2, hide, V{0, -9, -6}, V{0, -20, -20}, V{wag, -30, -22}, V{wag, -36, -12})
		r.Up.At(wag, -37, -12).Rx(20).Cone(4, .2, 9, horn)
	}
	return f
}

func skeletonFighter() Fighter {
	f := brutish(Pose{Feet: [2]V{{0, -8, 0}, {0, 9, 0}}, Hands: [2]V{{-16, 11, 5}, {11, 15, 9}}, Lean: 7, Dir: V{0, .7, .72}, Off: V{-.6, .8, .05}, Z: -1})
	f.Size = human
	bone, rust := skin("#e6dcc0", .5), steel("#a89a88", .7)
	f.Draw = func(r Rig) {
		for i := range sides {
			for _, l := range [][2]V{{r.Hip[i], r.Knee[i]}, {r.Knee[i], r.Ankle[i]}} {
				r.Root.Rod(l[0], l[1], 2.5, 2.1, bone)
				r.Root.At(l[1].X, l[1].Y, l[1].Z).Ball(3.3, 3.3, 3.3, bone)
			}
			r.Foot(i, 3.8, 8, 2.8, bone)
			for _, l := range [][2]V{{r.Shoulder[i], r.Elbow[i]}, {r.Elbow[i], r.H[i]}} {
				r.Up.Rod(l[0], l[1], 2.3, 2, bone)
				r.Up.At(l[1].X, l[1].Y, l[1].Z).Ball(3, 3, 3, bone)
			}
			s := r.Shoulder[i]
			r.Up.At(s.X, s.Y, s.Z).Ball(3.8, 3.8, 3.4, bone)
		}
		r.Up.Rod(V{0, -2, -2}, V{0, -1, 30}, 2.3, 2.1, bone)
		r.Up.At(0, 0, -1).Ball(8.6, 6, 3.8, bone)
		for i := 0; i < 5; i++ { // costelas
			w := []float64{8, 9.6, 10, 9.4, 8}[i]
			for _, x := range sides {
				z := 9 + float64(i)*4
				r.Up.Tube(1.5, 1.2, bone, V{0, -3, z + 1}, V{x * w, -1, z}, V{x * w * .8, 6.4, z - 1.6}, V{x * 1.4, 7.6, z - 1.4})
			}
		}
		r.Up.Rod(V{-13, 0, 26}, V{13, 0, 26}, 1.8, 1.8, bone)
		cloth := skin("#6a3030", .8)
		for i := 0; i < 5; i++ {
			r.Up.Rz(float64(i)*72).At(0, 6.4, -13+2*hash(i, 3, 3)).Rx(-6).Taper(4, 1.6, 9, 1.8, 13, cloth)
		}
		h := r.Head
		h.Field(V{13, 14, 15}, bone, func(q V) float64 {
			d := smin(egg(q, V{0, -1, 8}, V{9, 10.4, 9.2}), egg(q, V{0, 5, 1.6}, V{6, 5.4, 4.4}), 2.4)
			for _, x := range sides {
				d = math.Max(d, -egg(q, V{x * 4.4, 9, 7}, V{3, 4, 3.2}))
			}
			return math.Max(d, -egg(q, V{0, 10.6, 3.4}, V{1.3, 2.4, 1.7})) * .7
		})
		for _, x := range sides {
			h.At(x*4.2, 6.6, 7).Ball(1.7, 1.7, 1.7, glow("#ff6a3a", 1.4))
			h.At(x*4.3, 6, 7).Ball(3, 1.6, 3.2, flat("#140c10"))
		}
		jaw := h.At(0, 3, -2.6-1.6*r.Pose.Open)
		jaw.Box(9, 10, 2.8, bone)
		for i := -1; i <= 1; i++ {
			h.At(float64(i)*2.6, 9.6, -2).Box(.8, 1, 3.2, flat("#3a2a28"))
		}
		g := r.grip()
		g.At(0, 0, -6).Cone(1.5, 1.5, 10, barkMat)
		g.At(0, 0, 4).Box(4, 12, 2.4, iron)
		g.Rz(90).At(0, 0, 6).Poly(1.8, rust, P2{-2.8, 0}, P2{2.8, 0}, P2{3.4, 30}, P2{-1, 38}, P2{-3, 26})
		o := r.Pose.Off.Norm()
		c := r.H[far].Add(o.Mul(4))
		sh, _ := r.Up.F.Along(c, c.Add(o))
		s := Pen{r.Up.S, sh}
		s.Cone(12, 11.4, 2.4, wood("#8a5c34", 5, false))
		s.At(0, 0, 1).Hoop(12, 1.5, iron)
		s.At(0, 0, 2).Ball(3.6, 3.6, 3, iron)
	}
	return f
}

// ---------- os que rastejam ----------
func (p Pen) tumble(b Beat, h float64) Pen { // cai de lado, com as patas para cima
	return p.At(0, -b.Fall*4, b.Fall*h).Ry(-b.Fall * 150)
}

func Rat(p Pen, move string, t float64) {
	b := beat(move, t)
	fur, pink := hideOf("#8c7458", "#c4aa84"), skin("#e89a94", .3)
	p = p.tumble(b, 16)
	run := func(o float64) V { return step(b.Run+o, 13, 6).Mul(b.Move) }
	leap := b.Hit * 9
	pitch := -8*b.Wind + 16*b.Hit - 14*b.Hurt + 5*b.Move*math.Sin(4*math.Pi*b.Run)
	body := p.At(0, 14*b.Hit-8*b.Wind-5*b.Hurt, 15+leap-3*b.Wind+.7*b.Breath+2.4*b.Move*math.Cos(4*math.Pi*b.Run)).Rx(pitch)
	body.Field(V{17, 30, 18}, fur, func(q V) float64 {
		d := smin(egg(q, V{0, -9, 1}, V{12.6, 15, 12.4}), egg(q, V{0, 6, 0}, V{10, 12, 9.6}), 6)
		return d * .8
	})
	for i, o := range []V{{-8, -13, 0}, {8, -13, 0}, {-7, 10, 0}, {7, 10, 0}} {
		s := run([]float64{0, .5, .5, 0}[i])
		foot := V{o.X, o.Y + s.Y + 14*b.Hit*float64(i/2) - 8*b.Wind*.4, s.Z + 2 + leap*.7}
		top := V{o.X * .8, o.Y + 14*b.Hit - 6*b.Wind, 12 + leap}
		k := joint(top, foot, 8, 8, V{0, []float64{1, -1}[i/2], 0})
		p.Rod(top, k, 4, 2.6, fur)
		p.Rod(k, foot, 2.4, 1.8, pink)
		p.At(foot.X, foot.Y+2, foot.Z-.4).Ball(2.6, 4.4, 1.6, pink)
	}
	h := body.At(0, 17, 7).Rx(-pitch*.5 + 12*b.Wind + 3*b.Breath)
	h.Field(V{12, 22, 13}, fur, func(q V) float64 {
		return smin(egg(q, V{}, V{8.4, 9, 8.2}), limb(q, V{0, 5, -1}, V{0, 15, -3.4}, 5.6, 2.2), 3) * .8
	})
	h.At(0, 17.4, -2.6).Ball(1.9, 1.7, 1.6, pink)
	open := .3 + b.Hit + b.Wind*.8
	h.At(0, 9.6, -5).Rx(-18*open).At(0, 3, -1).Ball(2.8, 6, 1.8, fur)
	h.At(0, 12.6, -5.4).Ball(2.2, 3.4, 1+open, flat("#4a1416"))
	h.At(0, 15.6, -7.4).Box(2.2, 1, 3.2, flat("#fff4d8"))
	for _, x := range sides {
		h.At(x*7, -3, 8).Rz(x*24).Ball(5.6, 1.6, 6.4, fur)
		h.At(x*7.1, -1.8, 8).Rz(x*24).Ball(4.2, 1.2, 5, pink)
		h.At(x*5.8, 6, 1.6).Ball(1.8, 2, 2, glow("#ff3a2a", .9))
	}
	w := func(k float64) float64 { return math.Sin(2*math.Pi*(b.T*1)-k) * 4 }
	body.Tube(2.4, .5, pink, V{0, -22, 0}, V{w(0), -32, -4}, V{w(1), -42, 2 + w(1)}, V{w(2), -50, 10 + w(2)})
}

func Beetle(p Pen, move string, t float64) {
	b := beat(move, t)
	shine := func(c string) *Mat {
		k := hex(c)
		return &Mat{Bump: .3, F: func(s *Surf) {
			n := fbm(s.P.X*.2, s.P.Y*.2, 7)
			s.Col, s.Gloss, s.H = k.Mul(.7+.5*n), 1.1, n
			if math.Abs(s.P.X) < .9 {
				s.Col = k.Mul(.2)
			}
		}}
	}
	shell, dark, gold := shine("#23a04e"), skin("#1a4a30", .5), skin("#e8d04a", .4)
	p = p.tumble(b, 20)
	pitch := -20*b.Wind + 14*b.Hit - 16*b.Hurt
	y := 12*b.Hit - 7*b.Wind - 5*b.Hurt
	body := p.At(0, y, 17+.8*b.Breath+1.4*b.Move*math.Cos(4*math.Pi*b.Run)+5*b.Wind).Rx(-pitch)
	body.At(0, -8, 2).Ball(17, 21, 15, shell, Plane{V{0, 0, -1}, 3})
	body.At(0, -8, 0).Ball(15, 19, 9, gold, Plane{V{0, 0, 1}, 0})
	body.At(0, 11, 2).Ball(12.6, 9, 10, shine("#1c8442"))
	h := body.At(0, 19, 0).Rx(6 * b.Breath)
	h.Ball(8, 8, 7, dark)
	for _, x := range sides {
		h.At(x*5.6, 4, 3).Ball(2.4, 2.4, 2.4, glow("#ff4a2a", 1.1))
		bite := 5 * (1 - b.Hit + b.Wind)
		h.Tube(2.2, .4, dark, V{x * 4, 5, -2}, V{x * (6 + bite), 12, -2}, V{x * (1 + bite*.5), 18, -2})
		h.Tube(.9, .4, dark, V{x * 3, 4, 6}, V{x * 8, 12, 13}, V{x * 11, 19, 11 + 2*b.Breath})
	}
	h.Tube(3.2, .5, dark, V{0, 3, 5}, V{0, 10, 13}, V{0, 16, 24}, V{0, 22, 27})
	for i := 0; i < 6; i++ { // patas em trios
		x := sides[i%2]
		row := float64(i/2) - 1
		s := step(b.Run+float64((i+i/2)%2)*.5, 8, 6).Mul(b.Move)
		lift := 0.0
		if row > 0 {
			lift = 12 * b.Wind
		}
		foot := V{x * 25, y*.5 - 4 + row*17 + s.Y + 8*b.Hit*math.Max(0, row), 1 + s.Z + lift}
		top := V{x * 10, y - 3 + row*9, 14}
		k := top.Lerp(foot, .5).Add(V{x * 3, 0, 13})
		p.Rod(top, k, 2.8, 2.3, dark)
		p.Rod(k, foot, 2.2, .7, dark)
	}
}

func Worm(p Pen, move string, t float64) {
	b := beat(move, t)
	seg := &Mat{Bump: .6, F: func(s *Surf) {
		n := fbm(s.P.X*.2, s.P.Z*.2+s.P.Y*.2, 9)
		s.Col, s.H = hex("#9a6238").Lerp(hex("#d8a468"), smooth(.1, .9, s.N.Y)*.6).Mul(.7+.5*n), n*2
	}}
	pink := skin("#e08a86", .5)
	p = p.At(0, 6*b.Fall, 0)
	rear := 1 - .85*b.Fall
	pt := func(k float64) V { // da cauda (0) à cabeça (1)
		wave := 2 * math.Pi * (b.Run*b.Move + b.T*(1-b.Move))
		y := mix(-46, 14, k) + 3*math.Sin(wave-k*7)*b.Move
		z := 9 + 4*(math.Sin(wave-k*9)*.5+.5)*b.Move*(1-k)
		up := smooth(.42, 1, k) * rear
		y += up * (-8 + 26*b.Hit - 15*b.Wind - 12*b.Hurt + 2*b.Breath + 3*math.Sin(wave)*b.Move)
		z += up * (31 - 10*b.Hit + 12*b.Wind + 4*b.Hurt + 1.6*b.Breath)
		return V{4 * math.Sin(k*8+wave) * (1 - k), y, z}
	}
	const n = 15
	for i := 0; i < n; i++ {
		k := float64(i) / (n - 1)
		c := pt(k)
		f, _ := p.F.Along(c, pt(k+.03))
		r := 4 + 10*smooth(0, .4, k) - 1.4*k
		Pen{p.S, f}.Ball(r, r, 5.4, seg)
	}
	c := pt(1.03)
	d := V{0, 1, -.1 - .3*b.Hit + .5*b.Wind - .4*b.Fall}
	f, _ := p.F.Along(c, c.Add(d))
	h := Pen{p.S, f}
	h.At(0, 0, -1).Ball(12, 12, 9, seg)
	open := .45 + .5*b.Wind + .55*b.Hit
	h.At(0, 0, 6).Hoop(8+open*2, 2.6, pink)
	h.At(0, 0, 5).Ball(8+open*2, 8+open*2, 1.6, flat("#4a1016"))
	for i := 0; i < 9; i++ {
		h.Rz(float64(i)*40).At(0, 8+open*2, 6).Rx(26-34*open).Cone(1.6, .1, 7.5, flat("#fff2d0"))
	}
}

func Dragon(p Pen, move string, t float64) {
	b := beat(move, t)
	hide, belly, horn := hideOf("#d2381c", "#f0803a"), skin("#f2b24a", .5), skin("#f0e2c0", .3)
	web := &Mat{Bump: .4, F: func(s *Surf) {
		n := fbm(s.P.X*.1, s.P.Z*.1, 8)
		s.Col, s.H = hex("#e8842a").Lerp(hex("#ffc24a"), n), n*2
	}}
	p = p.At(0, 0, 14*b.Fall).Ry(-70 * b.Fall)
	y := 7*b.Hit - 6*b.Wind - 6*b.Hurt - 4
	pitch := 9*b.Wind - 7*b.Hit + 6*b.Hurt
	z := 38 + 1*b.Breath + 2*b.Move*math.Cos(4*math.Pi*b.Run)
	body := p.At(0, y, z).Rx(pitch)
	wave := 2 * math.Pi * b.T
	// pescoço e cauda são curvas
	neck := []V{{0, 18, 6}, {0, 32 - 6*b.Wind, 18}, {0, 34 + 8*b.Hit - 14*b.Wind - 6*b.Hurt, 38 - 8*b.Hit}, {0, 42 + 20*b.Hit - 16*b.Wind - 8*b.Hurt, 52 - 18*b.Hit + 3*b.Wind + b.Breath}}
	tail := []V{{0, -22, 0}, {0, -40, -12}, {5 * math.Sin(wave), -58, -20}, {9 * math.Sin(wave-1), -74, -18 + 4*math.Sin(wave-1)}}
	body.Field(V{24, 48, 62}, hide, func(q V) float64 {
		d := smin(egg(q, V{0, 9, 1}, V{16, 17, 17}), egg(q, V{0, -12, -1}, V{15, 19, 15}), 8)
		d = smin(d, limb(q, neck[0], neck[1], 12, 9.4), 6)
		d = smin(d, limb(q, neck[1], neck[2], 9.4, 7.4), 4)
		return smin(d, limb(q, neck[2], neck[3], 7.4, 7), 4) * .75
	})
	body.Tube(10, 1.4, hide, tail...)
	body.At(0, 13, -4).Ball(11, 16, 15, belly)
	for i := 0; i < 6; i++ { // barriga do pescoço
		k := float64(i) / 5
		a := neck[1].Lerp(neck[2], k)
		body.At(a.X, a.Y+3.2, a.Z).Ball(6.4, 7, 4, belly)
	}
	end := tail[3]
	body.At(end.X, end.Y-3, end.Z).Rx(70).Poly(2, horn, P2{-6, 0}, P2{0, -4}, P2{6, 0}, P2{0, 13})
	for i := 0; i < 5; i++ { // espinhos das costas
		k := float64(i) / 4
		body.At(0, 14-36*k, 17-4*k*k).Rx(14+16*k).Cone(2.6, .2, 8, horn)
	}
	for i, o := range []V{{-13, 12, 0}, {13, 12, 0}, {-13, -17, 0}, {13, -17, 0}} {
		s := step(b.Run+[]float64{0, .5, .5, 0}[i], 13, 9).Mul(b.Move)
		lift := 0.0
		if i < 2 {
			lift = 10 * b.Wind
		}
		foot := V{o.X * 1.15, o.Y + 4 + s.Y - 2, 5 + s.Z + lift}
		top := V{o.X * .8, y + o.Y, z - 4}
		k := joint(top, foot, 18, 18, V{0, []float64{1, -1}[i/2], 0})
		p.Rod(top, k, 9, 6.4, hide)
		p.At(k.X, k.Y, k.Z).Ball(6.4, 6.4, 6.4, hide)
		p.Rod(k, foot, 6.2, 4.8, hide)
		p.At(foot.X, foot.Y+4, foot.Z-1).Ball(5.8, 9, 4.4, hide)
		for j := -1; j <= 1; j++ {
			p.At(foot.X+float64(j)*3.6, foot.Y+11, foot.Z-2).Rx(-80).Cone(1.6, .2, 5.4, horn)
		}
	}
	// asas
	flap := 11*math.Sin(wave) + 26*b.Wind - 16*b.Hit + 12*b.Move*math.Sin(wave) - 30*b.Fall
	for _, x := range sides {
		w := body.At(x*9, 2, 13).Rz(-x * 62)
		tip := func(a, l float64) P2 { return P2{x * math.Cos(rad(a)) * l, math.Sin(rad(a)) * l} }
		bones := []P2{tip(72+flap, 60), tip(48+flap*.8, 64), tip(26+flap*.6, 58), tip(4+flap*.3, 44)}
		for i, q := range bones {
			w.Rod(V{}, V{q[0], 0, q[1]}, 2.8, .8, hide)
			if i > 0 {
				a := bones[i-1]
				m := P2{(a[0] + q[0]) * .43, (a[1] + q[1]) * .43}
				first, second := []P2{{0, 0}, m, a}, []P2{{0, 0}, q, m}
				if x < 0 {
					first, second = []P2{{0, 0}, a, m}, []P2{{0, 0}, m, q}
				}
				w.Poly(1.2, web, first...)
				w.Poly(1.2, web, second...)
			}
		}
	}
	// cabeça
	at := neck[3]
	h := body.At(at.X, at.Y+2, at.Z+2).Rx(-pitch + 10*b.Wind - 6*b.Hit)
	h.Field(V{14, 28, 15}, hide, func(q V) float64 {
		d := smin(egg(q, V{0, 0, 2}, V{9, 10.4, 8.6}), limb(q, V{0, 6, 2}, V{0, 19, 0}, 6, 4), 3)
		return smin(d, limb(q, V{0, 18, 2}, V{0, 21, 2}, 3, 2.6), 1.6) * .8
	})
	open := .15 + .5*b.Wind + b.Hit
	j := h.At(0, 3, -4).Rx(-26 * open)
	j.At(0, 8, -1).Ball(5, 11, 2.8, hide)
	h.At(0, 12, -3).Ball(4, 8, .8+2.4*open, glow("#ff8a2a", .3+.9*open))
	if b.Wind > .1 {
		h.At(0, 20, -2).lamp("#ff8a2a", 60, 1.6*b.Wind)
	}
	for i := 0; i < 4; i++ {
		for _, x := range sides {
			h.At(x*3.6, 9+float64(i)*3.4, -2).Rx(180).Cone(1.1, .1, 3.8, horn)
		}
	}
	for _, x := range sides {
		h.At(x*6.4, 6, 5).Ball(1.8, 2.4, 2, glow("#ffe84a", 1.4))
		h.At(x*7.3, 6.4, 5).Ball(.8, .9, 1.7, flat("#1a0a06"))
		h.Tube(3, .3, horn, V{x * 5, -3, 8}, V{x * 8, -12, 13}, V{x * 9, -20, 21})
		h.At(x*2, 21, 3.4).Ball(1, 1, 1, flat("#3a0c08"))
	}
}
