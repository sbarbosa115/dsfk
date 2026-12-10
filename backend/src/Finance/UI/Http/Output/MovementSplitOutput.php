<?php

declare(strict_types=1);

namespace App\Finance\UI\Http\Output;

/**
 * The movements list in numbers: money that came into the project against money moved between its accounts.
 * Voided movements are left out of the counts and totals, not of the listed counts; the search applies, the type
 * filter does not. Amounts in major units.
 */
final readonly class MovementSplitOutput
{
    public function __construct(
        /** Deposits. */
        public int $depositCount,
        public string $depositTotal,
        /** Contingency draws, fund assignments and carry-overs. */
        public int $transferCount,
        public string $transferTotal,
        /** Rows the list holds of each kind, voided ones included: the counts on its kind chips. */
        public int $depositListed,
        public int $transferListed,
    ) {
    }
}
