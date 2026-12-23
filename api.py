#!/usr/bin/env python3
"""The board API: api.py?cmd=save-board|get-boards|delete-board|bid"""

import sys
import traceback
from datetime import datetime

from data_file import InvalidData, open_data
from web_helper import InvalidJson, WebHelper

REQUIRED_FIELDS = ('pbn', 'strain', 'hcp')
FIELDS = REQUIRED_FIELDS + ('difficulty',)


class ApiError(Exception):
    def __init__(self, status, message, details=None):
        super().__init__(message)
        self.status = status
        self.message = message
        self.details = details


# ---------------------------------------------------------------- helpers

def json_object(web):
    try:
        body = web.get_json_body()
    except InvalidJson:
        raise ApiError(400, 'Invalid JSON')
    if not isinstance(body, dict) or not body:
        raise ApiError(400, 'Invalid JSON data')
    return body


def is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def board_id(body):
    value = body.get('id')
    if not is_int(value):
        raise ApiError(400, 'Missing board id')
    return value


def board_fields(body):
    """The board fields present in the body; null counts as absent."""
    fields = {n: body[n] for n in FIELDS if body.get(n) is not None}
    for name, value in fields.items():
        if name == 'difficulty':
            if not is_int(value):
                raise ApiError(400, 'difficulty must be an integer')
        elif not isinstance(value, str):
            raise ApiError(400, f'{name} must be a string')
    return fields


def board_object(board):
    return {name: board.get(name) for name in ('id',) + FIELDS}


def find_board(data, board_id):
    for board in data['boards']:
        if board.get('id') == board_id:
            return board
    raise ApiError(404, 'Board not found')


def check_unique_pbn(data, board):
    if any(b is not board and b.get('pbn') == board['pbn']
           for b in data['boards']):
        raise ApiError(409, 'A board with this PBN already exists')


def next_id(data):
    """nextId, but never an id that a hand-added board already has."""
    used = [b['id'] for b in data['boards'] if is_int(b.get('id'))]
    return max([data.get('nextId', 1)] + [i + 1 for i in used])


def now():
    return datetime.now().astimezone().isoformat(timespec='seconds')


# ---------------------------------------------------------------- boards

def cmd_get_boards(web):
    with open_data() as data:
        return [board_object(b) for b in data['boards']]


def cmd_save_board(web):
    """Update the board if the body has an id, otherwise create one."""
    body = json_object(web)
    fields = board_fields(body)
    with open_data(write=True) as data:
        if body.get('id') is not None:
            board = find_board(data, board_id(body))
            board.update(fields, updatedAt=now())
            if 'pbn' in fields:
                check_unique_pbn(data, board)
        else:
            missing = [n for n in REQUIRED_FIELDS if not fields.get(n)]
            if missing:
                raise ApiError(400, 'Missing required fields: '
                                    + ', '.join(missing))
            new_id = next_id(data)
            board = {'id': new_id, 'difficulty': None, **fields,
                     'createdAt': now(), 'updatedAt': now()}
            check_unique_pbn(data, board)
            data['boards'].append(board)
            data['nextId'] = new_id + 1
    return board_object(board)


def cmd_delete_board(web):
    deleted_id = board_id(json_object(web))
    with open_data(write=True) as data:
        # Keep nextId ahead, so that the deleted id is not reused.
        data['nextId'] = next_id(data)
        data['boards'] = [b for b in data['boards']
                          if b.get('id') != deleted_id]
    return {'success': True}


# ---------------------------------------------------------------- bidding

def shorten_bid(bid):
    if bid == 'Pass':
        return 'P'
    for old, new in (('Convention', 'Conv'), ('Double', ''),
                     ('Announce:', ''), ('Transferto', 'Trans'),
                     ('JacobyTransfer', 'Jacoby')):
        bid = bid.replace(old, new)
    return bid


def bidding_rows(pbn):
    """The auction as rows of bids under West, North, East, South, followed
    by the rows of the numbered notes on those bids."""
    # Imported here, so that the other commands do not load the bidder.
    from bidding.__main__ import auction_lines
    from bidding.api import bid_calls
    from bidding.model import Auction, Game, Vulnerable

    try:
        game = Game.from_deal(pbn, str(Vulnerable.NONE))
    except ValueError as e:
        raise ApiError(400, 'Invalid pbn parameter', str(e))

    auction = Auction()
    for call in bid_calls(game):
        notes = ';'.join(str(a) for a in call.annotations)
        auction.add(call.call, notes)

    _header, *lines = auction_lines(game.dealer, auction)
    return [[shorten_bid(b) for b in line.split()]
            for line in lines if line.strip()]


def cmd_bid(web):
    pbn = web.get_param('pbn')
    if not pbn:
        raise ApiError(400, 'Missing pbn parameter')
    return bidding_rows(pbn)


# ---------------------------------------------------------------- dispatch

COMMANDS = {
    'get-boards': {'GET': cmd_get_boards},
    'save-board': {'POST': cmd_save_board},
    'delete-board': {'POST': cmd_delete_board},
    'bid': {'GET': cmd_bid},
}


def main():
    web = WebHelper()
    status = 200
    try:
        cmd = web.get_param('cmd')
        handlers = COMMANDS.get(cmd)
        if handlers is None:
            raise ApiError(400, 'Unknown command')
        handler = handlers.get(web.method)
        if handler is None:
            raise ApiError(405, f'cmd={cmd} does not support {web.method}')
        data = handler(web)
    except ApiError as e:
        status, data = e.status, {'error': e.message}
        if e.details is not None:
            data['details'] = e.details
    except InvalidData as e:
        status, data = 500, {'error': str(e)}
    except Exception as e:
        traceback.print_exc(file=sys.stderr)
        status, data = 500, {'error': f'Unexpected server error: {e}'}
    web.render_json_and_exit(status, data)


if __name__ == '__main__':
    main()
