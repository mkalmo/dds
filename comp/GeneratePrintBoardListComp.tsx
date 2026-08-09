import React, { useState, useEffect } from 'react';
import {createExercise, generateBoard} from "../modules/generator.ts";
import Wasm, {DDSModule} from "../modules/Wasm.ts";
import PrintBoardComp from "./PrintBoardComp.tsx";
import Dao from "../modules/Dao.ts";
import Exercise from "../modules/Exercise.ts";
import { Player } from "../modules/constants.ts";

declare var Module: DDSModule;

interface Props {
    count: number
}

const MAX_ATTEMPTS = 200;

const GeneratePrintBoardListComp = ({count}: Props) => {

    const wasm = new Wasm(Module);

    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [biddings, setBiddings] = useState<(string[][] | null)[]>([]);

    useEffect(() => {
        const dao = new Dao();
        const accepted: { exercise: Exercise; bidding: string[][] }[] = [];

        async function generateUntilFull() {
            let attempts = 0;
            while (accepted.length < count && attempts < MAX_ATTEMPTS) {
                attempts++;
                const ex = createExercise(generateBoard(wasm), wasm);
                const pbn = ex.deal.getPbn(Player.West);
                const result = await dao.getBidding(pbn);

                if (result.success && ewHasMajorOrNTBid(result.data)) {
                    accepted.push({ exercise: ex, bidding: result.data });
                    setExercises(accepted.map(a => a.exercise));
                    setBiddings(accepted.map(a => a.bidding));
                }
            }
        }

        generateUntilFull();
    }, [count]);

    return (
        <>
            {exercises.map((ex, i) =>
                <PrintBoardComp num={i + 1}
                                key={i}
                                exercise={ex}
                                bidding={biddings[i]}/>)
            }
        </>);
}

// Bidding rows have columns W, N, E, S.
// Check if the first bid from E-W is a major suit or NT.
// Responses to partner's bid do not count.
function ewHasMajorOrNTBid(bidding: string[][]): boolean {
    const ewBids: (string | undefined)[] = [];
    for (const row of bidding) {
        ewBids.push(row[0], row[2]);
    }

    const firstBid = ewBids.find(bid => bid && bid !== 'Pass');

    return firstBid != null && /\d[SHN]/.test(firstBid);
}

export default GeneratePrintBoardListComp;