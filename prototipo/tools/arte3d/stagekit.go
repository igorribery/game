package main

import "math"

// O que todo cenário de luta tem em comum: luz, chão, repetição na horizontal e as duas camadas desenhadas aqui.

// Street descreve o chão: terra nas beiras e um calçamento no meio.
type Street struct {
	Earth, Earth2 string
	Weed          string // tufos ralos na terra; vazio: nenhum
	Kind          string // cobble, tile ou bare
	Stones        [3]string
	Gap, Worn     string
	Cell          [2]float64 // tamanho de uma pedra
	Half          float64    // meia largura do calçamento
	Cracks        string     // rachaduras acesas
	Gloss         float64
}

// Stage é um cenário: a camada de perto (Near) e a de longe (Far), com a luz e a névoa delas.
type Stage struct {
	Sun, SunCol, Sky V
	Fire, Tint       string    // luz das tochas e tinta das chamas
	Grass            [2]string // cor do mato, da sombra para a luz; vazio: verde
	Floor            Street
	Haze, FarHaze    string
	Fog              float64 // quanto a névoa cobre o fundo da camada de perto
	Near, Far        func(Pen)
}

var stageList = map[string]*Stage{}

// stages grava os cenários pedidos, ou todos.
func stages(out string, names []string) {
	if len(names) == 0 {
		names = []string{"orcs"}
		for name := range stageList {
			names = append(names, name)
		}
	}
	for _, name := range names {
		if name == "orcs" {
			fireColor, flameTint = "#ff9440", ""
			orcStage(out)
			orcFar(out)
			continue
		}
		st := stageList[name]
		if st == nil {
			panic("cenário desconhecido: " + name)
		}
		fireColor, flameTint, grassTone = st.Fire, st.Tint, grassGreen
		if st.Grass[0] != "" {
			grassTone = [2]V{hex(st.Grass[0]), hex(st.Grass[1])}
		}
		st.renderNear(out + "/" + name)
		st.renderFar(out + "/" + name)
	}
}

func (st *Stage) scene() *Scene { return &Scene{Sun: st.Sun.Norm(), SunCol: st.SunCol, Sky: st.Sky} }

// wrap copia o que está perto de uma ponta para a outra, com as luzes: a camada se repete sem emenda.
func (s *Scene) wrap(span, margin float64) {
	for _, p := range s.Prims {
		for _, dx := range []float64{-span, span} {
			q := p
			q.F.O.X += dx
			q.Lo.X += dx
			q.Hi.X += dx
			if q.Hi.X > -margin && q.Lo.X < span+margin {
				s.Prims = append(s.Prims, q)
			}
		}
	}
	for _, l := range s.Lights {
		for _, dx := range []float64{-span, span} {
			if x := l.P.X + dx; x+l.R > 0 && x-l.R < span {
				s.Lights = append(s.Lights, Lamp{V{x, l.P.Y, l.P.Z}, l.R, l.Col})
			}
		}
	}
}

func (st *Stage) renderNear(path string) {
	marks = nil
	s := st.scene()
	floor := st.Floor.mat()
	s.Ground = func(o, d V) (float64, Surf, *Mat, bool) {
		at, sf, _, ok := streetFloor(o, d)
		return at, sf, floor, ok
	}
	st.Near(Pen{s, World})
	s.wrap(stageW, 420)
	s.Build()
	px := s.Render(Shot{W: stageW, H: stageH, El: stageEl, SS: 2, Scale: 1, AO: 34, AOAmt: .8, Oy: -streetY})
	Ink(px, stageW, stageH, 9, .82)
	haze := hex(st.Haze)
	base := px[(stageH-1)*stageW].Depth
	for i := range px { // o fundo perde contraste
		if q := &px[i]; q.A > 0 {
			q.Col = q.Col.Lerp(haze.Mul(q.A), clamp((q.Depth-base-560)/1100, 0, st.Fog))
		}
	}
	save(px, stageW, stageH, path+"-perto.png")
	saveMarks(path + "-luzes.json")
}

func (st *Stage) renderFar(path string) {
	s := st.scene()
	st.Far(Pen{s, World})
	s.wrap(farW/farScale, 420)
	s.Build()
	px := s.Render(Shot{W: farW, H: farH, El: 5, SS: 3, Scale: farScale, AO: 34, AOAmt: .7, Oy: -(farH - 26) / farScale})
	Ink(px, farW, farH, 14, .5)
	haze := hex(st.FarHaze)
	for i := range px {
		if q := &px[i]; q.A > 0 {
			q.Col = q.Col.Lerp(haze.Mul(q.A), .4+.4*smooth(farH*.45, farH, float64(i/farW)))
		}
	}
	save(px, farW, farH, path+"-longe.png")
}

// ---------- chão ----------

// diamond devolve a lajota em losango de um ponto; na diagonal, o piso não parece um muro.
func diamond(x, y, w, h float64) (edge, id float64) {
	n := int(math.Round(stageW / w))
	w = stageW / float64(n)
	a, b := x/w+y/h, x/w-y/h
	i, j := math.Floor(a), math.Floor(b)
	near := math.Min(math.Min(a-i, i+1-a), math.Min(b-j, j+1-b))
	k := (int(i+j)%(2*n) + 2*n) % (2 * n)
	return near * w * h / math.Hypot(w, h) / 14, hash(k, int(i-j), 63)
}

func (g Street) stone(x, y float64) (edge, id float64) {
	if g.Kind == "tile" {
		return diamond(x, y, g.Cell[0], g.Cell[1])
	}
	n := math.Round(stageW / g.Cell[0])
	return cobble(x*n/stageW, y/g.Cell[1], int(n))
}

func (g Street) mat() *Mat {
	earth, earth2, gap, worn := hex(g.Earth), hex(g.Earth2), hex(g.Gap), hex(g.Worn)
	a, b, c := hex(g.Stones[0]), hex(g.Stones[1]), hex(g.Stones[2])
	return &Mat{Bump: .8, F: func(s *Surf) {
		x, y := s.W.X, s.W.Y*math.Sin(rad(stageEl))/lean
		at := func(k, q float64, seed int) float64 {
			return loop(x, func(x float64) float64 { return fbm(x*k, y*q, seed) })
		}
		big, mid := at(.012, .02, 71), at(.05, .07, 72)
		fine := loop(x, func(x float64) float64 { return noise(x*.5, y*.6, 73) })
		s.Col = earth.Lerp(earth2, clamp(big*1.5-.25, 0, 1)).Mul(.66 + .36*mid + .2*fine)
		s.H = fine + mid*4
		if g.Weed != "" {
			if k := smooth(.56, .66, big*.5+mid*.5); k > 0 && math.Abs(y) > 84 {
				s.Col = s.Col.Lerp(hex(g.Weed).Mul(.6+.6*fine), k*.75)
			}
		}
		if g.Cracks != "" { // rachaduras largas, acesas por dentro
			if e, id := cobble(x/96, y/58, stageW/96); e < .07 && id > .25 {
				k := smooth(.07, .015, e)
				s.Col, s.Em = s.Col.Mul(1-k*.7), hex(g.Cracks).Mul(k*1.1)
			}
		}
		if g.Kind == "bare" {
			return
		}
		half := g.Half + 40*(loop(x, func(x float64) float64 { return fbm(x*.017, 3, 74) })-.5)
		wild := 30.0
		if g.Kind != "cobble" {
			half, wild = g.Half, 6
		}
		e, id := g.stone(x, y)
		d := math.Abs(y+4) - half + (id-.5)*wild
		if d > 0 {
			if d < 16 {
				s.Col = s.Col.Mul(.74 + .26*d/16)
			}
			return
		}
		k := smooth(.02, .24, e)
		tone := a.Lerp(b, smooth(.4, .8, id))
		if id > .9 {
			tone = c
		}
		stone := vary(tone, id, .13).Mul(.6 + .36*mid + .26*fine).Mul(.78 + .42*smooth(.05, .7, e))
		if g.Kind == "plank" { // veio da madeira
			stone = stone.Mul(.75 + .5*noise(x*.5, y*.05+id*40, 5))
		}
		stone = stone.Lerp(worn.Mul(.7+.4*fine), smooth(.5, .74, at(.02, .05, 75))*.75)
		s.Col, s.Em = gap.Lerp(stone, k), s.Em.Mul(1-k)
		s.H, s.Gloss = k*4+mid*2+fine*1.2, g.Gloss*k
	}}
}

// ---------- arrumação ----------

// across chama f em n pontos espaçados por igual na camada de perto.
func across(n int, f func(i int, x float64)) {
	for i := 0; i < n; i++ {
		f(i, (float64(i)+.5)*stageW/float64(n))
	}
}

// along faz o mesmo na camada de longe.
func along(n int, f func(i int, x float64)) {
	for i := 0; i < n; i++ {
		f(i, (float64(i)+.5)*farW/farScale/float64(n))
	}
}

// edges espalha n miudezas nas duas beiras da rua.
func (p Pen) edges(n, seed int, f func(q Pen, i int, k float64)) {
	for i := 0; i < n; i++ {
		x, y := 20+hash(i, 1, seed)*(stageW-40), 268+150*hash(i, 2, seed)
		if i%2 == 0 {
			y = -196 - 70*hash(i, 2, seed+1)
		}
		f(p.At(x, y, 0), i, hash(i, 3, seed))
	}
}

// each põe a mesma peça em várias posições x, y.
func (p Pen) each(at [][2]float64, f func(q Pen, i int)) {
	for i, c := range at {
		f(p.At(c[0], c[1], 0), i)
	}
}
