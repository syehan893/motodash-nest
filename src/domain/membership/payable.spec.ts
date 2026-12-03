import { JobServiceLine } from '../entities/job.entity';
import { computePayableCents } from './payable';

describe('computePayableCents', () => {
  const services = [
    new JobServiceLine('1', 's1', 'Basic Car Wash', 35000),
    new JobServiceLine('2', 's2', 'Wax Coating', 100000),
  ];

  it('covers all services when applicable list is empty', () => {
    const result = computePayableCents(services, []);
    expect(result.payableCents).toBe(0);
    expect(result.coveredCents).toBe(135000);
  });

  it('covers only matching service names', () => {
    const result = computePayableCents(services, ['Basic Car Wash']);
    expect(result.coveredCents).toBe(35000);
    expect(result.payableCents).toBe(100000);
    expect(result.coveredServiceNames).toEqual(['Basic Car Wash']);
  });
});
