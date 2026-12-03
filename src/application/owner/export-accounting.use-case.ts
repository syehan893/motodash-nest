import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ANALYTICS_REPOSITORY,
  AnalyticsRepository,
} from '../../domain/repositories/analytics.repository';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import { DatePreset, resolveDateRange } from '../common/date-range';
import { assertOwnedBranch, assertOwner } from './get-dashboard.use-case';

@Injectable()
export class ExportAccountingCsvUseCase {
  constructor(
    @Inject(ANALYTICS_REPOSITORY)
    private readonly analytics: AnalyticsRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    actor: { id: string; role: UserRole },
    query: {
      preset?: DatePreset;
      from?: string;
      to?: string;
      branchId?: string;
    },
  ): Promise<{ filename: string; csv: string }> {
    assertOwner(actor);
    if (query.branchId) {
      await assertOwnedBranch(this.branches, actor.id, query.branchId);
    }

    const range = resolveDateRange(query);
    const rows = await this.analytics.getAccountingRows(
      actor.id,
      range,
      query.branchId,
    );

    const header = [
      'Date',
      'Branch',
      'Plate',
      'Services',
      'Total',
      'Payment Method',
      'Washer',
    ];
    const lines = [
      header.join(','),
      ...rows.map((row) =>
        [
          csvEscape(row.date),
          csvEscape(row.branchName),
          csvEscape(row.plateNumber),
          csvEscape(row.services),
          String(row.totalCents),
          csvEscape(row.paymentMethod),
          csvEscape(row.washerName ?? ''),
        ].join(','),
      ),
    ];

    const fromLabel = range.from.toISOString().slice(0, 10);
    const toLabel = new Date(range.to.getTime() - 1).toISOString().slice(0, 10);
    return {
      filename: `motodash-accounting-${fromLabel}_to_${toLabel}.csv`,
      csv: `${lines.join('\n')}\n`,
    };
  }
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
