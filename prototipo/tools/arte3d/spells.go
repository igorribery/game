package main

import (
	"fmt"
	"math"
)

// As magias da luta. Fogo, luz, trevas e raio são manchas de calor pintadas com poucas cores;
// gelo e terra são modelados em 3D, como os bonecos.

type spell struct {
	Name         string
	W, H, Frames int
	Heat         func(x, y, t float64) float64 // 0 é vazio, 1 é o mais quente; y cresce para cima
	Ramp         []V
	Solid        func(p Pen, t float64) // desenho em 3D, no lugar da mancha
}

func shades(c ...string) []V {
	out := []V{}
	for _, s := range c {
		out = append(out, hex(s))
	}
	return out
}

var (
	fireRamp  = shades("#4a1420", "#94231a", "#dc4a1a", "#ff8a26", "#ffc548", "#fff4c0")
	lightRamp = shades("#a8742a", "#e0a63c", "#ffd662", "#fff0a8", "#fffdf0")
	darkRamp  = shades("#160a28", "#33155c", "#5e2a9c", "#9a4ce0", "#d79aff", "#fbeaff")
	boltRamp  = shades("#3a2a94", "#6a58e0", "#a89aff", "#ffe45c", "#fffbd0", "#ffffff")
	dustRamp  = shades("#4a4038", "#74665a", "#a29282", "#cdbfac", "#efe6d8")
	healRamp  = shades("#1c7a3c", "#3cb85a", "#84e87a", "#d0ffb0", "#fbfff0")
	bladeRamp = shades("#3c68c8", "#6ea6ff", "#b4dcff", "#eef8ff", "#ffffff")
	frostRamp = shades("#2a62b0", "#4aa4e4", "#8fe0ff", "#d4f8ff", "#ffffff")
)

// flow é um ruído que corre em x e volta ao começo em t = 1.
func flow(x, y, t, run float64, seed int) float64 {
	return fbm(x+run*t, y, seed)*(1-t) + fbm(x+run*(t-1), y, seed)*t
}

func comet(size, tail float64, seed int) func(x, y, t float64) float64 {
	return func(x, y, t float64) float64 {
		x -= 20
		head := 1.35 - math.Hypot(x, y)/size
		k := clamp(-x/tail, 0, 1)
		n := flow(x*.1, y*.16, t, 6, seed)
		wide := size * (1 - k) * (.75 + .7*n)
		trail := (1 - math.Abs(y+math.Sin(x*.16+t*2*math.Pi)*2.4*k)/math.Max(wide, .01)) * (1.15 - 1.1*k)
		if x > 0 {
			trail = 0
		}
		return math.Max(head, trail+(n-.5)*.5)
	}
}

// blast é a explosão que abre, sobe e se desmancha de dentro para fora.
func blast(r, rise float64, seed int) func(x, y, t float64) float64 {
	return func(x, y, t float64) float64 {
		open := 1 - math.Pow(1-t, 3.2)
		y -= rise * t * t
		R := r * (.3 + .7*open)
		d := math.Hypot(x, y*(1-.12*t)) / R
		a := math.Atan2(y, x)
		n := fbm(math.Cos(a)*.9+x*.075+9, math.Sin(a)*.9+y*.075-t*2.6, seed)
		h := 1.5 - 1.25*t - d*.95 + (n-.5)*1.7
		return h - math.Max(0, t-.22)*(1.25-d)*1.5
	}
}

func sunbeam(w float64) func(x, y, t float64) float64 {
	return func(x, y, t float64) float64 {
		y += 86 // o chão fica perto da borda de baixo
		grow := smooth(0, .12, t) * (1 - smooth(.5, 1, t))
		n := fbm(x*.35, y*.03-t*4, 5)
		h := (1-math.Abs(x)/(w*grow+.01))*1.25 + (n-.5)*.7*grow
		if y < 0 {
			h = -1
		}
		fall := smooth(0, .1, t)
		if y < (1-fall)*190 {
			h = -1
		}
		ring := 1 - math.Abs(math.Hypot(x, (y-3)*3)-w*2.6*math.Sqrt(t))/(5*(1-t)+.5)
		star := 1.5*(1-t) - math.Abs(x*(y-26))*.02 - math.Hypot(x, y-26)*.026
		return math.Max(h, math.Max(ring*(1.2-t), star))
	}
}

func vortex(r float64) func(x, y, t float64) float64 {
	return func(x, y, t float64) float64 {
		d := math.Hypot(x, y) / r
		a := math.Atan2(y, x)
		in := 1 - smooth(0, .62, t)*.8
		arms := .5 + .5*math.Sin(3*a+7*math.Log(d+.08)+t*15)
		n := fbm(x*.08+t*2, y*.08, 21)
		h := (arms*.95+(n-.5)*.8)*smooth(in*1.12, in*.8, d)*smooth(-.1, .12, t) + .35 - d*.6
		if t < .62 {
			return math.Max(h*.92, 1.1*smooth(.2, .6, t)-d*5.4)
		}
		k := (t - .62) / .38 // o estouro no fim
		ring := 1 - math.Abs(d-(.12+.9*math.Sqrt(k)))/(.2*(1-k)+.03)
		return math.Max(ring*(1.15-k)+(n-.5)*.7, 1.2-k*1.7-d*2.6)
	}
}

func sparks(r float64, seed int) func(x, y, t float64) float64 {
	return func(x, y, t float64) float64 {
		d := math.Hypot(x, y)
		a := (math.Atan2(y, x)/math.Pi + 1) * 5.5
		turn := int(t * 5)
		i := int(math.Floor(a))
		long := r * (.45 + .6*hash(i, turn, seed)) * smooth(-.12, .1, t) * (1 - t*.5)
		off := (a - float64(i) - .5 + (hash(int(d/7), i+turn*13, seed)-.5)*.55) * d * .57
		ray := (1 - d/long) * 1.7
		if math.Abs(off) > 1.7*(1-d/long)+.5 {
			ray = -1
		}
		return math.Max(ray*(1.2-t*.8), 1.2*(1-t*1.25)-d/(r*.24))
	}
}

func dust(x, y, t float64) float64 {
	y += 34
	if y < -1 {
		return -1
	}
	best := -1.0
	for i := 0; i < 16; i++ {
		s := float64(i%2*2 - 1)
		far := (12 + 52*hash(i, 1, 4)) * (1 - math.Pow(1-t, 2.6))
		cx, cy := s*far, 3+(4+22*hash(i, 2, 4))*t
		r := (5 + 9*hash(i, 3, 4)) * math.Sin(math.Pi*math.Min(1, .18+t*.85))
		d := math.Hypot(x-cx, y-cy) / (r + .01)
		if d < 1 {
			best = math.Max(best, (.95-d*.5+(y-cy)*.03)*(1-t*.55))
		}
	}
	return best
}

func healing(x, y, t float64) float64 {
	y += 48
	best := 0.0
	for i := 0; i < 2; i++ { // duas fitas em espiral que sobem
		for j := 0; j < 26; j++ {
			k := float64(j) / 26
			at := t*1.5 - k*.5
			if at < 0 || at > 1 {
				continue
			}
			a := at*9 + float64(i)*math.Pi
			cx, cy := math.Cos(a)*(25-9*at), at*82+math.Sin(a)*4
			r := 4.6 * (1 - k) * (.6 + .4*math.Sin(a))
			best = math.Max(best, (1.35-math.Hypot(x-cx, y-cy)/(r+.4))*(1-k*.7))
		}
	}
	ring := 1 - math.Abs(math.Hypot(x, (y-2)*3.1)-30*math.Sqrt(t))/(4*(1-t)+.4)
	return math.Max(best, ring*(1.1-t))
}

// cut é a meia-lua da espada: a cabeça corre na frente e a ponta afina atrás.
func cut(r, flat, from, to float64) func(x, y, t float64) float64 {
	return func(x, y, t float64) float64 {
		y /= flat
		a := math.Atan2(y, x)
		head := mix(from, to, 1-math.Pow(1-math.Min(1, t*1.5), 2.2))
		best := -1.0
		for _, turn := range []float64{-2, 0, 2} {
			back := (a + turn*math.Pi - head) / (to - from) * math.Abs(to-from)
			if to < from {
				back = a + turn*math.Pi - head
			} else {
				back = head - a - turn*math.Pi
			}
			long := 2.5 * (1 - math.Pow(t, 2.4))
			if back < 0 || back > long {
				continue
			}
			k := back / long
			thick := r * .36 * (1 - k) * smooth(-.05, .55, back) * (1 - t*.6)
			d := math.Hypot(x, y)
			edge := (r - d) / (thick + .01)
			if edge >= 0 && edge <= 1 {
				best = math.Max(best, (1.15-edge*.85)*(1-k*.55)*(1.1-t*.6))
			}
		}
		return best
	}
}

func impact(x, y, t float64) float64 {
	d := math.Hypot(x, y)
	a := math.Atan2(y, x)
	spike := math.Pow(math.Abs(math.Cos(a*2+.5)), 7)*17 + math.Pow(math.Abs(math.Cos(a*3+1)), 9)*9 + 4
	open := smooth(0, .3, t)
	h := 1.4 - d/(spike*open+3) - math.Max(0, t-.35)*1.5
	return h - math.Max(0, t-.3)*math.Max(0, 1-d/22)*1.8
}

func iceMat(power float64) *Mat {
	return &Mat{F: func(s *Surf) {
		f := .5 + .5*math.Abs(s.N.X*.8+s.N.Z*.45)
		k := hex("#3f9ae0").Lerp(hex("#e8fbff"), f*f)
		s.Col, s.Em, s.Gloss = k.Mul(.75), k.Mul(power*f), 1.2
	}}
}

// spikes sobe uma moita de pontas do chão.
func spikes(m *Mat, n int, r, h float64, wide float64, melt bool) func(Pen, float64) {
	return func(p Pen, t float64) {
		for i := 0; i < n; i++ {
			u := (float64(i) + .5) / float64(n)
			a := float64(i) * 2.4
			d := r * math.Sqrt(u)
			late := u * .16
			up := smooth(late, late+.13, t)
			over := 1 + .16*math.Sin(clamp((t-late-.1)/.16, 0, 1)*math.Pi)
			down := smooth(.68+u*.1, 1, t)
			if up <= 0 || down >= 1 {
				continue
			}
			tall := h * (1.1 - .72*u) * (.75 + .5*hash(i, 1, 6)) * up * over
			w := wide * (.7 + .6*hash(i, 2, 6))
			q := p.At(math.Cos(a)*d*1.2, math.Sin(a)*d*.55, -down*tall*1.05)
			if melt {
				w *= 1 - down*.8
				q = p.At(math.Cos(a)*d*1.2, math.Sin(a)*d*.55, 0)
				tall *= 1 - down
			}
			q = q.Ry(math.Cos(a) * 30 * u).Rx(-math.Sin(a) * 20 * u).Rz(hash(i, 3, 6) * 90)
			q.Taper(w*2, w*2, w*1.5, w*1.5, tall*.55+.1, m)
			q.At(0, 0, tall*.55).Taper(w*1.5, w*1.5, .3, .3, tall*.45+.1, m)
		}
		for i := 0; i < 14; i++ { // lascas
			v := V{(hash(i, 4, 6) - .5) * 150, (hash(i, 5, 6) - .5) * 50, 60 + 90*hash(i, 6, 6)}
			s := t * 1.1
			c := V{v.X * s, v.Y * s, v.Z*s - 190*s*s}
			if c.Z < 0 || t < .04 {
				continue
			}
			g := 1.5 + 2.6*hash(i, 7, 6)
			p.At(c.X, c.Y, c.Z).Rx(t*700).Ry(float64(i)*50).Taper(g*1.7, g*1.7, g*.6, g*.6, g*2, m)
		}
	}
}

func spells() []spell {
	stone := rock("#a08058")
	stone.F = func(s *Surf) {
		n := fbm(s.P.X*.2+s.P.Y*.2, s.P.Z*.14, s.Seed)
		s.Col, s.H = hex("#9a744a").Lerp(hex("#d8b884"), n).Mul(.6+.6*n), n*4
	}
	shard := func(p Pen, t float64) {
		q := p.At(8, 0, 0).Ry(90).Rz(t * 90)
		q.Taper(8, 8, .3, .3, 22, iceMat(.5))
		q.Rx(180).Taper(8, 8, .3, .3, 16, iceMat(.4))
		for i := 0; i < 7; i++ {
			k := math.Mod(float64(i)/7+t, 1)
			g := 3.4 * (1 - k)
			p.At(-10-34*k, 0, math.Sin(float64(i)*2.1)*8*k).Ry(k*300).Taper(g, g, .2, .2, g*1.6+.1, iceMat(.6))
		}
	}
	boulder := func(p Pen, t float64) {
		p.At(6, 0, 0).Ry(t*360).Field(V{13, 13, 13}, stone, func(q V) float64 {
			w, _ := voronoi(q.X*.12+q.Y*.09+3, q.Z*.12-q.Y*.07, 4)
			return (q.Len() - 10 + math.Min(w, .3)*-4) * .7
		})
		for i := 0; i < 8; i++ {
			k := math.Mod(float64(i)/8+t, 1)
			p.At(-8-32*k, 0, math.Sin(float64(i)*2.3)*9*k).Ball(3.2*(1-k)+.2, 3.2*(1-k)+.2, 3*(1-k)+.2, stone)
		}
	}
	return []spell{
		{Name: "bola-fogo", W: 84, H: 40, Frames: 8, Heat: comet(11, 50, 3), Ramp: fireRamp},
		{Name: "bola-luz", W: 84, H: 32, Frames: 8, Heat: comet(7, 54, 8), Ramp: lightRamp},
		{Name: "bola-trevas", W: 84, H: 40, Frames: 8, Heat: comet(10, 42, 14), Ramp: darkRamp},
		{Name: "bola-raio", W: 64, H: 44, Frames: 8, Heat: func(x, y, t float64) float64 { return sparks(20, 5)(x, y, .1+math.Mod(t*2, 1)*.35) }, Ramp: boltRamp},
		{Name: "bola-gelo", W: 84, H: 40, Frames: 8, Solid: shard},
		{Name: "bola-terra", W: 76, H: 44, Frames: 8, Solid: boulder},
		{Name: "golpe-fogo", W: 152, H: 152, Frames: 18, Heat: blast(56, 34, 7), Ramp: fireRamp},
		{Name: "golpe-luz", W: 116, H: 200, Frames: 18, Heat: sunbeam(13), Ramp: lightRamp},
		{Name: "golpe-trevas", W: 132, H: 132, Frames: 20, Heat: vortex(56), Ramp: darkRamp},
		{Name: "golpe-raio", W: 128, H: 128, Frames: 14, Heat: sparks(56, 9), Ramp: boltRamp},
		{Name: "golpe-gelo", W: 156, H: 140, Frames: 20, Solid: spikes(iceMat(.35), 17, 34, 78, 5.4, true)},
		{Name: "golpe-terra", W: 156, H: 132, Frames: 20, Solid: spikes(stone, 15, 34, 66, 7, false)},
		{Name: "golpe-fisico", W: 152, H: 72, Frames: 16, Heat: dust, Ramp: dustRamp},
		{Name: "cura", W: 84, H: 116, Frames: 18, Heat: healing, Ramp: healRamp},
		{Name: "corte", W: 132, H: 120, Frames: 10, Heat: cut(52, 1, 2.3, -1.2), Ramp: bladeRamp},
		{Name: "giro", W: 176, H: 72, Frames: 14, Heat: cut(80, .34, 3.6, -5.2), Ramp: bladeRamp},
		{Name: "impacto", W: 72, H: 72, Frames: 8, Heat: impact, Ramp: shades("#ff9a3c", "#ffd45a", "#fff3b0", "#ffffff")},
		{Name: "estilhaco", W: 72, H: 72, Frames: 8, Heat: impact, Ramp: frostRamp},
	}
}

// spellSheets: go run . magias <pasta>
func spellSheets(out string) {
	bayer := [16]float64{0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5}
	for _, s := range spells() {
		all := make([]Pixel, s.W*s.Frames*s.H)
		for f := 0; f < s.Frames; f++ {
			t := float64(f) / float64(s.Frames)
			var px []Pixel
			if s.Solid != nil {
				sc := newScene()
				sc.Sun, sc.SunCol, sc.Sky = V{-.5, .62, .7}.Norm(), V{1.3, 1.2, 1.05}, V{.5, .54, .68}
				s.Solid(Pen{sc, World}, t)
				sc.Build()
				foot := 14.0
				if s.H < 60 {
					foot = float64(s.H) / 2
				}
				px = sc.Render(Shot{W: s.W, H: s.H, El: fightEl, SS: 3, Scale: 1, AO: 16, AOAmt: .6, Ox: -float64(s.W) / 2, Oy: -float64(s.H) + foot})
				Ink(px, s.W, s.H, 4, .6)
				px = trace(px, s.W, s.H)
			} else {
				px = make([]Pixel, s.W*s.H)
				for y := 0; y < s.H; y++ {
					for x := 0; x < s.W; x++ {
						h := 0.0
						for k := 0; k < 4; k++ {
							h += clamp(s.Heat(float64(x-s.W/2)+.25+.5*float64(k%2), float64(s.H/2-y)-.25-.5*float64(k/2), t), -.6, 1.2) / 4
						}
						if h < .16 {
							continue
						}
						n := float64(len(s.Ramp))
						i := int(clamp((h-.16)/.84*n+(bayer[y%4*4+x%4]/16-.5)*.5, 0, n-1))
						px[y*s.W+x] = Pixel{Col: s.Ramp[i], A: 1}
					}
				}
			}
			for y := 0; y < s.H; y++ {
				copy(all[y*s.W*s.Frames+f*s.W:], px[y*s.W:(y+1)*s.W])
			}
		}
		save(all, s.W*s.Frames, s.H, out+"/"+s.Name+".png")
		fmt.Printf("  %q: [%d, %d, %d],\n", s.Name, s.W, s.H, s.Frames)
	}
}
