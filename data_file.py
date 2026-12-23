"""Locked access to data.json: {"boards": [...], "nextId": n}."""

import contextlib
import fcntl
import json
import os

import config


class InvalidData(Exception):
    pass


def parse(text):
    if not text.strip():
        return {'boards': [], 'nextId': 1}
    try:
        data = json.loads(text)
        if not all(isinstance(b, dict) for b in data['boards']):
            raise ValueError('every board must be an object')
    except (ValueError, KeyError, TypeError) as e:
        raise InvalidData(f'Invalid data file {config.DATA_FILE}: {e}')
    return data


@contextlib.contextmanager
def open_data(write=False):
    """Yield the data. With write=True, save it if the block succeeds.

    The file is rewritten in place (not replaced), so that its owner and
    permissions stay as they are and it can still be edited by hand.
    """
    if not write and not os.path.exists(config.DATA_FILE):
        yield parse('')
        return
    fd = os.open(config.DATA_FILE,
                 os.O_RDWR | os.O_CREAT if write else os.O_RDONLY, 0o666)
    with open(fd, 'r+' if write else 'r', encoding='utf-8') as f:
        fcntl.flock(f, fcntl.LOCK_EX if write else fcntl.LOCK_SH)
        data = parse(f.read())
        yield data
        if write:
            text = json.dumps(data, indent=4, ensure_ascii=False) + '\n'
            f.seek(0)
            f.write(text)
            f.truncate()
