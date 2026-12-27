package main

import (
	"fmt"
	"image"
	"image/png"
	"math"
	"os"
	"strings"
)

// Folhas da luta: uma linha por animação, todas com quadros do mesmo tamanho.

var moves = []struct {
	Name   string
	Frames int
}{{"idle", 12}, {"run", 16}, {"blow", 16}, {"cast", 10}, {"hurt", 6}, {"fall", 10}}

const fightEl = 11

type actor struct {
	Name  string
	Yaw   float64
	Boss  bool // também em tamanho de chefe
	W, H  int
	Foot  int // linha do chão, a partir de baixo
	Scale float64
	Pose  func(p Pen, move string, t float64)
}

// hero junta esqueleto, poses e roupa em um ator.
func (f Fighter) pose(move string, t float64) Pose {
	o := breathe(f.Rest, t)
	switch move {
	case "run":
		o = jog(f.Rest, t, 21, 13, 2.4, f.Swing)
	case "blow":
		o = play(f.Blow, t)
		o.Sway = 2 * math.Pi * t
	case "cast":
		o = play(f.Cast, math.Min(1, t/.4))
		if t > .4 { // segura a magia, tremendo de leve
			k := math.Sin((t - .4) / .6 * 2 * math.Pi)
			o.Z += k * .8
			o.Hands[near].Z += k
			o.Hands[far].Z -= k
		}
		o.Sway = 2 * math.Pi * t
	case "hurt":
		k := math.Sin(math.Pi * math.Pow(t, .6))
		o = f.Rest
		o.Lean -= 20 * k
		o.Y -= 6 * k
		o.Nod += 14 * k
		o.Twist += 12 * k
		o.Hands[near] = o.Hands[near].Add(V{-3, -4, 8}.Mul(k))
		o.Hands[far] = o.Hands[far].Add(V{4, 2, 8}.Mul(k))
	case "fall":
		o = f.Rest
		k := smooth(0, .75, t)
		o.Fall = k * k
		o.Lean -= 12 * math.Sin(math.Pi*math.Min(1, t*1.6))
		o.Hands[near] = o.Hands[near].Lerp(V{-20, -4, 28}, k)
		o.Hands[far] = o.Hands[far].Lerp(V{20, 0, 26}, k)
		o.Feet[near] = o.Feet[near].Add(V{0, 4, 5 * k})
	}
	return o
}

func heroActor(name string, f Fighter) actor {
	return actor{Name: name, Yaw: -66, W: 132, H: 104, Foot: 12, Scale: .74, Pose: func(p Pen, move string, t float64) {
		f.Draw(p.Rig(f.Size, f.pose(move, t)))
	}}
}

func cast() []actor {
	list := []actor{}
	for _, h := range []struct {
		n string
		f func() Fighter
	}{{"warrior", warriorFighter}, {"priest", priestFighter}, {"mage", mageFighter}, {"druid", druidFighter}, {"warlock", warlockFighter}, {"archer", archerFighter}, {"arbalist", arbalistFighter}} {
		list = append(list, heroActor(h.n, h.f()))
	}
	return append(list, beasts()...)
}

// frame desenha um quadro. Os monstros são feitos virados para a direita e espelhados.
func (a actor) frame(move string, t, big float64, ss int) []Pixel {
	s := newScene()
	monster := a.Yaw > 0
	s.Sun = V{-.5, .62, .7}.Norm()
	if monster {
		s.Sun.X *= -1
	}
	s.SunCol, s.Sky = V{1.3, 1.2, 1.05}, V{.5, .54, .68}
	a.Pose(Pen{s, World.Rz(-math.Abs(a.Yaw))}, move, t)
	s.Build()
	w, h, scale := int(float64(a.W)*big), int(float64(a.H)*big), a.Scale*big
	px := s.Render(Shot{W: w, H: h, El: fightEl, SS: ss, Scale: scale, AO: 22, AOAmt: .7,
		Ox: -float64(w) / 2 / scale, Oy: -(float64(h) - float64(a.Foot)*big) / scale})
	Ink(px, w, h, 5, .8)
	px = trace(px, w, h)
	if monster {
		for y := 0; y < h; y++ {
			for x := 0; x < w/2; x++ {
				px[y*w+x], px[y*w+w-1-x] = px[y*w+w-1-x], px[y*w+x]
			}
		}
	}
	return px
}

// trace tira a meia transparência da borda e põe o contorno escuro por fora.
func trace(px []Pixel, w, h int) []Pixel {
	out := make([]Pixel, len(px))
	solid := func(x, y int) bool { return x >= 0 && y >= 0 && x < w && y < h && px[y*w+x].A > .45 }
	ink := V{.005, .003, .008}
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			i := y*w + x
			if solid(x, y) {
				out[i] = Pixel{Col: px[i].Col.Mul(1 / px[i].A), A: 1}
			} else if solid(x-1, y) || solid(x+1, y) || solid(x, y-1) || solid(x, y+1) {
				out[i] = Pixel{Col: ink, A: 1}
			}
		}
	}
	return out
}

func moveTime(move string, i, n int) float64 {
	if move == "idle" || move == "run" {
		return float64(i) / float64(n)
	}
	return float64(i) / float64(n-1)
}

// fightSheets: go run . luta <pasta> [nomes separados por vírgula] [amostras] [rápido]
func fightSheets(args []string) {
	pick, ss, quick := "", 3, len(args) > 3
	if len(args) > 1 {
		pick = args[1]
	}
	if len(args) > 2 {
		fmt.Sscan(args[2], &ss)
	}
	for _, a := range cast() {
		if pick != "" && pick != "todos" && !strings.Contains(","+pick+",", ","+a.Name+",") {
			continue
		}
		a.sheet(args[0]+"/"+a.Name+".png", 1, ss, quick)
		if a.Boss && !quick {
			a.sheet(args[0]+"/"+a.Name+"-chefe.png", bossSize(a.Name), ss, false)
		}
		fmt.Println(a.Name)
	}
}

func (a actor) sheet(path string, big float64, ss int, quick bool) {
	w, h := int(float64(a.W)*big), int(float64(a.H)*big)
	cols := 16
	if quick {
		cols = 6
	}
	all := make([]Pixel, w*cols*h*len(moves))
	for r, m := range moves {
		for i := 0; i < min(m.Frames, cols); i++ {
			t := moveTime(m.Name, i, m.Frames)
			if quick {
				t = moveTime(m.Name, i, cols)
			}
			px := a.frame(m.Name, t, big, ss)
			for y := 0; y < h; y++ {
				copy(all[(r*h+y)*w*cols+i*w:], px[y*w:(y+1)*w])
			}
		}
	}
	save(all, w*cols, h*len(moves), path)
}

var _ = image.Rect
var _ = png.Encode
var _ = os.Args
