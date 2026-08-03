import React from 'react';
import PrintHandComp from "./PrintHandComp.tsx";
import Exercise from "../modules/Exercise.ts";
import { Player, Players, Strain } from "../modules/constants.ts";
import { formatStrain } from "../modules/common.ts";
import Card from "../modules/Card.ts";

type Props = {
    exercise: Exercise,
    num: number,
    key: number,
    bidding?: string[][] | null
}

function formatCard(card: Card): string {
    return card.rank + formatStrain(card.suit as Strain);
}

const PrintBoardComp = (props: Props) => {

    const [nCards, eCards, sCards, wCards] =
        Players.map(player => props.exercise.deal.getPlayerCards(player));

    return (
        <div className="frames">
            <div className="print-table">
                <div></div>
                <div className='northCell'>
                    <span className='info'>
                        {formatStrain(props.exercise.strain)}&nbsp;
                        {formatCard(props.exercise.getLead())}
                    </span>
                    <PrintHandComp num={1} cards={nCards}/>
                </div>
                <div>
                </div>
                <div><PrintHandComp num={1} cards={wCards}/></div>
                <div>{props.num}</div>
                <div><PrintHandComp num={1} cards={eCards}/></div>
                <div></div>
                <div><PrintHandComp num={1} cards={sCards}/></div>
                <div></div>
            </div>
            <div className='meta-info'>
                <div className='bidding'>
                    {props.bidding && props.bidding.map((row, i) =>
                        <div key={i}>
                            {row.map(b => b.padEnd(4)).join('')}
                        </div>
                    )}
                </div>
                <div className='pbn'>
                    { props.exercise.deal.getPbn(Player.West) }
                </div>
            </div>
        </div>);
}

export default PrintBoardComp;