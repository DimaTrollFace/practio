export type Primitive = string | null | number | undefined | symbol | boolean;
export type OnlyPrimitives<T> = {
  [K in keyof T as T[K] extends Primitive ? K : never]: T[K];
};
