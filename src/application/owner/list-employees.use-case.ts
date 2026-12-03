import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  EMPLOYEE_REPOSITORY,
  EmployeeRepository,
} from '../../domain/repositories/employee.repository';
import { assertOwner } from './get-dashboard.use-case';

@Injectable()
export class ListEmployeesUseCase {
  constructor(
    @Inject(EMPLOYEE_REPOSITORY)
    private readonly employees: EmployeeRepository,
  ) {}

  async execute(actor: { id: string; role: UserRole }) {
    assertOwner(actor);
    const rows = await this.employees.listWashersForOwner(actor.id);
    return rows.map((row) => ({
      id: row.user.id,
      name: row.user.name,
      email: row.user.email,
      phone: row.user.phone,
      isActive: row.user.isActive,
      branchIds: row.branchIds,
      branchNames: row.branchNames,
      createdAt: row.user.createdAt,
    }));
  }
}
