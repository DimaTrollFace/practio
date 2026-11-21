export interface Gender {
  id: string;
  title: string;
}

export interface CreateGenderInput {
  title: string;
}

// Only the fields given are changed.
export type UpdateGenderInput = Partial<CreateGenderInput>;
