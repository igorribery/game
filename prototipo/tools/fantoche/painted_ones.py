"""Todas as criaturas pintadas por ink.py."""
from functools import lru_cache

from beasts_high import BEASTS_HIGH
from beasts_painted import BEASTS
from critters import CRITTERS
from critters_high import CRITTERS_HIGH
from floaters import FLOATERS
from floaters_high import FLOATERS_HIGH
from folk import FOLK
from folk_high import FOLK_HIGH
from lords import LORDS
from quads import QUADS
from ink import PAD
from sovereigns import SOVEREIGNS

PAINTED = {**QUADS, **BEASTS, **CRITTERS, **FOLK, **FOLK_HIGH, **FLOATERS, **SOVEREIGNS, **LORDS, **BEASTS_HIGH, **CRITTERS_HIGH, **FLOATERS_HIGH}


@lru_cache
def painted(name):
    """A criatura pronta. As partes têm folga em volta, então o chão e o meio andam junto."""
    who = PAINTED[name]()
    who.ground, who.middle = who.ground + PAD, who.middle + PAD
    return who
