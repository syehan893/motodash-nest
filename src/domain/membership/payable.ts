import { JobServiceLine } from '../entities/job.entity';

/**
 * Covered services match package applicable service names (case-insensitive).
 * Empty applicable list means the package covers every service on the job.
 */
export function computePayableCents(
  services: JobServiceLine[],
  applicableServiceNames: string[],
): { coveredCents: number; payableCents: number; coveredServiceNames: string[] } {
  const total = services.reduce((sum, line) => sum + line.priceCentsSnap, 0);
  if (applicableServiceNames.length === 0) {
    return {
      coveredCents: total,
      payableCents: 0,
      coveredServiceNames: services
        .map((line) => line.serviceName)
        .filter((name): name is string => Boolean(name)),
    };
  }

  const allowed = new Set(
    applicableServiceNames.map((name) => name.trim().toLowerCase()),
  );
  let coveredCents = 0;
  const coveredServiceNames: string[] = [];
  for (const line of services) {
    const name = line.serviceName?.trim().toLowerCase();
    if (name && allowed.has(name)) {
      coveredCents += line.priceCentsSnap;
      if (line.serviceName) {
        coveredServiceNames.push(line.serviceName);
      }
    }
  }

  return {
    coveredCents,
    payableCents: Math.max(0, total - coveredCents),
    coveredServiceNames,
  };
}
