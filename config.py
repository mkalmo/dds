import os

# The boards, as hand-editable JSON. Can be overridden with DDS_DATA_FILE
# (e.g. for tests).
DATA_FILE = os.environ.get(
    'DDS_DATA_FILE',
    os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data.json'))
