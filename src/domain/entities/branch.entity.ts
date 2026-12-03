export class Branch {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly address: string | null,
    public readonly timezone: string,
    public readonly isActive: boolean,
    public readonly ownerId: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

export type CreateBranchInput = {
  name: string;
  address?: string | null;
  timezone?: string;
  ownerId: string;
};
