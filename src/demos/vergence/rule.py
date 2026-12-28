def control_c2(
    gl_lines: Sequence[CanonicalGLLine],
    tb_rows: Sequence[CanonicalTBRow],
    tolerance: Decimal,
    run_id: str,
) -> tuple[list[ExceptionRecord], ControlSummary]:
    """The closing balance the ledger implies, against the one the Trial
    Balance reports, per account.

    The population is the Trial Balance, because only the Trial Balance carries
    the opening balance the derivation starts from. Any difference at all is
    reported; the tolerance decides whether it is material, not whether it is
    recorded.
    """
    debits, credits = account_totals(gl_lines)
    lines_by_account: dict[str, list[CanonicalGLLine]] = defaultdict(list)
    for line in gl_lines:
        lines_by_account[line.account_code].append(line)

    exceptions: list[ExceptionRecord] = []
    for row in sorted(tb_rows, key=lambda tb_row: tb_row.account_code):
        code = row.account_code
        derived = row.opening_balance + debits[code] - credits[code]
        difference = derived - row.closing_balance
        if difference == ZERO:
            continue
        value = abs(difference)
        lines = lines_by_account[code]
        exceptions.append(
            ExceptionRecord(
                run_id=run_id,
                control_id="C2",
                severity=severity_for(value, tolerance, affects_balance=True),
                entity=row.entity,
                account_code=code,
                journal_id=None,
                value=value,
                record_count=len(lines) + 1,
                above_materiality=value > tolerance,
                evidence=(
                    f"account {code}: General Ledger derives "
                    f"{derived:.2f} from opening {row.opening_balance:.2f} "
                    f"plus debits {debits[code]:.2f} less credits "
                    f"{credits[code]:.2f} over {len(lines)} lines, against a "
                    f"Trial Balance closing balance of {row.closing_balance:.2f}; "
                    f"a difference of {value:.2f}"
                ),
                disposition="OPEN",
            )
        )
    return exceptions, summary(
        run_id, "C2", len(tb_rows) + len(gl_lines), exceptions
    )
