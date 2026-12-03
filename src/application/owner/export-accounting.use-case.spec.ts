import { UserRole } from '../../domain/enums/user-role.enum';
import { ForbiddenError } from '../../domain/errors/domain.error';
import { ExportAccountingCsvUseCase } from './export-accounting.use-case';

describe('ExportAccountingCsvUseCase', () => {
  const analytics = {
    getAccountingRows: jest.fn().mockResolvedValue([
      {
        date: '2026-12-03T10:00:00.000Z',
        branchName: 'Motodash Central',
        plateNumber: 'B 1 AA',
        services: 'Basic Car Wash; Wax Coating',
        totalCents: 135000,
        paymentMethod: 'CASH',
        washerName: 'Washer Andi',
      },
    ]),
  };
  const branches = {
    findById: jest.fn(),
  };

  const useCase = new ExportAccountingCsvUseCase(
    analytics as never,
    branches as never,
  );

  it('forbids non-owners', async () => {
    await expect(
      useCase.execute(
        { id: 'w1', role: UserRole.WASHER },
        { preset: 'today' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('builds CSV with required columns', async () => {
    const result = await useCase.execute(
      { id: 'owner-1', role: UserRole.OWNER },
      { preset: 'today' },
    );

    expect(result.csv.split('\n')[0]).toBe(
      'Date,Branch,Plate,Services,Total,Payment Method,Washer',
    );
    expect(result.csv).toContain('B 1 AA');
    expect(result.csv).toContain('CASH');
    expect(result.filename).toContain('motodash-accounting-');
  });
});
