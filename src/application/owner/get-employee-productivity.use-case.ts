import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum';
import { NotFoundError } from '../../domain/errors/domain.error';
import {
  EMPLOYEE_REPOSITORY,
  EmployeeRepository,
} from '../../domain/repositories/employee.repository';
import { DatePreset, resolveDateRange } from '../common/date-range';
import { assertOwner } from './get-dashboard.use-case';

@Injectable()
export class GetEmployeeProductivityUseCase {
  constructor(
    @Inject(EMPLOYEE_REPOSITORY)
    private readonly employees: EmployeeRepository,
  ) {}

  async execute(
    washerId: string,
    actor: { id: string; role: UserRole },
    query: { preset?: DatePreset; from?: string; to?: string },
  ) {
    assertOwner(actor);

    const existing = await this.employees.findWasherForOwner(actor.id, washerId);
    if (!existing) {
      throw new NotFoundError('Employee not found');
    }

    const range = resolveDateRange(query);
    const productivity = await this.employees.getProductivity(
      actor.id,
      washerId,
      range,
    );

    return {
      ...productivity,
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      preset: range.preset,
    };
  }
}
