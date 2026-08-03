import React, { useState, useEffect, useMemo } from 'react';
import {createExercise, generateBoard} from "../modules/generator.ts";
import Wasm, {DDSModule} from "../modules/Wasm.ts";
import PrintBoardComp from "./PrintBoardComp.tsx";
import Dao from "../modules/Dao.ts";
import { Player } from "../modules/constants.ts";

declare var Module: DDSModule;

interface Props {
    count: number
}

const GeneratePrintBoardListComp = ({count}: Props) => {

    const wasm = new Wasm(Module);

    const exercises = useMemo(() =>
        Array.from({length: count}).map(() => {
            return createExercise(generateBoard(wasm), wasm);
        }), [count]);

    const [biddings, setBiddings] = useState<(string[][] | null)[]>(
        Array.from({length: count}, () => null));

    useEffect(() => {
        const dao = new Dao();

        exercises.forEach((ex, i) => {
            const pbn = ex.deal.getPbn(Player.West);
            console.log(pbn);
            dao.getBidding(pbn).then(result => {
                if (result.success) {
                    setBiddings(prev => {
                        const updated = [...prev];
                        updated[i] = result.data;
                        return updated;
                    });
                }
            });
        });
    }, [exercises]);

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

export default GeneratePrintBoardListComp;