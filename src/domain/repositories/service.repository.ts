import {
  CreateServiceInput,
  ServiceCatalogItem,
  UpdateServiceInput,
} from '../entities/service.entity';

export const SERVICE_REPOSITORY = Symbol('SERVICE_REPOSITORY');

export interface ServiceRepository {
  findById(id: string): Promise<ServiceCatalogItem | null>;
  findByBranchId(
    branchId: string,
    options?: { activeOnly?: boolean },
  ): Promise<ServiceCatalogItem[]>;
  create(input: CreateServiceInput): Promise<ServiceCatalogItem>;
  update(
    id: string,
    input: UpdateServiceInput,
  ): Promise<ServiceCatalogItem>;
  softDeactivate(id: string): Promise<ServiceCatalogItem>;
}
