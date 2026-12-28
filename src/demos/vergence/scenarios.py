"""The changes behind "Try to break it" on the Vergence page.

checks/vergence.py uses this to record what Vergence says about each one, and
the page uses it to run the same change in the browser.
"""

from pathlib import Path

ENDS = "\n"


def change(name: str, data: Path) -> None:
    """Edit the two sample ledgers in place."""
    gl, tb = data / "client_a_gl.csv", data / "client_a_tb.csv"
    lines = gl.read_text(encoding="utf-8").splitlines()
    rows = tb.read_text(encoding="utf-8").splitlines()

    if name == "journal":
        # Copy both lines of J-1010, a payment that balances.
        lines += [line for line in lines if ",J-1010," in line]
    elif name == "garble":
        # One letter O in place of a zero.
        lines = [line.replace("22000.00", "22O00.00") if ",J-1007,1," in line else line for line in lines]
    elif name == "both":
        # Leave J-1004, a sale of 44,000, out of the ledger and out of the totals drawn from it.
        lines = [line for line in lines if ",J-1004," not in line]
        rows = [
            row.replace("347500.00,156000.00,371500.00", "303500.00,156000.00,327500.00").replace(
                "347500.00,-345650.00", "303500.00,-301650.00"
            )
            for row in rows
        ]

    gl.write_text(ENDS.join(lines) + ENDS, encoding="utf-8")
    tb.write_text(ENDS.join(rows) + ENDS, encoding="utf-8")
