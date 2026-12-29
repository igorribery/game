package main

import "math"

// Temas dos níveis 150 e 250. Cada classe tem dois, e cada um tem pano, folhas, penas e enfeites só dele.
// A forma de base vem de um nível antigo (`forms`); a raridade continua mandando no metal, no friso e na pedra.

type theme struct {
	cloth, lining, hide, wood, feather *Mat
	two                                P3
	tone                               string // puxa o metal um pouco para a cor do tema
	form                               int
	forms                              map[string]int
	adorn                              func(p Pen, k *kit, name string)
}

func (th *theme) kit(name string, t, tier int) *kit {
	form, ok := th.forms[name]
	if !ok {
		form = th.form
	}
	k := newKit("warrior", name, form, tier)
	k.lv, k.two = t, &th.two
	k.cloth, k.lining, k.hide, k.wood, k.feather = th.cloth, th.lining, th.hide, th.wood, th.feather
	k.metal = plate(tint(tierMetal[tier], th.tone, .22), .35+.13*float64(tier))
	return k
}

// themes: por classe, o tema do nível 150 e o do 250. É preenchido no init para os desenhos poderem usar `newKit`.
var themes map[string][2]*theme

func init() {
	themes = map[string][2]*theme{
		"warrior":  {hydraTheme, titanTheme},
		"priest":   {glassTheme, dawnTheme},
		"mage":     {craterTheme, boltTheme},
		"druid":    {gardenTheme, winterTheme},
		"warlock":  {moonTheme, krakenTheme},
		"archer":   {phoenixTheme, stormTheme},
		"arbalist": {diggerTheme, colossusTheme},
	}
}

// ---------- panos ----------

// scaled são escamas ou penas em fileiras, de cima para baixo.
func scaled(a, b string, w, h float64) *Mat {
	x, y := hex(a), hex(b)
	return &Mat{Bump: .7, F: func(s *Surf) {
		row := math.Floor(s.P.Z / h)
		u := s.P.X/w + .5*math.Mod(math.Abs(row), 2)
		fu, fv := u-math.Floor(u)-.5, s.P.Z/h-row
		d := math.Hypot(fu*1.7, fv*.95)
		k := smooth(1.02, .1, d)
		s.Col, s.H, s.Gloss = x.Lerp(y, k*.85).Mul(.86+.3*hash(int(math.Floor(u)), int(row), 3)), k*3, .5
		if d > .92 {
			s.Col = x.Mul(.5)
		}
	}}
}

// cracked é pedra partida, com luz nas rachaduras quando `light` não é vazio.
func cracked(c, light string, size, power float64) *Mat {
	k := hex(c)
	return &Mat{Bump: .8, F: func(s *Surf) {
		z := float64(s.Seed % 11)
		n := fbm(s.P.X*.22+z, s.P.Z*.22, 9)
		e, id := voronoi(s.P.X/size+z, s.P.Z/size+s.P.Y*.05, 7)
		s.Col, s.H, s.Gloss = k.Mul((.55+.7*n)*(.84+.32*id)), n*2+smooth(0, .2, e)*3, .15
		if e < .09 {
			s.Col = s.Col.Mul(.4)
			if light != "" {
				q := smooth(.09, .02, e)
				s.Col, s.Em = hex(light).Mul(.4*q).Add(s.Col.Mul(1-q)), hex(light).Mul(power*q)
			}
		}
	}}
}

// pane é vitral: cacos de cor presos com chumbo.
func pane(colors ...string) *Mat {
	return &Mat{Bump: .4, F: func(s *Surf) {
		e, id := voronoi(s.P.X*.17+3, s.P.Z*.15+s.P.Y*.06, 12)
		if e < .07 {
			s.Col, s.Gloss = hex("#23262e"), .3
			return
		}
		c := hex(colors[int(id*float64(len(colors)))%len(colors)])
		s.Col, s.Em, s.Gloss = c.Mul(.62+.5*smooth(.05, .4, e)), c.Mul(.24), 1
	}}
}

// sky2 muda de uma cor para outra de baixo para cima.
func sky2(low, high string, soft func(s *Surf, c V) V) *Mat {
	a, b := hex(low), hex(high)
	return &Mat{Bump: .5, F: func(s *Surf) {
		f := math.Sin(s.P.X*.62+math.Sin(s.P.Z*.11)*1.3)*.5 + math.Sin(s.P.X*.27-s.P.Z*.05)*.5
		s.Col, s.H = a.Lerp(b, smooth(-24, 20, s.P.Z)).Mul(.9+.22*f), f*1.4
		if soft != nil {
			s.Col = soft(s, s.Col)
		}
	}}
}

// veined é pano escuro com raios finos correndo por ele.
func veined(c, light string) *Mat {
	k, g := hex(c), hex(light)
	return &Mat{Bump: .4, F: func(s *Surf) {
		n := fbm(s.P.X*.1, s.P.Z*.1, 6)
		v := math.Abs(fbm(s.P.X*.11+7, s.P.Z*.07, 14) - .5 + .03*math.Sin(s.P.Z*1.3))
		q := smooth(.022, .004, v)
		s.Col, s.H = k.Mul(.6+.8*n).Lerp(g, q*.8), n*2
		s.Em = g.Mul(q * .6)
	}}
}

// night é pano com estrelas pequenas.
func night(c, star string) *Mat {
	k := hex(c)
	return &Mat{Bump: .5, F: func(s *Surf) {
		f := math.Sin(s.P.X*.5 + math.Sin(s.P.Z*.1)*1.4)
		n := fbm(s.P.X*.07, s.P.Z*.07, 21)
		s.Col, s.H = k.Mul(.75+.2*f+.6*n), f*1.4
		i, j := math.Floor(s.P.X/4.6), math.Floor(s.P.Z/4.6)
		h := hash(int(i), int(j), 8)
		if h > .68 && math.Hypot(s.P.X/4.6-i-.5, s.P.Z/4.6-j-.5) < .1+.14*h {
			s.Col, s.Em = hex(star).Mul(.6), hex(star).Mul(.6)
		}
	}}
}

// spotted é pele molhada com pintas.
func spotted(c, spot string) *Mat {
	k, q := hex(c), hex(spot)
	return &Mat{Bump: .5, F: func(s *Surf) {
		e, id := voronoi(s.P.X*.2+s.P.Y*.1, s.P.Z*.2, 15)
		n := fbm(s.P.X*.12, s.P.Z*.12, 2)
		s.Col, s.H, s.Gloss = k.Mul(.6+.75*n), n*2, .9
		if id > .55 && e > .2 {
			s.Col = s.Col.Lerp(q, .8)
		}
	}}
}

// strata são camadas de terra, da mais funda para a de cima.
func strata(colors ...string) *Mat {
	return &Mat{Bump: .6, F: func(s *Surf) {
		z := s.P.Z/5 + 1.4*fbm(s.P.X*.08, s.P.Z*.03, 5)
		i := math.Floor(z)
		c := hex(colors[((int(i)%len(colors))+len(colors))%len(colors)])
		n := noise(s.P.X*1.2, s.P.Z*1.2, 9)
		s.Col, s.H = c.Mul(.78+.4*n), n+smooth(0, .3, z-i)*2
	}}
}

// riveted são chapas de bronze com rebites e azinhavre.
func riveted(c, rust string) *Mat {
	k, r := hex(c), hex(rust)
	return &Mat{Bump: .5, F: func(s *Surf) {
		w, h := 8.0, 7.0
		j := math.Floor(s.P.Z / h)
		u := s.P.X/w + .5*math.Mod(math.Abs(j), 2)
		fu, fv := (u-math.Floor(u))*w, s.P.Z-j*h
		e := math.Min(math.Min(fu, w-fu), math.Min(fv, h-fv))
		n := fbm(s.P.X*.16, s.P.Z*.16, 33)
		s.Col, s.H, s.Gloss = k.Mul(.7+.5*n).Lerp(r, smooth(.5, .68, n)*.8), smooth(0, .8, e)*2, .6
		if e < .55 {
			s.Col = s.Col.Mul(.45)
		}
		if math.Hypot(fu-1.7, fv-1.7) < .75 || math.Hypot(w-1.7-fu, fv-1.7) < .75 {
			s.Col, s.H = k.Mul(1.5), 4
		}
	}}
}

// ---------- enfeites ----------

// Serpent é um pescoço com cabeça de cobra na ponta.
func (p Pen) Serpent(r float64, k *kit, skin *Mat, pts ...V) {
	p.Tube(r, r*.8, skin, pts...)
	a, b := pts[len(pts)-2], pts[len(pts)-1]
	h := p.At(b.X, b.Y, b.Z).Ry(math.Atan2(b.X-a.X, b.Z-a.Z) * 180 / math.Pi)
	h.At(0, r*.3, r*.5).Ball(r*1.45, r*1.2, r*1.5, skin)
	h.At(0, r*.4, r*1.9).Ball(r*.95, r*.9, r*1.3, skin)
	h.At(0, r*1.28, r*2.2).Ball(r*.7, r*.2, r*.16, black)
	for _, x := range []float64{-1, 1} {
		h.At(x*r*.7, r*1.25, r*.75).Ball(r*.34, r*.3, r*.42, glow("#ffd23c", 1.1))
		h.At(x*r*.42, r*1.1, r*2.5).Spike(r*.2, r*1.2, ivory)
		h.At(x*r*.8, -r*.2, r*.1).Ry(180-x*34).Spike(r*.5, r*2.2, k.trim)
	}
}

// Tentacle afina e se curva, com ventosas na frente.
func (p Pen) Tentacle(r float64, skin *Mat, pts ...V) {
	p.Tube(r, r*.22, skin, pts...)
	cup := flat("#f0b6c8")
	n := len(pts) - 1
	for i := 0; i < n*3; i++ {
		u := float64(i) / float64(n*3)
		j := int(u * float64(n))
		v := pts[j].Lerp(pts[j+1], u*float64(n)-float64(j))
		q := r * (1 - .72*u)
		p.At(v.X, v.Y+q*.9, v.Z).Ball(q*.5, q*.34, q*.5, cup)
	}
}

// Bolt é um raio em zigue-zague para +z.
func (p Pen) Bolt(l, w float64, m *Mat) {
	pts := []V{{0, 0, 0}, {l * .2, 0, l * .36}, {-l * .12, 0, l * .46}, {l * .06, 0, l}}
	for i := 0; i < 3; i++ {
		p.Rod(pts[i], pts[i+1], w*(1-.3*float64(i)), w*(.75-.34*float64(i)), m)
	}
}

// Flake é um floco de neve de frente.
func (p Pen) Flake(s float64, m *Mat) {
	for i := 0; i < 6; i++ {
		q := p.Ry(float64(i) * 60)
		q.Rod(V{}, V{0, 0, s}, s*.1, s*.08, m)
		for _, z := range []float64{.45, .72} {
			q.Rod(V{0, 0, s * z}, V{s * .22, 0, s * (z + .2)}, s*.07, s*.05, m)
			q.Rod(V{0, 0, s * z}, V{-s * .22, 0, s * (z + .2)}, s*.07, s*.05, m)
		}
	}
	p.Ball(s*.2, s*.16, s*.2, m)
}

// Plume é uma pena de fogo com olho na ponta.
func (p Pen) Plume(l float64, k *kit) {
	p.Leaf(l*.86, k.feather)
	p.At(0, l*.06, l*.62).Ball(l*.15, l*.1, l*.2, glow("#ffd84a", .9))
	p.At(0, l*.12, l*.62).Ball(l*.07, l*.08, l*.1, k.gem)
	p.At(0, -.4, l*.6).Cone(l*.16, .1, l*.52, glow("#ff7a1f", .8))
}

func (p Pen) PlumeFan(n int, spread, l float64, k *kit) {
	for i := 0; i < n; i++ {
		a := (float64(i) - float64(n-1)/2) * spread
		p.At(0, -math.Abs(a)*.02, 0).Ry(a).Plume(l*(1-math.Abs(a)*.003), k)
	}
}

// Cloud é uma nuvem de tempestade.
func (p Pen) Cloud(s float64, m *Mat) {
	for _, c := range [][3]float64{{0, .1, .62}, {-.62, 0, .46}, {.62, 0, .48}, {-.3, -.34, .5}, {.34, -.34, .5}, {.02, .3, .5}} {
		p.At(c[0]*s, 0, c[1]*s).Ball(c[2]*s, c[2]*s*.7, c[2]*s*.86, m)
	}
}

// Drill é uma broca em espiral.
func (p Pen) Drill(r, h float64, k *kit) {
	const n = 7
	for i := 0; i < n; i++ {
		u, v := float64(i)/n, float64(i+1)/n
		p.At(0, 0, h*u).Ry(6).Cone(r*(1.06-u), r*(1-v)+.1, h/n*1.1, []*Mat{k.metal, k.dark}[i%2])
	}
	p.At(0, 0, -h*.12).Cone(r*1.2, r*1.2, h*.14, k.trim)
}

// Eclipse é a lua negra com a borda acesa.
func (p Pen) Eclipse(r float64, k *kit) {
	p.At(0, -1, 0).Ball(r*1.16, r*.3, r*1.16, glow("#c9b8ff", .9))
	p.Ball(r, r*.5, r, flat("#0d0a16"))
	p.At(r*.3, r*.42, r*.34).Ball(r*.2, r*.1, r*.16, flat("#2a2340"))
	p.At(-r*.34, r*.4, -r*.2).Ball(r*.16, r*.1, r*.14, flat("#2a2340"))
}

// Crescent é a meia-lua virada para o lado `a`.
func (p Pen) Crescent(r, a float64, m *Mat) {
	var pts []P2
	for i := 0; i <= 12; i++ {
		s, c := math.Sincos(rad(-130 + float64(i)*260/12))
		pts = append(pts, P2{s * r, -c * r})
	}
	for i := 12; i >= 0; i-- {
		s, c := math.Sincos(rad(-130 + float64(i)*260/12))
		pts = append(pts, P2{s * r * .8, -c*r*.72 + r*.34})
	}
	p.Ry(a).Puff(pts, false, r*.2, r*.24, m, nil, 0)
}

// Sunrise é meio sol com raios, saindo de uma linha.
func (p Pen) Sunrise(r float64, k *kit) {
	for i := 0; i < 7; i++ {
		l := r * (1.05 - .3*float64(i%2))
		p.Ry(float64(i)*30-90).At(0, 0, r*.8).Spike(r*.2, l, k.trim)
	}
	p.Ball(r, r*.5, r, glow("#ffc24a", .75), Plane{V{0, 0, -1}, 0})
	p.At(0, r*.1, 0).Ball(r*.62, r*.5, r*.62, glow("#fff2c0", .9), Plane{V{0, 0, -1}, 0})
	p.At(0, r*.2, -r*.2).Box(r*2.5, r*.4, r*.26, k.trim)
}

var jewelGlass = []string{"#d8344a", "#2f74e0", "#f2b82e", "#2fae62", "#8a4ae0"}

// RoseWindow é a rosácea: pétalas de vidro em aro de metal.
func (p Pen) RoseWindow(r float64, n int, k *kit) {
	p.Hoop(r, r*.13, k.trim)
	for i := 0; i < n; i++ {
		q := p.Ry(float64(i) * 360 / float64(n))
		q.At(0, 0, r*.62).Ball(r*2.1/float64(n), r*.16, r*.32, crystal(jewelGlass[i%5], .5))
		q.Ry(180/float64(n)).At(0, 0, r*.2).Box(r*.07, r*.24, r*.78, k.trim)
	}
	p.At(0, r*.12, 0).Jewel(r*.24, k)
}

// Pinnacle é a agulha das catedrais, com vidro no meio.
func (p Pen) Pinnacle(w, h float64, i int, k *kit) {
	p.At(0, 0, h*.3).Arch(w*1.3, h*.5, w*.9, 1.5, k.trim)
	p.At(0, w*.3, h*.34).Arch(w*.8, h*.38, w*.7, 1.5, crystal(jewelGlass[i%5], .5))
	p.Box(w*1.5, w, h*.32, k.trim)
	p.At(0, 0, h*.74).Cone(w*.3, .1, h*.36, k.trim)
}

// Slab é um bloco de pedra com cinta de bronze.
func (p Pen) Slab(w, d, h float64, k *kit) {
	p.Box(w, d, h, k.cloth)
	p.At(0, 0, h*.36).Box(w*1.08, d*1.08, h*.28, k.trim)
	p.At(0, d*.56, h*.42).Box(w*.24, d*.12, h*.16, glow("#ffb03c", .9))
}

// Volcano é uma cratera que solta fogo.
func (p Pen) Volcano(r, h float64, m *Mat) {
	p.Cone(r, r*.46, h, m)
	p.At(0, 0, h-.4).Cone(r*.42, r*.42, 1, glow("#ffd040", 1))
	for i := -1; i <= 1; i++ {
		u := float64(i)
		p.At(u*r*.18, 0, h).Ry(u*24).Cone(r*.24, .1, h*(.9-.24*math.Abs(u)), glow([]string{"#ff7a1f", "#ffc83c", "#ff4a1f"}[i+1], .9))
		p.At(u*r*.4, r*.62, h*.1).Ry(-u*22).Cone(r*.12, r*.07, h*.8, glow("#ff6a1c", .9))
	}
}

// Fir é um raminho de pinheiro com neve.
func (p Pen) Fir(l float64) {
	p.Rod(V{}, V{0, 0, l}, l*.05, l*.03, timber)
	for i := 0; i < 5; i++ {
		z := l * (.12 + .17*float64(i))
		w := l * (.5 - .075*float64(i))
		for _, s := range []float64{-1, 1} {
			p.At(0, 0, z).Ry(s*52).At(0, 0, w*.5).Ball(l*.075, l*.075, w*.56, flat("#2c6a4a"))
			p.At(0, l*.05, z+l*.02).Ry(s*52).At(0, 0, w*.62).Ball(l*.05, l*.06, w*.34, flat("#f2f9ff"))
		}
	}
	p.At(0, 0, l).Ball(l*.07, l*.07, l*.16, flat("#f2f9ff"))
}

func (p Pen) Holly(s float64) {
	for i := 0; i < 3; i++ {
		a := float64(i) * 2.1
		p.At(math.Cos(a)*s*.7, s*.2, math.Sin(a)*s*.7).Ball(s*.62, s*.5, s*.62, &Mat{F: flat("#d8283c").F})
	}
}

// Orchid é a flor grande do jardim perdido.
func (p Pen) Orchid(s float64, c string) {
	p.Blossom(s, flat(c), glow("#ffe27a", .5))
	p.At(0, s*.3, -s*.2).Ball(s*.16, s*.2, s*.3, flat("#fff2f8"))
}

func (p Pen) Butterfly(s float64, c string) {
	w := &Mat{F: glow(c, .5).F}
	p.Both(func(q Pen) {
		q.At(s*.5, 0, s*.34).Ry(40).Ball(s*.36, s*.1, s*.5, w)
		q.At(s*.4, 0, -s*.3).Ry(130).Ball(s*.26, s*.1, s*.36, w)
	})
	p.Ball(s*.1, s*.14, s*.5, black)
}

// Piston: cilindro com haste.
func (p Pen) Piston(r, h float64, k *kit) {
	p.Cone(r, r, h*.5, k.metal)
	p.At(0, 0, h*.46).Cone(r*1.2, r*1.2, h*.1, k.trim)
	p.At(0, 0, h*.5).Cone(r*.5, r*.5, h*.36, bright)
	p.At(0, 0, h*.84).Cone(r*1.1, r*1.1, h*.16, k.trim)
}

// Furnace é a boca de fornalha com grade.
func (p Pen) Furnace(r float64, k *kit) {
	p.Rx(-90).Cone(r*1.2, r*1.1, 2, k.trim)
	p.At(0, 1.6, 0).Ball(r*.95, r*.3, r*.95, glow("#ff9a2e", .95))
	for i := -1; i <= 1; i++ {
		p.At(float64(i)*r*.55, r*.36+1, -r*.8).Box(r*.18, r*.2, r*1.6, k.dark)
	}
}
