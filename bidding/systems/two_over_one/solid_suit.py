"""SolidSuit.cs."""

from bidding.constraints import aces, shape
from bidding.engine import shows
from bidding.model import SUITS, Bid


def bids(ps):
    rules = []
    for suit in SUITS:
        rules += [
            shows(Bid(7, suit), shape(13)),
            shows(Bid(7, suit), shape(12), aces(2)),
            shows(Bid(6, suit), shape(12), aces(1)),
        ]
    return rules
