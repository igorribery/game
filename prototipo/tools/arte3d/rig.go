package main

import "math"

// Esqueleto dos bonecos da luta. O boneco olha para +y; -x é o lado perto da câmera.

func smin(a, b, k float64) float64 {
	h := clamp(.5+.5*(b-a)/k, 0, 1)
	return b*(1-h) + a*h - k*h*(1-h)
}
func egg(p, c, r V) float64 {
	q := p.Sub(c)
	k := V{q.X / r.X, q.Y / r.Y, q.Z / r.Z}.Len()
	return (k - 1) * math.Min(r.X, math.Min(r.Y, r.Z))
}
func limb(p, a, b V, ra, rb float64) float64 {
	d := b.Sub(a)
	h := clamp(p.Sub(a).Dot(d)/d.Dot(d), 0, 1)
	return p.Sub(a.Add(d.Mul(h))).Len() - (ra + (rb-ra)*h)
}

// skin é uma superfície lisa com manchas suaves.
func skin(c string, rough float64) *Mat {
	k := hex(c)
	return &Mat{Bump: .4, F: func(s *Surf) {
		n := fbm(s.P.X*.3+s.P.Y*.2, s.P.Z*.3+s.P.Y*.22, 12)
		s.Col, s.H = k.Mul(1-rough*.4+rough*.8*n), n*rough*2
	}}
}

// Pose guarda tudo o que muda de um quadro para o outro. O índice 0 é o lado perto da câmera.
type Pose struct {
	Y, Z, Lean, Twist, Nod float64
	Feet                   [2]V // X: giro do pé, Y: à frente, Z: altura
	Hands                  [2]V // a partir do quadril
	Dir, Off               V    // para onde aponta a arma e o que está na outra mão
	Charge, Open, Fall     float64
	Sway                   float64
}

func mix(a, b float64, t float64) float64 { return a + (b-a)*t }
func (a Pose) Lerp(b Pose, t float64) Pose {
	o := Pose{Y: mix(a.Y, b.Y, t), Z: mix(a.Z, b.Z, t), Lean: mix(a.Lean, b.Lean, t), Twist: mix(a.Twist, b.Twist, t), Nod: mix(a.Nod, b.Nod, t),
		Dir: a.Dir.Lerp(b.Dir, t), Off: a.Off.Lerp(b.Off, t), Charge: mix(a.Charge, b.Charge, t), Open: mix(a.Open, b.Open, t), Fall: mix(a.Fall, b.Fall, t), Sway: mix(a.Sway, b.Sway, t)}
	for i := range o.Feet {
		o.Feet[i], o.Hands[i] = a.Feet[i].Lerp(b.Feet[i], t), a.Hands[i].Lerp(b.Hands[i], t)
	}
	return o
}

type Key struct {
	T    float64
	P    Pose
	Snap bool // chega acelerando, como um golpe
}

func play(keys []Key, t float64) Pose {
	for i := 1; i < len(keys); i++ {
		if t <= keys[i].T || i == len(keys)-1 {
			u := clamp((t-keys[i-1].T)/(keys[i].T-keys[i-1].T), 0, 1)
			if keys[i].Snap {
				u = u * u
			} else {
				u = u * u * (3 - 2*u)
			}
			return keys[i-1].P.Lerp(keys[i].P, u)
		}
	}
	return keys[0].P
}

// joint acha o cotovelo ou o joelho entre dois pontos.
func joint(a, b V, l1, l2 float64, hint V) V {
	d := b.Sub(a)
	l := math.Min(d.Len(), (l1+l2)*.995)
	n := d.Norm()
	x := (l1*l1 - l2*l2 + l*l) / (2 * l)
	h := math.Sqrt(math.Max(0, l1*l1-x*x))
	side := hint.Sub(n.Mul(hint.Dot(n))).Norm()
	return a.Add(n.Mul(x)).Add(side.Mul(h))
}

// Size são as medidas do esqueleto.
type Size struct {
	Hip, HipW, Shoulder, ShoulderW, Neck float64
	Thigh, Shin, Arm, Fore               float64
}

var human = Size{Hip: 38, HipW: 6.4, Shoulder: 25, ShoulderW: 13, Neck: 31, Thigh: 19.5, Shin: 19.5, Arm: 14, Fore: 14}

// Rig são as juntas prontas para vestir. Pernas em Root; tronco, braços e armas em Up.
type Rig struct {
	Root, Up, Head     Pen
	Hip, Knee, Ankle   [2]V
	Shoulder, Elbow, H [2]V
	Pose               Pose
}

var sides = [2]float64{-1, 1}

func (p Pen) Rig(z Size, o Pose) Rig {
	p = p.At(0, o.Fall*34, o.Fall*9).Rx(o.Fall * 84)
	r := Rig{Root: p, Pose: o}
	r.Up = p.At(0, o.Y, z.Hip+o.Z).Rz(o.Twist).Rx(-o.Lean)
	r.Head = r.Up.At(0, 1, z.Neck).Rz(-o.Twist * .8).Rx(o.Lean*.6 - o.Nod)
	for i, s := range sides {
		f := o.Feet[i]
		r.Hip[i] = V{s * z.HipW, o.Y, z.Hip + o.Z - 1}
		r.Ankle[i] = V{s * z.HipW * 1.1, f.Y, f.Z + 4}
		if far := r.Ankle[i].Sub(r.Hip[i]); far.Len() > z.Thigh+z.Shin {
			r.Ankle[i] = r.Hip[i].Add(far.Norm().Mul(z.Thigh + z.Shin))
		}
		r.Knee[i] = joint(r.Hip[i], r.Ankle[i], z.Thigh, z.Shin, V{s * .15, 1, .1})
		r.Shoulder[i] = V{s * z.ShoulderW, 0, z.Shoulder}
		r.H[i] = o.Hands[i]
		if far := r.H[i].Sub(r.Shoulder[i]); far.Len() > z.Arm+z.Fore {
			r.H[i] = r.Shoulder[i].Add(far.Norm().Mul(z.Arm + z.Fore))
		}
		r.Elbow[i] = joint(r.Shoulder[i], r.H[i], z.Arm, z.Fore, V{s * .5, -.7, -.6})
	}
	return r
}

// Foot põe um pé calçado no tornozelo.
func (r Rig) Foot(i int, w, l, h float64, m *Mat) {
	a := r.Ankle[i]
	r.Root.At(a.X, a.Y, a.Z).Rx(r.Pose.Feet[i].X).At(0, l*.32, -4).Field(V{w + 1, l + 1, h + 1}, m, func(q V) float64 {
		return math.Max(egg(q, V{}, V{w, l, h}), -q.Z) * .7
	})
}

// step é a posição do pé em um ponto do passo, de 0 a 1.
func step(u, stride, lift float64) V {
	u -= math.Floor(u)
	const ground = .5
	if u < ground {
		k := u / ground
		return V{mix(14, -26, k*k), stride * (1 - 2*k), 0}
	}
	k := (u - ground) / (1 - ground)
	return V{mix(-46, 16, k), stride * (-1 + 2*(k*k*(3-2*k))), lift * math.Sin(math.Pi*k) * (1.25 - .5*k)}
}

// jog é a corrida: pés, balanço do corpo e braços em volta da pose parada.
func jog(o Pose, t, stride, lift, bounce, swing float64) Pose {
	o.Feet = [2]V{step(t, stride, lift), step(t+.5, stride, lift)}
	o.Z += -2 + bounce*math.Cos(4*math.Pi*(t-.05))
	o.Lean += 9
	o.Nod -= 3
	s := math.Cos(2 * math.Pi * t)
	o.Twist += 9 * s
	o.Hands[0].Y -= swing * s
	o.Hands[1].Y += swing * s
	o.Hands[0].Z += 1.5 * math.Cos(4*math.Pi*t)
	o.Hands[1].Z += 1.5 * math.Cos(4*math.Pi*t)
	o.Sway = 2 * math.Pi * t
	return o
}

// breathe é a respiração de quem está parado.
func breathe(o Pose, t float64) Pose {
	s := math.Sin(2 * math.Pi * t)
	o.Z += -.9 + .9*s
	o.Lean -= 1.2 * s
	for i := range o.Hands {
		o.Hands[i].Z += 1.1 * math.Sin(2*math.Pi*t-.6)
	}
	o.Sway = 2 * math.Pi * t
	return o
}
