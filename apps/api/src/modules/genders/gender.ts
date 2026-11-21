export interface Gender {
  id: string;
  name: string;
}

export interface CreateGenderInput {
  name: string;
}

// Only the fields given are changed.
export type UpdateGenderInput = Partial<CreateGenderInput>;
