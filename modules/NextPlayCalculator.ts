import Card from "./Card.ts";
import NextPlaysResult from "./NextPlaysResult.ts";
import { Player, Strain } from "./constants.ts";
import Deal from "./Deal.ts";
import Board from "./Board.ts";
import Wasm from "./Wasm.ts";

export default class NextPlayCalculator {

    constructor(
        private readonly nextPlays: NextPlaysResult,
        private readonly deal: Deal,
        private readonly strain: Strain) {
    }

    getNextPlay(): Card {
        const correctPlays = this.nextPlays.getCorrectPlays()
            .sort((a, b) => a.scalarRank - b.scalarRank);

        if (this.ourTurn() && this.opponentsHaveTrumps()) {
            return correctPlays
                .find(card => card.suit === this.strain)
                || correctPlays[0];
        }

        return correctPlays[0];
    }

    private ourTurn(): boolean {
        return this.nextPlays.player === Player.North
            || this.nextPlays.player === Player.South;
    }

    private getOpponentCards(): Card[] {
        return [Player.East, Player.West]
            .flatMap(player => this.deal.getPlayerCards(player));
    }

    private opponentsHaveTrumps(): boolean {
        return this.getOpponentCards()
            .find(c => c.suit === this.strain) !== undefined;
    }

    static fromBoard(board: Board, wasm: Wasm): NextPlayCalculator {
        const playsResult = wasm.nextPlays(
            board.getTrickStartPbn(), board.strain, board.plays.map(p => p.card));

        return new NextPlayCalculator(playsResult, board.deal, board.strain);
    }
}