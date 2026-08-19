import Card from "./Card.ts";
import NextPlaysResult from "./NextPlaysResult.ts";
import { Player, Strain } from "./constants.ts";
import Deal from "./Deal.ts";
import Board from "./Board.ts";
import Wasm from "./Wasm.ts";

function ourTurn(nextPlays: NextPlaysResult): boolean {
    return nextPlays.player === Player.North
        || nextPlays.player === Player.South;
}

function getOpponentCards(deal: Deal): Card[] {
    return [Player.East, Player.West]
        .flatMap(player => deal.getPlayerCards(player));
}

function opponentsHaveTrumps(deal: Deal, strain: Strain): boolean {
    return getOpponentCards(deal)
        .find(c => c.suit === strain) !== undefined;
}

export function getNextPlay(nextPlays: NextPlaysResult, deal: Deal, strain: Strain): Card {
    const correctPlays = nextPlays.getCorrectPlays()
        .sort((a, b) => a.scalarRank - b.scalarRank);

    if (ourTurn(nextPlays) && opponentsHaveTrumps(deal, strain)) {
        return correctPlays
            .find(card => card.suit === strain)
            || correctPlays[0];
    }

    return correctPlays[0];
}

export function calculateNextPlay(board: Board, wasm: Wasm): Card {
    const playsResult = wasm.nextPlays(
        board.getTrickStartPbn(), board.strain, board.plays.map(p => p.card));

    return getNextPlay(playsResult, board.deal, board.strain);
}